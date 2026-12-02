require('dotenv').config();

const mysql = require('mysql2/promise');

async function main() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: 3307,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            connectTimeout: 3000
        });

        await connection.end();
    } catch (error) {
        console.log('Код ошибки:', error.code);

        if (error.code === 'ECONNREFUSED') {
            console.log('Сервер базы данных недоступен');
        } else {
            console.log('Другая ошибка:', error.message);
        }
    }
}

main();
