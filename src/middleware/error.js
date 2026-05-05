/**
 * 错误处理中间件
 */

const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' })
  ]
});

/**
 * 全局错误处理
 */
function errorMiddleware(err, req, res, next) {
  const requestId = req.requestId || 'unknown';
  
  // 记录错误
  logger.error('API 错误', {
    requestId,
    path: req.path,
    method: req.method,
    error: err.message,
    stack: err.stack
  });
  
  // 已知错误类型
  if (err.code) {
    return res.status(400).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details || null
      },
      requestId
    });
  }
  
  // 未知错误（500）
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: '服务器内部错误，请稍后重试'
    },
    requestId
  });
}

module.exports = errorMiddleware;
