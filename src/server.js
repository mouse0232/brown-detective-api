/**
 * 布朗探长 API 服务器
 * 🕵️ 开源反指纹浏览器检测解决方案
 * 
 * @author BrownExplorer Team
 * @license MIT
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');

// 导入路由
const healthRoutes = require('./routes/health');
const detectRoutes = require('./routes/detect');
const ipRoutes = require('./routes/ip-check');
const deviceRoutes = require('./routes/device');

// 导入中间件
const authMiddleware = require('./middleware/auth');
const errorMiddleware = require('./middleware/error');
const requestLogger = require('./middleware/logger');

// 导入数据库和缓存
const { initDatabase, getDatabase } = require('./utils/database');
const cache = require('./utils/cache');

// 配置
const PORT = process.env.PORT || 8000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const RATE_LIMIT = parseInt(process.env.RATE_LIMIT) || 1000;
const RATE_LIMIT_TTL = parseInt(process.env.RATE_LIMIT_TTL) || 60;

// 日志配置
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// 创建 Express 应用
const app = express();

// 基础中间件
app.use(helmet({
  contentSecurityPolicy: false, // 允许 API 调用
  crossOriginEmbedderPolicy: false
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(requestLogger);

// 限流中间件
const limiter = rateLimit({
  windowMs: RATE_LIMIT_TTL * 1000,
  max: RATE_LIMIT,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: '请求频率超限，请稍后重试'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for'] || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           req.ip;
  }
});
app.use('/api/', limiter);

// 初始化数据库和缓存
initDatabase();
cache.initialize();

// 路由
app.use('/api/health', healthRoutes);
app.use('/api/v1/detect', authMiddleware, detectRoutes);
app.use('/api/v1/ip-check', authMiddleware, ipRoutes);
app.use('/api/v1/verify-device', authMiddleware, deviceRoutes);

// 错误处理
app.use(errorMiddleware);

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'API 端点不存在'
    },
    requestId: uuidv4()
  });
});

// 启动服务器
const server = app.listen(PORT, () => {
  logger.info(`🚀 布朗探长 API 服务器已启动`);
  logger.info(`📍 端口：${PORT}`);
  logger.info(`🌍 环境：${NODE_ENV}`);
  logger.info(`📊 限流：${RATE_LIMIT} 请求/${RATE_LIMIT_TTL}秒`);
  logger.info(`🔗 API 文档：http://localhost:${PORT}/api/health`);
});

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('收到 SIGTERM 信号，正在关闭...');
  server.close(() => {
    logger.info('HTTP 服务器已关闭');
    cache.close();
    const db = getDatabase();
    if (db) {
      db.close();
    }
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('收到 SIGINT 信号，正在关闭...');
  server.close(() => {
    logger.info('HTTP 服务器已关闭');
    cache.close();
    const db = getDatabase();
    if (db) {
      db.close();
    }
    process.exit(0);
  });
});

// 导出应用（用于测试）
module.exports = { app, server };
