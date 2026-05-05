/**
 * IP 风险检测路由
 * POST /api/v1/ip-check
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const proxyEngine = require('../engines/proxy-detect');
const cache = require('../utils/cache');

const router = express.Router();

/**
 * POST /api/v1/ip-check
 * 检测 IP 风险
 */
router.post('/', async (req, res, next) => {
  const requestId = uuidv4();
  
  try {
    const { ip, ipWebrtc } = req.body;
    
    if (!ip) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_IP',
          message: 'IP 地址是必填项'
        },
        requestId
      });
    }
    
    // 检查缓存
    const cacheKey = `ip:${ip}`;
    const cachedResult = cache.get(cacheKey);
    
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult,
        cached: true,
        requestId
      });
    }
    
    // 检测 IP 风险
    const result = proxyEngine.detect({
      ip,
      ipWebrtc,
      proxyHeaders: req.body.proxyHeaders
    });
    
    // 构建响应
    const report = {
      ip,
      ipType: result.ipType || 'unknown',
      isp: result.isp || '-',
      country: result.country || '-',
      region: result.region || '-',
      city: result.city || '-',
      riskScore: result.riskScore || 0,
      riskLevel: result.riskLevel || 'low',
      isProxy: result.proxyDetected,
      isVpn: result.vpnDetected || false,
      isTor: result.torDetected || false,
      isDatacenter: result.datacenter || false,
      isCloudProvider: result.cloudProvider || false,
      mismatchDetected: result.mismatch || false,
      recommendation: result.riskScore > 50 ? 'captcha' : 'allow'
    };
    
    // 写入缓存
    cache.set(cacheKey, report, 600); // 10 分钟
    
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
