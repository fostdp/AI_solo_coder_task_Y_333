const express = require('express');
const path = require('path');
const cors = require('cors');
const config = require('./config');
const db = require('./db');
const { errorResponse } = require('./middleware/responseHandler');

const paramsRoutes = require('./routes/params');
const snapshotsRoutes = require('./routes/snapshots');
const qualityHistoryRoutes = require('./routes/qualityHistory');
const ancientSilkRoutes = require('./routes/ancientSilk');
const evennessRoutes = require('./routes/evenness');
const systemRoutes = require('./routes/system');

const app = express();
const PORT = config.PORT;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

app.use('/api/params', paramsRoutes);
app.use('/api/snapshots', snapshotsRoutes);
app.use('/api/quality-history', qualityHistoryRoutes);
app.use('/api/ancient-silk', ancientSilkRoutes);
app.use('/api/evenness', evennessRoutes);
app.use('/api', systemRoutes);

app.get('/api', (req, res) => {
    res.json({
        name: '古代缫丝车模拟 API',
        version: require('../package.json').version,
        endpoints: {
            health: 'GET /api/health',
            info: 'GET /api/info',
            params: 'GET/POST /api/params',
            snapshots: 'GET/POST /api/snapshots',
            quality_history: 'GET/POST /api/quality-history',
            ancient_silk: 'GET /api/ancient-silk/varieties',
            evenness: 'POST /api/evenness/analyze'
        }
    });
});

app.use((req, res) => {
    res.status(404).json(errorResponse(`API 路由不存在: ${req.method} ${req.path}`, 404));
});

app.use((err, req, res, next) => {
    console.error('未捕获的错误:', err);
    res.status(500).json(errorResponse(err.message || '服务器内部错误', 500, err.stack));
});

db.init().then(() => {
    console.log('✅ 数据库初始化完成');
    console.log('📊 古代丝绸品种数据已加载');
    console.log('📜 古代工艺标准数据已加载');

    app.listen(PORT, () => {
        console.log(`\n🚀 缫丝车模拟服务器运行于 http://localhost:${PORT}`);
        console.log(`📚 API 文档:    http://localhost:${PORT}/api/info`);
        console.log(`❤️  健康检查:   http://localhost:${PORT}/api/health\n`);
    });
}).catch(err => {
    console.error('❌ 数据库初始化失败:', err);
    process.exit(1);
});

process.on('SIGTERM', () => {
    console.log('\n👋 正在优雅关闭服务器...');
    db.save();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\n👋 正在优雅关闭服务器...');
    db.save();
    process.exit(0);
});
