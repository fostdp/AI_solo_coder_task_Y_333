class EvennessChart {
    constructor(canvas, model) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.model = model;
        this.cvGrades = {
            A: { max: 1.5, color: '#2ecc71', label: 'A级（贡品）' },
            B: { max: 2.5, color: '#3498db', label: 'B级（上品）' },
            C: { max: 4.0, color: '#ff9f43', label: 'C级（普通）' },
            D: { max: 6.0, color: '#e67e22', label: 'D级（次品）' },
            E: { max: Infinity, color: '#e74c3c', label: 'E级（不合格）' }
        };
    }

    calculateCV(diameterHistory) {
        if (!diameterHistory || diameterHistory.length < 5) {
            return { cv: 0, mean: 0, std: 0, valid: false, grade: 'E' };
        }

        const n = diameterHistory.length;
        const mean = diameterHistory.reduce((a, b) => a + b, 0) / n;
        const variance = diameterHistory.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
        const std = Math.sqrt(variance);
        const cv = (std / Math.max(mean, 0.001)) * 100;

        let grade = 'E';
        if (cv <= this.cvGrades.A.max) grade = 'A';
        else if (cv <= this.cvGrades.B.max) grade = 'B';
        else if (cv <= this.cvGrades.C.max) grade = 'C';
        else if (cv <= this.cvGrades.D.max) grade = 'D';

        return { cv, mean, std, valid: true, grade };
    }

    draw() {
        const diameterHistory = this.model.diameterHistory || [];
        const cvResult = this.calculateCV(diameterHistory);

        const W = this.canvas.width;
        const H = this.canvas.height;
        const padding = { top: 20, right: 20, bottom: 30, left: 55 };
        const plotW = W - padding.left - padding.right;
        const plotH = H - padding.top - padding.bottom;

        this.ctx.clearRect(0, 0, W, H);

        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, W, H);

        if (diameterHistory.length < 2) {
            this.ctx.fillStyle = '#6a6a8a';
            this.ctx.font = '14px "Microsoft YaHei", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('正在收集直径数据...', W / 2, H / 2);
            return;
        }

        this.drawGradeBands(padding, plotW, plotH);
        this.drawGrid(padding, plotW, plotH, cvResult.mean);

        const maxPoints = 120;
        const data = diameterHistory.slice(-maxPoints);
        const n = data.length;

        const minD = Math.min(...data);
        const maxD = Math.max(...data);
        const range = maxD - minD || 1;
        const yScale = plotH / (range * 1.2);
        const yOffset = padding.top + plotH / 2;

        this.drawDiameterLine(data, padding, plotW, yScale, yOffset, range);
        this.drawMeanLine(cvResult.mean, data, padding, plotW, yScale, yOffset, range);

        this.updateStats(cvResult);
        this.drawAxes(padding, plotW, plotH, n, minD, maxD);
    }

    drawGradeBands(padding, plotW, plotH) {
        const bandColors = [
            { y: 0, h: plotH * 0.15, color: 'rgba(46, 204, 113, 0.08)' },
            { y: plotH * 0.15, h: plotH * 0.2, color: 'rgba(52, 152, 219, 0.06)' },
            { y: plotH * 0.35, h: plotH * 0.3, color: 'rgba(255, 159, 67, 0.04)' },
            { y: plotH * 0.65, h: plotH * 0.35, color: 'rgba(231, 76, 60, 0.04)' }
        ];

        for (const band of bandColors) {
            this.ctx.fillStyle = band.color;
            this.ctx.fillRect(padding.left, padding.top + band.y, plotW, band.h);
        }
    }

    drawGrid(padding, plotW, plotH, mean) {
        this.ctx.strokeStyle = '#1e2230';
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (plotH / 5) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(padding.left, y);
            this.ctx.lineTo(this.canvas.width - padding.right, y);
            this.ctx.stroke();
        }

        for (let i = 0; i <= 6; i++) {
            const x = padding.left + (plotW / 6) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(x, padding.top);
            this.ctx.lineTo(x, this.canvas.height - padding.bottom);
            this.ctx.stroke();
        }

        this.ctx.strokeStyle = '#4a4a6a';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, padding.top);
        this.ctx.lineTo(padding.left, this.canvas.height - padding.bottom);
        this.ctx.lineTo(this.canvas.width - padding.right, this.canvas.height - padding.bottom);
        this.ctx.stroke();
    }

    drawDiameterLine(data, padding, plotW, yScale, yOffset, range) {
        const n = data.length;
        const grad = this.ctx.createLinearGradient(0, padding.top, 0, this.canvas.height - padding.bottom);
        grad.addColorStop(0, '#e74c3c');
        grad.addColorStop(0.3, '#ff9f43');
        grad.addColorStop(0.5, '#f0d9a0');
        grad.addColorStop(0.7, '#3498db');
        grad.addColorStop(1, '#2ecc71');

        this.ctx.strokeStyle = grad;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();

        for (let i = 0; i < n; i++) {
            const x = padding.left + (i / (n - 1 || 1)) * plotW;
            const y = yOffset - (data[i] - data[0]) * yScale;
            const yClamped = Math.max(padding.top, Math.min(this.canvas.height - padding.bottom, y));
            if (i === 0) this.ctx.moveTo(x, yClamped);
            else this.ctx.lineTo(x, yClamped);
        }
        this.ctx.stroke();

        this.ctx.strokeStyle = 'rgba(46, 204, 113, 0.15)';
        this.ctx.lineWidth = 8;
        this.ctx.stroke();

        this.ctx.fillStyle = '#3498db';
        for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 30))) {
            const x = padding.left + (i / (n - 1 || 1)) * plotW;
            const y = yOffset - (data[i] - data[0]) * yScale;
            const yClamped = Math.max(padding.top, Math.min(this.canvas.height - padding.bottom, y));
            this.ctx.beginPath();
            this.ctx.arc(x, yClamped, 2, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawMeanLine(mean, data, padding, plotW, yScale, yOffset, range) {
        const yMean = yOffset - (mean - data[0]) * yScale;
        const yClamped = Math.max(padding.top, Math.min(this.canvas.height - padding.bottom, yMean));

        this.ctx.strokeStyle = 'rgba(240, 217, 160, 0.8)';
        this.ctx.lineWidth = 1.5;
        this.ctx.setLineDash([5, 5]);
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, yClamped);
        this.ctx.lineTo(this.canvas.width - padding.right, yClamped);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = 'rgba(240, 217, 160, 0.9)';
        this.ctx.font = '11px "Microsoft YaHei", sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`均值 ${mean.toFixed(1)}μm`, padding.left + 8, yClamped - 5);
    }

    drawAxes(padding, plotW, plotH, n, minD, maxD) {
        this.ctx.fillStyle = '#6a6a8a';
        this.ctx.font = '11px "Microsoft YaHei", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`直径时间序列 (最近 ${n} 个点)`, this.canvas.width / 2, this.canvas.height - 8);

        this.ctx.save();
        this.ctx.translate(12, this.canvas.height / 2);
        this.ctx.rotate(-Math.PI / 2);
        this.ctx.fillText('直径 (μm)', 0, 0);
        this.ctx.restore();

        this.ctx.textAlign = 'right';
        this.ctx.fillText(`${maxD.toFixed(1)}`, padding.left - 8, padding.top + 10);
        this.ctx.fillText(`${minD.toFixed(1)}`, padding.left - 8, this.canvas.height - padding.bottom - 5);
    }

    updateStats(cvResult) {
        const cvValueEl = document.getElementById('cvValue');
        const cvGradeEl = document.getElementById('cvGrade');
        const diameterMeanEl = document.getElementById('diameterMean');
        const diameterStdEl = document.getElementById('diameterStd');

        if (cvResult.valid) {
            cvValueEl.textContent = cvResult.cv.toFixed(2);
            cvValueEl.style.color = this.cvGrades[cvResult.grade].color;

            cvGradeEl.textContent = this.cvGrades[cvResult.grade].label;
            cvGradeEl.style.color = this.cvGrades[cvResult.grade].color;

            diameterMeanEl.textContent = cvResult.mean.toFixed(1);
            diameterStdEl.textContent = cvResult.std.toFixed(2);
        } else {
            cvValueEl.textContent = '-';
            cvGradeEl.textContent = '-';
            diameterMeanEl.textContent = '-';
            diameterStdEl.textContent = '-';
        }
    }

    getGradeInfo(cv) {
        for (const [grade, info] of Object.entries(this.cvGrades)) {
            if (cv <= info.max) {
                return { grade, ...info };
            }
        }
        return { grade: 'E', ...this.cvGrades.E };
    }
}

if (typeof window !== 'undefined') {
    window.EvennessChart = EvennessChart;
}
