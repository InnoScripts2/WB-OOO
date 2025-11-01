const { TestFramework } = require('./test-framework');
const { SettingsService } = require('../src/services/settings.service');
const { SettingsMock } = require('./mocks/settings-mock');

async function runTest04() {
    const tf = new TestFramework();

    tf.test('SettingsService: loadSettings загружает настройки корректно', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();

        const settings = service.loadSettings(settingsData);

        tf.assertEqual(settings.articles.length, 4);
        tf.assertTrue(settings.articles.includes('TEST-ART-001'));
    });

    tf.test('SettingsService: getThreshold возвращает порог для артикула', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        tf.assertEqual(service.getThreshold('TEST-ART-001'), 10);
        tf.assertEqual(service.getThreshold('TEST-ART-002'), 5);
    });

    tf.test('SettingsService: getThreshold возвращает дефолт для несуществующего артикула', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        tf.assertEqual(service.getThreshold('NON-EXISTENT'), 10);
    });

    tf.test('SettingsService: getFBSStockValue возвращает значение FBS остатка', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        tf.assertEqual(service.getFBSStockValue('TEST-ART-001'), 100);
        tf.assertEqual(service.getFBSStockValue('TEST-ART-002'), 50);
    });

    tf.test('SettingsService: getArticles возвращает список артикулов', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        const articles = service.getArticles();
        tf.assertEqual(articles.length, 4);
    });

    tf.test('SettingsService: hasArticle проверяет наличие артикула', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        tf.assertTrue(service.hasArticle('TEST-ART-001'));
        tf.assertFalse(service.hasArticle('NON-EXISTENT'));
    });

    tf.test('SettingsService: cache работает корректно', async () => {
        const mock = new SettingsMock();
        const service = new SettingsService();
        const settingsData = await mock.getSettings();
        service.loadSettings(settingsData);

        tf.assertTrue(service.isCacheValid());

        const settings1 = service.getSettings();
        const settings2 = service.getSettings();
        tf.assertEqual(JSON.stringify(settings1), JSON.stringify(settings2));
    });

    tf.test('SettingsService: setMonitoringInterval устанавливает интервал', () => {
        const service = new SettingsService();
        service.setMonitoringInterval(120000);
        tf.assertEqual(service.getMonitoringInterval(), 120000);
    });

    tf.test('SettingsService: setMonitoringInterval выбрасывает ошибку для малых значений', () => {
        const service = new SettingsService();
        try {
            service.setMonitoringInterval(30000);
            tf.assertTrue(false, 'Должна быть выброшена ошибка');
        } catch (error) {
            tf.assertTrue(error.message.includes('at least 60000ms'));
        }
    });

    await tf.run();
}

runTest04();
