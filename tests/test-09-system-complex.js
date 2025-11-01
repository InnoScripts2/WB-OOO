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

async function runSystemTest() {
    const tf = new TestFramework();
    const logger = new Logger('INFO');

    console.log('\n🚀 ЗАПУСК КОМПЛЕКСНОГО СИСТЕМНОГО ТЕСТА\n');
    console.log('='.repeat(70));

    tf.test('СИСТЕМА: Полный workflow с реалистичным сценарием', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();
        mockSettings.updateThreshold('TEST-ART-001', 25);
        mockSettings.updateThreshold('TEST-ART-002', 10);
        mockSettings.updateThreshold('TEST-ART-003', 5);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);

        console.log('\n📋 ЭТАП 1: Инициализация системы');
        await switcher.initialize();
        settingsService.loadSettings(await mockSettings.getSettings());
        logger.info('✅ Система инициализирована');

        console.log('\n📦 ЭТАП 2: Получение остатков FBO');
        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');
        logger.info('Получено остатков', { count: stocksGrouped.length });

        console.log('\n🔍 ЭТАП 3: Анализ остатков');
        const analysisResults = analyzer.analyzeStocks(stocksGrouped);
        const summary = analyzer.getSummary(analysisResults);
        logger.logAnalysisResults(summary);

        console.log('\n🔄 ЭТАП 4: Переключение на FBS (если требуется)');
        const articlesForSwitch = analyzer.getArticlesForFBSSwitch(analysisResults);

        if (articlesForSwitch.length > 0) {
            console.log(`\n⚡ Требуется переключить ${articlesForSwitch.length} артикулов:`);
            articlesForSwitch.forEach(a => {
                console.log(`   - ${a.article}: текущий остаток ${a.currentStock}, установить FBS ${a.fbsStockValue}`);
            });

            const switchResult = await switcher.switchToFBSValidated(articlesForSwitch);
            logger.logFBSSwitchResult(articlesForSwitch, switchResult.success);

            tf.assertTrue(switchResult.success, 'Переключение должно быть успешным');
        } else {
            console.log('\n✅ Все остатки в норме, переключение не требуется');
        }

        console.log('\n✅ ЭТАП 5: Завершение цикла');
        logger.info('Цикл мониторинга завершён успешно');
    });

    tf.test('СИСТЕМА: Производительность - обработка большого количества артикулов', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        for (let i = 5; i <= 100; i++) {
            mockSettings.addArticle(`TEST-ART-${String(i).padStart(3, '0')}`, 10, 100);
        }

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();

        const startTime = Date.now();
        settingsService.loadSettings(await mockSettings.getSettings());
        const loadTime = Date.now() - startTime;

        logger.info('Загружено настроек', {
            count: settingsService.getArticles().length,
            time: `${loadTime}ms`
        });

        tf.assertTrue(loadTime < 1000, 'Загрузка должна быть быстрой');
        tf.assertTrue(settingsService.getArticles().length >= 100);
    });

    tf.test('СИСТЕМА: Устойчивость - обработка смешанных данных', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.reset();
        mockSettings.addArticle('VALID-1', 10, 100);
        mockSettings.addArticle('VALID-2', 5, 50);
        mockSettings.addArticle('NON-EXISTENT-IN-WB', 10, 100);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);

        settingsService.loadSettings(await mockSettings.getSettings());
        const stocksGrouped = await api.getStocksFBOGrouped('2019-06-20');
        const analysisResults = analyzer.analyzeStocks(stocksGrouped);

        tf.assertTrue(analysisResults.notFound.length > 0, 'Должны быть ненайденные артикулы');
        logger.warn('Артикулы не найдены в WB', { count: analysisResults.notFound.length });
    });

    await tf.run();

    console.log('\n' + '='.repeat(70));
    console.log('🏁 КОМПЛЕКСНЫЙ СИСТЕМНЫЙ ТЕСТ ЗАВЕРШЁН');
    console.log('='.repeat(70) + '\n');
}

runSystemTest();
