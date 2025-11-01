const { TestFramework } = require('./test-framework');
const { SettingsService } = require('../src/services/settings.service');
const { StocksAnalyzerService } = require('../src/services/stocks-analyzer.service');
const { SettingsMock } = require('./mocks/settings-mock');
const { Logger } = require('../src/utils/logger');

async function runTest05() {
    const tf = new TestFramework();

    tf.test('StocksAnalyzerService: analyzeStocks классифицирует остатки', async () => {
        const mockSettings = new SettingsMock();
        const settingsService = new SettingsService();
        settingsService.loadSettings(await mockSettings.getSettings());

        const analyzer = new StocksAnalyzerService(settingsService);

        const stocksData = [
            { article: 'TEST-ART-001', nmId: 11111111, totalStock: 23, warehouses: [] },
            { article: 'TEST-ART-002', nmId: 22222222, totalStock: 3, warehouses: [] },
            { article: 'TEST-ART-003', nmId: 33333333, totalStock: 0, warehouses: [] }
        ];

        const results = analyzer.analyzeStocks(stocksData);

        tf.assertTrue(results.aboveThreshold.length > 0, 'Должны быть артикулы выше порога');
        tf.assertTrue(results.needFBS.length > 0, 'Должны быть артикулы требующие FBS');
        tf.assertTrue(results.critical.length > 0, 'Должны быть критичные артикулы');
    });

    tf.test('StocksAnalyzerService: определяет критичные остатки (=0)', async () => {
        const mockSettings = new SettingsMock();
        const settingsService = new SettingsService();
        settingsService.loadSettings(await mockSettings.getSettings());

        const analyzer = new StocksAnalyzerService(settingsService);

        const stocksData = [
            { article: 'TEST-ART-003', nmId: 33333333, totalStock: 0, warehouses: [] }
        ];

        const results = analyzer.analyzeStocks(stocksData);

        tf.assertEqual(results.critical.length, 1);
        tf.assertEqual(results.critical[0].priority, 'CRITICAL');
    });

    tf.test('StocksAnalyzerService: определяет остатки ниже порога', async () => {
        const mockSettings = new SettingsMock();
        const settingsService = new SettingsService();
        settingsService.loadSettings(await mockSettings.getSettings());

        const analyzer = new StocksAnalyzerService(settingsService);

        const stocksData = [
            { article: 'TEST-ART-002', nmId: 22222222, totalStock: 3, warehouses: [] }
        ];

        const results = analyzer.analyzeStocks(stocksData);

        tf.assertTrue(results.needFBS.length > 0);
        tf.assertEqual(results.needFBS[0].priority, 'HIGH');
    });

    tf.test('StocksAnalyzerService: getArticlesForFBSSwitch возвращает список', async () => {
        const mockSettings = new SettingsMock();
        const settingsService = new SettingsService();
        settingsService.loadSettings(await mockSettings.getSettings());

        const analyzer = new StocksAnalyzerService(settingsService);

        const stocksData = [
            { article: 'TEST-ART-002', nmId: 22222222, totalStock: 3, warehouses: [] },
            { article: 'TEST-ART-003', nmId: 33333333, totalStock: 0, warehouses: [] }
        ];

        const results = analyzer.analyzeStocks(stocksData);
        const forSwitch = analyzer.getArticlesForFBSSwitch(results);

        tf.assertEqual(forSwitch.length, 2);
        tf.assertTrue(forSwitch[0].hasOwnProperty('article'));
        tf.assertTrue(forSwitch[0].hasOwnProperty('fbsStockValue'));
    });

    tf.test('StocksAnalyzerService: getSummary возвращает статистику', async () => {
        const mockSettings = new SettingsMock();
        const settingsService = new SettingsService();
        settingsService.loadSettings(await mockSettings.getSettings());

        const analyzer = new StocksAnalyzerService(settingsService);

        const stocksData = [
            { article: 'TEST-ART-001', nmId: 11111111, totalStock: 23, warehouses: [] },
            { article: 'TEST-ART-002', nmId: 22222222, totalStock: 3, warehouses: [] }
        ];

        const results = analyzer.analyzeStocks(stocksData);
        const summary = analyzer.getSummary(results);

        tf.assertTrue(summary.hasOwnProperty('total'));
        tf.assertTrue(summary.hasOwnProperty('needFBS'));
        tf.assertTrue(summary.hasOwnProperty('timestamp'));
    });

    tf.test('Logger: форматирует сообщения с временной меткой', () => {
        const logger = new Logger();
        const message = logger.formatMessage('INFO', 'Test message', { test: true });

        tf.assertTrue(message.includes('[INFO]'));
        tf.assertTrue(message.includes('Test message'));
        tf.assertTrue(message.includes('"test": true'));
    });

    tf.test('Logger: фильтрует сообщения по уровню', () => {
        const logger = new Logger('WARN');

        tf.assertFalse(logger.shouldLog('DEBUG'));
        tf.assertFalse(logger.shouldLog('INFO'));
        tf.assertTrue(logger.shouldLog('WARN'));
        tf.assertTrue(logger.shouldLog('ERROR'));
    });

    await tf.run();
}

runTest05();
