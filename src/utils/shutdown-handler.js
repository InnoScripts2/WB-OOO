class ShutdownHandler {
    constructor() {
        this.handlers = [];
        this.isShuttingDown = false;
    }

    register(name, handler) {
        this.handlers.push({ name, handler });
    }

    async execute() {
        if (this.isShuttingDown) {
            return;
        }

        this.isShuttingDown = true;
        console.log('\n🛑 Получен сигнал остановки. Graceful shutdown...\n');

        for (const { name, handler } of this.handlers) {
            try {
                console.log(`⏳ Останавливаем: ${name}...`);
                await handler();
                console.log(`✅ ${name} остановлен`);
            } catch (error) {
                console.error(`❌ Ошибка при остановке ${name}:`, error.message);
            }
        }

        console.log('\n✅ Graceful shutdown завершён\n');
        process.exit(0);
    }

    setup() {
        process.on('SIGTERM', () => this.execute());
        process.on('SIGINT', () => this.execute());
        process.on('uncaughtException', (error) => {
            console.error('💥 Uncaught Exception:', error);
            this.execute();
        });
        process.on('unhandledRejection', (reason) => {
            console.error('💥 Unhandled Rejection:', reason);
            this.execute();
        });
    }
}

module.exports = { ShutdownHandler };
