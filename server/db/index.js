const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const config = require('../config');

class Database {
    constructor() {
        this.db = null;
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return this.db;

        const SQL = await initSqlJs();
        const dbPath = path.join(__dirname, '..', config.DB_PATH);
        const dir = path.dirname(dbPath);

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        if (fs.existsSync(dbPath)) {
            const buf = fs.readFileSync(dbPath);
            this.db = new SQL.Database(buf);
        } else {
            this.db = new SQL.Database();
        }

        this._createTables();
        this._seedAncientSilkData();
        this._save(dbPath);
        this.initialized = true;

        return this.db;
    }

    _createTables() {
        const db = this.db;

        db.run(`
            CREATE TABLE IF NOT EXISTS process_params (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                water_temp REAL NOT NULL,
                reel_speed REAL NOT NULL,
                thread_tension REAL NOT NULL,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS silk_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                water_temp REAL NOT NULL,
                reel_speed REAL NOT NULL,
                thread_tension REAL NOT NULL,
                silk_quality REAL NOT NULL,
                temp_quality REAL DEFAULT 0,
                yield_rate REAL NOT NULL,
                sericin_dissolution REAL NOT NULL,
                thread_diameter REAL NOT NULL,
                thread_hardness REAL DEFAULT 0,
                thread_evenness REAL DEFAULT 100,
                effective_tension REAL DEFAULT 0,
                stress_index REAL DEFAULT 0,
                break_count INTEGER DEFAULT 0,
                elapsed_time REAL DEFAULT 0,
                temp_advice TEXT DEFAULT '',
                tension_advice TEXT DEFAULT '',
                temp_in_optimum INTEGER DEFAULT 0,
                temp_too_cold INTEGER DEFAULT 0,
                temp_too_hot INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS silk_quality_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp REAL NOT NULL,
                water_temp REAL NOT NULL,
                silk_quality REAL NOT NULL,
                thread_evenness REAL NOT NULL,
                reel_speed REAL NOT NULL,
                thread_tension REAL NOT NULL,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS ancient_silk_varieties (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                dynasty TEXT,
                origin TEXT,
                description TEXT,
                optimal_temp_min REAL,
                optimal_temp_max REAL,
                optimal_speed REAL,
                optimal_tension REAL,
                diameter_range TEXT,
                evenness_grade TEXT,
                historical_notes TEXT,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS ancient_process_standards (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                dynasty TEXT,
                craft_method TEXT,
                temp_range TEXT,
                cocoon_count INTEGER,
                reeling_method TEXT,
                quality_standard TEXT,
                historical_reference TEXT,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS evenness_analysis (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                snapshot_id INTEGER,
                cv_value REAL,
                evenness_grade TEXT,
                diameter_mean REAL,
                diameter_std REAL,
                diameter_cv REAL,
                break_count INTEGER,
                quality_score REAL,
                analysis_data TEXT,
                created_at DATETIME DEFAULT (datetime('now','localtime')),
                FOREIGN KEY (snapshot_id) REFERENCES silk_snapshots(id)
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS quality_trend_analysis (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                time_window TEXT NOT NULL,
                avg_quality REAL,
                avg_evenness REAL,
                avg_temp REAL,
                quality_trend TEXT,
                evenness_trend TEXT,
                suggestion TEXT,
                data_points INTEGER,
                start_time DATETIME,
                end_time DATETIME,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);

        db.run(`
            CREATE TABLE IF NOT EXISTS api_request_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                method TEXT NOT NULL,
                path TEXT NOT NULL,
                status_code INTEGER,
                response_time REAL,
                ip TEXT,
                user_agent TEXT,
                error_message TEXT,
                created_at DATETIME DEFAULT (datetime('now','localtime'))
            )
        `);
    }

    _seedAncientSilkData() {
        const db = this.db;

        const result = db.exec('SELECT COUNT(*) as count FROM ancient_silk_varieties');
        if (result[0].values[0][0] > 0) return;

        const silkVarieties = [
            ['素纱', '西汉', '湖南长沙', '马王堆汉墓出土，轻薄透明', 55, 65, 45, 40, '15-20μm', 'A', '代表汉代最高缫丝技艺'],
            ['绫罗', '唐代', '四川成都', '唐代官营丝织业标准品种', 60, 70, 50, 45, '18-22μm', 'A', '蜀锦的基础原料'],
            ['宋锦', '宋代', '江苏苏州', '宋代三大名锦之首', 58, 68, 48, 42, '16-20μm', 'A', '苏州宋锦工艺传承千年'],
            ['缂丝', '宋代', '河北定州', '通经断纬工艺，刻丝如画', 62, 72, 55, 50, '19-23μm', 'A', '定州缂丝冠绝天下'],
            ['云锦', '明代', '江苏南京', '明清皇家御用品', 60, 70, 52, 48, '20-25μm', 'A', '南京云锦，寸锦寸金'],
            ['妆花缎', '清代', '江苏南京', '云锦中最高等级', 63, 73, 58, 52, '22-26μm', 'B', '清代宫廷专用'],
            ['杭罗', '清代', '浙江杭州', '杭州特产，透气舒适', 55, 65, 46, 40, '17-21μm', 'A', '罗类织物代表'],
            ['湖丝', '清代', '浙江湖州', '辑里湖丝，名满天下', 58, 68, 50, 45, '18-22μm', 'A', '1851年世博会金奖']
        ];

        const stmt = db.prepare(
            `INSERT INTO ancient_silk_varieties 
             (name, dynasty, origin, description, optimal_temp_min, optimal_temp_max, 
              optimal_speed, optimal_tension, diameter_range, evenness_grade, historical_notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );

        for (const v of silkVarieties) {
            stmt.run(v);
        }

        const processStandards = [
            ['三沸法', '汉代', '水煮缫丝', '85-95°C', 6, '热釜缫丝', '细匀净白', '《四民月令》记载汉代缫丝三沸法'],
            ['冷盆法', '宋代', '温汤缫丝', '50-60°C', 8, '冷盆缫丝', '坚韧有光泽', '《梓人遗制》记载北宋冷盆缫丝工艺'],
            ['南缫法', '明代', '温水缫丝', '60-70°C', 6, '南缫车缫丝', '粗细均匀', '《天工开物》记载明代南缫法'],
            ['北缫法', '明代', '沸水缫丝', '80-90°C', 5, '北缫车缫丝', '强力较高', '《天工开物》对比南北缫法差异'],
            ['湖丝法', '清代', '中温缫丝', '65-75°C', 7, '湖州缫丝法', '条干匀净', '《湖蚕述》详细记载湖州缫丝工艺']
        ];

        const stmt2 = db.prepare(
            `INSERT INTO ancient_process_standards 
             (name, dynasty, craft_method, temp_range, cocoon_count, 
              reeling_method, quality_standard, historical_reference)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        );

        for (const s of processStandards) {
            stmt2.run(s);
        }
    }

    _save(dbPath) {
        const data = this.db.export();
        const buf = Buffer.from(data);
        fs.writeFileSync(dbPath, buf);
    }

    save() {
        const dbPath = path.join(__dirname, '..', config.DB_PATH);
        this._save(dbPath);
    }

    run(sql, params = []) {
        try {
            this.db.run(sql, params);
            this.save();
            return true;
        } catch (e) {
            console.error('DB run error:', e);
            throw e;
        }
    }

    exec(sql, params = []) {
        try {
            let stmt;
            if (params.length > 0) {
                stmt = this.db.prepare(sql);
                stmt.bind(params);
            } else {
                stmt = this.db.prepare(sql);
            }

            const columns = stmt.getColumnNames();
            const rows = [];

            while (stmt.step()) {
                const row = stmt.getAsObject();
                rows.push(row);
            }
            stmt.free();

            return rows;
        } catch (e) {
            console.error('DB exec error:', e);
            throw e;
        }
    }

    queryOne(sql, params = []) {
        const rows = this.exec(sql, params);
        return rows.length > 0 ? rows[0] : null;
    }

    getLastInsertId() {
        const result = this.exec('SELECT last_insert_rowid() as id');
        return result[0].id;
    }
}

module.exports = new Database();
