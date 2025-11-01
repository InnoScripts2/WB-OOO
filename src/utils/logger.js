class Logger {
    constructor(level = 'INFO') {
        this.level = level;
        this.levels = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
    }

    shouldLog(level) {
        return this.levels[level] >= this.levels[this.level];
    }

    formatMessage(level, message, data = null) {
        const timestamp = new Date().toISOString();
        let formatted = `[${timestamp}] [${level}] ${message}`;

        if (data) {
            formatted += `\n${JSON.stringify(data, null, 2)}`;
        }

        return formatted;
    }

    debug(message, data = null) {
        if (this.shouldLog('DEBUG')) {
            console.log(this.formatMessage('DEBUG', message, data));
        }
    }

    info(message, data = null) {
        if (this.shouldLog('INFO')) {
            console.log(this.formatMessage('INFO', message, data));
        }
    }

    warn(message, data = null) {
        if (this.shouldLog('WARN')) {
            console.warn(this.formatMessage('WARN', message, data));
        }
    }

    error(message, data = null) {
        if (this.shouldLog('ERROR')) {
            console.error(this.formatMessage('ERROR', message, data));
        }
    }

    logAnalysisResults(summary) {
        console.log('\n' + '='.repeat(60));
        console.log('📊 РЕЗУЛЬТАТЫ АНАЛИЗА ОСТАТКОВ');
        console.log('='.repeat(60));
        console.log(`📦 Всего артикулов: ${summary.total}`);
        console.log(`🔄 Требуют переключения на FBS: ${summary.needFBS}`);
        console.log(`✅ Остатки в норме: ${summary.aboveThreshold}`);
        console.log(`⚠️  Критичные (остаток = 0): ${summary.critical}`);
        console.log(`❌ Не найдены в WB: ${summary.notFound}`);
        console.log(`🕐 Время: ${summary.timestamp}`);
        console.log('='.repeat(60) + '\n');
    }

    logFBSSwitchResult(articles, success = true) {
        if (success) {
            console.log('\n✅ ПЕРЕКЛЮЧЕНИЕ НА FBS ВЫПОЛНЕНО');
            console.log(`Артикулов переключено: ${articles.length}`);
            articles.forEach(a => {
                console.log(`  - ${a.article}: ${a.fbsStockValue} шт`);
            });
        } else {
            console.log('\n❌ ОШИБКА ПЕРЕКЛЮЧЕНИЯ НА FBS');
        }
    }
}

module.exports = { Logger };
