require('dotenv').config();

const mysql = require('mysql2/promise');

async function main() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT),
            user: process.env.DB_USER,
            password: 'WrongPassword123',
            database: process.env.DB_NAME
        });

        await connection.end();
    } catch (error) {
        console.log('Код ошибки:', error.code);

        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('Обнаружена ошибка доступа: неверный пароль');
        } else {
            console.log('Другая ошибка:', error.message);
        }
    }
}

main();
