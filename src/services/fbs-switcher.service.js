const { BarcodeMapper } = require('../utils/barcode-mapper');

class FBSSwitcherService {
    constructor(wbApi) {
        this.wbApi = wbApi;
        this.barcodeMapper = new BarcodeMapper();
        this.warehouseId = null;
    }

    async initialize() {
        const content = await this.wbApi.getContent();
        this.barcodeMapper.buildMapsFromContent(content);

        const warehouses = await this.wbApi.getWarehouses();
        if (!warehouses || warehouses.length === 0) {
            throw new Error('No warehouses found for seller');
        }

        this.warehouseId = warehouses[0].id;
    }

    validateArticleData(articleData) {
        const errors = [];

        if (!articleData.article) {
            errors.push('article is required');
        }

        if (articleData.fbsStockValue === undefined || articleData.fbsStockValue === null) {
            errors.push('fbsStockValue is required');
        }

        if (typeof articleData.fbsStockValue !== 'number' || articleData.fbsStockValue < 0) {
            errors.push('fbsStockValue must be a non-negative number');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    validateArticlesData(articlesData) {
        if (!Array.isArray(articlesData)) {
            return {
                valid: false,
                errors: ['articlesData must be an array']
            };
        }

        const allErrors = [];

        articlesData.forEach((item, index) => {
            const validation = this.validateArticleData(item);
            if (!validation.valid) {
                allErrors.push({
                    index,
                    article: item.article || 'unknown',
                    errors: validation.errors
                });
            }
        });

        return {
            valid: allErrors.length === 0,
            errors: allErrors
        };
    }

    async switchToFBS(articlesData) {
        if (!this.warehouseId) {
            throw new Error('Service not initialized. Call initialize() first.');
        }

        if (!Array.isArray(articlesData) || articlesData.length === 0) {
            return { success: true, articlesUpdated: 0, message: 'No articles to update' };
        }

        const stocks = [];
        const errors = [];

        for (const item of articlesData) {
            try {
                const barcode = this.barcodeMapper.getBarcode(item.article);
                stocks.push({
                    sku: barcode,
                    amount: item.fbsStockValue
                });
            } catch (error) {
                errors.push({
                    article: item.article,
                    error: error.message
                });
            }
        }

        if (stocks.length === 0) {
            return {
                success: false,
                articlesUpdated: 0,
                errors,
                message: 'No valid barcodes found'
            };
        }

        try {
            const result = await this.wbApi.updateStocksFBS(this.warehouseId, stocks);
            return {
                success: true,
                articlesUpdated: stocks.length,
                errors: errors.length > 0 ? errors : null,
                result
            };
        } catch (error) {
            return {
                success: false,
                articlesUpdated: 0,
                errors: [...errors, { error: error.message }],
                message: 'Failed to update stocks on WB'
            };
        }
    }

    async switchToFBSValidated(articlesData) {
        const validation = this.validateArticlesData(articlesData);

        if (!validation.valid) {
            return {
                success: false,
                articlesUpdated: 0,
                validationErrors: validation.errors,
                message: 'Validation failed'
            };
        }

        return await this.switchToFBS(articlesData);
    }

    getWarehouseId() {
        return this.warehouseId;
    }

    getBarcodeMapper() {
        return this.barcodeMapper;
    }
}

module.exports = { FBSSwitcherService };
