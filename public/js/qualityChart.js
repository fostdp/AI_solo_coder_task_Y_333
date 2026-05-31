class QualityChart {
    constructor(canvas, model) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.model = model;
        this.colors = {
            temp: '#ff9f43',
            quality: '#2ecc71',
            evenness: '#3498db',
            hardness: '#e74c3c'
        };
    }

    draw() {
        const history = this.model.getQualityHistory();
        if (history.length < 2) return;

        const W = this.canvas.width;
        const H = this.canvas.height;
        const padding = { top: 20, right: 20, bottom: 35, left: 55 };
        const plotW = W - padding.left - padding.right;
        const plotH = H - padding.top - padding.bottom;

        this.ctx.clearRect(0, 0, W, H);

        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, W, H);

        this.drawGrid(padding, plotW, plotH);

        const maxPoints = 120;
        const data = history.slice(-maxPoints);
        const n = data.length;

        this.drawSeries(data, p => Math.min(100, Math.max(0, p.temp)), this.colors.temp, 1.5, padding, plotW, plotH);
        this.drawSeries(data, p => p.hardness || 50, this.colors.hardness, 1.2, padding, plotW, plotH);
        this.drawSeries(data, p => p.evenness, this.colors.evenness, 1.8, padding, plotW, plotH);
        this.drawSeries(data, p => p.quality, this.colors.quality, 2.5, padding, plotW, plotH);

        this.drawAxes(padding, plotW, plotH, n);
        this.drawCurrentMarkers(data, padding, plotW, plotH);
    }

    drawGrid(padding, plotW, plotH) {
        this.ctx.strokeStyle = '#1e2230';
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (plotH / 5) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(padding.left, y);
            this.ctx.lineTo(this.canvas.width - padding.right, y);
            this.ctx.stroke();

            this.ctx.fillStyle = '#6a6a8a';
            this.ctx.font = '11px "Microsoft YaHei", sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.fillText(Math.round(100 - i * 20), padding.left - 8, y + 4);
        }

        for (let i = 0; i <= 6; i++) {
            const x = padding.left + (plotW / 6) * i;
            this.ctx.strokeStyle = '#1e2230';
            this.ctx.beginPath();
            this.ctx.moveTo(x, padding.top);
            this.ctx.lineTo(x, this.canvas.height - padding.bottom);
            this.ctx.stroke();
        }
    }

    drawSeries(data, getY, color, lineWidth, padding, plotW, plotH) {
        const n = data.length;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = lineWidth;
        this.ctx.beginPath();

        for (let i = 0; i < n; i++) {
            const x = padding.left + (i / (n - 1 || 1)) * plotW;
            const yVal = getY(data[i]);
            const y = padding.top + plotH - (Math.max(0, Math.min(100, yVal)) / 100) * plotH;
            if (i === 0) this.ctx.moveTo(x, y);
            else this.ctx.lineTo(x, y);
        }
        this.ctx.stroke();
    }

    drawAxes(padding, plotW, plotH, n) {
        this.ctx.strokeStyle = '#4a4a6a';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(padding.left, padding.top);
        this.ctx.lineTo(padding.left, this.canvas.height - padding.bottom);
        this.ctx.lineTo(this.canvas.width - padding.right, this.canvas.height - padding.bottom);
        this.ctx.stroke();

        this.ctx.fillStyle = '#8a8aaa';
        this.ctx.font = '11px "Microsoft YaHei", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`时间序列 (最近 ${n} 个点)`, this.canvas.width / 2, this.canvas.height - 8);

        this.ctx.save();
        this.ctx.translate(12, this.canvas.height / 2);
        this.ctx.rotate(-Math.PI / 2);
        this.ctx.textAlign = 'center';
        this.ctx.fillText('数值 (0-100)', 0, 0);
        this.ctx.restore();
    }

    drawCurrentMarkers(data, padding, plotW, plotH) {
        if (data.length < 2) return;

        const latest = data[data.length - 1];
        const x = padding.left + plotW;

        const markers = [
            { y: Math.min(100, Math.max(0, latest.temp)), color: this.colors.temp, label: `${latest.temp.toFixed(0)}°C` },
            { y: latest.quality, color: this.colors.quality, label: `${latest.quality.toFixed(0)}分` },
            { y: latest.evenness, color: this.colors.evenness, label: `${latest.evenness.toFixed(0)}%` }
        ];

        for (let i = 0; i < markers.length; i++) {
            const m = markers[i];
            const yPos = padding.top + plotH - (m.y / 100) * plotH;

            this.ctx.fillStyle = m.color;
            this.ctx.beginPath();
            this.ctx.arc(x, yPos, 5, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 1.5;
            this.ctx.stroke();

            this.ctx.fillStyle = m.color;
            this.ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
            this.ctx.textAlign = 'left';
            const labelX = x + 8;
            const labelY = yPos + 4 + i * 14;
            this.ctx.fillText(m.label, labelX, labelY);
        }
    }
}

if (typeof window !== 'undefined') {
    window.QualityChart = QualityChart;
}
