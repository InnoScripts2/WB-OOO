const { TestFramework } = require('./test-framework');
const { GoogleSheetsMock } = require('./mocks/google-sheets-mock');
const { SettingsService } = require('../src/services/settings.service');

async function runTest12() {
    const tf = new TestFramework();
    tf.trackModule('GoogleSheetsService');

    tf.test('GoogleSheets: initialize инициализирует сервис', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');

        tf.assertTrue(mock.isInitialized());
        tf.assertEqual(mock.spreadsheetId, 'test-spreadsheet-id');
    });

    tf.test('GoogleSheets: getSettings возвращает настройки', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');

        const settings = await mock.getSettings();

        tf.assertTrue(Array.isArray(settings));
        tf.assertTrue(settings.length > 0);
        tf.assertTrue(settings[0].hasOwnProperty('article'));
        tf.assertTrue(settings[0].hasOwnProperty('threshold'));
        tf.assertTrue(settings[0].hasOwnProperty('fbsStock'));
    });

    tf.test('GoogleSheets: validateSpreadsheet проверяет доступность', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');

        const validation = await mock.validateSpreadsheet();

        tf.assertTrue(validation.valid);
        tf.assertEqual(validation.title, 'Test Spreadsheet');
        tf.assertTrue(validation.sheets.length > 0);
    });

    tf.test('GoogleSheets: обрабатывает ошибки инициализации', async () => {
        const mock = new GoogleSheetsMock();
        mock.setShouldFail(true);

        try {
            await mock.initialize('test-spreadsheet-id');
            tf.assertTrue(false, 'Должна быть выброшена ошибка');
        } catch (error) {
            tf.assertTrue(error.message.includes('Failed to initialize'));
        }
    });

    tf.test('GoogleSheets: обрабатывает ошибки получения данных', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');
        mock.setShouldFail(true);

        try {
            await mock.getSettings();
            tf.assertTrue(false, 'Должна быть выброшена ошибка');
        } catch (error) {
            tf.assertTrue(error.message.includes('Failed to get settings'));
        }
    });

    tf.test('GoogleSheets: интеграция с SettingsService', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');

        const settingsService = new SettingsService();
        const sheetsData = await mock.getSettings();
        settingsService.loadSettings(sheetsData);

        tf.assertEqual(settingsService.getArticles().length, 3);
        tf.assertEqual(settingsService.getThreshold('TEST-ART-001'), 10);
    });

    tf.test('GoogleSheets: setData изменяет тестовые данные', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');

        mock.setData([
            ['NEW-ART-001', '20', '200'],
            ['NEW-ART-002', '30', '300']
        ]);

        const settings = await mock.getSettings();

        tf.assertEqual(settings.length, 2);
        tf.assertEqual(settings[0].article, 'NEW-ART-001');
        tf.assertEqual(settings[0].threshold, 20);
    });

    tf.test('GoogleSheets: reset сбрасывает состояние', async () => {
        const mock = new GoogleSheetsMock();
        await mock.initialize('test-spreadsheet-id');
        mock.setShouldFail(true);

        mock.reset();

        tf.assertFalse(mock.isInitialized());
        tf.assertFalse(mock.shouldFail);
    });

    await tf.run();
}

runTest12();
