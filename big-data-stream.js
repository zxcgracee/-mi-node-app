require('dotenv').config();

const mysql = require('mysql2');

async function main() {
    const connection = mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const startMemory = process.memoryUsage().heapUsed;
    let count = 0;

    const query = connection.query(
        'SELECT * FROM big_data ORDER BY id'
    );

    query.stream({ highWaterMark: 1000 })
        .on('data', () => {
            count++;
        })
        .on('end', () => {
            const endMemory = process.memoryUsage().heapUsed;
            const usedMemory = ((endMemory - startMemory) / 1024 / 1024).toFixed(2);

            console.log('Потоковое чтение завершено');
            console.log('Обработано записей:', count);
            console.log('Изменение heap-памяти:', usedMemory, 'МБ');

            connection.end();
        })
        .on('error', error => {
            console.error('Ошибка потока:', error.message);
            connection.end();
            process.exitCode = 1;
        });
}

main();
