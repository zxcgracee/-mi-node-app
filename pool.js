require('dotenv').config();

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function main() {
    try {
        const [rows] = await pool.execute(
            'SELECT VERSION() AS version, DATABASE() AS db, USER() AS user'
        );

        console.log('Подключение через пул установлено');
        console.table(rows);
        console.log('Лимит соединений в пуле: 10');
    } catch (error) {
        console.error('Ошибка работы с пулом:', error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
        console.log('Пул соединений закрыт');
    }
}

main();
