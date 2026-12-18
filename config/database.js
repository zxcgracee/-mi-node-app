require('dotenv').config();
const { MongoClient } = require('mongodb');

const client = new MongoClient(process.env.MONGODB_URI);

let database;

async function connectDB() {
    if (database) {
        return database;
    }

    await client.connect();

    database = client.db(process.env.DB_NAME);

    console.log(`[INFO] MongoDB подключена: ${database.databaseName}`);

    await database.collection('students').createIndex({ group_name: 1 });

    await database.command({
        collMod: 'students',
        validator: {
            $jsonSchema: {
                bsonType: 'object',
                required: ['name', 'group_name', 'score'],
                properties: {
                    name: {
                        bsonType: 'string',
                        minLength: 2
                    },
                    group_name: {
                        bsonType: 'string',
                        pattern: '^[0-9]{3}$'
                    },
                    score: {
                        bsonType: ['int', 'long', 'double', 'decimal'],
                        minimum: 0,
                        maximum: 100
                    }
                }
            }
        },
        validationLevel: 'moderate',
        validationAction: 'error'
    });

    console.log('[INFO] JSON Schema MongoDB настроена');
    console.log('[INFO] Индексы студентов проверены');

    return database;
}

function getDB() {
    if (!database) {
        throw new Error('Сначала необходимо подключиться к MongoDB');
    }

    return database;
}

async function closeDB() {
    database = null;
    await client.close();
}

module.exports = {
    connectDB,
    getDB,
    closeDB,
    client
};
