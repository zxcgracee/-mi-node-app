require('dotenv').config();
const { MongoClient, ReadPreference } = require('mongodb');

async function main() {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();

        const db = client.db(process.env.DB_NAME);
        const students = db.collection('students');

        console.log('\n=== CHANGE STREAMS ===');

        const stream = students.watch();
        const marker = 'CHANGE_STREAM_TEST_' + Date.now();

        console.log('[WATCH] Отслеживание коллекции students запущено');

        const insertEvent = stream.next();
        await students.insertOne({
            name: marker,
            group_name: '401',
            score: 80
        });
        console.log('[CHANGE]', (await insertEvent).operationType);

        const updateEvent = stream.next();
        await students.updateOne(
            { name: marker },
            { $set: { score: 95 } }
        );
        console.log('[CHANGE]', (await updateEvent).operationType);

        const deleteEvent = stream.next();
        await students.deleteOne({ name: marker });
        console.log('[CHANGE]', (await deleteEvent).operationType);

        await stream.close();
        console.log('[WATCH] Поток закрыт');

        console.log('\n=== READ PREFERENCE ===');

        const preferences = [
            'primary',
            'primaryPreferred',
            'secondaryPreferred',
            'nearest'
        ];

        for (const preference of preferences) {
            const collection = db.collection('students', {
                readPreference: new ReadPreference(preference)
            });

            try {
                await collection.findOne({});
                console.log(preference + ': успешно');
            } catch (error) {
                console.log(preference + ': ошибка - ' + error.message);
            }
        }

        try {
            const secondary = db.collection('students', {
                readPreference: ReadPreference.SECONDARY
            });
            await secondary.findOne({});
            console.log('secondary: успешно');
        } catch (error) {
            console.log('secondary: нет доступных вторичных узлов');
        }

    } catch (error) {
        console.error('Ошибка:', error);
    } finally {
        await client.close();
    }
}

main();
