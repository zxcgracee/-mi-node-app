require('dotenv').config();

const mysql = require('mysql2/promise');

async function main() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        await connection.beginTransaction();

        await connection.execute(
            'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
            ['Тест COMMIT', '401', 3, 9.00]
        );

        await connection.commit();
        console.log('COMMIT выполнен');

        const [rows] = await connection.execute(
            'SELECT * FROM students WHERE name = ?',
            ['Тест COMMIT']
        );

        console.log('Записей после COMMIT:', rows.length);
        console.table(rows);

        await connection.execute(
            'DELETE FROM students WHERE name = ?',
            ['Тест COMMIT']
        );

        console.log('Тестовая запись удалена');
    } catch (error) {
        await connection.rollback();
        console.error('Ошибка транзакции:', error.message);
        process.exitCode = 1;
    } finally {
        await connection.end();
        console.log('Соединение закрыто');
    }
}

main();
