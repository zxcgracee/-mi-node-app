const metrics = {
    requests: 0,
    errors: 0,
    totalTime: 0
};

module.exports = async (ctx, next) => {
    const start = Date.now();
    metrics.requests++;

    try {
        await next();
    } catch (error) {
        metrics.errors++;
        throw error;
    } finally {
        metrics.totalTime += Date.now() - start;
    }
};

module.exports.metrics = metrics;
