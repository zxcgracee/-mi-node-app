const studentService = require('../services/studentService');
const cache = require('../services/cache');

class StudentController {
    async getAll(ctx) {
        const key = `students:all:${JSON.stringify(ctx.query)}`;
        const cached = cache.get(key);

        if (cached) {
            ctx.body = cached;
            return;
        }

        const result = await studentService.getAll(ctx.query);
        cache.set(key, result);
        ctx.body = result;
    }

    async getById(ctx) {
        const key = `students:id:${ctx.params.id}`;
        const cached = cache.get(key);

        if (cached) {
            ctx.body = cached;
            return;
        }

        const result = await studentService.getById(ctx.params.id);
        cache.set(key, result);
        ctx.body = result;
    }

    async create(ctx) {
        ctx.status = 201;
        ctx.body = await studentService.create(ctx.request.body);
        cache.clear();
    }

    async update(ctx) {
        ctx.body = await studentService.update(ctx.params.id, ctx.request.body);
        cache.clear();
    }

    async delete(ctx) {
        ctx.body = await studentService.delete(ctx.params.id);
        cache.clear();
    }

    async search(ctx) {
        const key = `students:search:${ctx.query.q || ''}`;
        const cached = cache.get(key);

        if (cached) {
            ctx.body = cached;
            return;
        }

        const result = await studentService.search(ctx.query.q);
        cache.set(key, result);
        ctx.body = result;
    }

    async getStats(ctx) {
        const key = 'students:stats';
        const cached = cache.get(key);

        if (cached) {
            ctx.body = cached;
            return;
        }

        const result = await studentService.getStats();
        cache.set(key, result);
        ctx.body = result;
    }

    async batchCreate(ctx) {
        ctx.status = 201;
        ctx.body = await studentService.batchCreate(ctx.request.body);
        cache.clear();
    }
}

module.exports = new StudentController();
