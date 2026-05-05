/**
 * 浏览器检测路由
 * POST /api/v1/detect
 */

const express = require('express');
const { validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');

const riskEngine = require('../engines/risk');
const browserEngine = require('../engines/browser-detect');
const proxyEngine = require('../engines/proxy-detect');
const { saveDevice, logRiskEvent } = require('../utils/database');
const cache = require('../utils/cache');

const router = express.Router();

// 请求验证
const validateDetect = [
  require('express-validator').body('fingerprint')
    .optional()
    .isString()
    .withMessage('fingerprint 必须是字符串'),
  
  require('express-validator').body('browserData')
    .exists()
    .withMessage('browserData 是必填项')
    .isObject()
    .withMessage('browserData 必须是对象'),
  
  require('express-validator').body('ip')
    .optional()
    .isIP()
    .withMessage('IP 地址格式不正确')
];

/**
 * POST /api/v1/detect
 * 检测浏览器风险
 */
router.post('/', validateDetect, async (req, res, next) => {
  const requestId = req.requestId || uuidv4();
  
  try {
    // 验证请求
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: '请求参数验证失败',
          details: errors.array()
        },
        requestId
      });
    }
    
    const { fingerprint, browserData, ip, ipWebrtc, proxyHeaders, timestamp } = req.body;
    
    // 检查缓存
    const cacheKey = `detect:${fingerprint || JSON.stringify(browserData)}`;
    const cachedResult = cache.get(cacheKey);
    
    if (cachedResult) {
      logger.info('使用缓存结果', { requestId, cacheKey });
      return res.json({
        success: true,
        data: cachedResult,
        cached: true,
        requestId
      });
    }
    
    // 1. 运行风险评分引擎
    const riskScores = riskEngine.calculate(browserData);
    
    // 2. 检测指纹浏览器
    const browserResult = browserEngine.detect(browserData);
    
    // 3. 检测代理/VPN
    const proxyResult = proxyEngine.detect({
      ip,
      ipWebrtc,
      proxyHeaders,
      userAgent: browserData?.navigator?.userAgent
    });
    
    // 4. 综合评分
    const totalScore = calculateTotalScore(riskScores, browserResult, proxyResult);
    const riskLevel = getRiskLevel(totalScore);
    const recommendation = getRecommendation(totalScore, browserResult, proxyResult);
    
    // 5. 生成设备 ID
    const deviceId = fingerprint || generateDeviceId(browserData);
    
    // 6. 构建响应
    const report = {
      riskScore: totalScore,
      riskLevel,
      isBot: totalScore > 70 || browserResult.detected.length > 0,
      detectedBrowsers: browserResult.detected,
      automationDetected: browserResult.automation.length > 0,
      proxyDetected: proxyResult.proxyDetected,
      deviceId,
      details: {
        browser: {
          score: riskScores.browser,
          level: getRiskLevel(riskScores.browser),
          reasons: browserResult.reasons
        },
        hardware: {
          score: riskScores.hardware,
          level: getRiskLevel(riskScores.hardware),
          reasons: []
        },
        system: {
          score: riskScores.system,
          level: getRiskLevel(riskScores.system),
          reasons: []
        },
        behavior: {
          score: riskScores.behavior,
          level: getRiskLevel(riskScores.behavior),
          reasons: []
        },
        automation: {
          score: riskScores.automation,
          level: getRiskLevel(riskScores.automation),
          reasons: browserResult.automation
        },
        network: {
          score: riskScores.network,
          level: getRiskLevel(riskScores.network),
          reasons: proxyResult.reasons
        }
      },
      recommendation,
      timestamp: timestamp || Date.now()
    };
    
    // 7. 保存到数据库
    try {
      saveDevice({
        deviceId,
        fingerprintHash: fingerprint,
        riskScore: totalScore,
        riskLevel,
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        userAgent: browserData?.navigator?.userAgent,
        ip
      });
      
      if (totalScore > 50 || browserResult.detected.length > 0) {
        logRiskEvent({
          deviceId,
          eventType: 'detection',
          riskScore: totalScore,
          detectedBrowsers: browserResult.detected,
          detectedAutomation: browserResult.automation.length > 0,
          detectedProxy: proxyResult.proxyDetected,
          ip,
          userAgent: browserData?.navigator?.userAgent
        });
      }
    } catch (dbError) {
      logger.error('保存数据库失败', { error: dbError.message });
    }
    
    // 8. 写入缓存
    cache.set(cacheKey, report, 300); // 5 分钟缓存
    
    // 9. 返回结果
    res.json({
      success: true,
      data: report,
      requestId
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * 计算总分
 */
function calculateTotalScore(riskScores, browserResult, proxyResult) {
  let total = 0;
  
  // 基础风险分
  total += riskScores.browser || 0;
  total += riskScores.hardware || 0;
  total += riskScores.system || 0;
  total += riskScores.behavior || 0;
  total += riskScores.automation || 0;
  total += riskScores.network || 0;
  
  // 指纹浏览器加成
  if (browserResult.detected.length > 0) {
    total += 30;
  }
  
  // 自动化加成
  if (browserResult.automation.length > 0) {
    total += 20;
  }
  
  // 代理加成
  if (proxyResult.proxyDetected) {
    total += 25;
  }
  
  return Math.min(100, total);
}

/**
 * 获取风险等级
 */
function getRiskLevel(score) {
  if (score >= 76) return 'critical';
  if (score >= 51) return 'high';
  if (score >= 21) return 'medium';
  return 'low';
}

/**
 * 获取建议操作
 */
function getRecommendation(score, browserResult, proxyResult) {
  if (score >= 76) return 'block';
  if (score >= 51) return 'captcha';
  if (browserResult.detected.length > 0) return 'block';
  if (proxyResult.proxyDetected) return 'captcha';
  return 'allow';
}

/**
 * 生成设备 ID
 */
function generateDeviceId(browserData) {
  const crypto = require('crypto');
  const components = [
    browserData?.navigator?.userAgent,
    browserData?.screen?.width,
    browserData?.screen?.height,
    browserData?.timezone?.timezone
  ].filter(Boolean);
  
  return crypto
    .createHash('sha256')
    .update(components.join('|'))
    .digest('hex')
    .substring(0, 32);
}

module.exports = router;
