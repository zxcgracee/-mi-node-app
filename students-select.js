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
        const [all] = await connection.execute(
            'SELECT * FROM students ORDER BY id'
        );
        console.log('Все студенты:');
        console.table(all);

        const [group] = await connection.execute(
            'SELECT * FROM students WHERE group_name = ?',
            ['401']
        );
        console.log('Студенты группы 401:');
        console.table(group);

        const [sorted] = await connection.execute(
            'SELECT name, grade FROM students ORDER BY grade DESC'
        );
        console.log('Сортировка по оценке:');
        console.table(sorted);

        const [page] = await connection.execute(
            'SELECT * FROM students ORDER BY id LIMIT ? OFFSET ?',
            [2, 0]
        );
        console.log('Первая страница (2 записи):');
        console.table(page);
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
