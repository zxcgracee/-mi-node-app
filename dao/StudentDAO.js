const { ObjectId } = require('mongodb');
const { getDB, client } = require('../config/database');
const Student = require('../models/Student');

class StudentDAO {
    collection() {
        return getDB().collection('students');
    }

    async create(data) {
        const student = Student.prepare(data);
        const result = await this.collection().insertOne(student);
        return { ...student, _id: result.insertedId };
    }

    async findById(id) {
        if (!Student.isValidId(id)) {
            throw new Error('Некорректный ID');
        }

        return this.collection().findOne({ _id: new ObjectId(id) });
    }

    async findAll(options = {}) {
        const page = Math.max(1, Number(options.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
        const filter = {};

        if (options.group_name) {
            filter.group_name = String(options.group_name);
        }

        if (options.minScore !== undefined || options.maxScore !== undefined) {
            filter.score = {};
            if (options.minScore !== undefined) filter.score.$gte = Number(options.minScore);
            if (options.maxScore !== undefined) filter.score.$lte = Number(options.maxScore);
        }

        const total = await this.collection().countDocuments(filter);
        const students = await this.collection()
            .find(filter)
            .sort({ score: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();

        return { students, total, page, limit, pages: Math.ceil(total / limit) };
    }

    async update(id, data) {
        if (!Student.isValidId(id)) throw new Error('Некорректный ID');

        const allowed = {};
        for (const key of ['name', 'group_name', 'score']) {
            if (data[key] !== undefined) allowed[key] = data[key];
        }

        const current = await this.findById(id);
        if (!current) return null;

        const candidate = { ...current, ...allowed };
        const errors = Student.validate(candidate);
        if (errors.length) throw new Error(errors.join('; '));

        await this.collection().updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...allowed, updatedAt: new Date() } }
        );

        return this.findById(id);
    }

    async delete(id) {
        if (!Student.isValidId(id)) throw new Error('Некорректный ID');
        const result = await this.collection().deleteOne({ _id: new ObjectId(id) });
        return result.deletedCount > 0;
    }

    async search(query) {
        if (!query || !query.trim()) return [];
        return this.collection().find(
            { name: { $regex: query.trim(), $options: 'i' } }
        ).limit(50).toArray();
    }

    async getStats() {
        const result = await this.collection().aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    averageScore: { $avg: '$score' },
                    minScore: { $min: '$score' },
                    maxScore: { $max: '$score' }
                }
            }
        ]).toArray();

        const groups = await this.collection().aggregate([
            { $group: { _id: '$group_name', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]).toArray();

        return { summary: result[0] || { total: 0 }, groups };
    }

    async batchCreate(array) {
        if (!Array.isArray(array) || array.length === 0) {
            throw new Error('Нужен непустой массив студентов');
        }

        const session = client.startSession();

        try {
            let insertedIds = [];

            await session.withTransaction(async () => {
                const documents = array.map(data => Student.prepare(data));
                const result = await this.collection().insertMany(
                    documents,
                    { session }
                );
                insertedIds = Object.values(result.insertedIds);
            });

            return { insertedCount: insertedIds.length, insertedIds };
        } finally {
            await session.endSession();
        }
    }
}

module.exports = new StudentDAO();
