const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { SettingsMock } = require('./mocks/settings-mock');
const { WBAPI } = require('../src/api/WBAPI');
const { SettingsService } = require('../src/services/settings.service');
const { StocksAnalyzerService } = require('../src/services/stocks-analyzer.service');
const { Logger } = require('../src/utils/logger');

class WBAPITestable extends WBAPI {
    constructor(mock) {
        super('test-token');
        this.mock = mock;
    }

    async makeRequest(url, method = 'GET', data = null) {
        if (url.includes('/api/v1/supplier/stocks')) {
            const params = new URLSearchParams(url.split('?')[1]);
            const dateFrom = params.get('dateFrom');
            return await this.mock.getStocks({ dateFrom });
        }
        throw new Error('Unknown endpoint');
    }
}

async function runTest07() {
    const tf = new TestFramework();
    const logger = new Logger('INFO');

    tf.test('ИНТЕГРАЦИЯ: Полный цикл - загрузка настроек, получение остатков, анализ', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();
        mockSettings.updateThreshold('TEST-ART-001', 30);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);

        const settingsData = await mockSettings.getSettings();
        settingsService.loadSettings(settingsData);

        logger.info('Настройки загружены', { articles: settingsService.getArticles().length });

        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');

        logger.info('Остатки получены', { stocks: stocksGrouped.length });

        const analysisResults = analyzer.analyzeStocks(stocksGrouped);
        const summary = analyzer.getSummary(analysisResults);

        logger.logAnalysisResults(summary);

        tf.assertTrue(analysisResults.needFBS.length > 0, 'Должны быть артикулы для FBS');
        tf.assertTrue(summary.total > 0);
    });

    tf.test('ИНТЕГРАЦИЯ: Сценарий - все остатки в норме', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();
        mockSettings.updateThreshold('TEST-ART-001', 5);
        mockSettings.updateThreshold('TEST-ART-002', 2);
        mockSettings.updateThreshold('TEST-ART-003', 0);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);

        settingsService.loadSettings(await mockSettings.getSettings());
        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');
        const analysisResults = analyzer.analyzeStocks(stocksGrouped);

        tf.assertTrue(analysisResults.aboveThreshold.length > 0);
    });

    tf.test('ИНТЕГРАЦИЯ: Сценарий - критичные остатки (0)', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);

        settingsService.loadSettings(await mockSettings.getSettings());
        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');
        const analysisResults = analyzer.analyzeStocks(stocksGrouped);

        tf.assertTrue(analysisResults.critical.length > 0);
        tf.assertTrue(analysisResults.critical.some(c => c.currentStock === 0));
    });

    await tf.run();
}

runTest07();
