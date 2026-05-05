/**
 * API 认证中间件
 * 验证 API Key
 */

const { v4: uuidv4 } = require('uuid');

// 从环境变量读取 API Keys（支持多个）
const API_KEYS = new Set(
  (process.env.API_KEY || '').split(',').filter(key => key.trim())
);

// 开发模式允许空密钥
const DEV_MODE = process.env.NODE_ENV === 'development';

/**
 * 验证 API Key
 */
function authMiddleware(req, res, next) {
  const requestId = uuidv4();
  req.requestId = requestId;
  
  // 开发模式跳过验证
  if (DEV_MODE) {
    return next();
  }
  
  // 获取 Authorization Header
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'MISSING_API_KEY',
        message: '缺少 API Key，请在 Authorization Header 中提供 Bearer Token'
      },
      requestId
    });
  }
  
  // 提取 Bearer Token
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_AUTH_FORMAT',
        message: 'Authorization 格式错误，应为：Bearer YOUR_API_KEY'
      },
      requestId
    });
  }
  
  const apiKey = parts[1];
  
  // 验证 API Key
  if (!API_KEYS.has(apiKey)) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_API_KEY',
        message: '无效的 API Key'
      },
      requestId
    });
  }
  
  // 认证成功
  req.apiKey = apiKey;
  next();
}

module.exports = authMiddleware;
