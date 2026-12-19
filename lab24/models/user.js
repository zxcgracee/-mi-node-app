const { ObjectId } = require('mongodb');
const { getDb } = require('../db');

const SORT_ALLOW = new Set(['name', 'age', 'created_at', 'course']);

class User {
  static col() { return getDb().collection('users'); }

  static async findAll({ page = 1, limit = 10, group_name, course, age_min, age_max, sort } = {}) {
    const filter = { deleted_at: null };
    if (group_name) filter.group_name = group_name;
    if (course !== undefined) filter.course = Number(course);
    if (age_min !== undefined || age_max !== undefined) {
      filter.age = {};
      if (age_min !== undefined) filter.age.$gte = Number(age_min);
      if (age_max !== undefined) filter.age.$lte = Number(age_max);
    }
    const sortObj = {};
    if (sort) {
      const desc = sort.startsWith('-');
      const field = desc ? sort.slice(1) : sort;
      if (SORT_ALLOW.has(field)) sortObj[field] = desc ? -1 : 1;
    }
    const total = await this.col().countDocuments(filter);
    const data = await this.col().find(filter, { projection: { password: 0 } })
      .sort(Object.keys(sortObj).length ? sortObj : { created_at: -1 })
      .skip((page - 1) * limit).limit(limit).toArray();
    return { data, pagination: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) } };
  }

  static async findById(id) {
    if (!ObjectId.isValid(id)) return null;
    return this.col().findOne({ _id: new ObjectId(id), deleted_at: null }, { projection: { password: 0 } });
  }

  static async findByEmail(email, withPassword = false) {
    const opts = withPassword ? {} : { projection: { password: 0 } };
    return this.col().findOne({ email, deleted_at: null }, opts);
  }

  static async create(data) {
    console.log('[MODEL] insertOne');
    const doc = { ...data, role: data.role || 'user', created_at: new Date(), deleted_at: null };
    const r = await this.col().insertOne(doc);
    const { password, ...safe } = doc;
    return { _id: r.insertedId, ...safe };
  }

  static async update(id, data) {
    if (!ObjectId.isValid(id)) return null;
    const { password, _id, ...safe } = data;
    await this.col().updateOne({ _id: new ObjectId(id), deleted_at: null }, { $set: safe });
    return this.findById(id);
  }

  static async delete(id) {
    if (!ObjectId.isValid(id)) return 0;
    const r = await this.col().updateOne({ _id: new ObjectId(id), deleted_at: null }, { $set: { deleted_at: new Date() } });
    return r.modifiedCount;
  }

  static async search(q) {
    const data = await this.col().find(
      { $text: { $search: q }, deleted_at: null },
      { projection: { password: 0, score: { $meta: 'textScore' } } }
    ).sort({ score: { $meta: 'textScore' } }).toArray();
    return { found: data.length, data };
  }

  static async getStats() {
    const [sum] = await this.col().aggregate([
      { $match: { deleted_at: null } },
      { $group: { _id: null, total: { $sum: 1 }, averageAge: { $avg: '$age' } } },
    ]).toArray();
    const g = await this.col().aggregate([{ $match: { deleted_at: null } }, { $group: { _id: '$group_name', cnt: { $sum: 1 } } }]).toArray();
    const c = await this.col().aggregate([{ $match: { deleted_at: null } }, { $group: { _id: '$course', cnt: { $sum: 1 } } }]).toArray();
    return {
      total: sum ? sum.total : 0,
      averageAge: sum && sum.averageAge ? Number(sum.averageAge.toFixed(1)) : 0,
      byGroup: Object.fromEntries(g.map((x) => [x._id, x.cnt])),
      byCourse: Object.fromEntries(c.map((x) => [String(x._id), x.cnt])),
    };
  }
}

module.exports = User;
