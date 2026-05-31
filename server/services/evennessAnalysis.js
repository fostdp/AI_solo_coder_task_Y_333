const config = require('../config');

class EvennessAnalysisService {
    calculateCV(diameterHistory) {
        if (!diameterHistory || diameterHistory.length < 5) {
            return { cv: 0, mean: 0, std: 0, valid: false };
        }

        const n = diameterHistory.length;
        const mean = diameterHistory.reduce((a, b) => a + b, 0) / n;
        const variance = diameterHistory.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
        const std = Math.sqrt(variance);
        const cv = (std / Math.max(mean, 0.001)) * 100;

        return { cv, mean, std, valid: true };
    }

    gradeEvenness(cv) {
        const grades = config.EVENNESS_CV_GRADES;
        if (cv <= grades.A) return { grade: 'A', description: '特级：条干极匀，古代贡品标准' };
        if (cv <= grades.B) return { grade: 'B', description: '甲级：条干均匀，上品丝绸' };
        if (cv <= grades.C) return { grade: 'C', description: '乙级：条干尚匀，普通丝绸' };
        if (cv <= grades.D) return { grade: 'D', description: '丙级：条干不匀，次品' };
        return { grade: 'E', description: '不合格：条干严重不匀' };
    }

    analyzeEvenness(diameterHistory, breakCount, tempQuality, waterTemp) {
        const cvResult = this.calculateCV(diameterHistory);
        const gradeResult = this.gradeEvenness(cvResult.cv);

        let qualityScore = 100;
        qualityScore -= cvResult.cv * 8;
        qualityScore -= breakCount * 2;
        qualityScore = Math.max(0, Math.min(100, qualityScore));
        qualityScore *= (tempQuality || 100) / 100;

        const detailedAnalysis = {
            cv_value: cvResult.cv,
            evenness_grade: gradeResult.grade,
            diameter_mean: cvResult.mean,
            diameter_std: cvResult.std,
            diameter_cv: cvResult.cv,
            break_count: breakCount || 0,
            quality_score: Math.round(qualityScore * 10) / 10,
            temp_factor: tempQuality || 100,
            water_temp: waterTemp,
            analysis_details: {
                diameter_variation: this._analyzeDiameterVariation(diameterHistory, cvResult.mean, cvResult.std),
                break_impact: this._analyzeBreakImpact(breakCount),
                temp_impact: this._analyzeTempImpact(waterTemp, tempQuality),
                overall_assessment: gradeResult.description
            },
            suggestions: this._generateEvennessSuggestions(cvResult, breakCount, waterTemp, tempQuality),
            historical_comparison: this._compareWithAncientStandards(cvResult.cv)
        };

        return detailedAnalysis;
    }

    _analyzeDiameterVariation(diameterHistory, mean, std) {
        if (!mean) return { level: 'unknown', description: '数据不足' };

        const max = Math.max(...diameterHistory);
        const min = Math.min(...diameterHistory);
        const range = max - min;
        const relativeRange = (range / mean) * 100;

        if (relativeRange < 10) return { level: 'excellent', range_pct: relativeRange, description: '直径波动极小' };
        if (relativeRange < 20) return { level: 'good', range_pct: relativeRange, description: '直径波动较小' };
        if (relativeRange < 35) return { level: 'fair', range_pct: relativeRange, description: '直径波动明显' };
        return { level: 'poor', range_pct: relativeRange, description: '直径波动剧烈' };
    }

    _analyzeBreakImpact(breakCount) {
        if (breakCount === 0) return { level: 'none', description: '无断丝，缫丝顺畅' };
        if (breakCount <= 2) return { level: 'minor', description: '断丝极少，影响有限' };
        if (breakCount <= 5) return { level: 'moderate', description: '断丝较多，影响条干' };
        return { level: 'severe', description: '断丝频繁，条干严重受损' };
    }

    _analyzeTempImpact(waterTemp, tempQuality) {
        if (tempQuality >= 90) return { level: 'optimal', description: '水温适宜，丝胶溶解完美' };
        if (tempQuality >= 70) return { level: 'good', description: '水温基本适宜' };
        if (tempQuality >= 50) return { level: 'fair', description: '水温偏离最佳区间' };
        return { level: 'poor', description: '水温严重偏离，丝胶溶解异常' };
    }

    _generateEvennessSuggestions(cvResult, breakCount, waterTemp, tempQuality) {
        const suggestions = [];

        if (cvResult.cv > 4) {
            suggestions.push('降低抽丝速度，减少丝线张力波动');
            suggestions.push('检查缫丝锅水温稳定性，保持恒温');
        }

        if (breakCount > 3) {
            suggestions.push('检查蚕茧品质，淘汰劣质蚕茧');
            suggestions.push('适当降低抽丝张力');
        }

        if (tempQuality < 70) {
            if (waterTemp < 55) {
                suggestions.push('提高缫丝水温至60-65°C最佳区间');
            } else if (waterTemp > 75) {
                suggestions.push('降低缫丝水温至60-65°C最佳区间');
            }
        }

        if (suggestions.length === 0) {
            suggestions.push('当前工艺条件良好，继续保持');
        }

        return suggestions;
    }

    _compareWithAncientStandards(cv) {
        return {
            comparable_to_grade: cv <= 2.5 ? 'A（贡品级）' : cv <= 4 ? 'B（上品级）' : cv <= 6 ? 'C（普通级）' : 'D（次品级）',
            historical_note: cv <= 2.5 ? '达到"细匀净白"的古代最高标准' :
                             cv <= 4 ? '符合古代上等丝绸标准' :
                             cv <= 6 ? '达到古代普通丝绸要求' : '未达到古代丝绸质量标准',
            dynasty_equivalent: cv <= 2.5 ? '汉代素纱、宋代缂丝级别' :
                               cv <= 4 ? '唐代绫罗、明代宋锦级别' :
                               cv <= 6 ? '清代普通杭罗级别' : '民间粗绸级别'
        };
    }

    analyzeQualityTrend(historyData) {
        if (!historyData || historyData.length < 10) {
            return { valid: false, message: '数据不足，无法进行趋势分析' };
        }

        const n = historyData.length;
        const half = Math.floor(n / 2);

        const firstHalf = historyData.slice(0, half);
        const secondHalf = historyData.slice(half);

        const avg = (arr, key) => arr.reduce((a, b) => a + (b[key] || 0), 0) / arr.length;

        const firstQuality = avg(firstHalf, 'silk_quality');
        const secondQuality = avg(secondHalf, 'silk_quality');
        const firstEvenness = avg(firstHalf, 'thread_evenness');
        const secondEvenness = avg(secondHalf, 'thread_evenness');
        const firstTemp = avg(firstHalf, 'water_temp');
        const secondTemp = avg(secondHalf, 'water_temp');

        const qualityChange = ((secondQuality - firstQuality) / Math.max(firstQuality, 1)) * 100;
        const evennessChange = ((secondEvenness - firstEvenness) / Math.max(firstEvenness, 1)) * 100;

        const getTrend = (change) => {
            if (change > 5) return { trend: 'improving', change_pct: change, description: '显著提升' };
            if (change > 1) return { trend: 'slight_improvement', change_pct: change, description: '略有提升' };
            if (change > -1) return { trend: 'stable', change_pct: change, description: '保持稳定' };
            if (change > -5) return { trend: 'slight_decline', change_pct: change, description: '略有下降' };
            return { trend: 'declining', change_pct: change, description: '显著下降' };
        };

        const qualityTrend = getTrend(qualityChange);
        const evennessTrend = getTrend(evennessChange);

        let suggestion = '继续监测工艺参数变化';
        if (qualityTrend.trend === 'declining') {
            suggestion = '丝质下降明显，建议检查水温、张力等参数是否偏离最佳区间';
        } else if (evennessTrend.trend === 'declining') {
            suggestion = '条干匀度下降，建议降低抽丝速度或检查蚕茧品质';
        } else if (qualityTrend.trend === 'improving' && evennessTrend.trend === 'improving') {
            suggestion = '工艺参数优化效果显著，建议记录当前参数作为标准工艺';
        }

        return {
            valid: true,
            avg_quality: Math.round(avg(historyData, 'silk_quality') * 10) / 10,
            avg_evenness: Math.round(avg(historyData, 'thread_evenness') * 10) / 10,
            avg_temp: Math.round(avg(historyData, 'water_temp') * 10) / 10,
            quality_trend: qualityTrend,
            evenness_trend: evennessTrend,
            suggestion,
            data_points: n,
            analysis_window: {
                first_half_avg_quality: Math.round(firstQuality * 10) / 10,
                second_half_avg_quality: Math.round(secondQuality * 10) / 10,
                first_half_avg_temp: Math.round(firstTemp * 10) / 10,
                second_half_avg_temp: Math.round(secondTemp * 10) / 10
            },
            recommendations: this._generateTrendRecommendations(qualityTrend, evennessTrend, avg(historyData, 'water_temp'))
        };
    }

    _generateTrendRecommendations(qualityTrend, evennessTrend, avgTemp) {
        const recommendations = [];

        if (qualityTrend.trend === 'declining') {
            recommendations.push('立即检查水温，确保在60-70°C最佳区间');
            recommendations.push('检查抽丝张力是否过高导致断丝增加');
            recommendations.push('检查蚕茧来源是否更换，确保品质稳定');
        }

        if (evennessTrend.trend === 'declining') {
            recommendations.push('适当降低抽丝速度，减少张力波动');
            recommendations.push('检查缫丝锅加热系统，保持水温恒定');
            recommendations.push('检查集绪器是否磨损，影响丝线集束');
        }

        if (avgTemp < 55) {
            recommendations.push('当前平均水温偏低，建议提高至60-65°C');
        } else if (avgTemp > 75) {
            recommendations.push('当前平均水温偏高，建议降低至60-65°C');
        }

        if (recommendations.length === 0) {
            recommendations.push('当前工艺稳定，继续保持并记录优质参数');
        }

        return recommendations;
    }
}

module.exports = new EvennessAnalysisService();
