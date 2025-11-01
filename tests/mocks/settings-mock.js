class SettingsMock {
    constructor() {
        this.settingsData = [
            { article: 'TEST-ART-001', threshold: 10, fbsStock: 100 },
            { article: 'TEST-ART-002', threshold: 5, fbsStock: 50 },
            { article: 'TEST-ART-003', threshold: 15, fbsStock: 150 },
            { article: 'TEST-ART-004', threshold: 20, fbsStock: 200 }
        ];
    }

    async getSettings() {
        return this.settingsData;
    }

    addArticle(article, threshold = 10, fbsStock = 100) {
        this.settingsData.push({ article, threshold, fbsStock });
    }

    removeArticle(article) {
        this.settingsData = this.settingsData.filter(s => s.article !== article);
    }

    updateThreshold(article, threshold) {
        const setting = this.settingsData.find(s => s.article === article);
        if (setting) {
            setting.threshold = threshold;
        }
    }

    reset() {
        this.settingsData = [
            { article: 'TEST-ART-001', threshold: 10, fbsStock: 100 },
            { article: 'TEST-ART-002', threshold: 5, fbsStock: 50 },
            { article: 'TEST-ART-003', threshold: 15, fbsStock: 150 },
            { article: 'TEST-ART-004', threshold: 20, fbsStock: 200 }
        ];
    }
}

module.exports = { SettingsMock };
