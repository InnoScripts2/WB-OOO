const express = require('express');
const { Logger } = require('./utils/logger');

class Server {
    constructor(configService, healthCheckService, monitorService) {
        this.config = configService;
        this.healthCheck = healthCheckService;
        this.monitor = monitorService;
        this.logger = new Logger(this.config.get('logging.level'));
        this.app = express();
        this.server = null;

        this.setupMiddleware();
        this.setupRoutes();
    }

    setupMiddleware() {
        this.app.use(express.json());

        this.app.use((req, res, next) => {
            this.logger.debug(`${req.method} ${req.path}`);
            next();
        });
    }

    setupRoutes() {
        this.app.get('/', (req, res) => {
            res.json({
                name: 'WB Stocks FBO/FBS Automation',
                version: '1.0.0',
                status: 'running'
            });
        });

        this.app.get('/health', async (req, res) => {
            try {
                const status = await this.healthCheck.getSimpleStatus();
                const httpCode = status.status === 'healthy' ? 200 : 503;
                res.status(httpCode).json(status);
            } catch (error) {
                res.status(500).json({ status: 'error', message: error.message });
            }
        });

        this.app.get('/health/full', async (req, res) => {
            try {
                const status = await this.healthCheck.getFullStatus();
                res.json(status);
            } catch (error) {
                res.status(500).json({ status: 'error', message: error.message });
            }
        });

        this.app.get('/stats', (req, res) => {
            const stats = this.monitor.getStats();
            res.json(stats);
        });

        this.app.post('/monitor/run', async (req, res) => {
            try {
                const result = await this.monitor.runOnce();
                res.json(result);
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });

        this.app.post('/monitor/start', (req, res) => {
            try {
                this.monitor.start();
                res.json({ success: true, message: 'Monitor started' });
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });

        this.app.post('/monitor/stop', (req, res) => {
            try {
                this.monitor.stop();
                res.json({ success: true, message: 'Monitor stopped' });
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });

        this.app.get('*', (req, res) => {
            res.status(404).json({ error: 'Not Found' });
        });
    }

    start() {
        const port = this.config.get('server.port');
        const host = this.config.get('server.host');

        return new Promise((resolve) => {
            this.server = this.app.listen(port, host, () => {
                this.logger.info(`🚀 Server started at http://${host}:${port}`);
                resolve();
            });
        });
    }

    async stop() {
        if (this.server) {
            return new Promise((resolve) => {
                this.server.close(() => {
                    this.logger.info('🛑 Server stopped');
                    resolve();
                });
            });
        }
    }
}

module.exports = { Server };
