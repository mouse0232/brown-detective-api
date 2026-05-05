/**
 * SQLite 数据库工具
 * 用于存储设备指纹和历史记录
 */

const Database = require('better-sqlite3');
const path = require('path');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/database.log' })
  ]
});

let db = null;

/**
 * 初始化数据库
 */
function initDatabase() {
  try {
    const dbPath = process.env.DATABASE_URL || 'sqlite:///data/brown.db';
    const dbFile = dbPath.replace('sqlite:///', '');
    
    // 确保目录存在
    const fs = require('fs');
    const dir = path.dirname(dbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    db = new Database(dbFile);
    
    // 启用 WAL 模式（更好的并发性能）
    db.pragma('journal_mode = WAL');
    
    // 创建表
    createTables(db);
    
    logger.info('✅ 数据库初始化成功', { path: dbFile });
    
  } catch (error) {
    logger.error('数据库初始化失败', { error: error.message });
    throw error;
  }
}

/**
 * 创建数据表
 */
function createTables(db) {
  // 设备指纹表
  db.exec(`
    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT UNIQUE NOT NULL,
      fingerprint_hash TEXT NOT NULL,
      risk_score INTEGER DEFAULT 0,
      risk_level TEXT DEFAULT 'low',
      first_seen INTEGER NOT NULL,
      last_seen INTEGER NOT NULL,
      visit_count INTEGER DEFAULT 1,
      user_agent TEXT,
      ip_address TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);
  
  // 风险事件表
  db.exec(`
    CREATE TABLE IF NOT EXISTS risk_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      risk_score INTEGER NOT NULL,
      detected_browsers TEXT,
      detected_automation INTEGER DEFAULT 0,
      detected_proxy INTEGER DEFAULT 0,
      ip_address TEXT,
      user_agent TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);
  
  // 黑白名单表
  db.exec(`
    CREATE TABLE IF NOT EXISTS blocklist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      value TEXT UNIQUE NOT NULL,
      reason TEXT,
      expires_at INTEGER,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);
  
  // 创建索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_devices_device_id ON devices(device_id);
    CREATE INDEX IF NOT EXISTS idx_devices_fingerprint ON devices(fingerprint_hash);
    CREATE INDEX IF NOT EXISTS idx_risk_events_device_id ON risk_events(device_id);
    CREATE INDEX IF NOT EXISTS idx_risk_events_created_at ON risk_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_blocklist_value ON blocklist(value);
  `);
  
  logger.info('✅ 数据表创建成功');
}

/**
 * 获取数据库实例
 */
function getDatabase() {
  return db;
}

/**
 * 保存设备指纹
 */
function saveDevice(deviceData) {
  const stmt = db.prepare(`
    INSERT INTO devices (device_id, fingerprint_hash, risk_score, risk_level, first_seen, last_seen, visit_count, user_agent, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(device_id) DO UPDATE SET
      fingerprint_hash = excluded.fingerprint_hash,
      risk_score = excluded.risk_score,
      risk_level = excluded.risk_level,
      last_seen = excluded.last_seen,
      visit_count = visit_count + 1,
      user_agent = excluded.user_agent,
      ip_address = excluded.ip_address,
      updated_at = strftime('%s', 'now')
  `);
  
  return stmt.run(
    deviceData.deviceId,
    deviceData.fingerprintHash,
    deviceData.riskScore,
    deviceData.riskLevel,
    deviceData.firstSeen || Date.now(),
    deviceData.lastSeen || Date.now(),
    deviceData.userAgent,
    deviceData.ip
  );
}

/**
 * 获取设备信息
 */
function getDevice(deviceId) {
  const stmt = db.prepare('SELECT * FROM devices WHERE device_id = ?');
  return stmt.get(deviceId);
}

/**
 * 记录风险事件
 */
function logRiskEvent(eventData) {
  const stmt = db.prepare(`
    INSERT INTO risk_events (device_id, event_type, risk_score, detected_browsers, detected_automation, detected_proxy, ip_address, user_agent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  return stmt.run(
    eventData.deviceId,
    eventData.eventType,
    eventData.riskScore,
    JSON.stringify(eventData.detectedBrowsers || []),
    eventData.detectedAutomation ? 1 : 0,
    eventData.detectedProxy ? 1 : 0,
    eventData.ip,
    eventData.userAgent
  );
}

/**
 * 添加到黑名单
 */
function addToBlocklist(type, value, reason, expiresAt = null) {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO blocklist (type, value, reason, expires_at)
    VALUES (?, ?, ?, ?)
  `);
  
  return stmt.run(type, value, reason, expiresAt);
}

/**
 * 检查是否在黑名单中
 */
function isInBlocklist(value) {
  const stmt = db.prepare(`
    SELECT * FROM blocklist 
    WHERE value = ? AND (expires_at IS NULL OR expires_at > strftime('%s', 'now'))
  `);
  
  return stmt.get(value) !== undefined;
}

module.exports = {
  initDatabase,
  getDatabase,
  saveDevice,
  getDevice,
  logRiskEvent,
  addToBlocklist,
  isInBlocklist
};
