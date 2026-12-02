require('dotenv').config();

const mysql = require('mysql2/promise');

async function main() {
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });

        console.log('Подключение к базе данных установлено');

        const [rows] = await connection.execute(
            'SELECT VERSION() AS version, DATABASE() AS db, USER() AS user'
        );

        console.table(rows);
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            console.error('Ошибка: сервер MySQL не запущен');
        } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('Ошибка: неверный логин или пароль');
        } else {
            console.error('Ошибка подключения:', error.message);
        }

        process.exitCode = 1;
    } finally {
        if (connection) {
            await connection.end();
            console.log('Соединение закрыто');
        }
    }
}

main();
