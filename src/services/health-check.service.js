class HealthCheckService {
    constructor(monitor, wbApi, googleSheets) {
        this.monitor = monitor;
        this.wbApi = wbApi;
        this.googleSheets = googleSheets;
    }

    async checkWBAPI() {
        try {
            await this.wbApi.getWarehouses();
            return { status: 'healthy', message: 'WB API accessible' };
        } catch (error) {
            return { status: 'unhealthy', message: error.message };
        }
    }

    async checkGoogleSheets() {
        try {
            if (!this.googleSheets.isInitialized()) {
                return { status: 'unhealthy', message: 'Google Sheets not initialized' };
            }

            const validation = await this.googleSheets.validateSpreadsheet();

            if (validation.valid) {
                return { status: 'healthy', message: 'Google Sheets accessible' };
            } else {
                return { status: 'unhealthy', message: validation.error };
            }
        } catch (error) {
            return { status: 'unhealthy', message: error.message };
        }
    }

    checkMonitor() {
        const stats = this.monitor.getStats();

        if (stats.totalRuns === 0) {
            return { status: 'starting', message: 'Monitor not yet run' };
        }

        if (stats.failedRuns > stats.successfulRuns) {
            return { status: 'degraded', message: 'More failed runs than successful' };
        }

        if (stats.isRunning) {
            return { status: 'healthy', message: 'Monitor running normally' };
        } else {
            return { status: 'stopped', message: 'Monitor not running' };
        }
    }

    async getFullStatus() {
        const wbApi = await this.checkWBAPI();
        const googleSheets = await this.checkGoogleSheets();
        const monitor = this.checkMonitor();
        const stats = this.monitor.getStats();

        const overallHealthy =
            wbApi.status === 'healthy' &&
            googleSheets.status === 'healthy' &&
            (monitor.status === 'healthy' || monitor.status === 'starting');

        return {
            overall: overallHealthy ? 'healthy' : 'unhealthy',
            timestamp: new Date().toISOString(),
            components: {
                wbApi,
                googleSheets,
                monitor
            },
            stats: {
                totalRuns: stats.totalRuns,
                successfulRuns: stats.successfulRuns,
                failedRuns: stats.failedRuns,
                totalSwitched: stats.totalSwitched,
                lastRun: stats.lastRun
            }
        };
    }

    async getSimpleStatus() {
        const full = await this.getFullStatus();
        return {
            status: full.overall,
            timestamp: full.timestamp
        };
    }
}

module.exports = { HealthCheckService };
