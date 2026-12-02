const Router = require('@koa/router');
const pool = require('../config/database');

const router = new Router();

function validateStudent(student) {
    return student &&
        typeof student.name === 'string' &&
        student.name.trim().length >= 2 &&
        student.group_name &&
        String(student.group_name).trim() !== '' &&
        Number.isInteger(Number(student.course)) &&
        Number(student.course) >= 1 &&
        Number(student.course) <= 6 &&
        Number.isFinite(Number(student.grade)) &&
        Number(student.grade) >= 0 &&
        Number(student.grade) <= 10;
}

// Массовое добавление студентов
router.post('/api/students/batch', async (ctx) => {
    const students = ctx.request.body.students;

    if (!Array.isArray(students) || students.length === 0 || students.length > 100) {
        ctx.throw(400, 'Передайте массив от 1 до 100 студентов');
    }

    if (!students.every(validateStudent)) {
        ctx.throw(400, 'Данные одного или нескольких студентов некорректны');
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const ids = [];

        for (const student of students) {
            const [result] = await connection.execute(
                `INSERT INTO students (name, group_name, course, grade)
                 VALUES (?, ?, ?, ?)`,
                [
                    student.name.trim(),
                    String(student.group_name).trim(),
                    Number(student.course),
                    Number(student.grade)
                ]
            );

            ids.push(result.insertId);
        }

        await connection.commit();
        global.apiCache.clear();

        ctx.status = 201;
        ctx.body = {
            message: 'Студенты успешно добавлены',
            count: ids.length,
            ids
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

// Получение списка групп
router.get('/api/groups', async (ctx) => {
    const [rows] = await pool.execute(
        `SELECT group_name, COUNT(*) AS students_count
         FROM students
         GROUP BY group_name
         ORDER BY group_name`
    );

    ctx.body = rows;
});

// Статистика кэша
router.get('/api/cache/stats', async (ctx) => {
    ctx.body = {
        cacheSize: global.apiCache.size,
        ttl: 60000,
        entries: Array.from(global.apiCache.entries()).map(([key, value]) => ({
            key,
            expiresAt: new Date(value.expires).toISOString(),
            expired: Date.now() > value.expires
        }))
    };
});


// Метрики работы базы данных
router.get('/api/metrics', async (ctx) => {
    const [rows] = await pool.query('SHOW STATUS LIKE "Threads_connected"');

    ctx.body = {
        database: process.env.DB_NAME,
        queries: pool.metrics.queries,
        errors: pool.metrics.errors,
        averageQueryTime: pool.metrics.queries
            ? Number((pool.metrics.totalTime / pool.metrics.queries).toFixed(2))
            : 0,
        connectedThreads: rows[0] ? Number(rows[0].Value) : 0,
        connectionLimit: 10
    };
});
module.exports = router;
