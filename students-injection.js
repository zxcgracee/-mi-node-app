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
        const input = "' OR '1'='1";

        const [rows] = await connection.execute(
            'SELECT * FROM students WHERE name = ?',
            [input]
        );

        console.log('Проверяемая строка:', input);
        console.log('Найдено записей:', rows.length);
        console.table(rows);
        console.log('Параметр обработан как обычный текст');
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
