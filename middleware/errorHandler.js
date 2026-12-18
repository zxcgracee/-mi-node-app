module.exports = async (ctx, next) => {
    try {
        await next();
    } catch (error) {
        ctx.status = error.status || (error.message.includes('E11000') ? 409 : 400);

        ctx.body = {
            error: error.message,
            status: ctx.status
        };

        ctx.app.emit('error', error, ctx);
    }
};
