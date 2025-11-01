const axios = require('axios');
const { groupStocksByNmId } = require('../utils/stocks-utils');

class WBAPI {
    constructor(token, options = {}) {
        this.token = token;
        this.baseURL = options.baseURL || 'https://suppliers-api.wildberries.ru';
        this.marketplaceURL = options.marketplaceURL || 'https://marketplace-api.wildberries.ru';
        this.timeout = options.timeout || 30000;
        this.retryAttempts = options.retryAttempts || 3;
        this.retryDelay = options.retryDelay || 1000;
    }

    async makeRequest(url, method = 'GET', data = null, retryCount = 0) {
        const config = {
            method,
            url,
            headers: {
                'Authorization': this.token,
                'Content-Type': 'application/json'
            },
            timeout: this.timeout
        };

        if (data) {
            config.data = data;
        }

        try {
            const response = await axios(config);
            return response.data;
        } catch (error) {
            if (retryCount < this.retryAttempts) {
                await this.sleep(this.retryDelay * (retryCount + 1));
                return this.makeRequest(url, method, data, retryCount + 1);
            }

            throw new Error(`WB API Error: ${error.message}`);
        }
    }

    async getStocksFBO(dateFrom = '2019-06-20') {
        const url = `${this.baseURL}/api/v1/supplier/stocks?dateFrom=${dateFrom}`;
        return await this.makeRequest(url);
    }

    async getContent() {
        const url = `${this.baseURL}/content/v2/get/cards/list`;
        const response = await this.makeRequest(url, 'POST', {
            settings: {
                cursor: { limit: 100 },
                filter: { withPhoto: -1 }
            }
        });
        return response;
    }

    async getWarehouses() {
        const url = `${this.marketplaceURL}/api/v3/warehouses`;
        return await this.makeRequest(url);
    }

    async updateStocksFBS(warehouseId, stocks) {
        if (!warehouseId) {
            throw new Error('warehouseId is required');
        }
        if (!Array.isArray(stocks)) {
            throw new Error('stocks must be an array');
        }

        const url = `${this.marketplaceURL}/api/v3/stocks/${warehouseId}`;
        const payload = { stocks };
        return await this.makeRequest(url, 'PUT', payload);
    }

    async getStocksFBOGrouped(dateFrom = '2019-06-20') {
        const stocksRaw = await this.getStocksFBO(dateFrom);

        if (!Array.isArray(stocksRaw)) {
            throw new Error('Invalid response from WB API: expected array');
        }

        return groupStocksByNmId(stocksRaw.map(s => ({
            nmId: s.nmId,
            article: s.supplierArticle,
            barcode: s.barcode,
            quantity: s.quantity,
            warehouseName: s.warehouseName
        })));
    }

    async getStockByArticle(article, dateFrom = '2019-06-20') {
        const grouped = await this.getStocksFBOGrouped(dateFrom);
        const stock = grouped.find(item => item.article === article);

        if (!stock) {
            return {
                nmId: null,
                article: article,
                totalStock: 0,
                warehouses: []
            };
        }

        return stock;
    }

    async getStocksByArticles(articles, dateFrom = '2019-06-20') {
        if (!Array.isArray(articles)) {
            throw new Error('articles must be an array');
        }

        const grouped = await this.getStocksFBOGrouped(dateFrom);

        return articles.map(article => {
            const stock = grouped.find(item => item.article === article);
            return stock || {
                nmId: null,
                article: article,
                totalStock: 0,
                warehouses: []
            };
        });
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = { WBAPI };
