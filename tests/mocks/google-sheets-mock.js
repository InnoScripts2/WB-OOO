class GoogleSheetsMock {
    constructor() {
        this.initialized = false;
        this.spreadsheetId = null;
        this.data = [
            ['TEST-ART-001', '10', '100'],
            ['TEST-ART-002', '5', '50'],
            ['TEST-ART-003', '15', '150']
        ];
        this.shouldFail = false;
    }

    async initialize(spreadsheetId) {
        if (this.shouldFail) {
            throw new Error('Failed to initialize Google Sheets');
        }
        this.spreadsheetId = spreadsheetId;
        this.initialized = true;
    }

    async getSettings(range = 'Sheet1!A2:C') {
        if (!this.initialized) {
            throw new Error('Service not initialized. Call initialize() first.');
        }

        if (this.shouldFail) {
            throw new Error('Failed to get settings from Google Sheets');
        }

        return this.data.map(row => ({
            article: row[0],
            threshold: parseInt(row[1]),
            fbsStock: parseInt(row[2])
        }));
    }

    async validateSpreadsheet() {
        if (!this.initialized) {
            throw new Error('Service not initialized.');
        }

        if (this.shouldFail) {
            return {
                valid: false,
                error: 'Spreadsheet not found'
            };
        }

        return {
            valid: true,
            title: 'Test Spreadsheet',
            sheets: ['Sheet1', 'Sheet2']
        };
    }

    isInitialized() {
        return this.initialized;
    }

    setData(data) {
        this.data = data;
    }

    setShouldFail(fail) {
        this.shouldFail = !!fail;
    }

    reset() {
        this.initialized = false;
        this.spreadsheetId = null;
        this.shouldFail = false;
        this.data = [
            ['TEST-ART-001', '10', '100'],
            ['TEST-ART-002', '5', '50'],
            ['TEST-ART-003', '15', '150']
        ];
    }
}

module.exports = { GoogleSheetsMock };
