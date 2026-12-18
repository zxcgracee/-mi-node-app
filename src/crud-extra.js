require('dotenv').config();
const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();
        const students = client.db(process.env.DB_NAME).collection('students');

        const added = await students.insertOne({
            name: 'Тестовый студент',
            group_name: '403',
            age: 20,
            score: 70
        });

        console.log('insertOne:', added.insertedId);

        const deleted = await students.deleteMany({ group_name: '403' });
        console.log('deleteMany:', deleted.deletedCount);

        console.log('Итоговое количество:', await students.countDocuments());
    } finally {
        await client.close();
    }
}

main().catch(console.error);
