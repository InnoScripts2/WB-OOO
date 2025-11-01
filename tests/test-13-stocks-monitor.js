const { TestFramework } = require('./test-framework');
const { WBAPIMock } = require('./mocks/wb-api-mock');
const { SettingsMock } = require('./mocks/settings-mock');
const { WBAPI } = require('../src/api/WBAPI');
const { SettingsService } = require('../src/services/settings.service');
const { StocksAnalyzerService } = require('../src/services/stocks-analyzer.service');
const { FBSSwitcherService } = require('../src/services/fbs-switcher.service');
const { StocksMonitorService } = require('../src/services/stocks-monitor.service');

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

async function runTest13() {
    const tf = new TestFramework();
    tf.trackModule('StocksMonitorService');

    tf.test('StocksMonitor: initialize инициализирует сервис', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        settingsService.loadSettings(await mockSettings.getSettings());
        const result = await monitor.initialize();

        tf.assertTrue(result.success);
    });

    tf.test('StocksMonitor: runOnce выполняет полный цикл', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.updateThreshold('TEST-ART-002', 10);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher, {
            dryRun: true
        });

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const result = await monitor.runOnce();

        tf.assertTrue(result.success);
        tf.assertTrue(result.summary.total > 0);
    });

    tf.test('StocksMonitor: dry-run не выполняет переключение', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.updateThreshold('TEST-ART-002', 10);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher, {
            dryRun: true
        });

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const result = await monitor.runOnce();
        const stats = monitor.getStats();

        tf.assertTrue(result.success);
        tf.assertEqual(stats.totalSwitched, 0);
    });

    tf.test('StocksMonitor: autoSwitch=false не переключает', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        mockSettings.updateThreshold('TEST-ART-002', 10);

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher, {
            autoSwitch: false
        });

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        const result = await monitor.runOnce();
        const stats = monitor.getStats();

        tf.assertTrue(result.success);
        tf.assertEqual(stats.totalSwitched, 0);
    });

    tf.test('StocksMonitor: getStats возвращает статистику', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();
        await monitor.runOnce();

        const stats = monitor.getStats();

        tf.assertTrue(stats.hasOwnProperty('totalRuns'));
        tf.assertTrue(stats.hasOwnProperty('successfulRuns'));
        tf.assertTrue(stats.hasOwnProperty('failedRuns'));
        tf.assertTrue(stats.hasOwnProperty('totalSwitched'));
        tf.assertEqual(stats.totalRuns, 1);
        tf.assertEqual(stats.successfulRuns, 1);
    });

    tf.test('StocksMonitor: start запускает автоматический мониторинг', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher, {
            monitoringInterval: 100,
            dryRun: true
        });

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        monitor.start();

        await new Promise(resolve => setTimeout(resolve, 150));

        monitor.stop();

        const stats = monitor.getStats();
        tf.assertTrue(stats.totalRuns >= 1);
    });

    tf.test('StocksMonitor: stop останавливает мониторинг', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher, {
            monitoringInterval: 100
        });

        settingsService.loadSettings(await mockSettings.getSettings());
        await monitor.initialize();

        monitor.start();
        await new Promise(resolve => setTimeout(resolve, 50));
        monitor.stop();

        const stats1 = monitor.getStats();
        const runs1 = stats1.totalRuns;

        await new Promise(resolve => setTimeout(resolve, 200));

        const stats2 = monitor.getStats();
        const runs2 = stats2.totalRuns;

        tf.assertEqual(runs1, runs2);
    });

    tf.test('StocksMonitor: setMonitoringInterval изменяет интервал', async () => {
        const mockWB = new WBAPIMock();
        const mockSettings = new SettingsMock();

        const api = new WBAPITestable(mockWB);
        const settingsService = new SettingsService();
        const analyzer = new StocksAnalyzerService(settingsService);
        const switcher = new FBSSwitcherService(api);
        const monitor = new StocksMonitorService(api, settingsService, analyzer, switcher);

        monitor.setMonitoringInterval(120000);

        tf.assertEqual(monitor.options.monitoringInterval, 120000);
    });

    await tf.run();
}

runTest13();
