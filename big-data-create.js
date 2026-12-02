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
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS big_data (
                id INT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                group_name VARCHAR(20) NOT NULL,
                grade DECIMAL(4,2) NOT NULL
            ) ENGINE=InnoDB
        `);

        console.log('Таблица big_data создана');

        const [countRows] = await connection.execute(
            'SELECT COUNT(*) AS total FROM big_data'
        );

        const count = Number(countRows[0].total);

        if (count < 100000) {
            await connection.execute('DELETE FROM big_data');

            const batchSize = 1000;

            for (let start = 1; start <= 100000; start += batchSize) {
                const values = [];

                for (let id = start; id < start + batchSize; id++) {
                    values.push([
                        id,
                        `Студент ${id}`,
                        id % 2 === 0 ? '401' : '402',
                        (6 + (id % 40) / 10).toFixed(2)
                    ]);
                }

                await connection.query(
                    'INSERT INTO big_data (id, name, group_name, grade) VALUES ?',
                    [values]
                );
            }
        }

        const [result] = await connection.execute(
            'SELECT COUNT(*) AS total FROM big_data'
        );

        console.log('Всего записей:', result[0].total);
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
