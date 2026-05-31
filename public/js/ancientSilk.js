class AncientSilkManager {
    constructor() {
        this.varieties = [];
        this.processStandards = [];
        this.currentDynasty = 'all';
        this.container = document.getElementById('ancientSilkList');
        this.init();
    }

    async init() {
        await this.loadData();
        this.setupFilters();
        this.render();
    }

    async loadData() {
        try {
            const [varietiesRes, standardsRes] = await Promise.all([
                fetch('/api/ancient-silk/varieties'),
                fetch('/api/ancient-silk/process-standards')
            ]);

            const varietiesData = await varietiesRes.json();
            const standardsData = await standardsRes.json();

            this.varieties = varietiesData.data || [];
            this.processStandards = standardsData.data || [];
        } catch (e) {
            console.error('加载古代丝绸数据失败:', e);
        }
    }

    setupFilters() {
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentDynasty = btn.dataset.dynasty;
                this.render();
            });
        });
    }

    getFilteredVarieties() {
        if (this.currentDynasty === 'all') return this.varieties;
        return this.varieties.filter(v => v.dynasty === this.currentDynasty);
    }

    getProcessStandard(dynasty) {
        return this.processStandards.find(s => s.dynasty === dynasty);
    }

    render() {
        const filtered = this.getFilteredVarieties();

        if (filtered.length === 0) {
            this.container.innerHTML = `
                <div class="empty-msg" style="grid-column: 1/-1; text-align: center; padding: 40px; color: #6a6a8a;">
                    该朝代暂无丝绸品种数据
                </div>
            `;
            return;
        }

        this.container.innerHTML = filtered.map(v => {
            const standard = this.getProcessStandard(v.dynasty);
            const tempMatchClass = this.getTempMatchClass(v);

            return `
                <div class="ancient-card ${tempMatchClass}">
                    <div class="ancient-card-header">
                        <div class="ancient-name">${v.name}</div>
                        <div class="ancient-dynasty">${v.dynasty}</div>
                    </div>
                    <div class="ancient-origin">📍 ${v.origin}</div>
                    <div class="ancient-desc">${v.description}</div>

                    <div class="ancient-params">
                        <div class="param-row">
                            <span class="param-label">最佳水温</span>
                            <span class="param-value">${v.optimal_temp_min} - ${v.optimal_temp_max}°C</span>
                        </div>
                        <div class="param-row">
                            <span class="param-label">推荐速度</span>
                            <span class="param-value">${v.optimal_speed}</span>
                        </div>
                        <div class="param-row">
                            <span class="param-label">推荐张力</span>
                            <span class="param-value">${v.optimal_tension}</span>
                        </div>
                        <div class="param-row">
                            <span class="param-label">直径范围</span>
                            <span class="param-value">${v.diameter_range}</span>
                        </div>
                        <div class="param-row">
                            <span class="param-label">匀度等级</span>
                            <span class="param-value grade-${v.evenness_grade}">${v.evenness_grade}级</span>
                        </div>
                    </div>

                    ${standard ? `
                    <div class="ancient-standard">
                        <div class="standard-title">📜 ${standard.name}</div>
                        <div class="standard-desc">${standard.quality_standard}</div>
                    </div>
                    ` : ''}

                    <div class="ancient-notes">📖 ${v.historical_notes}</div>

                    <button class="btn-apply" onclick="AncientSilkManager.applyParams(${v.optimal_temp_min}, ${v.optimal_speed}, ${v.optimal_tension})">
                        应用此工艺
                    </button>
                </div>
            `;
        }).join('');
    }

    getTempMatchClass(variety) {
        if (typeof window.currentModel === 'undefined') return '';

        const currentTemp = window.currentModel.waterTemp;
        const min = variety.optimal_temp_min;
        const max = variety.optimal_temp_max;

        if (currentTemp >= min && currentTemp <= max) {
            return 'temp-match';
        }

        const diff = Math.min(Math.abs(currentTemp - min), Math.abs(currentTemp - max));
        if (diff <= 5) return 'temp-close';
        return '';
    }

    static applyParams(temp, speed, tension) {
        const model = window.currentModel;
        const renderer = window.currentRenderer;

        if (model) {
            model.waterTemp = temp;
            model.reelSpeed = speed;
            model.threadTension = tension;

            document.getElementById('waterTemp').value = temp;
            document.getElementById('reelSpeed').value = speed;
            document.getElementById('threadTension').value = tension;
            document.getElementById('tempVal').textContent = temp;
            document.getElementById('speedVal').textContent = speed;
            document.getElementById('tensionVal').textContent = tension;

            if (renderer) {
                renderer.steamParticles = [];
            }

            AncientSilkManager.highlightActivePreset(temp);
        }
    }

    static highlightActivePreset(temp) {
        const presetBtns = document.querySelectorAll('.preset-btn');
        presetBtns.forEach(btn => {
            btn.classList.remove('active');
            if (parseInt(btn.dataset.temp) === temp) {
                btn.classList.add('active');
            }
        });
    }

    async matchCurrentParams(model) {
        try {
            const res = await fetch(`/api/ancient-silk/match-params?temp=${model.waterTemp}&speed=${model.reelSpeed}&tension=${model.threadTension}`);
            const data = await res.json();
            return data.data;
        } catch (e) {
            console.error('匹配失败:', e);
            return null;
        }
    }

    showMatchModal(model) {
        this.matchCurrentParams(model).then(data => {
            if (!data) return;

            const modal = document.getElementById('ancientMatchModal');
            const results = document.getElementById('matchResults');

            const matchesHtml = data.matches.map((m, idx) => {
                const v = m.variety;
                return `
                    <div class="match-item ${idx === 0 ? 'best-match' : ''}">
                        <div class="match-rank">${idx === 0 ? '🏆 最佳匹配' : `#${idx + 1}`}</div>
                        <div class="match-info">
                            <div class="match-name">${v.name} <span class="match-dynasty">${v.dynasty}</span></div>
                            <div class="match-score">匹配度: <span style="color: ${m.match_score >= 70 ? '#2ecc71' : m.match_score >= 50 ? '#ff9f43' : '#e74c3c'}">${m.match_score}%</span></div>
                            <div class="match-reasons">
                                ${m.match_reasons.map(r => `<div class="match-reason">• ${r}</div>`).join('')}
                            </div>
                            <div class="match-params">
                                最佳: ${v.optimal_temp_min}-${v.optimal_temp_max}°C | 速度${v.optimal_speed} | 张力${v.optimal_tension}
                            </div>
                        </div>
                        <button class="btn-apply" onclick="AncientSilkManager.applyParams(${v.optimal_temp_min}, ${v.optimal_speed}, ${v.optimal_tension})">应用</button>
                    </div>
                `;
            }).join('');

            results.innerHTML = `
                <div class="match-current">
                    <strong>当前工艺参数:</strong>
                    水温 ${data.current_params.water_temp}°C | 
                    速度 ${data.current_params.reel_speed} | 
                    张力 ${data.current_params.thread_tension}
                </div>
                ${matchesHtml}
            `;

            modal.style.display = 'block';
        });
    }
}

if (typeof window !== 'undefined') {
    window.AncientSilkManager = AncientSilkManager;
}
