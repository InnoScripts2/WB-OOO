const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class TestRunner {
    constructor() {
        this.testsDir = __dirname;
        this.results = {
            total: 0,
            passed: 0,
            failed: 0,
            files: []
        };
    }

    findTestFiles() {
        const files = fs.readdirSync(this.testsDir);
        return files
            .filter(file => file.startsWith('test-') && file.endsWith('.js'))
            .sort();
    }

    async runTest(testFile) {
        const testPath = path.join(this.testsDir, testFile);
        console.log(`\n${'='.repeat(70)}`);
        console.log(` ЗАПУСК: ${testFile}`);
        console.log('='.repeat(70));

        try {
            execSync(`node ${testPath}`, { stdio: 'inherit' });
            this.results.passed++;
            return { file: testFile, status: 'passed' };
        } catch (error) {
            this.results.failed++;
            return { file: testFile, status: 'failed', error: error.message };
        }
    }

    async runAllTests() {
        console.log('\n ЗАПУСК ВСЕХ ТЕСТОВ СИСТЕМЫ\n');

        const testFiles = this.findTestFiles();
        console.log(` Найдено тестовых файлов: ${testFiles.length}\n`);

        for (const testFile of testFiles) {
            const result = await this.runTest(testFile);
            this.results.files.push(result);
            this.results.total++;
        }

        this.printFinalSummary();
    }

    printFinalSummary() {
        console.log('\n\n' + '='.repeat(70));
        console.log('🏁 ИТОГОВЫЙ ОТЧЁТ ПО ВСЕМ ТЕСТАМ');
        console.log('='.repeat(70));
        console.log(`📊 Всего файлов: ${this.results.total}`);
        console.log(`✅ Пройдено: ${this.results.passed}`);
        console.log(`❌ Провалено: ${this.results.failed}`);
        console.log('='.repeat(70));

        if (this.results.failed > 0) {
            console.log('\n❌ ПРОВАЛЕННЫЕ ТЕСТЫ:');
            this.results.files
                .filter(f => f.status === 'failed')
                .forEach(f => console.log(`   - ${f.file}`));
        }

        const successRate = ((this.results.passed / this.results.total) * 100).toFixed(1);
        console.log(`\n Процент успешных: ${successRate}%`);
        console.log('='.repeat(70) + '\n');

        if (this.results.failed === 0) {
            console.log(' ВСЕ ТЕСТЫ ПРОЙДЕНЫ УСПЕШНО! 🎉\n');
        } else {
            console.log('  ЕСТЬ ПРОВАЛЕННЫЕ ТЕСТЫ - ТРЕБУЕТСЯ ИСПРАВЛЕНИЕ\n');
            process.exit(1);
        }
    }
}

const runner = new TestRunner();
runner.runAllTests();
