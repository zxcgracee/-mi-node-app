require('dotenv').config();
const { MongoClient } = require('mongodb');

let client, db;
const metrics = { requests: 0, errors: 0 };

async function connectDb() {
  if (db) return db;
  client = new MongoClient(process.env.MONGO_URI);
  await client.connect();
  db = client.db(process.env.DB_NAME || 'bbmo_01_23');
  const col = db.collection('users');
  await col.createIndex({ email: 1 }, { unique: true });
  await col.createIndex({ group_name: 1 });
  await col.createIndex({ name: 'text', email: 'text' });
  console.log('[INFO] MongoDB подключена');
  return db;
}

module.exports = { connectDb, getDb: () => db, metrics };
