const studentDAO = require('../dao/StudentDAO');

class StudentService {
    async getAll(options) {
        return studentDAO.findAll(options);
    }

    async getById(id) {
        const student = await studentDAO.findById(id);
        if (!student) {
            const error = new Error('Студент не найден');
            error.status = 404;
            throw error;
        }
        return student;
    }

    async create(data) {
        return studentDAO.create(data);
    }

    async update(id, data) {
        const student = await studentDAO.update(id, data);
        if (!student) {
            const error = new Error('Студент не найден');
            error.status = 404;
            throw error;
        }
        return student;
    }

    async delete(id) {
        const deleted = await studentDAO.delete(id);
        if (!deleted) {
            const error = new Error('Студент не найден');
            error.status = 404;
            throw error;
        }
        return { message: 'Студент удалён' };
    }

    async search(query) {
        return studentDAO.search(query);
    }

    async getStats() {
        return studentDAO.getStats();
    }

    async batchCreate(data) {
        return studentDAO.batchCreate(data);
    }
}

module.exports = new StudentService();
