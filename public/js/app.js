(function () {
    const model = new SilkReelingModel();
    const canvas = document.getElementById('simCanvas');
    const renderer = new SilkReelingRenderer(canvas, model);

    window.currentModel = model;
    window.currentRenderer = renderer;

    const qualityChartCanvas = document.getElementById('chartCanvas');
    const evennessChartCanvas = document.getElementById('evennessCanvas');
    const qualityChart = new QualityChart(qualityChartCanvas, model);
    const evennessChart = new EvennessChart(evennessChartCanvas, model);
    const ancientSilk = new AncientSilkManager();

    const tempSlider = document.getElementById('waterTemp');
    const speedSlider = document.getElementById('reelSpeed');
    const tensionSlider = document.getElementById('threadTension');
    const tempVal = document.getElementById('tempVal');
    const speedVal = document.getElementById('speedVal');
    const tensionVal = document.getElementById('tensionVal');
    const tempIndicator = document.getElementById('tempIndicator');

    const statQuality = document.getElementById('statQuality');
    const statYield = document.getElementById('statYield');
    const statSericin = document.getElementById('statSericin');
    const statDiameter = document.getElementById('statDiameter');
    const statHardness = document.getElementById('statHardness');
    const statEvenness = document.getElementById('statEvenness');
    const statEffTension = document.getElementById('statEffTension');
    const statBreaks = document.getElementById('statBreaks');

    const tempAdviceEl = document.getElementById('tempAdvice');
    const tensionAdviceEl = document.getElementById('tensionAdvice');
    const tempQualityEl = document.getElementById('tempQuality');
    const qualityTrendEl = document.getElementById('qualityTrend');

    let lastQualityValues = [];
    const trendWindow = 30;

    tempSlider.addEventListener('input', function () {
        model.waterTemp = parseFloat(this.value);
        tempVal.textContent = this.value;
        updateTempIndicator(this.value);
        ancientSilk.render();
    });

    speedSlider.addEventListener('input', function () {
        model.reelSpeed = parseFloat(this.value);
        speedVal.textContent = this.value;
    });

    tensionSlider.addEventListener('input', function () {
        model.threadTension = parseFloat(this.value);
        tensionVal.textContent = this.value;
    });

    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const temp = parseFloat(this.dataset.temp);
            model.waterTemp = temp;
            tempSlider.value = temp;
            tempVal.textContent = temp;
            updateTempIndicator(temp);
            ancientSilk.render();

            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    document.getElementById('btnReset').addEventListener('click', function () {
        model.reset();
        renderer.steamParticles = [];
        renderer.bubbleParticles = [];
        renderer.breakEffects = [];
        renderer.time = 0;
        renderer.wheelAngle = 0;
        renderer.pedalAngle = 0;
        lastQualityValues = [];
    });

    document.getElementById('btnSnapshot').addEventListener('click', function () {
        const snap = model.getSnapshot();
        snap.diameter_history = [...model.diameterHistory];

        fetch('/api/snapshots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(snap)
        })
            .then(r => r.json())
            .then(() => loadSnapshots())
            .catch(err => console.error('保存快照失败:', err));
    });

    document.getElementById('btnAncientMatch').addEventListener('click', function () {
        ancientSilk.showMatchModal(model);
    });

    document.getElementById('closeModal').addEventListener('click', function () {
        document.getElementById('ancientMatchModal').style.display = 'none';
    });

    window.addEventListener('click', function (e) {
        const modal = document.getElementById('ancientMatchModal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    document.getElementById('btnClearSnapshots').addEventListener('click', async function () {
        if (!confirm('确定要清空所有快照吗？')) return;

        try {
            const snapshots = await fetch('/api/snapshots').then(r => r.json());
            const data = snapshots.data || [];
            for (const s of data) {
                await fetch(`/api/snapshots/${s.id}`, { method: 'DELETE' });
            }
            loadSnapshots();
        } catch (e) {
            console.error('清空失败:', e);
        }
    });

    document.getElementById('btnExportData').addEventListener('click', async function () {
        try {
            const [snapshotsRes, historyRes] = await Promise.all([
                fetch('/api/snapshots'),
                fetch('/api/quality-history')
            ]);

            const snapshots = await snapshotsRes.json();
            const history = await historyRes.json();

            const exportData = {
                export_time: new Date().toISOString(),
                version: '1.0.0',
                snapshots: snapshots.data,
                quality_history: history.data,
                model_params: {
                    current_water_temp: model.waterTemp,
                    current_reel_speed: model.reelSpeed,
                    current_tension: model.threadTension,
                    total_yield: model.totalYield,
                    break_count: model.breakCount,
                    elapsed_time: model.elapsedTime
                }
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `缫丝工艺数据_${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (e) {
            console.error('导出失败:', e);
        }
    });

    function updateTempIndicator(temp) {
        const t = parseFloat(temp);
        let color = '#3498db';
        let label = '低温';

        if (t < 45) {
            color = '#3498db';
            label = '低温';
        } else if (t < 55) {
            color = '#2ecc71';
            label = '偏凉';
        } else if (t <= 75) {
            color = '#2ecc71';
            label = '适宜';
        } else if (t <= 85) {
            color = '#ff9f43';
            label = '偏高';
        } else {
            color = '#e74c3c';
            label = '过热';
        }

        tempIndicator.style.background = color;
        tempIndicator.title = `${label} (${t}°C)`;
    }

    function updateStats() {
        const s = model.getSnapshot();
        statQuality.textContent = s.silk_quality;
        statYield.textContent = s.yield_rate;
        statSericin.textContent = (s.sericin_dissolution * 100).toFixed(2);
        statDiameter.textContent = s.thread_diameter;
        statHardness.textContent = s.thread_hardness;
        statEvenness.textContent = s.thread_evenness;
        statEffTension.textContent = s.effective_tension;
        statBreaks.textContent = s.break_count;

        statQuality.className = 'stat-value ' + getQualityClass(s.silk_quality);
        statHardness.className = 'stat-value ' + getHardnessClass(s.thread_hardness);
        statEvenness.className = 'stat-value ' + getEvennessClass(s.thread_evenness);
        statEffTension.className = 'stat-value ' + getTensionClass(s.effective_tension);

        updateAdvicePanel(s);
        updateQualityTrend(s.silk_quality);
    }

    function updateAdvicePanel(s) {
        tempAdviceEl.textContent = s.temp_advice || '正在监测...';
        tensionAdviceEl.textContent = s.tension_advice || '正在监测...';
        tempQualityEl.textContent = s.temp_quality || 0;

        tempAdviceEl.className = 'advice-value ' + getAdviceClass(s.temp_advice || '');
        tensionAdviceEl.className = 'advice-value ' + getAdviceClass(s.tension_advice || '');
        tempQualityEl.className = 'advice-value ' + getQualityClass(s.temp_quality || 0);
    }

    function updateQualityTrend(currentQuality) {
        lastQualityValues.push(currentQuality);
        if (lastQualityValues.length > trendWindow) {
            lastQualityValues.shift();
        }

        if (lastQualityValues.length < 10) {
            qualityTrendEl.textContent = '收集数据中...';
            qualityTrendEl.className = 'advice-value info';
            return;
        }

        const firstHalf = lastQualityValues.slice(0, Math.floor(lastQualityValues.length / 2));
        const secondHalf = lastQualityValues.slice(Math.floor(lastQualityValues.length / 2));
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
        const change = secondAvg - firstAvg;

        let trendText = '';
        let trendClass = '';

        if (change > 3) {
            trendText = `📈 上升 ${change.toFixed(1)} 分`;
            trendClass = 'good';
        } else if (change > 1) {
            trendText = `↗️ 微升 ${change.toFixed(1)} 分`;
            trendClass = 'good';
        } else if (change > -1) {
            trendText = '➡️ 稳定';
            trendClass = 'info';
        } else if (change > -3) {
            trendText = `↘️ 微降 ${Math.abs(change).toFixed(1)} 分`;
            trendClass = 'warning';
        } else {
            trendText = `📉 下降 ${Math.abs(change).toFixed(1)} 分`;
            trendClass = 'danger';
        }

        qualityTrendEl.textContent = trendText;
        qualityTrendEl.className = 'advice-value ' + trendClass;
    }

    function getAdviceClass(text) {
        if (text.includes('适宜') || text.includes('适中') || text.includes('上升') || text.includes('稳定')) return 'good';
        if (text.includes('偏低') || text.includes('偏紧') || text.includes('偏高') || text.includes('松弛') || text.includes('微升') || text.includes('微降')) return 'warning';
        if (text.includes('低温') || text.includes('过高') || text.includes('过紧') || text.includes('下降')) return 'danger';
        return 'info';
    }

    function getHardnessClass(h) {
        if (h <= 30) return 'quality-excellent';
        if (h <= 50) return 'quality-good';
        if (h <= 70) return 'quality-medium';
        return 'quality-poor';
    }

    function getEvennessClass(e) {
        if (e >= 80) return 'quality-excellent';
        if (e >= 60) return 'quality-good';
        if (e >= 40) return 'quality-medium';
        return 'quality-poor';
    }

    function getQualityClass(q) {
        if (q >= 80) return 'quality-excellent';
        if (q >= 60) return 'quality-good';
        if (q >= 40) return 'quality-medium';
        return 'quality-poor';
    }

    function getTensionClass(t) {
        if (t >= 40 && t <= 70) return 'quality-excellent';
        if (t >= 30 && t <= 100) return 'quality-good';
        return 'quality-medium';
    }

    function drawCharts() {
        qualityChart.draw();
        evennessChart.draw();
    }

    function loadSnapshots() {
        fetch('/api/snapshots')
            .then(r => r.json())
            .then(data => renderSnapshots(data.data || []))
            .catch(err => console.error('加载快照失败:', err));
    }

    function renderSnapshots(data) {
        const list = document.getElementById('snapshotList');
        if (!data || data.length === 0) {
            list.innerHTML = '<p class="empty-msg">暂无快照，点击"保存快照"按钮记录当前状态</p>';
            return;
        }
        list.innerHTML = data.map(s => {
            const qClass = getQualityClass(s.silk_quality);
            const eClass = getEvennessClass(s.thread_evenness != null ? s.thread_evenness : 100);
            return `
                <div class="snapshot-item">
                    <div class="snapshot-info">
                        <div class="snapshot-time">${s.created_at || ''}</div>
                        <div class="snapshot-params">
                            🌡️ 水温${s.water_temp}°C 
                            <span class="param-badge temp-quality">温度质量分:${s.temp_quality != null ? s.temp_quality : '-'}</span>
                            ⚡ 速度${s.reel_speed} 
                            🔧 张力${s.thread_tension} 
                            <span class="param-badge">有效张力${s.effective_tension != null ? s.effective_tension : '-'}</span>
                        </div>
                        <div class="snapshot-result">
                            📦 产量${s.yield_rate}g/s | 
                            🧪 丝胶${(s.sericin_dissolution * 100).toFixed(2)}% | 
                            💎 硬度${s.thread_hardness != null ? s.thread_hardness : '-'}度 | 
                            📏 条干${s.thread_evenness != null ? s.thread_evenness : '-'}% | 
                            ✂️ 断丝${s.break_count}次
                        </div>
                        ${s.temp_advice ? `<div class="snapshot-result" style="color:#8a8aaa;font-size:0.8em">💡 ${s.temp_advice}</div>` : ''}
                    </div>
                    <div class="snapshot-quality">
                        <div class="quality-score ${qClass}">${s.silk_quality}</div>
                        <div class="quality-label">丝质评分</div>
                        <div class="quality-score ${eClass}" style="font-size:1em;margin-top:4px">${s.thread_evenness != null ? s.thread_evenness : '-'}%</div>
                        <div class="quality-label">条干匀度</div>
                    </div>
                    <div class="snapshot-actions">
                        <button class="btn-small" onclick="viewSnapshotDetail(${s.id})">详情</button>
                        <button class="btn-small btn-delete" onclick="deleteSnapshot(${s.id})">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    window.viewSnapshotDetail = function (id) {
        fetch(`/api/snapshots/${id}`)
            .then(r => r.json())
            .then(data => {
                const d = data.data;
                if (!d) return;

                let detailHtml = `
                    <h3>📊 快照详情 #${id}</h3>
                    <div class="detail-grid">
                        <div class="detail-item"><span>时间:</span> ${d.snapshot.created_at}</div>
                        <div class="detail-item"><span>水温:</span> ${d.snapshot.water_temp}°C</div>
                        <div class="detail-item"><span>抽丝速度:</span> ${d.snapshot.reel_speed}</div>
                        <div class="detail-item"><span>丝线张力:</span> ${d.snapshot.thread_tension}</div>
                        <div class="detail-item"><span>丝质评分:</span> ${d.snapshot.silk_quality}分</div>
                        <div class="detail-item"><span>温度质量分:</span> ${d.snapshot.temp_quality}</div>
                        <div class="detail-item"><span>条干匀度:</span> ${d.snapshot.thread_evenness}%</div>
                        <div class="detail-item"><span>丝线硬度:</span> ${d.snapshot.thread_hardness}度</div>
                        <div class="detail-item"><span>丝线直径:</span> ${d.snapshot.thread_diameter}μm</div>
                        <div class="detail-item"><span>有效张力:</span> ${d.snapshot.effective_tension}</div>
                        <div class="detail-item"><span>断丝次数:</span> ${d.snapshot.break_count}次</div>
                        <div class="detail-item"><span>累计产量:</span> ${d.snapshot.elapsed_time ? (d.snapshot.yield_rate * d.snapshot.elapsed_time).toFixed(1) : '-'}g</div>
                    </div>
                `;

                if (d.analysis) {
                    detailHtml += `
                        <h4 style="margin-top:20px">📐 匀度分析</h4>
                        <div class="detail-grid">
                            <div class="detail-item"><span>CV值:</span> ${d.analysis.cv_value.toFixed(2)}%</div>
                            <div class="detail-item"><span>匀度等级:</span> ${d.analysis.evenness_grade}级</div>
                            <div class="detail-item"><span>平均直径:</span> ${d.analysis.diameter_mean.toFixed(2)}μm</div>
                            <div class="detail-item"><span>直径标准差:</span> ${d.analysis.diameter_std.toFixed(2)}μm</div>
                        </div>
                        ${d.analysis.analysis_details ? `
                            <div style="margin-top:10px;color:#8a8aaa;font-size:0.9em">
                                <div>${d.analysis.analysis_details.overall_assessment || ''}</div>
                                ${d.analysis.analysis_details.historical_comparison ? `<div>历史评级: ${d.analysis.analysis_details.historical_comparison.historical_note || ''}</div>` : ''}
                            </div>
                        ` : ''}
                    `;
                }

                detailHtml += `
                    <div style="margin-top:20px">
                        <strong>工艺建议:</strong><br>
                        <span style="color:#8a8aaa">${d.snapshot.temp_advice || ''}</span><br>
                        <span style="color:#8a8aaa">${d.snapshot.tension_advice || ''}</span>
                    </div>
                `;

                const modal = document.getElementById('ancientMatchModal');
                document.getElementById('matchResults').innerHTML = detailHtml;
                document.querySelector('#ancientMatchModal h2').textContent = '📊 快照详情';
                modal.style.display = 'block';
            })
            .catch(err => console.error('加载详情失败:', err));
    };

    window.deleteSnapshot = function (id) {
        if (!confirm('确定要删除这条快照吗？')) return;
        fetch('/api/snapshots/' + id, { method: 'DELETE' })
            .then(r => r.json())
            .then(() => loadSnapshots())
            .catch(err => console.error('删除失败:', err));
    };

    function saveQualityHistory() {
        const rawHistory = model.getQualityHistory();
        const history = rawHistory.slice(-50).map(p => ({
            timestamp: p.t,
            water_temp: p.temp,
            silk_quality: p.quality,
            thread_evenness: p.evenness,
            reel_speed: model.reelSpeed,
            thread_tension: model.threadTension
        }));
        if (history.length > 0) {
            fetch('/api/quality-history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ history })
            }).catch(() => { });
        }
    }

    let lastTime = performance.now();
    let paramSaveTimer = 0;
    let historySaveTimer = 0;
    let chartUpdateTimer = 0;

    function gameLoop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        model.update(dt);
        renderer.update(dt);
        renderer.draw();
        updateStats();

        paramSaveTimer += dt;
        if (paramSaveTimer > 2) {
            paramSaveTimer = 0;
            fetch('/api/params', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    water_temp: model.waterTemp,
                    reel_speed: model.reelSpeed,
                    thread_tension: model.threadTension
                })
            }).catch(() => { });
        }

        historySaveTimer += dt;
        if (historySaveTimer > 5) {
            historySaveTimer = 0;
            saveQualityHistory();
        }

        chartUpdateTimer += dt;
        if (chartUpdateTimer > 0.1) {
            chartUpdateTimer = 0;
            drawCharts();
        }

        requestAnimationFrame(gameLoop);
    }

    updateTempIndicator(60);
    loadSnapshots();
    requestAnimationFrame(gameLoop);
})();
