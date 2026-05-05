/**
 * 健康检查路由
 */

const express = require('express');
const router = express.Router();
const pkg = require('../../package.json');

/**
 * GET /api/health
 * 检查服务状态
 */
router.get('/', (req, res) => {
  const uptime = Math.floor(process.uptime());
  
  res.json({
    status: 'ok',
    version: pkg.version,
    uptime: uptime,
    timestamp: Date.now(),
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * GET /api/health/stats
 * 获取服务统计信息
 */
router.get('/stats', (req, res) => {
  const cache = require('../utils/cache');
  const db = require('../utils/database').getDatabase();
  
  const stats = {
    memory: process.memoryUsage(),
    uptime: process.uptime(),
    cache: cache.getStats(),
    database: db ? 'connected' : 'disconnected'
  };
  
  res.json(stats);
});

module.exports = router;
