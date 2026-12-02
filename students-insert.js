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
        const students = [
            ['Рогацевич Вячеслав', '401', 3, 9.50],
            ['Александров Максим', '401', 3, 8.70],
            ['Смирнова Анна', '402', 2, 9.20],
            ['Иванов Дмитрий', '402', 2, 7.80],
            ['Петрова Мария', '401', 3, 8.90]
        ];

        const [result] = await connection.query(
            'INSERT INTO students (name, group_name, course, grade) VALUES ?',
            [students]
        );

        console.log('Добавлено студентов:', result.affectedRows);

        const [rows] = await connection.execute(
            'SELECT * FROM students ORDER BY id'
        );

        console.table(rows);
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
