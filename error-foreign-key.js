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
            CREATE TABLE IF NOT EXISTS test_departments (
                id INT PRIMARY KEY
            ) ENGINE=InnoDB
        `);

        await connection.execute(`
            CREATE TABLE IF NOT EXISTS test_employees (
                id INT PRIMARY KEY AUTO_INCREMENT,
                department_id INT,
                FOREIGN KEY (department_id)
                    REFERENCES test_departments(id)
            ) ENGINE=InnoDB
        `);

        try {
            await connection.execute(
                'INSERT INTO test_employees (department_id) VALUES (?)',
                [999]
            );
        } catch (error) {
            console.log('Ошибка внешнего ключа:');
            console.log('Код:', error.code);
            console.log('Сообщение:', error.sqlMessage);
        }
    } finally {
        await connection.execute('DROP TABLE IF EXISTS test_employees');
        await connection.execute('DROP TABLE IF EXISTS test_departments');
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка:', error.message);
    process.exitCode = 1;
});
