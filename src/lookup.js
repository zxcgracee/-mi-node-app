require('dotenv').config();
const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(process.env.DB_NAME);
        const students = db.collection('students');
        const groups = db.collection('groups');

        await groups.deleteMany({});

        await groups.insertMany([
            { group_name: '401', curator: 'Преподаватель 1' },
            { group_name: '402', curator: 'Преподаватель 2' }
        ]);

        console.log('=== AGGREGATION WITH LOOKUP ===');

        const result = await students.aggregate([
            {
                $lookup: {
                    from: 'groups',
                    localField: 'group_name',
                    foreignField: 'group_name',
                    as: 'group_info'
                }
            },
            { $unwind: '$group_info' },
            {
                $project: {
                    name: 1,
                    group_name: 1,
                    score: 1,
                    curator: '$group_info.curator'
                }
            }
        ]).toArray();

        console.log(result);
        console.log('Объединено записей:', result.length);
    } finally {
        await client.close();
    }
}

main().catch(console.error);
