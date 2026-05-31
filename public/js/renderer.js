class SilkReelingRenderer {
    constructor(canvas, model) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.model = model;
        this.time = 0;
        this.wheelAngle = 0;
        this.pedalAngle = 0;
        this.steamParticles = [];
        this.threadPoints = [];
        this.breakEffects = [];
        this.bubbleParticles = [];
    }

    update(dt) {
        this.time += dt;
        this.wheelAngle += this.model.reelSpeed * 0.03 * dt;
        this.pedalAngle += this.model.reelSpeed * 0.04 * dt;
        this.updateSteam(dt);
        this.updateBubbles(dt);
        this.updateBreakEffects(dt);
        this.updateThreadPoints(dt);
    }

    updateSteam(dt) {
        const temp = this.model.waterTemp;
        const spawnRate = Math.max(0, (temp - 40) * 0.012 * dt);
        if (temp > 40 && Math.random() < spawnRate) {
            this.steamParticles.push({
                x: 80 + Math.random() * 200,
                y: 300 + Math.random() * 10,
                vx: (Math.random() - 0.5) * 0.4,
                vy: -0.4 - Math.random() * 0.6,
                life: 2.0 + Math.random() * 1.5,
                maxLife: 2.0 + Math.random() * 1.5,
                size: 4 + Math.random() * 5,
                phase: Math.random() * Math.PI * 2
            });
        }
        for (let i = this.steamParticles.length - 1; i >= 0; i--) {
            const p = this.steamParticles[i];
            p.x += p.vx * dt * 30 + Math.sin(this.time * 2 + p.phase) * 0.5;
            p.y += p.vy * dt * 30;
            p.life -= dt;
            p.size += dt * 2.5;
            if (p.life <= 0) this.steamParticles.splice(i, 1);
        }
    }

    updateBubbles(dt) {
        const temp = this.model.waterTemp;
        if (temp > 60 && Math.random() < (temp - 60) * 0.02 * dt) {
            this.bubbleParticles.push({
                x: 80 + Math.random() * 180,
                y: 355,
                vy: -1 - Math.random() * 1.5,
                size: 1.5 + Math.random() * 3,
                life: 0.8 + Math.random() * 0.5
            });
        }
        for (let i = this.bubbleParticles.length - 1; i >= 0; i--) {
            const p = this.bubbleParticles[i];
            p.y += p.vy * dt * 20;
            p.x += Math.sin(this.time * 3 + i) * 0.3;
            p.life -= dt;
            if (p.life <= 0 || p.y < 305) this.bubbleParticles.splice(i, 1);
        }
    }

    updateBreakEffects(dt) {
        if (this.model.breakCount > (this._lastBreakCount || 0)) {
            this._lastBreakCount = this.model.breakCount;
            this.breakEffects.push({
                x: 180 + Math.random() * 400,
                y: 200 + Math.random() * 100,
                life: 1.0,
                maxLife: 1.0,
                particles: this._createBreakParticles()
            });
        }
        for (let i = this.breakEffects.length - 1; i >= 0; i--) {
            const e = this.breakEffects[i];
            e.life -= dt;
            for (const p of e.particles) {
                p.x += p.vx * dt * 60;
                p.y += p.vy * dt * 60;
                p.vy += 3 * dt;
                p.life -= dt;
            }
            if (e.life <= 0) this.breakEffects.splice(i, 1);
        }
    }

    _createBreakParticles() {
        const particles = [];
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            const speed = 1 + Math.random() * 2;
            particles.push({
                x: 0, y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1,
                size: 2 + Math.random() * 3,
                life: 0.8 + Math.random() * 0.4
            });
        }
        return particles;
    }

    updateThreadPoints(dt) {
        if (this.threadPoints.length === 0) {
            for (let i = 0; i < 40; i++) {
                this.threadPoints.push({ x: 0, y: 0, phase: Math.random() * Math.PI * 2 });
            }
        }
    }

    draw() {
        const ctx = this.ctx;
        const W = this.canvas.width;
        const H = this.canvas.height;

        ctx.clearRect(0, 0, W, H);

        this.drawBackground(ctx, W, H);
        this.drawWoodFrame(ctx, W, H);
        this.drawPedalMechanism(ctx);
        this.drawWaterBasin(ctx);
        this.drawBubbles(ctx);
        this.drawCocoons(ctx);
        this.drawSteam(ctx);
        this.drawThreadGuideAssembly(ctx);
        this.drawSilkThread(ctx);
        this.drawReelingWheel(ctx);
        this.drawBreakEffects(ctx);
        this.drawInfo(ctx);
    }

    drawBackground(ctx, W, H) {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, '#1a1a2e');
        bgGrad.addColorStop(0.5, '#16162a');
        bgGrad.addColorStop(1, '#0d1117');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        for (let i = 0; i < 50; i++) {
            const x = (i * 137.5) % W;
            const y = 50 + Math.sin(i + this.time * 0.1) * 20;
            const alpha = 0.03 + Math.sin(this.time * 0.5 + i) * 0.02;
            ctx.fillStyle = `rgba(240, 217, 160, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        const floorGrad = ctx.createLinearGradient(0, 480, 0, H);
        floorGrad.addColorStop(0, '#2a2015');
        floorGrad.addColorStop(1, '#1a1408');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, 480, W, H - 480);

        ctx.strokeStyle = 'rgba(90, 70, 40, 0.15)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 480);
            ctx.lineTo(x - 30, H);
            ctx.stroke();
        }
    }

    drawWoodFrame(ctx, W, H) {
        ctx.strokeStyle = '#5a3a1a';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(20, 480);
        ctx.lineTo(880, 480);
        ctx.stroke();

        const legH = 90;
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#4a2a0a';
        [[60, 480], [840, 480], [450, 480]].forEach(([x, y]) => {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 12, y + legH);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 12, y + legH);
            ctx.stroke();
        });

        ctx.strokeStyle = '#5a3a1a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(695, 70);
        ctx.lineTo(695, 480);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(825, 70);
        ctx.lineTo(825, 480);
        ctx.stroke();

        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(685, 110);
        ctx.lineTo(835, 110);
        ctx.stroke();

        ctx.strokeStyle = '#6a4a2a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(695, 110);
        ctx.lineTo(825, 70);
        ctx.stroke();

        ctx.fillStyle = '#3a2a1a';
        ctx.fillRect(50, 475, 800, 10);
        ctx.fillStyle = '#5a3a1a';
        ctx.fillRect(50, 475, 800, 3);
    }

    drawPedalMechanism(ctx) {
        const pivotX = 400, pivotY = 420;
        const rodLen = 80;

        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(Math.sin(this.pedalAngle) * 0.4);

        ctx.fillStyle = '#5a3a1a';
        ctx.fillRect(-4, -rodLen, 8, rodLen * 2);

        ctx.fillStyle = '#7a5a3a';
        ctx.fillRect(-25, rodLen - 10, 50, 15);
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(-25, rodLen - 10, 50, 4);

        ctx.restore();

        const connX = pivotX + Math.sin(this.pedalAngle) * 30;
        const connY = pivotY - rodLen + 10;

        ctx.strokeStyle = '#4a3a2a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(connX, connY);
        const wheelConnAngle = this.wheelAngle * 0.8;
        ctx.lineTo(760 + Math.cos(wheelConnAngle) * 70, 260 + Math.sin(wheelConnAngle) * 70);
        ctx.stroke();
    }

    drawWaterBasin(ctx) {
        const bx = 50, by = 290, bw = 240, bh = 70;

        ctx.fillStyle = '#3a2a1a';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw + 15, by + bh);
        ctx.lineTo(bx - 15, by + bh);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#4a3020';
        ctx.beginPath();
        ctx.moveTo(bx - 5, by - 5);
        ctx.lineTo(bx + bw + 5, by - 5);
        ctx.lineTo(bx + bw + 10, by);
        ctx.lineTo(bx - 10, by);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#6a4a2a';
        ctx.lineWidth = 2;
        ctx.stroke();

        const temp = this.model.waterTemp;
        const baseR = Math.min(255, 70 + (temp - 30) * 2.8);
        const baseG = Math.max(40, 130 - (temp - 30) * 1.3);
        const baseB = Math.max(30, 190 - (temp - 30) * 2.2);

        const waterGrad = ctx.createLinearGradient(bx, by + 5, bx, by + bh - 5);
        waterGrad.addColorStop(0, `rgba(${baseR},${baseG},${baseB},0.75)`);
        waterGrad.addColorStop(0.5, `rgba(${Math.max(0,baseR-20)},${Math.max(0,baseG-20)},${Math.max(0,baseB-10)},0.85)`);
        waterGrad.addColorStop(1, `rgba(${Math.max(0,baseR-50)},${Math.max(0,baseG-40)},${Math.max(0,baseB-30)},0.95)`);

        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.moveTo(bx + 8, by + 8);
        ctx.lineTo(bx + bw - 8, by + 8);
        ctx.lineTo(bx + bw - 3, by + bh - 5);
        ctx.lineTo(bx + 3, by + bh - 5);
        ctx.closePath();
        ctx.fill();

        const tempFactor = (temp - 30) / 70;
        const waveAmp = 1.5 + tempFactor * 3 + Math.sin(this.time * 2) * 1;
        const waveFreq = 0.04 + tempFactor * 0.03;

        for (let layer = 0; layer < 3; layer++) {
            ctx.strokeStyle = `rgba(255,255,255,${0.2 + layer * 0.1})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = bx + 12; x < bx + bw - 12; x += 2) {
                const wy = by + 12 + layer * 18 + Math.sin(x * waveFreq + this.time * (2.5 + layer) + layer) * waveAmp;
                if (x === bx + 12) ctx.moveTo(x, wy);
                else ctx.lineTo(x, wy);
            }
            ctx.stroke();
        }

        const lightAngle = this.time * 0.5;
        const shineX = bx + bw / 2 + Math.sin(lightAngle) * 50;
        const shineGrad = ctx.createRadialGradient(shineX, by + 15, 0, shineX, by + 15, 40);
        shineGrad.addColorStop(0, `rgba(255,255,255,${0.15 + tempFactor * 0.1})`);
        shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = shineGrad;
        ctx.fillRect(bx, by, bw, bh / 2);
    }

    drawBubbles(ctx) {
        for (const p of this.bubbleParticles) {
            const alpha = Math.min(1, p.life * 1.5) * 0.4;
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(255,255,255,${alpha * 0.5})`;
            ctx.beginPath();
            ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawCocoons(ctx) {
        const cocoons = this.model.cocoons;
        const baseX = 90, baseY = 290;
        const spacing = 34;

        for (let i = 0; i < cocoons.length; i++) {
            const c = cocoons[i];
            const floatPhase = this.time * 1.2 + c.phase;
            const cx = baseX + i * spacing + Math.sin(floatPhase * 0.7) * 1.5;
            const cy = baseY + Math.sin(floatPhase) * 4;
            const ratio = Math.max(0, c.remaining / c.maxSilk);
            const cocoonW = 10 + ratio * 9;
            const cocoonH = 17 + ratio * 11;
            const rotation = Math.sin(floatPhase * 0.5) * 0.15;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rotation);

            const shadowAlpha = 0.2 + (1 - ratio) * 0.2;
            ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`;
            ctx.beginPath();
            ctx.ellipse(2, 3, cocoonW / 2, cocoonH / 3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (c.broken) {
                ctx.fillStyle = 'rgba(180,80,60,0.7)';
            } else {
                const brightness = 170 + ratio * 70;
                const grad = ctx.createRadialGradient(-cocoonW * 0.2, -cocoonH * 0.2, 0, 0, 0, cocoonW);
                grad.addColorStop(0, `rgb(${brightness + 30},${brightness},${brightness - 40})`);
                grad.addColorStop(0.7, `rgb(${brightness},${brightness - 30},${brightness - 60})`);
                grad.addColorStop(1, `rgb(${brightness - 50},${brightness - 70},${brightness - 90})`);
                ctx.fillStyle = grad;
            }

            ctx.beginPath();
            ctx.ellipse(0, 0, cocoonW / 2, cocoonH / 2, 0, 0, Math.PI * 2);
            ctx.fill();

            if (!c.broken) {
                ctx.fillStyle = 'rgba(255,255,255,0.25)';
                ctx.beginPath();
                ctx.ellipse(-cocoonW * 0.25, -cocoonH * 0.25, cocoonW * 0.25, cocoonH * 0.15, -0.3, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.strokeStyle = c.broken ? '#ff4444' : '#7a6a4a';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.restore();

            if (!c.broken && c.remaining > 0) {
                const threadEndY = cy - cocoonH / 2;
                const guideY = 190;
                const threadAlpha = 0.5 + ratio * 0.3;
                ctx.strokeStyle = `rgba(245,225,185,${threadAlpha})`;
                ctx.lineWidth = 0.7 + ratio * 0.4;
                ctx.beginPath();
                ctx.moveTo(cx, threadEndY);
                const ctrlX = cx + Math.sin(this.time * 2.5 + c.phase) * 10;
                const ctrlY = (threadEndY + guideY) / 2 + Math.sin(this.time * 3 + c.phase) * 3;
                ctx.quadraticCurveTo(ctrlX, ctrlY, 185, guideY + i * 2.5);
                ctx.stroke();
            }

            if (c.broken) {
                const flashAlpha = Math.max(0, c.brokenTimer / 1.5);
                ctx.fillStyle = `rgba(255,68,68,${flashAlpha})`;
                ctx.font = 'bold 14px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('✕', cx, cy + 4);
            }
        }
    }

    drawSteam(ctx) {
        for (const p of this.steamParticles) {
            const alpha = (p.life / p.maxLife) * 0.5;
            const size = p.size * (1 + (1 - p.life / p.maxLife) * 0.5);

            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
            grad.addColorStop(0, `rgba(220,220,235,${alpha * 0.6})`);
            grad.addColorStop(0.5, `rgba(200,200,220,${alpha * 0.3})`);
            grad.addColorStop(1, 'rgba(180,180,200,0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawThreadGuideAssembly(ctx) {
        const gx = 185, gy = 185;

        ctx.fillStyle = '#4a3020';
        ctx.fillRect(gx - 12, gy + 10, 24, 110);
        ctx.strokeStyle = '#6a4a2a';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - 12, gy + 10, 24, 110);

        ctx.fillStyle = '#5a3a1a';
        ctx.fillRect(gx - 8, gy - 15, 16, 35);
        ctx.fillStyle = '#7a5a3a';
        ctx.beginPath();
        ctx.arc(gx, gy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9a7a5a';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#3a2a1a';
        ctx.beginPath();
        ctx.arc(gx, gy, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#6a4a2a';
        ctx.fillRect(gx - 20, gy - 35, 40, 6);
        ctx.fillStyle = '#8a6a4a';
        ctx.fillRect(gx - 20, gy - 35, 40, 2);

        ctx.strokeStyle = '#5a3a1a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy - 35);
        ctx.lineTo(gx, gy - 50);
        ctx.lineTo(gx - 30, gy - 70);
        ctx.stroke();

        ctx.fillStyle = '#4a3a2a';
        ctx.beginPath();
        ctx.arc(gx - 30, gy - 70, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    drawSilkThread(ctx) {
        const startX = 185;
        const startY = 185;
        const endX = 760;
        const endY = 260;

        const hardness = this.model.threadHardness;
        const effTension = this.model.effectiveTension;
        const speed = this.model.reelSpeed;
        const quality = this.model.currentQuality;
        const activeCocoons = this.model.cocoons.filter(c => !c.broken && c.remaining > 0).length;

        const stiffnessFactor = Math.max(0.3, 1 - hardness / 140);
        const sagAmount = Math.max(2, (55 - effTension * 0.35) * stiffnessFactor);
        const waveFreq = 1.5 + speed * 0.025;
        const waveAmp = (1.5 + (90 - effTension) * 0.018) * stiffnessFactor;

        const hardnessColor = Math.max(0, Math.min(85, hardness));
        const r = Math.round(245 - hardnessColor * 0.45);
        const g = Math.round(225 - hardnessColor * 0.75);
        const b = Math.round(170 - hardnessColor * 0.25);

        const diameter = 0.8 + this.model.threadDiameter * 0.025;
        const threadAlpha = 0.75 + (quality / 100) * 0.2;

        const threadColor = `rgba(${r},${g},${b},${threadAlpha})`;

        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2 + sagAmount;

        const glowAlpha = 0.08 + (quality / 100) * 0.25;
        for (let layer = 3; layer >= 0; layer--) {
            const layerWidth = diameter + layer * 2.5;
            const layerAlpha = glowAlpha * (1 - layer / 4);
            ctx.strokeStyle = `rgba(255,245,210,${layerAlpha})`;
            ctx.lineWidth = layerWidth;
            ctx.beginPath();

            const steps = 80;
            for (let i = 0; i <= steps; i++) {
                const t = i / steps;
                const x = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * midX + t * t * endX;
                const y = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * midY + t * t * endY;
                const wave = Math.sin(t * waveFreq * Math.PI * 2 + this.time * speed * 0.08) * waveAmp * Math.sin(t * Math.PI);
                const noise = Math.sin(t * 12 + this.time * 4) * 0.5 * (1 - activeCocoons / 12);
                if (i === 0) ctx.moveTo(x, y + wave + noise);
                else ctx.lineTo(x, y + wave + noise);
            }
            ctx.stroke();
        }

        ctx.strokeStyle = threadColor;
        ctx.lineWidth = diameter;
        ctx.beginPath();

        const steps = 80;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * midX + t * t * endX;
            const y = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * midY + t * t * endY;
            const wave = Math.sin(t * waveFreq * Math.PI * 2 + this.time * speed * 0.08) * waveAmp * Math.sin(t * Math.PI);
            const noise = Math.sin(t * 12 + this.time * 4) * 0.5 * (1 - activeCocoons / 12);
            if (i === 0) ctx.moveTo(x, y + wave + noise);
            else ctx.lineTo(x, y + wave + noise);
        }
        ctx.stroke();

        if (activeCocoons === 0) {
            ctx.fillStyle = '#ff4444';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚠ 丝线已断', (startX + endX) / 2, (startY + endY) / 2 - 30);
        }
    }

    drawReelingWheel(ctx) {
        const cx = 760, cy = 260;
        const outerR = 125;
        const innerR = 98;
        const hubR = 18;
        const spokes = 10;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.wheelAngle);

        ctx.strokeStyle = '#4a2a0a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#6a4a2a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, outerR - 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#4a2a0a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < spokes; i++) {
            const angle = (i / spokes) * Math.PI * 2;
            const nextAngle = ((i + 1) / spokes) * Math.PI * 2;

            ctx.strokeStyle = '#6a4a2a';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * hubR, Math.sin(angle) * hubR);
            ctx.lineTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
            ctx.stroke();

            ctx.strokeStyle = '#5a3a1a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * (innerR + 10), Math.sin(angle) * (innerR + 10));
            ctx.arc(0, 0, innerR + 10, angle, nextAngle);
            ctx.stroke();
        }

        const windR = (innerR + outerR) / 2;
        const windAmount = Math.min(1, this.model.totalYield / 150);
        const windThickness = 3 + windAmount * 20;

        if (windAmount > 0.01) {
            const silkGrad = ctx.createRadialGradient(0, 0, windR - windThickness / 2, 0, 0, windR + windThickness / 2);
            silkGrad.addColorStop(0, `rgba(240,220,170,${0.5 + windAmount * 0.3})`);
            silkGrad.addColorStop(0.5, `rgba(220,200,150,${0.6 + windAmount * 0.2})`);
            silkGrad.addColorStop(1, `rgba(200,180,130,${0.4 + windAmount * 0.2})`);

            ctx.fillStyle = silkGrad;
            ctx.beginPath();
            ctx.arc(0, 0, windR + windThickness / 2, 0, Math.PI * 2);
            ctx.arc(0, 0, Math.max(windR - windThickness / 2, innerR + 2), 0, Math.PI * 2, true);
            ctx.fill();

            ctx.strokeStyle = `rgba(180,160,110,${0.3 + windAmount * 0.3})`;
            ctx.lineWidth = 1;
            for (let layer = 0; layer < Math.min(10, windAmount * 10); layer++) {
                ctx.beginPath();
                ctx.arc(0, 0, windR - windThickness / 2 + layer * (windThickness / 10), 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        const hubGrad = ctx.createRadialGradient(-hubR * 0.3, -hubR * 0.3, 0, 0, 0, hubR);
        hubGrad.addColorStop(0, '#8a6a3a');
        hubGrad.addColorStop(0.7, '#6a4a2a');
        hubGrad.addColorStop(1, '#4a2a0a');
        ctx.fillStyle = hubGrad;
        ctx.beginPath();
        ctx.arc(0, 0, hubR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8a6a3a';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#2a1a0a';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4a3a2a';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        const handleAngle = this.wheelAngle;
        const handleBaseX = cx + Math.cos(handleAngle) * outerR;
        const handleBaseY = cy + Math.sin(handleAngle) * outerR;
        const handleX = cx + Math.cos(handleAngle) * (outerR + 28);
        const handleY = cy + Math.sin(handleAngle) * (outerR + 28);

        ctx.strokeStyle = '#5a3a1a';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(handleBaseX, handleBaseY);
        ctx.lineTo(handleX, handleY);
        ctx.stroke();

        ctx.strokeStyle = '#7a5a3a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(handleBaseX, handleBaseY);
        ctx.lineTo(handleX, handleY);
        ctx.stroke();

        const handleGrad = ctx.createRadialGradient(handleX - 3, handleY - 3, 0, handleX, handleY, 10);
        handleGrad.addColorStop(0, '#a08060');
        handleGrad.addColorStop(0.7, '#8a6a3a');
        handleGrad.addColorStop(1, '#5a3a1a');
        ctx.fillStyle = handleGrad;
        ctx.beginPath();
        ctx.arc(handleX, handleY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a08060';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(handleX - 3, handleY - 3, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBreakEffects(ctx) {
        for (const e of this.breakEffects) {
            const alpha = e.life / e.maxLife;
            for (const p of e.particles) {
                if (p.life <= 0) continue;
                const pAlpha = Math.min(1, p.life * 2) * alpha;
                ctx.fillStyle = `rgba(255,${100 + Math.random() * 50},${50 + Math.random() * 50},${pAlpha})`;
                ctx.beginPath();
                ctx.arc(e.x + p.x, e.y + p.y, p.size * pAlpha, 0, Math.PI * 2);
                ctx.fill();
            }

            if (alpha > 0.5) {
                ctx.fillStyle = `rgba(255,80,40,${(alpha - 0.5) * 2})`;
                ctx.font = 'bold 20px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('啪!', e.x, e.y - 20);
            }
        }
    }

    drawInfo(ctx) {
        const quality = this.model.currentQuality;
        const hardness = this.model.threadHardness;
        const evenness = this.model.threadEvenness;
        const activeCocoons = this.model.cocoons.filter(c => !c.broken && c.remaining > 0).length;

        ctx.fillStyle = 'rgba(15, 15, 30, 0.7)';
        ctx.fillRect(15, 15, 280, 175);
        ctx.strokeStyle = 'rgba(240, 217, 160, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(15, 15, 280, 175);

        ctx.fillStyle = 'rgba(240,217,160,0.95)';
        ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`🌡️ 水温: ${this.model.waterTemp}°C`, 30, 42);
        ctx.fillText(`⚡ 速度: ${this.model.reelSpeed}`, 30, 64);
        ctx.fillText(`🔧 张力: ${this.model.threadTension} (有效: ${this.model.effectiveTension.toFixed(1)})`, 30, 86);

        let qColor = '#2ecc71';
        if (quality < 40) qColor = '#e74c3c';
        else if (quality < 60) qColor = '#ff9f43';
        else if (quality < 80) qColor = '#f0d9a0';

        ctx.fillStyle = qColor;
        ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
        ctx.fillText(`✨ 丝质: ${quality.toFixed(1)}分`, 30, 118);

        let hColor = '#2ecc71';
        if (hardness > 70) hColor = '#e74c3c';
        else if (hardness > 50) hColor = '#ff9f43';
        else if (hardness > 30) hColor = '#f0d9a0';
        ctx.fillStyle = hColor;
        ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
        ctx.fillText(`💎 硬度: ${hardness.toFixed(1)}度`, 30, 140);

        let eColor = '#2ecc71';
        if (evenness < 40) eColor = '#e74c3c';
        else if (evenness < 60) eColor = '#ff9f43';
        else if (evenness < 80) eColor = '#f0d9a0';
        ctx.fillStyle = eColor;
        ctx.fillText(`📏 条干: ${evenness.toFixed(1)}%`, 160, 140);

        ctx.fillStyle = 'rgba(168,152,128,0.85)';
        ctx.font = '12px "Microsoft YaHei", sans-serif';
        ctx.fillText(`📦 产量: ${this.model.totalYield.toFixed(1)}g | ✂️ 断丝: ${this.model.breakCount}次`, 30, 162);
        ctx.fillText(`🐛 活跃蚕茧: ${activeCocoons}/${this.model.cocoons.length} | ⏱️ ${this.model.elapsedTime.toFixed(0)}s`, 30, 180);
    }
}

if (typeof window !== 'undefined') {
    window.SilkReelingRenderer = SilkReelingRenderer;
}
