const { Logger } = require('../utils/logger');

class StocksMonitorService {
    constructor(wbApi, settingsService, analyzer, switcher, options = {}) {
        this.wbApi = wbApi;
        this.settingsService = settingsService;
        this.analyzer = analyzer;
        this.switcher = switcher;
        this.logger = new Logger(options.logLevel || 'INFO');

        this.options = {
            monitoringInterval: options.monitoringInterval || 300000,
            autoSwitch: options.autoSwitch !== false,
            dryRun: options.dryRun || false
        };

        this.isRunning = false;
        this.intervalId = null;
        this.lastRun = null;
        this.stats = {
            totalRuns: 0,
            successfulRuns: 0,
            failedRuns: 0,
            totalSwitched: 0
        };
    }

    async initialize() {
        this.logger.info('Инициализация StocksMonitor...');

        try {
            await this.switcher.initialize();
            this.logger.info('✅ StocksMonitor инициализирован');
            return { success: true };
        } catch (error) {
            this.logger.error('Ошибка инициализации StocksMonitor', { error: error.message });
            return { success: false, error: error.message };
        }
    }

    async runOnce() {
        this.stats.totalRuns++;
        this.lastRun = new Date();

        this.logger.info('🔄 Запуск цикла мониторинга...', {
            run: this.stats.totalRuns,
            time: this.lastRun.toISOString()
        });

        try {
            const stocks = await this.wbApi.getStocksFBOGrouped('2019-06-20');
            this.logger.info(`📦 Получено остатков: ${stocks.length}`);

            const analysisResults = this.analyzer.analyzeStocks(stocks);
            const summary = this.analyzer.getSummary(analysisResults);
            this.logger.logAnalysisResults(summary);

            if (analysisResults.needFBS.length > 0 && this.options.autoSwitch) {
                const articlesForSwitch = this.analyzer.getArticlesForFBSSwitch(analysisResults);

                if (this.options.dryRun) {
                    this.logger.info('🔸 DRY RUN: Переключение не будет выполнено', {
                        articles: articlesForSwitch.length
                    });
                } else {
                    this.logger.info(`🔄 Переключение ${articlesForSwitch.length} артикулов на FBS...`);
                    const switchResult = await this.switcher.switchToFBSValidated(articlesForSwitch);

                    if (switchResult.success) {
                        this.stats.totalSwitched += switchResult.articlesUpdated;
                        this.logger.logFBSSwitchResult(articlesForSwitch, true);
                    } else {
                        this.logger.error('Ошибка переключения на FBS', switchResult);
                    }
                }
            } else if (analysisResults.needFBS.length === 0) {
                this.logger.info('✅ Все остатки в норме');
            }

            this.stats.successfulRuns++;
            return { success: true, summary };
        } catch (error) {
            this.stats.failedRuns++;
            this.logger.error('Ошибка выполнения цикла мониторинга', { error: error.message });
            return { success: false, error: error.message };
        }
    }

    start() {
        if (this.isRunning) {
            this.logger.warn('Мониторинг уже запущен');
            return;
        }

        this.logger.info('🚀 Запуск автоматического мониторинга', {
            interval: `${this.options.monitoringInterval / 1000}s`,
            autoSwitch: this.options.autoSwitch,
            dryRun: this.options.dryRun
        });

        this.isRunning = true;

        this.runOnce();

        this.intervalId = setInterval(async () => {
            await this.runOnce();
        }, this.options.monitoringInterval);
    }

    stop() {
        if (!this.isRunning) {
            this.logger.warn('Мониторинг не запущен');
            return;
        }

        this.logger.info('⏹️  Остановка мониторинга...');

        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }

        this.isRunning = false;
        this.logger.info('✅ Мониторинг остановлен');
    }

    getStats() {
        return {
            ...this.stats,
            isRunning: this.isRunning,
            lastRun: this.lastRun,
            uptime: this.lastRun ? Date.now() - this.lastRun.getTime() : 0
        };
    }

    setMonitoringInterval(intervalMs) {
        if (intervalMs < 60000) {
            throw new Error('Interval must be at least 60000ms (1 minute)');
        }

        this.options.monitoringInterval = intervalMs;

        if (this.isRunning) {
            this.stop();
            this.start();
        }
    }

    setAutoSwitch(enabled) {
        this.options.autoSwitch = enabled;
        this.logger.info(`Auto-switch ${enabled ? 'enabled' : 'disabled'}`);
    }

    setDryRun(enabled) {
        this.options.dryRun = enabled;
        this.logger.info(`Dry-run ${enabled ? 'enabled' : 'disabled'}`);
    }
}

module.exports = { StocksMonitorService };
