require('dotenv').config();
const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const collection = client.db(process.env.DB_NAME).collection('students_large');

        console.log('=== СОЗДАНИЕ 1 000 000 ДОКУМЕНТОВ ===');

        await collection.deleteMany({});

        const batchSize = 10000;
        const total = 1000000;

        for (let start = 0; start < total; start += batchSize) {
            const batch = [];

            for (let i = start; i < start + batchSize; i++) {
                batch.push({
                    student_id: i + 1,
                    name: `Студент ${i + 1}`,
                    group_name: `40${(i % 3) + 1}`,
                    score: (i % 100) + 1
                });
            }

            await collection.insertMany(batch, { ordered: false });

            if ((start + batchSize) % 100000 === 0) {
                console.log('Добавлено:', start + batchSize);
            }
        }

        console.log('\n=== TOARRAY ===');

        let start = Date.now();
        const allStudents = await collection.find().toArray();

        console.log('Получено:', allStudents.length);
        console.log('Время:', Date.now() - start, 'мс');

        console.log('\n=== ПОТОКОВАЯ ИТЕРАЦИЯ ===');

        start = Date.now();
        let count = 0;
        let scoreSum = 0;

        for await (const student of collection.find()) {
            count++;
            scoreSum += student.score;
        }

        console.log('Обработано:', count);
        console.log('Сумма баллов:', scoreSum);
        console.log('Время:', Date.now() - start, 'мс');

        console.log('\n=== ИНДЕКС ===');

        await collection.createIndex({ group_name: 1, score: -1 });

        const explanation = await collection.find({
            group_name: '401'
        }).sort({ score: -1 }).explain('executionStats');

        console.log('Проверено документов:', explanation.executionStats.totalDocsExamined);
        console.log('Найдено документов:', explanation.executionStats.nReturned);

        console.log('\nЗадание 3 завершено');
    } finally {
        await client.close();
    }
}

main().catch(console.error);
