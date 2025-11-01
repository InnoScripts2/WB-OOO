const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { GoogleSheetsMock } = require('./mocks/google-sheets-mock');
const { SettingsMock } = require('./mocks/settings-mock');
const { WBAPI } = require('../src/api/WBAPI');
const { SettingsService } = require('../src/services/settings.service');
const { StocksAnalyzerService } = require('../src/services/stocks-analyzer.service');
const { FBSSwitcherService } = require('../src/services/fbs-switcher.service');
const { StocksMonitorService } = require('../src/services/stocks-monitor.service');
const { HealthCheckService } = require('../src/services/health-check.service');

class WBAPITestable extends WBAPI {
    constructor(mock) {
        super('test-token');
        this.mock = mock;
    }

    async makeRequest(url, method = 'GET', data = null) {
        if (url.includes('/api/v1/supplier/stocks')) {
            const params = new URLSearchParams(url.split('?')[1]);
            const dateFrom = params.get('dateFrom');
            return await this.mock.getStocks({ dateFrom });
        }
        if (url.includes('/content/v2/get/cards/list')) {
            return await this.mock.getContent();
        }
        if (url.includes('/api/v3/warehouses')) {
            return await this.mock.getWarehouses();
        }
        if (url.includes('/api/v3/stocks/') && method === 'PUT') {
            const warehouseId = url.split('/').pop();
            return await this.mock.updateStocks(warehouseId, data);
        }
        throw new Error('Unknown endpoint');
    }
}

async function runTest15() {
    const tf = new TestFramework();
    tf.trackModule('HealthCheckService');

    tf.test('HealthCheck: checkWBAPI проверяет доступность WB API', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');
        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const result = await healthCheck.checkWBAPI();

        tf.assertEqual(result.status, 'healthy');
    });

    tf.test('HealthCheck: checkGoogleSheets проверяет доступность Google Sheets', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');
        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const result = await healthCheck.checkGoogleSheets();

        tf.assertEqual(result.status, 'healthy');
    });

    tf.test('HealthCheck: checkMonitor проверяет состояние монитора', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');
        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const result = healthCheck.checkMonitor();

        tf.assertTrue(['healthy', 'starting', 'stopped'].includes(result.status));
    });

    tf.test('HealthCheck: getFullStatus возвращает полный статус', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');
        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const status = await healthCheck.getFullStatus();

        tf.assertTrue(status.hasOwnProperty('overall'));
        tf.assertTrue(status.hasOwnProperty('components'));
        tf.assertTrue(status.hasOwnProperty('stats'));
        tf.assertTrue(status.components.hasOwnProperty('wbApi'));
        tf.assertTrue(status.components.hasOwnProperty('googleSheets'));
        tf.assertTrue(status.components.hasOwnProperty('monitor'));
    });

    tf.test('HealthCheck: getSimpleStatus возвращает краткий статус', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');
        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const status = await healthCheck.getSimpleStatus();

        tf.assertTrue(status.hasOwnProperty('status'));
        tf.assertTrue(status.hasOwnProperty('timestamp'));
        tf.assertTrue(['healthy', 'unhealthy'].includes(status.status));
    });

    tf.test('HealthCheck: определяет unhealthy при недоступности WB API', async () => {
        const mockWB = new WBAPIMock();
        const mockGoogle = new GoogleSheetsMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPI('invalid-token');
        api.makeRequest = async () => { throw new Error('API error'); };

        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        await mockGoogle.initialize('test-id');

        const healthCheck = new HealthCheckService(monitor, api, mockGoogle);
        const result = await healthCheck.checkWBAPI();

        tf.assertEqual(result.status, 'unhealthy');
    });

    await tf.run();
}

runTest15();
