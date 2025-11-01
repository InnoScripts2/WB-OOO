const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { WBAPI } = require('../src/api/WBAPI');
const { FBSSwitcherService } = require('../src/services/fbs-switcher.service');

class WBAPITestable extends WBAPI {
    constructor(mock) {
        super('test-token');
        this.mock = mock;
    }

    async makeRequest(url, method = 'GET', data = null) {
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

async function runTest06() {
    const tf = new TestFramework();
    const mock = new WBAPIMock();

    tf.test('FBSSwitcherService: initialize загружает склады и строит карты', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);

        await switcher.initialize();

        tf.assertTrue(switcher.getWarehouseId() !== null);
        tf.assertTrue(switcher.getBarcodeMapper().hasArticle('TEST-ART-001'));
    });

    tf.test('FBSSwitcherService: switchToFBS преобразует артикулы в штрихкоды', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);
        await switcher.initialize();

        const articlesData = [
            { article: 'TEST-ART-001', fbsStockValue: 100 }
        ];

        const result = await switcher.switchToFBS(articlesData);

        tf.assertTrue(result.success);
        tf.assertEqual(result.articlesUpdated, 1);
    });

    tf.test('FBSSwitcherService: обрабатывает несуществующие артикулы', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);
        await switcher.initialize();

        const articlesData = [
            { article: 'NON-EXISTENT', fbsStockValue: 100 }
        ];

        const result = await switcher.switchToFBS(articlesData);

        tf.assertFalse(result.success);
        tf.assertTrue(result.errors.length > 0);
    });

    tf.test('FBSSwitcherService: validateArticleData проверяет данные', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);

        const validation1 = switcher.validateArticleData({ article: 'TEST', fbsStockValue: 100 });
        tf.assertTrue(validation1.valid);

        const validation2 = switcher.validateArticleData({ article: 'TEST', fbsStockValue: -10 });
        tf.assertFalse(validation2.valid);

        const validation3 = switcher.validateArticleData({ article: 'TEST' });
        tf.assertFalse(validation3.valid);
    });

    tf.test('FBSSwitcherService: validateArticlesData валидирует массив', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);

        const data = [
            { article: 'TEST-1', fbsStockValue: 100 },
            { article: 'TEST-2', fbsStockValue: -10 },
            { article: 'TEST-3' }
        ];

        const validation = switcher.validateArticlesData(data);

        tf.assertFalse(validation.valid);
        tf.assertEqual(validation.errors.length, 2);
    });

    tf.test('FBSSwitcherService: switchToFBSValidated использует валидацию', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);
        await switcher.initialize();

        const invalidData = [
            { article: 'TEST', fbsStockValue: -100 }
        ];

        const result = await switcher.switchToFBSValidated(invalidData);

        tf.assertFalse(result.success);
        tf.assertTrue(result.hasOwnProperty('validationErrors'));
    });

    tf.test('FBSSwitcherService: switchToFBS обрабатывает пустой массив', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);
        await switcher.initialize();

        const result = await switcher.switchToFBS([]);

        tf.assertTrue(result.success);
        tf.assertEqual(result.articlesUpdated, 0);
    });

    tf.test('FBSSwitcherService: switchToFBS обрабатывает множественные артикулы', async () => {
        const api = new WBAPITestable(mock);
        const switcher = new FBSSwitcherService(api);
        await switcher.initialize();

        const articlesData = [
            { article: 'TEST-ART-001', fbsStockValue: 100 },
            { article: 'TEST-ART-002', fbsStockValue: 50 }
        ];

        const result = await switcher.switchToFBS(articlesData);

        tf.assertTrue(result.success);
        tf.assertEqual(result.articlesUpdated, 2);
    });

    await tf.run();
}

runTest06();
