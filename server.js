const Koa = require('koa');
const Router = require('@koa/router');
const bodyParser = require('koa-bodyparser');
const pool = require('./dao/database');

const app = new Koa();
const router = new Router();

const PORT = process.env.PORT || 3000;
const cache = new Map();
global.apiCache = cache;
const CACHE_TTL = 60000;

const metrics = {
    requests: 0,
    errors: 0,
    startedAt: new Date()
};

// Централизованная обработка ошибок
app.use(async (ctx, next) => {
    try {
        await next();
    } catch (error) {
        metrics.errors++;

        ctx.status = error.status || 500;
        ctx.body = {
            error: error.message || 'Внутренняя ошибка сервера'
        };

        console.error('Ошибка API:', error.message);
    }
});

// Подсчет запросов
app.use(async (ctx, next) => {
    metrics.requests++;
    await next();
});

app.use(bodyParser());

// Работа с кэшем
function getCache(key) {
    const item = cache.get(key);

    if (!item) return null;

    if (Date.now() > item.expires) {
        cache.delete(key);
        return null;
    }

    return item.data;
}

function setCache(key, data) {
    cache.set(key, {
        data,
        expires: Date.now() + CACHE_TTL
    });
}

function clearCache() {
    cache.clear();
}

// Проверка данных студента
function validateStudent(student) {
    if (!student || typeof student.name !== 'string' ||
        student.name.trim().length < 2) {
        const error = new Error('Имя должно содержать минимум 2 символа');
        error.status = 400;
        throw error;
    }

    if (!student.group_name ||
        String(student.group_name).trim() === '') {
        const error = new Error('Укажите группу');
        error.status = 400;
        throw error;
    }

    if (!Number.isInteger(Number(student.course)) ||
        Number(student.course) < 1 || Number(student.course) > 6) {
        const error = new Error('Курс должен быть от 1 до 6');
        error.status = 400;
        throw error;
    }

    if (!Number.isFinite(Number(student.grade)) ||
        Number(student.grade) < 0 || Number(student.grade) > 10) {
        const error = new Error('Оценка должна быть от 0 до 10');
        error.status = 400;
        throw error;
    }
}

// Проверка подключения к базе данных
router.get('/api/health', async (ctx) => {
    await pool.query('SELECT 1');

    ctx.body = {
        status: 'OK',
        database: 'connected',
        time: new Date()
    };
});

// Мониторинг
router.get('/api/monitoring', async (ctx) => {
    ctx.body = {
        requests: metrics.requests,
        errors: metrics.errors,
        uptime: process.uptime(),
        startedAt: metrics.startedAt,
        cacheSize: cache.size
    };
});

// Получение списка студентов
router.get('/api/students', async (ctx) => {
    const page = Math.max(1, Number(ctx.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(ctx.query.limit) || 10));
    const offset = (page - 1) * limit;

    const allowedSort = ['id', 'name', 'course', 'grade', 'created_at'];
    const sortBy = allowedSort.includes(ctx.query.sortBy)
        ? ctx.query.sortBy
        : 'id';

    const sortOrder = String(ctx.query.sortOrder).toUpperCase() === 'DESC'
        ? 'DESC'
        : 'ASC';

    const group = ctx.query.group_name || '';

    const cacheKey = `students:${page}:${limit}:${sortBy}:${sortOrder}:${group}`;
    const cached = getCache(cacheKey);

    if (cached) {
        ctx.body = { ...cached, cached: true };
        return;
    }

    let sql = 'SELECT * FROM students';
    const params = [];

    if (group) {
        sql += ' WHERE group_name = ?';
        params.push(group);
    }

    sql += ` ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await pool.execute(sql, params);

    let countSql = 'SELECT COUNT(*) AS total FROM students';
    const countParams = [];

    if (group) {
        countSql += ' WHERE group_name = ?';
        countParams.push(group);
    }

    const [count] = await pool.execute(countSql, countParams);

    const result = {
        data: rows,
        pagination: {
            page,
            limit,
            total: count[0].total,
            totalPages: Math.ceil(count[0].total / limit)
        },
        cached: false
    };

    setCache(cacheKey, result);
    ctx.body = result;
});

// Поиск студентов
router.get('/api/students/search', async (ctx) => {
    const value = String(ctx.query.q || '');
    const cacheKey = `search:${value}`;

    const cached = getCache(cacheKey);

    if (cached) {
        ctx.body = { data: cached, cached: true };
        return;
    }

    const [rows] = await pool.execute(
        `SELECT * FROM students
         WHERE name LIKE ? OR group_name LIKE ?
         ORDER BY name`,
        [`%${value}%`, `%${value}%`]
    );

    setCache(cacheKey, rows);
    ctx.body = { data: rows, cached: false };
});

// Статистика
router.get('/api/students/stats', async (ctx) => {
    const cached = getCache('stats');

    if (cached) {
        ctx.body = { ...cached, cached: true };
        return;
    }

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total,
                ROUND(AVG(grade), 2) AS average_grade,
                MIN(grade) AS min_grade,
                MAX(grade) AS max_grade
         FROM students`
    );

    const result = rows[0];

    setCache('stats', result);
    ctx.body = { ...result, cached: false };
});

// Получение студента по ID
router.get('/api/students/:id', async (ctx) => {
    const id = Number(ctx.params.id);

    if (!Number.isInteger(id) || id < 1) {
        ctx.throw(400, 'Некорректный ID');
    }

    const [rows] = await pool.execute(
        'SELECT * FROM students WHERE id = ?',
        [id]
    );

    if (!rows.length) {
        ctx.throw(404, 'Студент не найден');
    }

    ctx.body = rows[0];
});

// Добавление студента
router.post('/api/students', async (ctx) => {
    const student = ctx.request.body;
    validateStudent(student);

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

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

        await connection.commit();
        clearCache();

        ctx.status = 201;
        ctx.body = {
            message: 'Студент добавлен',
            id: result.insertId
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

// Изменение студента
router.put('/api/students/:id', async (ctx) => {
    const id = Number(ctx.params.id);

    if (!Number.isInteger(id) || id < 1) {
        ctx.throw(400, 'Некорректный ID');
    }

    const student = ctx.request.body;
    validateStudent(student);

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute(
            `UPDATE students
             SET name = ?, group_name = ?, course = ?, grade = ?
             WHERE id = ?`,
            [
                student.name.trim(),
                String(student.group_name).trim(),
                Number(student.course),
                Number(student.grade),
                id
            ]
        );

        if (!result.affectedRows) {
            ctx.throw(404, 'Студент не найден');
        }

        await connection.commit();
        clearCache();

        ctx.body = {
            message: 'Данные студента обновлены'
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

// Удаление студента
router.delete('/api/students/:id', async (ctx) => {
    const id = Number(ctx.params.id);

    if (!Number.isInteger(id) || id < 1) {
        ctx.throw(400, 'Некорректный ID');
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.execute(
            'DELETE FROM students WHERE id = ?',
            [id]
        );

        if (!result.affectedRows) {
            ctx.throw(404, 'Студент не найден');
        }

        await connection.commit();
        clearCache();

        ctx.body = {
            message: 'Студент удален'
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

app.use(require('./routes/advanced').routes());
app.use(router.routes());
app.use(router.allowedMethods());

const server = app.listen(PORT, () => {
    console.log(`REST API запущен: http://localhost:${PORT}`);
});

async function shutdown() {
    console.log('Завершение работы сервера...');

    server.close(async () => {
        await pool.end();
        console.log('Соединения с БД закрыты');
        process.exit(0);
    });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
