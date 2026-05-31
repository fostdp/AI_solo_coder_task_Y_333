const express = require('express');
const router = express.Router();
const evennessService = require('../services/evennessAnalysis');
const db = require('../db');
const { successResponse, errorResponse, asyncHandler } = require('../middleware/responseHandler');

router.post('/analyze', asyncHandler(async (req, res) => {
    const { diameter_history, break_count, temp_quality, water_temp } = req.body;

    if (!diameter_history || !Array.isArray(diameter_history) || diameter_history.length < 5) {
        return res.status(400).json(errorResponse('diameter_history 必须是至少包含5个元素的数组', 400));
    }

    const analysis = evennessService.analyzeEvenness(
        diameter_history,
        break_count || 0,
        temp_quality || 100,
        water_temp || 60
    );

    res.json(successResponse(analysis, '匀度分析完成'));
}));

router.get('/cv-calculate', asyncHandler(async (req, res) => {
    const { values } = req.query;
    if (!values) {
        return res.status(400).json(errorResponse('请提供 values 参数（逗号分隔的数值）', 400));
    }

    const diameterHistory = values.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v));

    if (diameterHistory.length < 5) {
        return res.status(400).json(errorResponse('至少需要5个有效数值', 400));
    }

    const result = evennessService.calculateCV(diameterHistory);
    const grade = evennessService.gradeEvenness(result.cv);

    res.json(successResponse({
        input_count: diameterHistory.length,
        cv_result: result,
        grade_result: grade,
        interpretation: {
            description: grade.description,
            cv_value: result.cv.toFixed(2) + '%',
            mean: result.mean.toFixed(2) + 'μm',
            std_dev: result.std.toFixed(2) + 'μm'
        }
    }, 'CV值计算完成'));
}));

router.get('/grade-standards', asyncHandler(async (req, res) => {
    const standards = {
        grades: [
            { grade: 'A', cv_max: 1.5, description: '特级：条干极匀，古代贡品标准', equivalent: '汉代素纱、宋代缂丝' },
            { grade: 'B', cv_max: 2.5, description: '甲级：条干均匀，上品丝绸', equivalent: '唐代绫罗、明代宋锦' },
            { grade: 'C', cv_max: 4.0, description: '乙级：条干尚匀，普通丝绸', equivalent: '清代普通杭罗' },
            { grade: 'D', cv_max: 6.0, description: '丙级：条干不匀，次品', equivalent: '民间粗绸' },
            { grade: 'E', cv_max: Infinity, description: '不合格：条干严重不匀', equivalent: '未达到古代丝绸质量标准' }
        ],
        historical_reference: '《天工开物·乃服》记载："凡茧，惟川、陕、浙、闽为最，他处止供织绵，不供罗绮。" 表明古代对蚕茧产地和缫丝质量有严格区分。',
        cv_interpretation: 'CV值（变异系数）= 标准差 / 平均值 × 100%，反映丝线直径的相对波动程度。CV值越小，条干越均匀。'
    };

    res.json(successResponse(standards, '匀度分级标准'));
}));

router.post('/trend', asyncHandler(async (req, res) => {
    const { history } = req.body;

    if (!history || !Array.isArray(history) || history.length < 10) {
        return res.status(400).json(errorResponse('history 必须是至少包含10个元素的数组', 400));
    }

    const result = evennessService.analyzeQualityTrend(history);
    res.json(successResponse(result, result.valid ? '质量趋势分析完成' : '趋势分析数据不足'));
}));

router.get('/history', asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 50;
    const rows = db.exec('SELECT * FROM evenness_analysis ORDER BY id DESC LIMIT ?', [limit]);

    for (const row of rows) {
        if (row.analysis_data) {
            try {
                row.analysis_details = JSON.parse(row.analysis_data);
                delete row.analysis_data;
            } catch (e) {
            }
        }
    }

    res.json(successResponse(rows, `获取${rows.length}条匀度分析历史`));
}));

module.exports = router;
