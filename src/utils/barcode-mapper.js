class BarcodeMapper {
    constructor() {
        this.articleToBarcodeMap = {};
        this.barcodeToArticleMap = {};
        this.nmIdToArticleMap = {};
        this.articleToNmIdMap = {};
    }

    buildMapsFromContent(contentData) {
        if (!contentData || !contentData.cards) {
            throw new Error('Invalid content data: cards array is required');
        }

        contentData.cards.forEach(card => {
            const article = card.vendorCode;
            const nmId = card.nmID;

            this.nmIdToArticleMap[nmId] = article;
            this.articleToNmIdMap[article] = nmId;

            if (card.sizes && card.sizes.length > 0) {
                card.sizes.forEach(size => {
                    if (size.skus && size.skus.length > 0) {
                        const barcode = size.skus[0];
                        this.articleToBarcodeMap[article] = barcode;
                        this.barcodeToArticleMap[barcode] = article;
                    }
                });
            }
        });
    }

    getBarcode(article) {
        const barcode = this.articleToBarcodeMap[article];
        if (!barcode) {
            throw new Error(`Barcode not found for article: ${article}`);
        }
        return barcode;
    }

    getArticle(barcode) {
        const article = this.barcodeToArticleMap[barcode];
        if (!article) {
            throw new Error(`Article not found for barcode: ${barcode}`);
        }
        return article;
    }

    getNmId(article) {
        const nmId = this.articleToNmIdMap[article];
        if (!nmId) {
            throw new Error(`nmId not found for article: ${article}`);
        }
        return nmId;
    }

    getArticleByNmId(nmId) {
        const article = this.nmIdToArticleMap[nmId];
        if (!article) {
            throw new Error(`Article not found for nmId: ${nmId}`);
        }
        return article;
    }

    hasArticle(article) {
        return this.articleToBarcodeMap.hasOwnProperty(article);
    }

    hasBarcode(barcode) {
        return this.barcodeToArticleMap.hasOwnProperty(barcode);
    }
}

module.exports = { BarcodeMapper };
