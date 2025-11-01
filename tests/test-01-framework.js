const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');

async function runTest01() {
    const tf = new TestFramework();
    const mock = new WBAPIMock();

    tf.test('TestFramework: assertEqual работает корректно', () => {
        tf.assertEqual(1, 1, 'Числа должны быть равны');
        tf.assertEqual({ a: 1 }, { a: 1 }, 'Объекты должны быть равны');
    });

    tf.test('TestFramework: assertTrue работает корректно', () => {
        tf.assertTrue(true, 'Условие должно быть true');
        tf.assertTrue(1 === 1);
    });

    tf.test('TestFramework: assertFalse работает корректно', () => {
        tf.assertFalse(false);
        tf.assertFalse(1 === 2);
    });

    tf.test('WBAPIMock: getStocks возвращает все данные с dateFrom=2019-06-20', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2019-06-20' });
        tf.assertEqual(stocks.length, 4, 'Должно быть 4 элемента');
    });

    tf.test('WBAPIMock: getStocks возвращает меньше данных без правильного dateFrom', async () => {
        const stocks = await mock.getStocks({ dateFrom: '2025-01-01' });
        tf.assertTrue(stocks.length < 4, 'Должно вернуться меньше элементов');
    });

    tf.test('WBAPIMock: getContent возвращает карточки товаров', async () => {
        const content = await mock.getContent();
        tf.assertTrue(content.cards.length > 0);
        tf.assertTrue(content.cards[0].hasOwnProperty('vendorCode'));
    });

    tf.test('WBAPIMock: getWarehouses возвращает склады', async () => {
        const warehouses = await mock.getWarehouses();
        tf.assertTrue(warehouses.length > 0);
        tf.assertTrue(warehouses[0].hasOwnProperty('id'));
    });

    await tf.run();
}

runTest01();
