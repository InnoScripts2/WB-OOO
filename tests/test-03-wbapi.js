const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { WBAPI } = require('../src/api/WBAPI');

class WBAPITestable extends WBAPI {
    constructor(mock) {
        super('test-token');
        this.mock = mock;
    }

    async makeRequest(url, method = 'GET', data = null, retryCount = 0) {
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

async function runTest03() {
    const tf = new TestFramework();
    const mock = new WBAPIMock();
    const api = new WBAPITestable(mock);

    tf.test('WBAPI: getStocksFBO возвращает все данные с dateFrom=2019-06-20', async () => {
        const stocks = await api.getStocksFBO('2019-06-20');
        tf.assertEqual(stocks.length, 4);
    });

    tf.test('WBAPI: getStocksFBO возвращает меньше данных с другим dateFrom', async () => {
        const stocks = await api.getStocksFBO('2025-01-01');
        tf.assertTrue(stocks.length < 4);
    });

    tf.test('WBAPI: getStocksFBOGrouped группирует остатки', async () => {
        const grouped = await api.getStocksFBOGrouped();
        tf.assertEqual(grouped.length, 3);

        const art001 = grouped.find(g => g.article === 'TEST-ART-001');
        tf.assertEqual(art001.totalStock, 23);
    });

    tf.test('WBAPI: getStockByArticle возвращает остатки для одного артикула', async () => {
        const stock = await api.getStockByArticle('TEST-ART-001');
        tf.assertEqual(stock.article, 'TEST-ART-001');
        tf.assertEqual(stock.totalStock, 23);
    });

    tf.test('WBAPI: getStockByArticle возвращает 0 для несуществующего артикула', async () => {
        const stock = await api.getStockByArticle('NON-EXISTENT');
        tf.assertEqual(stock.totalStock, 0);
        tf.assertEqual(stock.article, 'NON-EXISTENT');
    });

    tf.test('WBAPI: getStocksByArticles возвращает массив остатков', async () => {
        const stocks = await api.getStocksByArticles(['TEST-ART-001', 'TEST-ART-002', 'NON-EXISTENT']);
        tf.assertEqual(stocks.length, 3);
        tf.assertEqual(stocks[0].totalStock, 23);
        tf.assertEqual(stocks[1].totalStock, 3);
        tf.assertEqual(stocks[2].totalStock, 0);
    });

    tf.test('WBAPI: getContent возвращает карточки товаров', async () => {
        const content = await api.getContent();
        tf.assertTrue(content.cards.length > 0);
    });

    tf.test('WBAPI: getWarehouses возвращает склады', async () => {
        const warehouses = await api.getWarehouses();
        tf.assertTrue(warehouses.length > 0);
        tf.assertEqual(warehouses[0].id, 123456);
    });

    tf.test('WBAPI: updateStocksFBS отправляет корректный payload', async () => {
        const result = await api.updateStocksFBS(123456, [
            { sku: '2038854257675', amount: 100 }
        ]);
        tf.assertTrue(result.success);
        tf.assertEqual(result.stocksUpdated, 1);
    });

    await tf.run();
}

runTest03();
