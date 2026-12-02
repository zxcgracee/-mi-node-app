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
        console.log('Транзакция начата');

        await connection.execute(
            'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
            ['Тестовый студент', '401', 3, 8.50]
        );

        console.log('Тестовая запись добавлена внутри транзакции');

        await connection.rollback();
        console.log('Выполнен ROLLBACK — изменения отменены');

        const [rows] = await connection.execute(
            'SELECT * FROM students WHERE name = ?',
            ['Тестовый студент']
        );

        console.log('Найдено тестовых записей после ROLLBACK:', rows.length);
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
