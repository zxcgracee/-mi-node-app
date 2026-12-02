const fs = require('fs');
const path = require('path');
const pool = require('./config/database');

async function migrate() {
    const connection = await pool.getConnection();

    try {
        await connection.execute(`
            CREATE TABLE IF NOT EXISTS migrations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        const folder = path.join(__dirname, 'migrations');

        const files = fs.readdirSync(folder)
            .filter(file => file.endsWith('.sql') && !file.endsWith('.down.sql'))
            .sort();

        for (const file of files) {
            const [existing] = await connection.execute(
                'SELECT id FROM migrations WHERE name = ?',
                [file]
            );

            if (existing.length) {
                console.log('Уже применена:', file);
                continue;
            }

            let sql = fs.readFileSync(path.join(folder, file), 'utf8');
            sql = sql.replace(/^\uFEFF/, '');

            await connection.beginTransaction();

            try {
                await connection.query(sql);

                await connection.execute(
                    'INSERT INTO migrations (name) VALUES (?)',
                    [file]
                );

                await connection.commit();
                console.log('Применена миграция:', file);
            } catch (error) {
                await connection.rollback();
                throw error;
            }
        }

        console.log('Миграции завершены');
    } finally {
        connection.release();
        await pool.end();
    }
}

async function rollback() {
    const connection = await pool.getConnection();

    try {
        const [rows] = await connection.execute(
            'SELECT * FROM migrations ORDER BY id DESC LIMIT 1'
        );

        if (!rows.length) {
            console.log('Нет миграций для отката');
            return;
        }

        const migration = rows[0].name;

        if (migration === '001_create_students.sql') {
            throw new Error(
                'Откат создания students запрещён: таблица содержит существующие данные'
            );
        }

        const downFile = migration.replace('.sql', '.down.sql');
        const downPath = path.join(__dirname, 'migrations', downFile);

        if (!fs.existsSync(downPath)) {
            throw new Error('Не найден файл отката: ' + downFile);
        }

        let sql = fs.readFileSync(downPath, 'utf8');
        sql = sql.replace(/^\uFEFF/, '');

        await connection.beginTransaction();

        try {
            await connection.query(sql);

            await connection.execute(
                'DELETE FROM migrations WHERE id = ?',
                [migration.id]
            );

            await connection.commit();
            console.log('Откат выполнен:', migration);
        } catch (error) {
            await connection.rollback();
            throw error;
        }
    } finally {
        connection.release();
        await pool.end();
    }
}

const action = process.argv[2];

if (action === 'rollback') {
    rollback().catch(error => {
        console.error('Ошибка отката:', error.message);
        process.exitCode = 1;
    });
} else {
    migrate().catch(error => {
        console.error('Ошибка миграции:', error.message);
        process.exitCode = 1;
    });
}
