require('dotenv').config();

const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(process.env.DB_NAME);
        const students = db.collection('students');

        console.log('=== INSERT ===');

        await students.deleteMany({});

        const result = await students.insertMany([
            { name: 'Рогацевич Вячеслав', group_name: '401', age: 20, score: 90 },
            { name: 'Студент 2', group_name: '401', age: 21, score: 75 },
            { name: 'Студент 3', group_name: '402', age: 19, score: 85 },
            { name: 'Студент 4', group_name: '401', age: 22, score: 95 },
            { name: 'Студент 5', group_name: '402', age: 20, score: 68 }
        ]);

        console.log('Добавлено студентов:', result.insertedCount);

        console.log('\n=== FIND ===');

        console.log('Все студенты:', await students.find().toArray());

        console.log('\nГруппа 401:');
        console.log(await students.find({ group_name: '401' }).toArray());

        console.log('\nСортировка по баллам:');
        console.log(await students.find().sort({ score: -1 }).toArray());

        console.log('\nПагинация:');
        console.log(await students.find().skip(0).limit(3).toArray());

        console.log('\nПоиск одного студента:');
        console.log(await students.findOne({ name: 'Рогацевич Вячеслав' }));

        console.log('\n=== UPDATE ===');

        await students.updateOne(
            { name: 'Рогацевич Вячеслав' },
            { $set: { score: 98 }, $inc: { age: 1 } }
        );

        await students.updateMany(
            { group_name: '401' },
            { $set: { status: 'Обучается' } }
        );

        await students.updateOne(
            { name: 'Студент 2' },
            { $unset: { status: '' } }
        );

        await students.updateOne(
            { name: 'Рогацевич Вячеслав' },
            { $push: { notes: 'Лабораторная работа 23' } }
        );

        console.log('После обновления:');
        console.log(await students.find().toArray());

        console.log('\n=== PROJECTION ===');
        console.log(await students.find({}, {
            projection: { _id: 0, name: 1, group_name: 1, score: 1 }
        }).toArray());

        console.log('\n=== INDEX ===');
        console.log('Индекс:', await students.createIndex({ group_name: 1 }));

        console.log('\n=== DELETE ===');
        console.log('Удалено одного:', (await students.deleteOne({ name: 'Студент 5' })).deletedCount);

        console.log('Осталось студентов:', await students.countDocuments());
    } catch (error) {
        console.error('Ошибка:', error);
    } finally {
        await client.close();
    }
}

main();
