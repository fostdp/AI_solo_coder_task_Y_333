const express = require('express');
const router = express.Router();
const db = require('../db');
const { successResponse, errorResponse, asyncHandler } = require('../middleware/responseHandler');

router.post('/', asyncHandler(async (req, res) => {
    const { water_temp, reel_speed, thread_tension } = req.body;
    if (water_temp == null || reel_speed == null || thread_tension == null) {
        return res.status(400).json(errorResponse('缺少必要参数：water_temp, reel_speed, thread_tension', 400));
    }

    db.run(
        'INSERT INTO process_params (water_temp, reel_speed, thread_tension) VALUES (?, ?, ?)',
        [water_temp, reel_speed, thread_tension]
    );

    res.json(successResponse({ saved: true }, '参数保存成功'));
}));

router.get('/', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const rows = db.exec('SELECT * FROM process_params ORDER BY id DESC LIMIT ?', [limit]);
    res.json(successResponse(rows, `获取${rows.length}条参数记录`));
}));

router.get('/latest', asyncHandler(async (req, res) => {
    const row = db.queryOne('SELECT * FROM process_params ORDER BY id DESC LIMIT 1');
    res.json(successResponse(row, row ? '获取最新参数成功' : '暂无参数记录'));
}));

module.exports = router;
