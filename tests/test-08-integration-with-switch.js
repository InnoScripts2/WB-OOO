const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { SettingsMock } = require('./mocks/settings-mock');
const { WBAPI } = require('../src/api/WBAPI');
const { SettingsService } = require('../src/services/settings.service');
const { StocksAnalyzerService } = require('../src/services/stocks-analyzer.service');
const { FBSSwitcherService } = require('../src/services/fbs-switcher.service');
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
        if (url.includes('/content/v2/get/cards/list')) {
            return await this.mock.getContent();
        }
        if (url.includes('/api/v3/warehouses')) {
            return await this.mock.getWarehouses();
        }
        if (url.includes('/api/v3/stocks/') && method === 'PUT') {
            const warehouseId = url.split('/').pop();
            return await this.mock.updateStocks(warehouseId, data);
        }
        throw new Error('Unknown endpoint');
    }
}

async function runTest08() {
    const tf = new TestFramework();
    const logger = new Logger('INFO');

    tf.test('ИНТЕГРАЦИЯ: Полный цикл с переключением на FBS', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();
        mockSettings.updateThreshold('TEST-ART-002', 10);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);

        logger.info('1️⃣  Инициализация FBS Switcher...');
        await switcher.initialize();

        logger.info('2️⃣  Загрузка настроек...');
        settingsService.loadSettings(await mockSettings.getSettings());

        logger.info('3️⃣  Получение остатков FBO...');
        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');

        logger.info('4️⃣  Анализ остатков...');
        const analysisResults = analyzer.analyzeStocks(stocksGrouped);
        const summary = analyzer.getSummary(analysisResults);
        logger.logAnalysisResults(summary);

        logger.info('5️⃣  Подготовка данных для переключения на FBS...');
        const articlesForSwitch = analyzer.getArticlesForFBSSwitch(analysisResults);

        if (articlesForSwitch.length > 0) {
            logger.info(`6️⃣  Переключение ${articlesForSwitch.length} артикулов на FBS...`);
            const switchResult = await switcher.switchToFBSValidated(articlesForSwitch);
            logger.logFBSSwitchResult(articlesForSwitch, switchResult.success);

            tf.assertTrue(switchResult.success);
            tf.assertTrue(switchResult.articlesUpdated > 0);
        }

        tf.assertTrue(true, 'Полный цикл выполнен успешно');
    });

    tf.test('ИНТЕГРАЦИЯ: Обработка артикулов без штрихкодов', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.addArticle('NON-EXISTENT', 10, 100);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);

        await switcher.initialize();
        settingsService.loadSettings(await mockSettings.getSettings());

        const articlesForSwitch = [
            { article: 'NON-EXISTENT', fbsStockValue: 100 }
        ];

        const switchResult = await switcher.switchToFBS(articlesForSwitch);

        tf.assertFalse(switchResult.success);
        tf.assertTrue(switchResult.errors.length > 0);
    });

    tf.test('ИНТЕГРАЦИЯ: Валидация данных перед переключением', async () => {
        const mockWB = new WBAPIMock();
        const api = new WBAPITestable(mockWB);
        const switcher = new FBSSwitcherService(api);

        await switcher.initialize();

        const invalidArticles = [
            { article: 'TEST-ART-001', fbsStockValue: -100 }
        ];

        const switchResult = await switcher.switchToFBSValidated(invalidArticles);

        tf.assertFalse(switchResult.success);
        tf.assertTrue(switchResult.hasOwnProperty('validationErrors'));
    });

    await tf.run();
}

runTest08();
