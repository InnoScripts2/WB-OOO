const { google } = require('googleapis');

class GoogleSheetsService {
    constructor(credentials) {
        this.credentials = credentials;
        this.sheets = null;
        this.spreadsheetId = null;
        this.initialized = false;
    }

    async initialize(spreadsheetId) {
        try {
            const auth = new google.auth.GoogleAuth({
                credentials: this.credentials,
                scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
            });

            const authClient = await auth.getClient();
            this.sheets = google.sheets({ version: 'v4', auth: authClient });
            this.spreadsheetId = spreadsheetId;
            this.initialized = true;
        } catch (error) {
            throw new Error(`Failed to initialize Google Sheets: ${error.message}`);
        }
    }

    async getSettings(range = 'Sheet1!A2:C') {
        if (!this.initialized) {
            throw new Error('Service not initialized. Call initialize() first.');
        }

        try {
            const response = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: range
            });

            const rows = response.data.values || [];
            return rows.map(row => ({
                article: row[0] || '',
                threshold: parseInt(row[1]) || 10,
                fbsStock: parseInt(row[2]) || 100
            })).filter(item => item.article);
        } catch (error) {
            throw new Error(`Failed to get settings from Google Sheets: ${error.message}`);
        }
    }

    async validateSpreadsheet() {
        if (!this.initialized) {
            throw new Error('Service not initialized.');
        }

        try {
            const metadata = await this.sheets.spreadsheets.get({
                spreadsheetId: this.spreadsheetId
            });

            return {
                valid: true,
                title: metadata.data.properties.title,
                sheets: metadata.data.sheets.map(s => s.properties.title)
            };
        } catch (error) {
            return {
                valid: false,
                error: error.message
            };
        }
    }

    isInitialized() {
        return this.initialized;
    }
}

module.exports = { GoogleSheetsService };
