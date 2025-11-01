class StocksAnalyzerService {
    constructor(settingsService) {
        this.settingsService = settingsService;
    }

    analyzeStocks(stocksData) {
        if (!Array.isArray(stocksData)) {
            throw new Error('stocksData must be an array');
        }

        const articles = this.settingsService.getArticles();
        const results = {
            needFBS: [],
            aboveThreshold: [],
            notFound: [],
            critical: []
        };

        articles.forEach(article => {
            const stock = stocksData.find(s => s.article === article);
            const threshold = this.settingsService.getThreshold(article);
            const fbsValue = this.settingsService.getFBSStockValue(article);

            if (!stock) {
                results.notFound.push({
                    article,
                    threshold,
                    fbsValue,
                    reason: 'Article not found in WB stocks'
                });
                return;
            }

            const analysis = {
                article,
                nmId: stock.nmId,
                currentStock: stock.totalStock,
                threshold,
                fbsValue,
                warehouses: stock.warehouses
            };

            if (stock.totalStock === 0) {
                analysis.reason = 'Critical: Stock is 0';
                analysis.priority = 'CRITICAL';
                results.critical.push(analysis);
                results.needFBS.push(analysis);
            } else if (stock.totalStock < threshold) {
                analysis.reason = `Stock ${stock.totalStock} < threshold ${threshold}`;
                analysis.priority = 'HIGH';
                results.needFBS.push(analysis);
            } else {
                analysis.reason = `Stock ${stock.totalStock} >= threshold ${threshold}`;
                analysis.priority = 'NORMAL';
                results.aboveThreshold.push(analysis);
            }
        });

        return results;
    }

    getArticlesForFBSSwitch(analysisResults) {
        if (!analysisResults || !analysisResults.needFBS) {
            return [];
        }

        return analysisResults.needFBS.map(item => ({
            article: item.article,
            barcode: null,
            fbsStockValue: item.fbsValue,
            priority: item.priority,
            currentStock: item.currentStock
        }));
    }

    getSummary(analysisResults) {
        return {
            total: this.settingsService.getArticles().length,
            needFBS: analysisResults.needFBS.length,
            aboveThreshold: analysisResults.aboveThreshold.length,
            notFound: analysisResults.notFound.length,
            critical: analysisResults.critical.length,
            timestamp: new Date().toISOString()
        };
    }
}

module.exports = { StocksAnalyzerService };
