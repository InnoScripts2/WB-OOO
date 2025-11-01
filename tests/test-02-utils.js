const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { sumStocksByArticle, sumStocksByNmId, groupStocksByNmId } = require('../src/utils/stocks-utils');
const { BarcodeMapper } = require('../src/utils/barcode-mapper');

async function runTest02() {
    const tf = new TestFramework();
    const mock = new WBAPIMock();

    tf.test('sumStocksByArticle: суммирует остатки по артикулу TEST-ART-001', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2019-06-20' });
        const total = sumStocksByArticle(stocks, 'TEST-ART-001');
        tf.assertEqual(total, 23, 'Сумма должна быть 15 + 8 = 23');
    });

    tf.test('sumStocksByNmId: суммирует остатки по nmId 11111111', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2019-06-20' });
        const total = sumStocksByNmId(stocks, 11111111);
        tf.assertEqual(total, 23);
    });

    tf.test('sumStocksByArticle: возвращает 0 для несуществующего артикула', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2019-06-20' });
        const total = sumStocksByArticle(stocks, 'NON-EXISTENT');
        tf.assertEqual(total, 0);
    });

    tf.test('groupStocksByNmId: группирует остатки правильно', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2019-06-20' });
        const grouped = groupStocksByNmId(stocks);

        tf.assertEqual(grouped.length, 3, 'Должно быть 3 уникальных nmId');

        const art001 = grouped.find(g => g.nmId === 11111111);
        tf.assertEqual(art001.totalStock, 23);
        tf.assertEqual(art001.warehouses.length, 2);
    });

    tf.test('BarcodeMapper: buildMapsFromContent строит карты', async () => {
        const content = await mock.getContent();
        const mapper = new BarcodeMapper();
        mapper.buildMapsFromContent(content);

        tf.assertTrue(mapper.hasArticle('TEST-ART-001'));
        tf.assertTrue(mapper.hasBarcode('2038854257675'));
    });

    tf.test('BarcodeMapper: getBarcode возвращает штрихкод для артикула', async () => {
        const content = await mock.getContent();
        const mapper = new BarcodeMapper();
        mapper.buildMapsFromContent(content);

        const barcode = mapper.getBarcode('TEST-ART-001');
        tf.assertEqual(barcode, '2038854257675');
    });

    tf.test('BarcodeMapper: getArticle возвращает артикул для штрихкода', async () => {
        const content = await mock.getContent();
        const mapper = new BarcodeMapper();
        mapper.buildMapsFromContent(content);

        const article = mapper.getArticle('2038854257675');
        tf.assertEqual(article, 'TEST-ART-001');
    });

    tf.test('BarcodeMapper: getNmId возвращает nmId для артикула', async () => {
        const content = await mock.getContent();
        const mapper = new BarcodeMapper();
        mapper.buildMapsFromContent(content);

        const nmId = mapper.getNmId('TEST-ART-001');
        tf.assertEqual(nmId, 11111111);
    });

    tf.test('BarcodeMapper: выбрасывает ошибку для несуществующего артикула', async () => {
        const content = await mock.getContent();
        const mapper = new BarcodeMapper();
        mapper.buildMapsFromContent(content);

        try {
            mapper.getBarcode('NON-EXISTENT');
            tf.assertTrue(false, 'Должна быть выброшена ошибка');
        } catch (error) {
            tf.assertTrue(error.message.includes('Barcode not found'));
        }
    });

    await tf.run();
}

runTest02();
