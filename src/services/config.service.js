require('dotenv').config();

class ConfigService {
    constructor() {
        this.config = this.loadConfig();
        this.validate();
    }

    loadConfig() {
        return {
            wb: {
                token: process.env.WB_TOKEN || '',
                apiBaseURL: process.env.WB_API_BASE_URL || 'https://suppliers-api.wildberries.ru',
                marketplaceURL: process.env.WB_MARKETPLACE_URL || 'https://marketplace-api.wildberries.ru',
                timeout: parseInt(process.env.WB_TIMEOUT) || 30000,
                retryAttempts: parseInt(process.env.WB_RETRY_ATTEMPTS) || 3,
                retryDelay: parseInt(process.env.WB_RETRY_DELAY) || 1000
            },
            googleSheets: {
                spreadsheetId: process.env.GOOGLE_SPREADSHEET_ID || '',
                range: process.env.GOOGLE_SHEETS_RANGE || 'Sheet1!A2:C',
                credentialsPath: process.env.GOOGLE_CREDENTIALS_PATH || './credentials.json'
            },
            monitoring: {
                interval: parseInt(process.env.MONITORING_INTERVAL) || 300000,
                autoSwitch: process.env.AUTO_SWITCH !== 'false',
                dryRun: process.env.DRY_RUN === 'true'
            },
            logging: {
                level: process.env.LOG_LEVEL || 'INFO'
            },
            server: {
                port: parseInt(process.env.PORT) || 3000,
                host: process.env.HOST || '0.0.0.0'
            }
        };
    }

    validate() {
        const errors = [];

        if (!this.config.wb.token && process.env.NODE_ENV === 'production') {
            errors.push('WB_TOKEN is required in production');
        }

        if (!this.config.googleSheets.spreadsheetId && process.env.NODE_ENV === 'production') {
            errors.push('GOOGLE_SPREADSHEET_ID is required in production');
        }

        if (this.config.monitoring.interval < 60000) {
            errors.push('MONITORING_INTERVAL must be at least 60000ms (1 minute)');
        }

        if (errors.length > 0) {
            throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
        }
    }

    get(path) {
        const keys = path.split('.');
        let value = this.config;

        for (const key of keys) {
            if (value === undefined || value === null) {
                return undefined;
            }
            value = value[key];
        }

        return value;
    }

    getAll() {
        return { ...this.config };
    }

    isDevelopment() {
        return process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
    }

    isProduction() {
        return process.env.NODE_ENV === 'production';
    }

    isTest() {
        return process.env.NODE_ENV === 'test';
    }
}

module.exports = { ConfigService };
