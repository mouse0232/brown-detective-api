/**
 * 缓存工具
 * 使用 NodeCache（内存缓存），生产环境可替换为 Redis
 */

const NodeCache = require('node-cache');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console()
  ]
});

let cache = null;

// 缓存配置
const CACHE_TTL = parseInt(process.env.CACHE_TTL) || 300; // 5 分钟
const CHECK_PERIOD = 60; // 每分钟检查过期

/**
 * 初始化缓存
 */
function initialize() {
  cache = new NodeCache({ 
    stdTTL: CACHE_TTL,
    checkperiod: CHECK_PERIOD,
    useClones: true
  });
  
  logger.info('✅ 缓存初始化成功', { 
    ttl: CACHE_TTL,
    checkPeriod: CHECK_PERIOD
  });
  
  // 监听事件
  cache.on('expired', (key, value) => {
    logger.debug('缓存过期', { key });
  });
  
  cache.on('del', (key, value) => {
    logger.debug('缓存删除', { key });
  });
}

/**
 * 设置缓存
 */
function set(key, value, ttl = null) {
  if (!cache) {
    logger.warn('缓存未初始化');
    return false;
  }
  
  return ttl ? cache.set(key, value, ttl) : cache.set(key, value);
}

/**
 * 获取缓存
 */
function get(key) {
  if (!cache) {
    logger.warn('缓存未初始化');
    return undefined;
  }
  
  return cache.get(key);
}

/**
 * 删除缓存
 */
function del(key) {
  if (!cache) return false;
  return cache.del(key);
}

/**
 * 清空缓存
 */
function flush() {
  if (!cache) return false;
  return cache.flushAll();
}

/**
 * 获取缓存统计
 */
function getStats() {
  if (!cache) return null;
  return cache.getStats();
}

/**
 * 关闭缓存
 */
function close() {
  if (cache) {
    cache.close();
    cache = null;
    logger.info('缓存已关闭');
  }
}

module.exports = {
  initialize,
  set,
  get,
  del,
  flush,
  getStats,
  close
};
