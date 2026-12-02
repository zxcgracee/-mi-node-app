require('dotenv').config();

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function main() {
    try {
        await pool.execute('SELEC * FROM students');
    } catch (error) {
        console.log('Ошибка при работе через пул:');
        console.log('Код:', error.code);
        console.log('Сообщение:', error.sqlMessage);
    } finally {
        await pool.end();
        console.log('Пул соединений закрыт');
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
