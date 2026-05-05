/**
 * 请求日志中间件
 */

const winston = require('winston');
const { v4: uuidv4 } = require('uuid');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/requests.log' })
  ]
});

/**
 * 记录每个请求
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  
  // 请求结束后记录日志
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.info('API 请求', {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  });
  
  next();
}

module.exports = requestLogger;
