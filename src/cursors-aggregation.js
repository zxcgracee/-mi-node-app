require('dotenv').config();
const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME);
        const students = db.collection('students');

        console.log('=== CURSOR ===');

        for await (const student of students.find().sort({ score: -1 })) {
            console.log(student.name, student.score);
        }

        console.log('\n=== AGGREGATION ===');

        const result = await students.aggregate([
            { $match: { score: { $gte: 70 } } },
            {
                $group: {
                    _id: '$group_name',
                    averageScore: { $avg: '$score' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { averageScore: -1 } },
            {
                $project: {
                    group: '$_id',
                    averageScore: 1,
                    count: 1,
                    _id: 0
                }
            },
            { $limit: 10 }
        ]).toArray();

        console.log(result);

        console.log('\n=== TEXT SEARCH ===');

        const indexes = await students.indexes();
        if (indexes.some(index => index.name === 'name_text')) {
            await students.dropIndex('name_text');
        }

        await students.updateMany({}, {
            $set: { description: 'Студент группы университета' }
        });

        await students.createIndex({
            name: 'text',
            description: 'text'
        });

        const search = await students.find({
            $text: { $search: 'студент' }
        }).toArray();

        console.log('Найдено:', search.length);

        console.log('\n=== EXPLAIN ===');

        const explanation = await students.find({ group_name: '401' })
            .explain('executionStats');

        console.log('Проверено документов:', explanation.executionStats.totalDocsExamined);
        console.log('Найдено документов:', explanation.executionStats.nReturned);
    } finally {
        await client.close();
    }
}

main().catch(console.error);
