const { ConfigService } = require('./services/config.service');
const { GoogleSheetsMock } = require('../tests/mocks/google-sheets-mock');
const { WBAPI } = require('./api/WBAPI');
const { SettingsService } = require('./services/settings.service');
const { StocksAnalyzerService } = require('./services/stocks-analyzer.service');
const { FBSSwitcherService } = require('./services/fbs-switcher.service');
const { StocksMonitorService } = require('./services/stocks-monitor.service');
const { HealthCheckService } = require('./services/health-check.service');
const { Server } = require('./server');
const { ShutdownHandler } = require('./utils/shutdown-handler');
const { Logger } = require('./utils/logger');

async function main() {
    const logger = new Logger('INFO');

    try {
        logger.info('🚀 Запуск WB Stocks FBO/FBS Automation...\n');

        logger.info('1️⃣  Загрузка конфигурации...');
        const config = new ConfigService();
        logger.info('✅ Конфигурация загружена');

        logger.info('2️⃣  Инициализация WB API...');
        const wbApi = new WBAPI(config.get('wb.token'), {
            baseURL: config.get('wb.apiBaseURL'),
            marketplaceURL: config.get('wb.marketplaceURL'),
            timeout: config.get('wb.timeout'),
            retryAttempts: config.get('wb.retryAttempts'),
            retryDelay: config.get('wb.retryDelay')
        });
        logger.info('✅ WB API инициализирован');

        logger.info('3️⃣  Инициализация Google Sheets...');
        const googleSheets = new GoogleSheetsMock();
        await googleSheets.initialize(config.get('googleSheets.spreadsheetId'));
        logger.info('✅ Google Sheets инициализирован');

        logger.info('4️⃣  Загрузка настроек из Google Sheets...');
        const settingsService = new SettingsService();
        const sheetsData = await googleSheets.getSettings(config.get('googleSheets.range'));
        settingsService.loadSettings(sheetsData);
        logger.info(`✅ Загружено настроек: ${settingsService.getArticles().length} артикулов`);

        logger.info('5️⃣  Инициализация сервисов...');
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(wbApi);
        await switcher.initialize();
        logger.info('✅ Сервисы инициализированы');

        logger.info('6️⃣  Инициализация монитора...');
        const monitor = new StocksMonitorService(wbApi, settingsService, analyzer, switcher, {
            monitoringInterval: config.get('monitoring.interval'),
            autoSwitch: config.get('monitoring.autoSwitch'),
            dryRun: config.get('monitoring.dryRun'),
            logLevel: config.get('logging.level')
        });
        await monitor.initialize();
        logger.info('✅ Монитор инициализирован');

        logger.info('7️⃣  Инициализация Health Check...');
        const healthCheck = new HealthCheckService(monitor, wbApi, googleSheets);
        logger.info('✅ Health Check инициализирован');

        logger.info('8️⃣  Запуск HTTP сервера...');
        const server = new Server(config, healthCheck, monitor);
        await server.start();
        logger.info('✅ HTTP сервер запущен');

        logger.info('9️⃣  Запуск автоматического мониторинга...');
        monitor.start();
        logger.info('✅ Автоматический мониторинг запущен');

        const shutdownHandler = new ShutdownHandler();
        shutdownHandler.register('HTTP Server', async () => {
            await server.stop();
        });
        shutdownHandler.register('Stocks Monitor', () => {
            monitor.stop();
        });
        shutdownHandler.setup();

        logger.info('\n✅ Система запущена и работает!\n');
        logger.info(`📊 Статистика доступна на http://localhost:${config.get('server.port')}/stats`);
        logger.info(`❤️  Health check: http://localhost:${config.get('server.port')}/health`);
        logger.info(`📝 Интервал мониторинга: ${config.get('monitoring.interval') / 1000}s`);
        logger.info(`🔄 Auto-switch: ${config.get('monitoring.autoSwitch') ? 'enabled' : 'disabled'}`);
        logger.info(`🔸 Dry-run: ${config.get('monitoring.dryRun') ? 'enabled' : 'disabled'}\n`);

    } catch (error) {
        logger.error('💥 Ошибка запуска приложения', { error: error.message });
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { main };
