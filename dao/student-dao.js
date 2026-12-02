const pool = require('./database');

class StudentDAO {
    async create(student) {
        this.validate(student);

        const [result] = await pool.execute(
            `INSERT INTO students (name, group_name, course, grade)
             VALUES (?, ?, ?, ?)`,
            [student.name, student.group_name, student.course, student.grade]
        );

        return this.findById(result.insertId);
    }

    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT * FROM students WHERE id = ?',
            [id]
        );

        return rows[0] || null;
    }

    async getAll(options = {}) {
        const page = Math.max(1, Number(options.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
        const offset = (page - 1) * limit;

        const sortFields = ['id', 'name', 'course', 'grade', 'created_at'];
        const sortBy = sortFields.includes(options.sortBy)
            ? options.sortBy
            : 'id';

        const sortOrder = String(options.sortOrder).toUpperCase() === 'DESC'
            ? 'DESC'
            : 'ASC';

        let sql = 'SELECT * FROM students';
        const params = [];

        if (options.group_name) {
            sql += ' WHERE group_name = ?';
            params.push(options.group_name);
        }

        sql += ` ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        const [rows] = await pool.execute(sql, params);

        return rows;
    }

    async search(value) {
        const [rows] = await pool.execute(
            `SELECT * FROM students
             WHERE name LIKE ? OR group_name LIKE ?
             ORDER BY name`,
            [`%${value}%`, `%${value}%`]
        );

        return rows;
    }

    async update(id, student) {
        this.validate(student);

        const [result] = await pool.execute(
            `UPDATE students
             SET name = ?, group_name = ?, course = ?, grade = ?
             WHERE id = ?`,
            [
                student.name,
                student.group_name,
                student.course,
                student.grade,
                id
            ]
        );

        return {
            affectedRows: result.affectedRows,
            student: await this.findById(id)
        };
    }

    async delete(id) {
        const [result] = await pool.execute(
            'DELETE FROM students WHERE id = ?',
            [id]
        );

        return result.affectedRows;
    }

    async getStats() {
        const [rows] = await pool.execute(
            `SELECT
                COUNT(*) AS total,
                ROUND(AVG(grade), 2) AS average_grade,
                MIN(grade) AS min_grade,
                MAX(grade) AS max_grade
             FROM students`
        );

        return rows[0];
    }

    validate(student) {
        if (!student || typeof student.name !== 'string' ||
            student.name.trim().length < 2) {
            throw new Error('Имя должно содержать минимум 2 символа');
        }

        if (!student.group_name || String(student.group_name).trim() === '') {
            throw new Error('Укажите группу');
        }

        if (!Number.isInteger(Number(student.course)) ||
            Number(student.course) < 1 || Number(student.course) > 6) {
            throw new Error('Курс должен быть от 1 до 6');
        }

        if (!Number.isFinite(Number(student.grade)) ||
            Number(student.grade) < 0 || Number(student.grade) > 10) {
            throw new Error('Оценка должна быть от 0 до 10');
        }
    }
}

module.exports = StudentDAO;
