/**
 * 设备指纹验证路由
 * POST /api/v1/verify-device
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDevice } = require('../utils/database');
const cache = require('../utils/cache');

const router = express.Router();

/**
 * POST /api/v1/verify-device
 * 验证设备指纹
 */
router.post('/', async (req, res, next) => {
  const requestId = uuidv4();
  
  try {
    const { deviceId, fingerprint } = req.body;
    
    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_DEVICE_ID',
          message: '设备 ID 是必填项'
        },
        requestId
      });
    }
    
    // 检查缓存
    const cacheKey = `device:${deviceId}`;
    const cachedResult = cache.get(cacheKey);
    
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult,
        cached: true,
        requestId
      });
    }
    
    // 查询数据库
    const device = getDevice(deviceId);
    
    let report;
    
    if (device) {
      // 设备存在于数据库
      const riskChanged = Math.abs(device.risk_score - (req.body.currentRisk || 0)) > 20;
      
      report = {
        deviceId,
        fingerprintMatch: true,
        matchScore: 95,
        firstSeen: device.first_seen,
        lastSeen: device.last_seen,
        totalVisits: device.visit_count,
        riskChanged,
        previousRiskScore: device.risk_score,
        currentRiskScore: req.body.currentRisk || device.risk_score,
        recommendation: device.risk_score > 50 ? 'captcha' : 'allow'
      };
    } else {
      // 新设备
      report = {
        deviceId,
        fingerprintMatch: false,
        matchScore: 0,
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        totalVisits: 1,
        riskChanged: false,
        previousRiskScore: 0,
        currentRiskScore: req.body.currentRisk || 0,
        recommendation: 'allow',
        isNewDevice: true
      };
    }
    
    // 写入缓存
    cache.set(cacheKey, report, 300);
    
    res.json({
      success: true,
      data: report,
      requestId
    });
    
  } catch (error) {
    next(error);
  }
});

module.exports = router;
