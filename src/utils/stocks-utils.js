function sumStocksByArticle(stocksArray, targetArticle) {
    if (!Array.isArray(stocksArray) || !targetArticle) {
        throw new Error('Invalid input: stocksArray must be an array and targetArticle must be provided');
    }

    const totalStock = stocksArray
        .filter(item => item.supplierArticle === targetArticle || item.article === targetArticle)
        .reduce((sum, item) => sum + (item.quantity || item.totalStock || 0), 0);

    return totalStock;
}

function sumStocksByNmId(stocksArray, targetNmId) {
    if (!Array.isArray(stocksArray) || !targetNmId) {
        throw new Error('Invalid input: stocksArray must be an array and targetNmId must be provided');
    }

    const totalStock = stocksArray
        .filter(item => item.nmId === targetNmId || item.nmID === targetNmId)
        .reduce((sum, item) => sum + (item.quantity || item.totalStock || 0), 0);

    return totalStock;
}

function groupStocksByNmId(stocksArray) {
    if (!Array.isArray(stocksArray)) {
        throw new Error('Invalid input: stocksArray must be an array');
    }

    const grouped = {};

    stocksArray.forEach(item => {
        const nmId = item.nmId || item.nmID;
        const article = item.supplierArticle || item.article || item.vendorCode;
        const barcode = item.barcode || (item.skus && item.skus[0]) || null;

        if (!grouped[nmId]) {
            grouped[nmId] = {
                nmId: nmId,
                article: article,
                barcode: barcode,
                totalStock: 0,
                warehouses: []
            };
        }

        grouped[nmId].totalStock += (item.quantity || item.totalStock || 0);
        grouped[nmId].warehouses.push({ name: item.warehouseName || item.warehouse || 'unknown', quantity: item.quantity || item.totalStock || 0 });
    });

    return Object.values(grouped);
}

module.exports = {
    sumStocksByArticle,
    sumStocksByNmId,
    groupStocksByNmId
};
