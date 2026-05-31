const express = require('express');
const router = express.Router();
const db = require('../db');
const evennessService = require('../services/evennessAnalysis');
const { successResponse, errorResponse, asyncHandler } = require('../middleware/responseHandler');

router.post('/', asyncHandler(async (req, res) => {
    const {
        water_temp, reel_speed, thread_tension, silk_quality, temp_quality,
        yield_rate, sericin_dissolution, thread_diameter, thread_hardness,
        thread_evenness, effective_tension, stress_index, break_count,
        elapsed_time, temp_advice, tension_advice, temp_in_optimum,
        temp_too_cold, temp_too_hot, diameter_history
    } = req.body;

    if (water_temp == null || reel_speed == null || thread_tension == null || silk_quality == null) {
        return res.status(400).json(errorResponse('缺少必要参数', 400));
    }

    db.run(
        `INSERT INTO silk_snapshots 
         (water_temp, reel_speed, thread_tension, silk_quality, temp_quality, yield_rate, 
          sericin_dissolution, thread_diameter, thread_hardness, thread_evenness, 
          effective_tension, stress_index, break_count, elapsed_time, temp_advice, 
          tension_advice, temp_in_optimum, temp_too_cold, temp_too_hot)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            water_temp, reel_speed, thread_tension, silk_quality, temp_quality || 0, yield_rate,
            sericin_dissolution, thread_diameter, thread_hardness || 0, thread_evenness || 100,
            effective_tension || 0, stress_index || 0, break_count || 0, elapsed_time || 0,
            temp_advice || '', tension_advice || '', temp_in_optimum ? 1 : 0,
            temp_too_cold ? 1 : 0, temp_too_hot ? 1 : 0
        ]
    );

    const snapshotId = db.getLastInsertId();

    if (diameter_history && Array.isArray(diameter_history)) {
        const analysis = evennessService.analyzeEvenness(
            diameter_history, break_count, temp_quality, water_temp
        );

        db.run(
            `INSERT INTO evenness_analysis 
             (snapshot_id, cv_value, evenness_grade, diameter_mean, diameter_std, 
              diameter_cv, break_count, quality_score, analysis_data)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                snapshotId,
                analysis.cv_value,
                analysis.evenness_grade,
                analysis.diameter_mean,
                analysis.diameter_std,
                analysis.diameter_cv,
                analysis.break_count,
                analysis.quality_score,
                JSON.stringify(analysis.analysis_details)
            ]
        );
    }

    res.json(successResponse({ id: snapshotId }, '快照保存成功'));
}));

router.get('/', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const rows = db.exec('SELECT * FROM silk_snapshots ORDER BY id DESC LIMIT ?', [limit]);
    res.json(successResponse(rows, `获取${rows.length}条快照记录`));
}));

router.get('/latest', asyncHandler(async (req, res) => {
    const row = db.queryOne('SELECT * FROM silk_snapshots ORDER BY id DESC LIMIT 1');
    res.json(successResponse(row, row ? '获取最新快照成功' : '暂无快照记录'));
}));

router.get('/:id', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const row = db.queryOne('SELECT * FROM silk_snapshots WHERE id = ?', [id]);
    if (!row) {
        return res.status(404).json(errorResponse('快照不存在', 404));
    }

    const analysis = db.queryOne('SELECT * FROM evenness_analysis WHERE snapshot_id = ? ORDER BY id DESC LIMIT 1', [id]);
    if (analysis && analysis.analysis_data) {
        try {
            analysis.analysis_details = JSON.parse(analysis.analysis_data);
            delete analysis.analysis_data;
        } catch (e) {
        }
    }

    res.json(successResponse({ snapshot: row, analysis }, '获取快照详情成功'));
}));

router.delete('/:id', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    db.run('DELETE FROM evenness_analysis WHERE snapshot_id = ?', [id]);
    db.run('DELETE FROM silk_snapshots WHERE id = ?', [id]);
    res.json(successResponse({ deleted: true }, '快照删除成功'));
}));

router.get('/:id/evenness-analysis', asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id);
    const analysis = db.queryOne('SELECT * FROM evenness_analysis WHERE snapshot_id = ? ORDER BY id DESC LIMIT 1', [id]);
    if (!analysis) {
        return res.status(404).json(errorResponse('该快照暂无匀度分析数据', 404));
    }

    if (analysis.analysis_data) {
        try {
            analysis.analysis_details = JSON.parse(analysis.analysis_data);
            delete analysis.analysis_data;
        } catch (e) {
        }
    }

    res.json(successResponse(analysis, '获取匀度分析成功'));
}));

module.exports = router;
