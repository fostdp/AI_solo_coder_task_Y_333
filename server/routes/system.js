const express = require('express');
const router = express.Router();
const db = require('../db');
const packageJson = require('../../package.json');
const { successResponse, asyncHandler } = require('../middleware/responseHandler');

router.get('/health', asyncHandler(async (req, res) => {
    const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: packageJson.version,
        uptime: process.uptime(),
        database: db.initialized ? 'connected' : 'disconnected',
        memory: {
            rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
            heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB'
        }
    };
    res.json(successResponse(health, '系统健康'));
}));

router.get('/info', asyncHandler(async (req, res) => {
    const info = {
        name: packageJson.name,
        version: packageJson.version,
        description: packageJson.description,
        api_endpoints: {
            params: '/api/params',
            snapshots: '/api/snapshots',
            quality_history: '/api/quality-history',
            ancient_silk: '/api/ancient-silk',
            evenness: '/api/evenness',
            logs: '/api/logs'
        },
        database_tables: [
            'process_params',
            'silk_snapshots',
            'silk_quality_history',
            'ancient_silk_varieties',
            'ancient_process_standards',
            'evenness_analysis',
            'quality_trend_analysis',
            'api_request_log'
        ],
        features: [
            '古代缫丝物理模型（丝胶溶解、张力控制、卷绕过程）',
            'Canvas实时动画（缫丝车、蚕茧、丝线动态效果）',
            '水温-丝质时间序列存储与分析',
            '条干匀度CV值计算与分级',
            '古代丝绸品种与工艺标准数据库',
            '质量趋势分析与工艺建议'
        ]
    };
    res.json(successResponse(info, '系统信息'));
}));

router.get('/logs', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    const rows = db.exec('SELECT * FROM api_request_log ORDER BY id DESC LIMIT ?', [limit]);
    res.json(successResponse(rows, `获取${rows.length}条API请求日志`));
}));

router.get('/stats', asyncHandler(async (req, res) => {
    const tables = [
        'process_params',
        'silk_snapshots',
        'silk_quality_history',
        'ancient_silk_varieties',
        'ancient_process_standards',
        'evenness_analysis'
    ];

    const stats = {};
    for (const table of tables) {
        const result = db.exec(`SELECT COUNT(*) as count FROM ${table}`);
        stats[table] = result[0].count;
    }

    const recentErrors = db.exec(
        `SELECT * FROM api_request_log WHERE status_code >= 400 ORDER BY id DESC LIMIT 10`
    );

    const avgResponse = db.exec(
        `SELECT AVG(response_time) as avg_time FROM api_request_log WHERE id > (SELECT MAX(id) - 100 FROM api_request_log)`
    );

    res.json(successResponse({
        record_counts: stats,
        recent_errors: recentErrors,
        avg_response_time_ms: avgResponse[0]?.avg_time || 0,
        server_uptime: process.uptime()
    }, '系统统计数据'));
}));

module.exports = router;
