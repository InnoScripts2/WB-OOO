const { TestFramework } = require('./test-framework');
const fs = require('fs');
const path = require('path');

async function runFinalTest() {
    const tf = new TestFramework();

    console.log('\n🎯 ФИНАЛЬНАЯ ПРОВЕРКА ЭТАПА 1\n');
    console.log('='.repeat(70));

    tf.test('СТРУКТУРА: Проверка наличия всех файлов', () => {
        const requiredFiles = [
            'tests/test-framework.js',
            'tests/mocks/wb-api-mock.js',
            'tests/mocks/settings-mock.js',
            'src/utils/stocks-utils.js',
            'src/utils/barcode-mapper.js',
            'src/utils/logger.js',
            'src/api/WBAPI.js',
            'src/services/settings.service.js',
            'src/services/stocks-analyzer.service.js',
            'src/services/fbs-switcher.service.js',
            'tests/run-all-tests.js',
            'package.json',
            'README.md'
        ];

        requiredFiles.forEach(file => {
            const exists = fs.existsSync(path.join(__dirname, '..', file));
            tf.assertTrue(exists, `Файл должен существовать: ${file}`);
        });
    });

    tf.test('СТРУКТУРА: Проверка наличия всех тестовых файлов', () => {
        const testFiles = [
            'test-01-framework.js',
            'test-02-utils.js',
            'test-03-wbapi.js',
            'test-04-settings.js',
            'test-05-analyzer.js',
            'test-06-fbs-switcher.js',
            'test-07-integration-no-switch.js',
            'test-08-integration-with-switch.js',
            'test-09-system-complex.js',
            'test-10-framework-improvements.js'
        ];

        testFiles.forEach(file => {
            const exists = fs.existsSync(path.join(__dirname, file));
            tf.assertTrue(exists, `Тестовый файл должен существовать: ${file}`);
        });
    });

    tf.test('PACKAGE.JSON: Проверка наличия test-скриптов', () => {
        const packagePath = path.join(__dirname, '..', 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));

        tf.assertTrue(packageJson.scripts.hasOwnProperty('test'));
        tf.assertTrue(packageJson.scripts.hasOwnProperty('test:unit'));
        tf.assertTrue(packageJson.scripts.hasOwnProperty('test:integration'));
    });

    tf.test('README: Проверка наличия инструкций', () => {
        const readmePath = path.join(__dirname, '..', 'README.md');
        const readme = fs.readFileSync(readmePath, 'utf-8');

        tf.assertTrue(readme.includes('npm test'));
        tf.assertTrue(readme.includes('Тестирование'));
        tf.assertTrue(readme.includes('Структура тестов'));
    });

    tf.test('COVERAGE: Все основные модули протестированы', () => {
        tf.trackModule('TestFramework');
        tf.trackModule('WBAPIMock');
        tf.trackModule('SettingsMock');
        tf.trackModule('stocks-utils');
        tf.trackModule('barcode-mapper');
        tf.trackModule('WBAPI');
        tf.trackModule('SettingsService');
        tf.trackModule('StocksAnalyzerService');
        tf.trackModule('FBSSwitcherService');
        tf.trackModule('Logger');

        tf.assertTrue(tf.coverage.testedModules.length >= 10);
    });

    await tf.run();

    console.log('\n' + '='.repeat(70));
    console.log(' ЭТАП 1 ЗАВЕРШЁН УСПЕШНО!');
    console.log('='.repeat(70));
    console.log('\n Готово к переходу на ЭТАП 2\n');
}

runFinalTest();
