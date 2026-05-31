function successResponse(data, message = 'success') {
    return {
        code: 200,
        message,
        data,
        timestamp: new Date().toISOString()
    };
}

function errorResponse(message, code = 500, details = null) {
    return {
        code,
        message,
        details,
        timestamp: new Date().toISOString()
    };
}

function asyncHandler(fn) {
    return async (req, res, next) => {
        const startTime = Date.now();
        try {
            await fn(req, res, next);
            logRequest(req, res, startTime, null);
        } catch (error) {
            console.error('API Error:', error);
            logRequest(req, res, startTime, error.message);
            res.status(500).json(errorResponse(error.message || '服务器内部错误', 500, error.stack));
        }
    };
}

function logRequest(req, res, startTime, error) {
    try {
        const db = require('../db');
        const responseTime = Date.now() - startTime;
        db.run(
            `INSERT INTO api_request_log (method, path, status_code, response_time, ip, user_agent, error_message)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                req.method,
                req.path,
                res.statusCode,
                responseTime,
                req.ip || req.connection.remoteAddress,
                req.headers['user-agent'] || '',
                error || ''
            ]
        );
    } catch (e) {
    }
}

module.exports = {
    successResponse,
    errorResponse,
    asyncHandler
};
