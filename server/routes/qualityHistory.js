const express = require('express');
const router = express.Router();
const db = require('../db');
const evennessService = require('../services/evennessAnalysis');
const { successResponse, errorResponse, asyncHandler } = require('../middleware/responseHandler');

router.post('/', asyncHandler(async (req, res) => {
    const { history } = req.body;
    if (!Array.isArray(history) || history.length === 0) {
        return res.status(400).json(errorResponse('无效的历史数据', 400));
    }

    const stmt = db.db.prepare(
        `INSERT INTO silk_quality_history (timestamp, water_temp, silk_quality, thread_evenness, reel_speed, thread_tension)
         VALUES (?, ?, ?, ?, ?, ?)`
    );

    const toInsert = history.slice(-100);
    for (const p of toInsert) {
        stmt.run([p.timestamp, p.water_temp, p.silk_quality, p.thread_evenness, p.reel_speed, p.thread_tension]);
    }
    stmt.free();
    db.save();

    res.json(successResponse({ inserted: toInsert.length }, `批量插入${toInsert.length}条历史记录成功`));
}));

router.get('/', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 200;
    const rows = db.exec('SELECT * FROM silk_quality_history ORDER BY id DESC LIMIT ?', [limit]);
    res.json(successResponse(rows.reverse(), `获取${rows.length}条历史记录`));
}));

router.get('/latest', asyncHandler(async (req, res) => {
    const row = db.queryOne('SELECT * FROM silk_quality_history ORDER BY id DESC LIMIT 1');
    res.json(successResponse(row, row ? '获取最新历史记录成功' : '暂无历史记录'));
}));

router.get('/trend', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    const rows = db.exec('SELECT * FROM silk_quality_history ORDER BY id DESC LIMIT ?', [limit]);

    if (rows.length < 10) {
        return res.json(successResponse({ valid: false, message: '数据不足，需要至少10条记录' }, '数据不足'));
    }

    const history = rows.reverse();
    const trendAnalysis = evennessService.analyzeQualityTrend(history);

    if (trendAnalysis.valid) {
        db.run(
            `INSERT INTO quality_trend_analysis 
             (time_window, avg_quality, avg_evenness, avg_temp, quality_trend, 
              evenness_trend, suggestion, data_points, start_time, end_time)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                `最近${limit}条`,
                trendAnalysis.avg_quality,
                trendAnalysis.avg_evenness,
                trendAnalysis.avg_temp,
                trendAnalysis.quality_trend.trend,
                trendAnalysis.evenness_trend.trend,
                trendAnalysis.suggestion,
                trendAnalysis.data_points,
                history[0].created_at,
                history[history.length - 1].created_at
            ]
        );
    }

    res.json(successResponse(trendAnalysis, trendAnalysis.valid ? '趋势分析成功' : '趋势分析数据不足'));
}));

router.get('/stats', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const rows = db.exec('SELECT * FROM silk_quality_history ORDER BY id DESC LIMIT ?', [limit]);

    if (rows.length === 0) {
        return res.json(successResponse(null, '暂无统计数据'));
    }

    const qualityValues = rows.map(r => r.silk_quality);
    const evennessValues = rows.map(r => r.thread_evenness);
    const tempValues = rows.map(r => r.water_temp);

    const stats = {
        data_points: rows.length,
        quality: {
            avg: Math.round(qualityValues.reduce((a, b) => a + b, 0) / rows.length * 10) / 10,
            max: Math.round(Math.max(...qualityValues) * 10) / 10,
            min: Math.round(Math.min(...qualityValues) * 10) / 10
        },
        evenness: {
            avg: Math.round(evennessValues.reduce((a, b) => a + b, 0) / rows.length * 10) / 10,
            max: Math.round(Math.max(...evennessValues) * 10) / 10,
            min: Math.round(Math.min(...evennessValues) * 10) / 10
        },
        water_temp: {
            avg: Math.round(tempValues.reduce((a, b) => a + b, 0) / rows.length * 10) / 10,
            max: Math.round(Math.max(...tempValues) * 10) / 10,
            min: Math.round(Math.min(...tempValues) * 10) / 10
        }
    };

    res.json(successResponse(stats, '统计数据计算成功'));
}));

module.exports = router;
