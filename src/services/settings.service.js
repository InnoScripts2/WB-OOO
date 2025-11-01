class SettingsService {
    constructor() {
        this.settings = {
            articles: [],
            thresholds: {},
            fbsStockValues: {},
            monitoringInterval: 300000
        };
        this.cache = null;
        this.cacheTimestamp = null;
        this.cacheTTL = 60000;
    }

    loadSettings(settingsData) {
        if (!settingsData || !Array.isArray(settingsData)) {
            throw new Error('Invalid settings data: must be an array');
        }

        const articles = [];
        const thresholds = {};
        const fbsStockValues = {};

        settingsData.forEach(row => {
            if (!row.article) return;

            articles.push(row.article);
            thresholds[row.article] = row.threshold || 10;
            fbsStockValues[row.article] = row.fbsStock || row.fbsStock === 0 ? row.fbsStock : (row.fbsStock === undefined ? (row.fbsStockValue || 100) : row.fbsStock);
        });

        this.settings = {
            articles,
            thresholds,
            fbsStockValues,
            monitoringInterval: this.settings.monitoringInterval
        };

        this.cache = { ...this.settings };
        this.cacheTimestamp = Date.now();

        return this.settings;
    }

    getSettings() {
        if (!this.cache) {
            throw new Error('Settings not loaded. Call loadSettings() first.');
        }

        return { ...this.cache };
    }

    isCacheValid() {
        if (!this.cache || !this.cacheTimestamp) return false;
        return (Date.now() - this.cacheTimestamp) < this.cacheTTL;
    }

    getThreshold(article) {
        return this.settings.thresholds[article] || 10;
    }

    getFBSStockValue(article) {
        return this.settings.fbsStockValues[article] || 100;
    }

    getArticles() {
        return [...this.settings.articles];
    }

    hasArticle(article) {
        return this.settings.articles.includes(article);
    }

    setMonitoringInterval(intervalMs) {
        if (intervalMs < 60000) {
            throw new Error('Monitoring interval must be at least 60000ms (1 minute)');
        }
        this.settings.monitoringInterval = intervalMs;
    }

    getMonitoringInterval() {
        return this.settings.monitoringInterval;
    }
}

module.exports = { SettingsService };
