require('dotenv').config();
const { MongoClient } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(process.env.DB_NAME);
        const students = db.collection('transaction_demo');

        await students.createIndex({ email: 1 }, { unique: true });
        await students.deleteMany({});

        console.log('\n=== ТРАНЗАКЦИЯ (УСПЕХ) ===');

        const session = client.startSession();

        try {
            session.startTransaction();

            await students.insertOne({
                name: 'Рогацевич Вячеслав',
                email: 'student1@example.com',
                group_name: '401',
                score: 90
            }, { session });

            console.log('[INSERT] Студент 1 добавлен');

            await students.insertOne({
                name: 'Студент 2',
                email: 'student2@example.com',
                group_name: '401',
                score: 75
            }, { session });

            console.log('[INSERT] Студент 2 добавлен');

            await students.updateOne(
                { email: 'student1@example.com' },
                { $set: { score: 98 } },
                { session }
            );

            console.log('[UPDATE] Оценка изменена на 98');

            await session.commitTransaction();
            console.log('[COMMIT] Транзакция зафиксирована');
        } catch (error) {
            await session.abortTransaction();
            throw error;
        } finally {
            await session.endSession();
        }

        console.log('\n=== ТРАНЗАКЦИЯ (ОТКАТ) ===');

        const rollbackSession = client.startSession();

        try {
            rollbackSession.startTransaction();

            await students.insertOne({
                name: 'Студент 3',
                email: 'student3@example.com',
                group_name: '401',
                score: 80
            }, { session: rollbackSession });

            console.log('[INSERT] Студент 3 добавлен');

            await students.insertOne({
                name: 'Дубликат',
                email: 'student1@example.com',
                group_name: '401',
                score: 50
            }, { session: rollbackSession });

            await rollbackSession.commitTransaction();
        } catch (error) {
            console.log('[ERROR] Ошибка:', error.code);
            await rollbackSession.abortTransaction();
            console.log('[ABORT] Транзакция отменена');
        } finally {
            await rollbackSession.endSession();
        }

        const count = await students.countDocuments();
        console.log('\n=== ПРОВЕРКА ПОСЛЕ ОТКАТА ===');
        console.log('Количество документов:', count);
        console.log('Студент 3 не сохранён:', await students.countDocuments({ email: 'student3@example.com' }) === 0);

    } catch (error) {
        console.error('Ошибка:', error);
    } finally {
        await client.close();
    }
}

main();
