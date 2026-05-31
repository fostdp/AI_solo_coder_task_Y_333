class SericinDissolution {
    constructor() {
        this.optimumTemp = 65;
        this.minTemp = 35;
        this.maxTemp = 95;
        this.Ea_R = 4500;
    }

    calcSolubilityCurve(temp) {
        const T_kelvin = temp + 273.15;
        const T_ref = 40 + 273.15;
        const k_ref = 0.02;
        const arrhenius = k_ref * Math.exp(-this.Ea_R * (1 / T_kelvin - 1 / T_ref));

        const tempDiff = Math.abs(temp - this.optimumTemp);
        const optimumFactor = Math.max(0.3, 1 - tempDiff * 0.015);

        return {
            rate: Math.min(0.18, arrhenius * optimumFactor),
            arrhenius,
            optimumFactor,
            inOptimumRange: temp >= 55 && temp <= 75,
            tooCold: temp < this.minTemp,
            tooHot: temp > this.maxTemp
        };
    }

    calcResidualSericin(dissolutionRate) {
        return Math.max(0, 1 - dissolutionRate / 0.08);
    }

    calcHardness(dissolutionRate, temp) {
        const residual = this.calcResidualSericin(dissolutionRate);
        const tempHardening = Math.max(0, (this.optimumTemp - temp) / this.optimumTemp);
        const coldBrittleness = temp < 45 ? (45 - temp) * 0.01 : 0;
        return Math.max(0, Math.min(100, residual * 45 + tempHardening * 45 + coldBrittleness * 10));
    }

    getTempAdvice(temp) {
        if (temp < 45) return '低温：丝胶溶解不足，丝线发硬易碎';
        if (temp < 55) return '偏低：丝胶溶解缓慢，影响抽丝效率';
        if (temp <= 75) return '适宜：古缫丝最佳温度区间';
        if (temp <= 85) return '偏高：丝胶过度溶解，丝线强度下降';
        return '过高：丝胶大量流失，丝线脆弱易断';
    }
}

class TensionControl {
    constructor() {
        this.baseTension = 50;
        this.optimalTension = 45;
    }

    calcEffectiveTension(baseTension, reelSpeed, threadHardness) {
        const speedAmplification = 1 + Math.pow(reelSpeed / 50, 1.8) * 0.7;
        const hardnessStiffness = 1 + threadHardness * 0.004;
        return baseTension * speedAmplification * hardnessStiffness;
    }

    calcStressIndex(effectiveTension, threadDiameter) {
        const crossSection = Math.PI * Math.pow(threadDiameter / 2, 2);
        return effectiveTension / Math.max(1, crossSection);
    }

    calcBreakProbability(effectiveTension, speed, sericinRate, hardness, stressIndex) {
        const tensionStress = Math.pow(effectiveTension / 50, 3);
        const speedStress = Math.pow(speed / 50, 2.8);
        const sericinWeakness = 1 + sericinRate * 6;
        const brittleness = 1 + Math.max(0, hardness - 40) * 0.04;
        const stressFactor = 1 + Math.max(0, stressIndex - 0.5) * 0.5;

        return Math.min(0.2, 0.0025 * tensionStress * speedStress * sericinWeakness * brittleness * stressFactor);
    }

    getTensionAdvice(effectiveTension) {
        if (effectiveTension < 40) return '松弛：丝线易打滑，卷绕不紧密';
        if (effectiveTension < 70) return '适中：古缫丝理想张力范围';
        if (effectiveTension < 100) return '偏紧：丝线被拉长，直径偏细';
        return '过紧：断丝风险极高';
    }
}

class ReelingProcess {
    constructor() {
        this.baseDiameter = 20;
        this.qualityHistory = [];
        this.maxHistory = 300;
    }

    calcThreadDiameter(sericinRate, speed, tension, hardness) {
        const speedFactor = 1 + (speed - 50) * 0.003;
        const tensionFactor = 1 - (tension - 50) * 0.0025;
        const sericinFactor = 1 + (sericinRate - 0.05) * 2;
        const hardnessFactor = 1 + hardness * 0.002;
        return Math.max(8, this.baseDiameter * speedFactor * tensionFactor * sericinFactor * hardnessFactor);
    }

    calcEvenness(diameterHistory, breakCount, speed, hardness, tempQuality) {
        if (diameterHistory.length < 5) return 100;
        const mean = diameterHistory.reduce((a, b) => a + b, 0) / diameterHistory.length;
        const variance = diameterHistory.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / diameterHistory.length;
        const cv = Math.sqrt(variance) / Math.max(mean, 1);
        let evenness = 100 - cv * 600;
        evenness -= breakCount * 0.6;
        evenness -= Math.max(0, speed - 70) * 0.35;
        evenness -= Math.max(0, hardness - 50) * 0.25;
        evenness *= tempQuality / 100;
        return Math.max(0, Math.min(100, evenness));
    }

    calcTempDependentQuality(temp, sericinInfo, hardness) {
        let tempScore = 100;
        if (temp < 45) tempScore = 40 + (temp - 30) * 1.5;
        else if (temp < 55) tempScore = 70 + (temp - 45) * 2;
        else if (temp <= 75) tempScore = 95 - Math.abs(temp - 65) * 0.8;
        else if (temp <= 85) tempScore = 90 - (temp - 75) * 3;
        else tempScore = 60 - (temp - 85) * 4;

        if (sericinInfo.tooCold) tempScore *= 0.6;
        if (sericinInfo.tooHot) tempScore *= 0.7;
        if (sericinInfo.inOptimumRange) tempScore = Math.min(100, tempScore + 5);

        tempScore -= Math.max(0, hardness - 30) * 0.3;

        return Math.max(0, Math.min(100, tempScore));
    }

    calcOverallQuality(sericinRate, diameter, breakCount, tension, hardness, evenness, tempQuality) {
        let quality = tempQuality * 0.4;
        quality -= Math.abs(sericinRate - 0.04) * 200 * 0.2;
        quality -= Math.abs(diameter - 20) * 0.5 * 0.15;
        quality -= breakCount * 2 * 0.1;
        quality -= Math.abs(tension - 45) * 0.3 * 0.05;
        quality += evenness * 0.1;
        return Math.max(0, Math.min(100, quality));
    }

    calcYieldRate(speed, sericinRate, quality) {
        const baseRate = speed * 0.02;
        const efficiency = quality / 100;
        const lossFactor = 1 - sericinRate * 2;
        return Math.max(0, baseRate * efficiency * lossFactor);
    }

    recordQualityPoint(timestamp, temp, quality, evenness) {
        this.qualityHistory.push({ timestamp, temp, quality, evenness });
        if (this.qualityHistory.length > this.maxHistory) this.qualityHistory.shift();
    }

    getTempQualitySeries() {
        return this.qualityHistory.map(p => ({
            t: p.timestamp,
            temp: p.temp,
            quality: p.quality,
            evenness: p.evenness
        }));
    }
}

class AncientSilkReeling {
    constructor() {
        this.params = {
            waterTemp: 60,
            reelSpeed: 50,
            threadTension: 50
        };

        this.sericin = new SericinDissolution();
        this.tension = new TensionControl();
        this.reeling = new ReelingProcess();

        this.cocoons = [];
        this.numCocoons = 6;
        this.initCocoons();

        this.elapsedTime = 0;
        this.totalYield = 0;
        this.breakCount = 0;
        this.currentQuality = 0;
        this.tempQuality = 0;
        this.sericinDissolution = 0;
        this.threadDiameter = 0;
        this.threadHardness = 0;
        this.effectiveTension = 0;
        this.stressIndex = 0;
        this.threadEvenness = 100;
        this.diameterHistory = [];
        this.yieldRate = 0;
        this.tempAdvice = '';
        this.tensionAdvice = '';
        this.sericinInfo = null;
    }

    initCocoons() {
        this.cocoons = [];
        for (let i = 0; i < this.numCocoons; i++) {
            this.cocoons.push({
                remaining: 800 + Math.random() * 400,
                maxSilk: 1200,
                broken: false,
                brokenTimer: 0,
                dissolved: 0,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    reset() {
        this.elapsedTime = 0;
        this.totalYield = 0;
        this.breakCount = 0;
        this.threadHardness = 0;
        this.effectiveTension = 0;
        this.threadEvenness = 100;
        this.diameterHistory = [];
        this.reeling.qualityHistory = [];
        this.initCocoons();
    }

    setParam(key, value) {
        if (key in this.params) {
            this.params[key] = value;
        }
    }

    update(dt) {
        if (dt <= 0) return;
        this.elapsedTime += dt;

        const { waterTemp, reelSpeed, threadTension } = this.params;

        const sericinInfo = this.sericin.calcSolubilityCurve(waterTemp);
        this.sericinDissolution = sericinInfo.rate;
        this.sericinInfo = sericinInfo;
        this.tempAdvice = this.sericin.getTempAdvice(waterTemp);

        const hardness = this.sericin.calcHardness(sericinInfo.rate, waterTemp);
        this.threadHardness = hardness;

        const effTension = this.tension.calcEffectiveTension(threadTension, reelSpeed, hardness);
        this.effectiveTension = effTension;
        this.tensionAdvice = this.tension.getTensionAdvice(effTension);

        const threadDiam = this.reeling.calcThreadDiameter(sericinInfo.rate, reelSpeed, effTension, hardness);
        this.threadDiameter = threadDiam;

        this.diameterHistory.push(threadDiam);
        if (this.diameterHistory.length > 120) this.diameterHistory.shift();

        const stressIdx = this.tension.calcStressIndex(effTension, threadDiam);
        this.stressIndex = stressIdx;

        const breakProb = this.tension.calcBreakProbability(effTension, reelSpeed, sericinInfo.rate, hardness, stressIdx);

        let activeCocoons = 0;
        for (const cocoon of this.cocoons) {
            if (cocoon.broken) {
                cocoon.brokenTimer -= dt;
                if (cocoon.brokenTimer <= 0) {
                    cocoon.broken = false;
                    cocoon.remaining = 300 + Math.random() * 200;
                    cocoon.dissolved = 0;
                }
                continue;
            }
            if (cocoon.remaining <= 0) {
                cocoon.remaining = 600 + Math.random() * 400;
                cocoon.dissolved = 0;
                cocoon.broken = false;
                continue;
            }

            activeCocoons++;
            const silkDrawn = reelSpeed * 0.015 * dt;
            const sericinLoss = sericinInfo.rate * silkDrawn * 0.5;
            cocoon.remaining -= (silkDrawn + sericinLoss);
            cocoon.dissolved += sericinLoss;

            if (Math.random() < breakProb * dt) {
                cocoon.broken = true;
                cocoon.brokenTimer = 1.5 + Math.random();
                this.breakCount++;
            }
        }

        const tempQual = this.reeling.calcTempDependentQuality(waterTemp, sericinInfo, hardness);
        this.tempQuality = tempQual;

        const evenness = this.reeling.calcEvenness(this.diameterHistory, this.breakCount, reelSpeed, hardness, tempQual);
        this.threadEvenness = evenness;

        const quality = this.reeling.calcOverallQuality(
            sericinInfo.rate, threadDiam, this.breakCount, threadTension, hardness, evenness, tempQual
        );
        this.currentQuality = quality;

        const yieldRate = this.reeling.calcYieldRate(reelSpeed, sericinInfo.rate, quality);
        this.yieldRate = yieldRate;

        this.totalYield += yieldRate * activeCocoons * dt * 0.01;

        this.reeling.recordQualityPoint(this.elapsedTime, waterTemp, quality, evenness);
    }

    getSnapshot() {
        return {
            water_temp: this.params.waterTemp,
            reel_speed: this.params.reelSpeed,
            thread_tension: this.params.threadTension,
            silk_quality: Math.round(this.currentQuality * 10) / 10,
            temp_quality: Math.round(this.tempQuality * 10) / 10,
            yield_rate: Math.round(this.yieldRate * 1000) / 1000,
            sericin_dissolution: Math.round(this.sericinDissolution * 10000) / 10000,
            thread_diameter: Math.round(this.threadDiameter * 10) / 10,
            thread_hardness: Math.round(this.threadHardness * 10) / 10,
            thread_evenness: Math.round(this.threadEvenness * 10) / 10,
            effective_tension: Math.round(this.effectiveTension * 10) / 10,
            stress_index: Math.round(this.stressIndex * 1000) / 1000,
            break_count: this.breakCount,
            elapsed_time: Math.round(this.elapsedTime * 10) / 10,
            temp_advice: this.tempAdvice,
            tension_advice: this.tensionAdvice,
            temp_in_optimum: this.sericinInfo ? this.sericinInfo.inOptimumRange : false,
            temp_too_cold: this.sericinInfo ? this.sericinInfo.tooCold : false,
            temp_too_hot: this.sericinInfo ? this.sericinInfo.tooHot : false
        };
    }

    getQualityHistory() {
        return this.reeling.getTempQualitySeries();
    }

    get waterTemp() { return this.params.waterTemp; }
    set waterTemp(v) { this.params.waterTemp = v; }

    get reelSpeed() { return this.params.reelSpeed; }
    set reelSpeed(v) { this.params.reelSpeed = v; }

    get threadTension() { return this.params.threadTension; }
    set threadTension(v) { this.params.threadTension = v; }
}

if (typeof window !== 'undefined') {
    window.SilkReelingModel = AncientSilkReeling;
    window.AncientSilkReeling = AncientSilkReeling;
    window.SericinDissolution = SericinDissolution;
    window.TensionControl = TensionControl;
    window.ReelingProcess = ReelingProcess;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AncientSilkReeling, SericinDissolution, TensionControl, ReelingProcess };
}
