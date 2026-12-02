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
        try {
            await connection.execute('SELEC * FROM students');
        } catch (error) {
            console.log('Синтаксическая ошибка:');
            console.log('Код:', error.code);
            console.log('Сообщение:', error.sqlMessage);
        }

        try {
            await connection.execute(`
                INSERT INTO students (id, name, group_name, course, grade)
                VALUES (1, 'Тестовый студент', '401', 3, 8.00)
            `);
        } catch (error) {
            console.log('\nОшибка дублирования записи:');
            console.log('Код:', error.code);
            console.log('Сообщение:', error.sqlMessage);
        }
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error('Ошибка подключения:', error.message);
    process.exitCode = 1;
});
