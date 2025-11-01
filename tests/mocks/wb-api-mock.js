class WBAPIMock {
    constructor() {
        this.stocksData = [
            {
                lastChangeDate: '2025-11-01T10:30:00Z',
                supplierArticle: 'TEST-ART-001',
                nmId: 11111111,
                barcode: '2038854257675',
                quantity: 15,
                warehouseName: 'Коледино'
            },
            {
                lastChangeDate: '2025-11-01T10:30:00Z',
                supplierArticle: 'TEST-ART-001',
                nmId: 11111111,
                barcode: '2038854257675',
                quantity: 8,
                warehouseName: 'Подольск'
            },
            {
                lastChangeDate: '2025-11-01T11:00:00Z',
                supplierArticle: 'TEST-ART-002',
                nmId: 22222222,
                barcode: '2040794792161',
                quantity: 3,
                warehouseName: 'Коледино'
            },
            {
                lastChangeDate: '2025-11-01T11:00:00Z',
                supplierArticle: 'TEST-ART-003',
                nmId: 33333333,
                barcode: '2050123456789',
                quantity: 0,
                warehouseName: 'Электросталь'
            }
        ];

        this.contentData = {
            cards: [
                {
                    nmID: 11111111,
                    vendorCode: 'TEST-ART-001',
                    sizes: [{ skus: ['2038854257675'] }]
                },
                {
                    nmID: 22222222,
                    vendorCode: 'TEST-ART-002',
                    sizes: [{ skus: ['2040794792161'] }]
                },
                {
                    nmID: 33333333,
                    vendorCode: 'TEST-ART-003',
                    sizes: [{ skus: ['2050123456789'] }]
                }
            ]
        };

        this.warehousesData = [
            { id: 123456, name: 'Склад продавца 1' }
        ];
    }

    async getStocks(params = {}) {
        if (params.dateFrom !== '2019-06-20') {
            return this.stocksData.slice(0, 2);
        }
        return this.stocksData;
    }

    async getContent() {
        return this.contentData;
    }

    async getWarehouses() {
        return this.warehousesData;
    }

    async updateStocks(warehouseId, payload) {
        return { success: true, warehouseId, stocksUpdated: payload.stocks.length };
    }
}

module.exports = { WBAPIMock };
