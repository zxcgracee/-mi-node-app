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
        if (global.gc) {
            global.gc();
        }

        const before = process.memoryUsage().heapUsed;

        const [rows] = await connection.execute(
            'SELECT * FROM big_data ORDER BY id'
        );

        const after = process.memoryUsage().heapUsed;
        const memory = ((after - before) / 1024 / 1024).toFixed(2);

        console.log('Обычная загрузка завершена');
        console.log('Получено записей:', rows.length);
        console.log('Изменение heap-памяти:', memory, 'МБ');
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
