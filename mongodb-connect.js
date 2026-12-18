require('dotenv').config();

const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

let client;

async function connectWithRetry() {
    while (true) {
        try {
            client = new MongoClient(uri, {
                serverSelectionTimeoutMS: 5000,
                heartbeatFrequencyMS: 5000,
                retryReads: true,
                retryWrites: true
            });

            client.on('serverHeartbeatSucceeded', () => {
                console.log('[HEARTBEAT] Успешное соединение');
            });

            client.on('serverHeartbeatFailed', event => {
                console.log('[HEARTBEAT] Ошибка:', event.failure?.message);
            });

            await client.connect();
            console.log('Подключение установлено');
            return client.db(dbName);
        } catch (error) {
            console.log('Ошибка подключения:', error.message);
            if (client) await client.close().catch(() => {});
            console.log('Повторная попытка через 5 секунд...');
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

async function main() {
    let db;

    try {
        console.log('=== Подключение к MongoDB ===');
        db = await connectWithRetry();

        await db.command({ ping: 1 });
        console.log('База данных:', dbName);

        console.log('\n=== Информация о сервере ===');
        const info = await db.admin().command({ buildInfo: 1 });
        console.log('Версия MongoDB:', info.version);

        const databases = await db.admin().listDatabases();
        console.log('Базы данных:', databases.databases.map(item => item.name));
        console.log('Коллекции:', await db.listCollections().toArray());

        console.log('\n=== Проверка Heartbeat ===');

        for (let i = 0; i < 3; i++) {
            try {
                await db.command({ ping: 1 });
                console.log('Проверка соединения:', i + 1);
            } catch (error) {
                console.log('Соединение потеряно:', error.message);
                await client.close().catch(() => {});
                db = await connectWithRetry();
            }

            await new Promise(resolve => setTimeout(resolve, 5000));
        }

        console.log('Проверка завершена');
    } catch (error) {
        console.error('Ошибка:', error.message);
    } finally {
        if (client) await client.close().catch(() => {});
        console.log('Соединение закрыто');
    }
}

main();
