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
        const [update] = await connection.execute(
            'UPDATE students SET grade = ? WHERE id = ?',
            [9.80, 2]
        );

        console.log('Результат UPDATE:');
        console.log('Затронуто строк:', update.affectedRows);
        console.log('Изменено строк:', update.changedRows);

        const [updated] = await connection.execute(
            'SELECT * FROM students WHERE id = ?',
            [2]
        );
        console.table(updated);

        const [remove] = await connection.execute(
            'DELETE FROM students WHERE id = ?',
            [5]
        );

        console.log('Результат DELETE:');
        console.log('Удалено строк:', remove.affectedRows);

        const [remaining] = await connection.execute(
            'SELECT * FROM students ORDER BY id'
        );
        console.log('Оставшиеся студенты:');
        console.table(remaining);
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
