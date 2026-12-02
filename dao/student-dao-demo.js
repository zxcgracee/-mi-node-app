const StudentDAO = require('./student-dao');
const pool = require('./database');

async function main() {
    const dao = new StudentDAO();
    let testId = null;

    try {
        console.log('1. ДОБАВЛЕНИЕ СТУДЕНТА');

        const created = await dao.create({
            name: 'Тест DAO',
            group_name: '401',
            course: 3,
            grade: 8.50
        });

        testId = created.id;
        console.table([created]);

        console.log('2. ПОИСК ПО ID');
        console.table([await dao.findById(testId)]);

        console.log('3. ФИЛЬТРАЦИЯ ПО ГРУППЕ');
        console.table(await dao.getAll({
            group_name: '401',
            page: 1,
            limit: 5,
            sortBy: 'grade',
            sortOrder: 'DESC'
        }));

        console.log('4. ПОИСК ПО ИМЕНИ');
        console.table(await dao.search('Тест DAO'));

        console.log('5. ОБНОВЛЕНИЕ СТУДЕНТА');
        const updated = await dao.update(testId, {
            name: 'Тест DAO обновлен',
            group_name: '401',
            course: 3,
            grade: 9.50
        });
        console.log(updated);

        console.log('6. СТАТИСТИКА');
        console.table([await dao.getStats()]);

    } catch (error) {
        console.error('Ошибка:', error.message);
        process.exitCode = 1;
    } finally {
        if (testId !== null) {
            console.log('7. УДАЛЕНИЕ ТЕСТОВОЙ ЗАПИСИ');
            console.log('Удалено:', await dao.delete(testId));
        }

        await pool.end();
        console.log('Работа StudentDAO завершена');
    }
}

main();
