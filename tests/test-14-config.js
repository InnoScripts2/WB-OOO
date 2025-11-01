const { TestFramework } = require('./test-framework');

process.env.WB_TOKEN = 'test-token';
process.env.GOOGLE_SPREADSHEET_ID = 'test-spreadsheet-id';
process.env.MONITORING_INTERVAL = '120000';
process.env.DRY_RUN = 'true';

const { ConfigService } = require('../src/services/config.service');

async function runTest14() {
    const tf = new TestFramework();
    tf.trackModule('ConfigService');

    tf.test('Config: loadConfig загружает настройки из .env', () => {
        const config = new ConfigService();

        tf.assertEqual(config.get('wb.token'), 'test-token');
        tf.assertEqual(config.get('googleSheets.spreadsheetId'), 'test-spreadsheet-id');
        tf.assertEqual(config.get('monitoring.interval'), 120000);
        tf.assertTrue(config.get('monitoring.dryRun'));
    });

    tf.test('Config: get возвращает вложенные значения', () => {
        const config = new ConfigService();

        const token = config.get('wb.token');
        const timeout = config.get('wb.timeout');

        tf.assertEqual(token, 'test-token');
        tf.assertTrue(typeof timeout === 'number');
    });

    tf.test('Config: get возвращает undefined для несуществующих ключей', () => {
        const config = new ConfigService();

        const value = config.get('nonexistent.key');

        tf.assertEqual(value, undefined);
    });

    tf.test('Config: getAll возвращает всю конфигурацию', () => {
        const config = new ConfigService();

        const all = config.getAll();

        tf.assertTrue(all.hasOwnProperty('wb'));
        tf.assertTrue(all.hasOwnProperty('googleSheets'));
        tf.assertTrue(all.hasOwnProperty('monitoring'));
    });

    tf.test('Config: isDevelopment определяет dev окружение', () => {
        process.env.NODE_ENV = 'development';
        const config = new ConfigService();

        tf.assertTrue(config.isDevelopment());
        tf.assertFalse(config.isProduction());
    });

    tf.test('Config: isProduction определяет prod окружение', () => {
        process.env.NODE_ENV = 'production';
        const config = new ConfigService();

        tf.assertTrue(config.isProduction());
        tf.assertFalse(config.isDevelopment());
    });

    tf.test('Config: validate выбрасывает ошибку для неверного интервала', () => {
        process.env.MONITORING_INTERVAL = '30000';

        try {
            new ConfigService();
            tf.assertTrue(false, 'Должна быть выброшена ошибка');
        } catch (error) {
            tf.assertTrue(error.message.includes('at least 60000ms'));
        }

        process.env.MONITORING_INTERVAL = '120000';
    });

    tf.test('Config: значения по умолчанию применяются', () => {
        delete process.env.LOG_LEVEL;
        delete process.env.PORT;

        const config = new ConfigService();

        tf.assertEqual(config.get('logging.level'), 'INFO');
        tf.assertEqual(config.get('server.port'), 3000);
    });

    await tf.run();
}

runTest14();
