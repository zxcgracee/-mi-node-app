const { getDB } = require('../config/database');

function startStudentStream(wss) {
    const collection = getDB().collection('students');
    const changeStream = collection.watch([], {
        fullDocument: 'updateLookup'
    });

    changeStream.on('change', change => {
        const message = JSON.stringify({
            type: 'student-change',
            operation: change.operationType,
            document: change.fullDocument || null,
            documentId: change.documentKey?._id || null,
            timestamp: new Date().toISOString()
        });

        for (const client of wss.clients) {
            if (client.readyState === 1) {
                client.send(message);
            }
        }

        console.log(`[STREAM] Изменение студентов: ${change.operationType}`);
    });

    changeStream.on('error', error => {
        console.error('[STREAM ERROR]', error.message);
    });

    console.log('[INFO] Change Stream запущен');

    return changeStream;
}

module.exports = { startStudentStream };
