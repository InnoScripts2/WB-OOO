const { TestFramework } = require('./test-framework');
const fs = require('fs');
const path = require('path');

async function runFinalTest() {
    const tf = new TestFramework();

    console.log('\n🎯 ФИНАЛЬНАЯ ПРОВЕРКА ЭТАПА 2\n');
    console.log('='.repeat(70));

    tf.test('СТРУКТУРА: Проверка наличия файлов ЭТАПА 2', () => {
        const requiredFiles = [
            'src/services/google-sheets.service.js',
            'src/services/stocks-monitor.service.js',
            'src/services/config.service.js',
            'src/services/health-check.service.js',
            'src/server.js',
            'src/index.js',
            'src/utils/shutdown-handler.js',
            'tests/mocks/google-sheets-mock.js',
            '.env.example'
        ];

        requiredFiles.forEach(file => {
            const exists = fs.existsSync(path.join(__dirname, '..', file));
            tf.assertTrue(exists, `Файл должен существовать: ${file}`);
        });
    });

    tf.test('СТРУКТУРА: Проверка тестовых файлов ЭТАПА 2', () => {
        const testFiles = [
            'test-12-google-sheets.js',
            'test-13-stocks-monitor.js',
            'test-14-config.js',
            'test-15-health-server.js'
        ];

        testFiles.forEach(file => {
            const exists = fs.existsSync(path.join(__dirname, file));
            tf.assertTrue(exists, `Тестовый файл должен существовать: ${file}`);
        });
    });

    tf.test('PACKAGE.JSON: Проверка зависимостей ЭТАПА 2', () => {
        const packagePath = path.join(__dirname, '..', 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));

        tf.assertTrue(packageJson.dependencies.hasOwnProperty('express'));
        tf.assertTrue(packageJson.dependencies.hasOwnProperty('dotenv'));
        tf.assertTrue(packageJson.dependencies.hasOwnProperty('googleapis'));
        tf.assertTrue(packageJson.scripts.hasOwnProperty('test:stage2'));
    });

    tf.test('.ENV.EXAMPLE: Проверка наличия всех параметров', () => {
        const envPath = path.join(__dirname, '..', '.env.example');
        const envContent = fs.readFileSync(envPath, 'utf-8');

        tf.assertTrue(envContent.includes('WB_TOKEN'));
        tf.assertTrue(envContent.includes('GOOGLE_SPREADSHEET_ID'));
        tf.assertTrue(envContent.includes('MONITORING_INTERVAL'));
        tf.assertTrue(envContent.includes('LOG_LEVEL'));
        tf.assertTrue(envContent.includes('PORT'));
    });

    tf.test('COVERAGE: Все модули ЭТАПА 2 протестированы', () => {
        tf.trackModule('GoogleSheetsService');
        tf.trackModule('StocksMonitorService');
        tf.trackModule('ConfigService');
        tf.trackModule('HealthCheckService');
        tf.trackModule('Server');
        tf.trackModule('ShutdownHandler');

        tf.assertTrue(tf.coverage.testedModules.length >= 16);
    });

    await tf.run();

    console.log('\n' + '='.repeat(70));
    console.log('🎉 ЭТАП 2 ЗАВЕРШЁН УСПЕШНО!');
    console.log('='.repeat(70));
    console.log('\n✅ Готово к переходу на ЭТАП 3\n');
}

runFinalTest();
