const express = require('express');
const router = express.Router();
const db = require('../db');
const { successResponse, errorResponse, asyncHandler } = require('../middleware/responseHandler');

router.get('/varieties', asyncHandler(async (req, res) => {
    const dynasty = req.query.dynasty;
    const origin = req.query.origin;

    let sql = 'SELECT * FROM ancient_silk_varieties WHERE 1=1';
    const params = [];

    if (dynasty) {
        sql += ' AND dynasty = ?';
        params.push(dynasty);
    }
    if (origin) {
        sql += ' AND origin LIKE ?';
        params.push(`%${origin}%`);
    }

    sql += ' ORDER BY id';

    const rows = db.exec(sql, params);
    res.json(successResponse(rows, `获取${rows.length}个古代丝绸品种`));
}));

router.get('/varieties/:id', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const row = db.queryOne('SELECT * FROM ancient_silk_varieties WHERE id = ?', [id]);
    if (!row) {
        return res.status(404).json(errorResponse('丝绸品种不存在', 404));
    }
    res.json(successResponse(row, '获取丝绸品种详情成功'));
}));

router.get('/process-standards', asyncHandler(async (req, res) => {
    const dynasty = req.query.dynasty;

    let sql = 'SELECT * FROM ancient_process_standards WHERE 1=1';
    const params = [];

    if (dynasty) {
        sql += ' AND dynasty = ?';
        params.push(dynasty);
    }

    sql += ' ORDER BY id';

    const rows = db.exec(sql, params);
    res.json(successResponse(rows, `获取${rows.length}条古代工艺标准`));
}));

router.get('/process-standards/:id', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const row = db.queryOne('SELECT * FROM ancient_process_standards WHERE id = ?', [id]);
    if (!row) {
        return res.status(404).json(errorResponse('工艺标准不存在', 404));
    }
    res.json(successResponse(row, '获取工艺标准详情成功'));
}));

router.get('/match-params', asyncHandler(async (req, res) => {
    const { temp, speed, tension } = req.query;

    if (temp == null) {
        return res.status(400).json(errorResponse('请提供水温参数 temp', 400));
    }

    const waterTemp = parseFloat(temp);
    const reelSpeed = speed ? parseFloat(speed) : null;
    const threadTension = tension ? parseFloat(tension) : null;

    const allVarieties = db.exec('SELECT * FROM ancient_silk_varieties');

    const matches = allVarieties.map(v => {
        let score = 0;
        let reasons = [];

        if (waterTemp >= v.optimal_temp_min && waterTemp <= v.optimal_temp_max) {
            score += 50;
            reasons.push(`水温${waterTemp}°C匹配${v.name}最佳区间`);
        } else {
            const diff = Math.min(
                Math.abs(waterTemp - v.optimal_temp_min),
                Math.abs(waterTemp - v.optimal_temp_max)
            );
            score += Math.max(0, 50 - diff * 5);
            reasons.push(`水温偏离${v.name}最佳区间${diff}°C`);
        }

        if (reelSpeed !== null && v.optimal_speed) {
            const speedDiff = Math.abs(reelSpeed - v.optimal_speed);
            score += Math.max(0, 25 - speedDiff);
            if (speedDiff < 10) {
                reasons.push(`抽丝速度匹配${v.name}推荐值`);
            }
        }

        if (threadTension !== null && v.optimal_tension) {
            const tensionDiff = Math.abs(threadTension - v.optimal_tension);
            score += Math.max(0, 25 - tensionDiff);
            if (tensionDiff < 10) {
                reasons.push(`丝线张力匹配${v.name}推荐值`);
            }
        }

        return {
            variety: v,
            match_score: Math.round(Math.min(100, score)),
            match_reasons: reasons
        };
    }).sort((a, b) => b.match_score - a.match_score);

    res.json(successResponse({
        current_params: { water_temp: waterTemp, reel_speed: reelSpeed, thread_tension: threadTension },
        matches: matches.slice(0, 5),
        best_match: matches[0]
    }, '古代工艺匹配分析完成'));
}));

router.get('/dynasty-summary', asyncHandler(async (req, res) => {
    const dynasties = ['西汉', '唐代', '宋代', '明代', '清代'];
    const summary = [];

    for (const dynasty of dynasties) {
        const varieties = db.exec('SELECT * FROM ancient_silk_varieties WHERE dynasty = ?', [dynasty]);
        const standards = db.exec('SELECT * FROM ancient_process_standards WHERE dynasty = ?', [dynasty]);

        if (varieties.length > 0 || standards.length > 0) {
            summary.push({
                dynasty,
                silk_varieties: varieties,
                process_standards: standards,
                count: {
                    varieties: varieties.length,
                    standards: standards.length
                }
            });
        }
    }

    res.json(successResponse(summary, '朝代工艺总结完成'));
}));

module.exports = router;
