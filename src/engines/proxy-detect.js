/**
 * 代理检测引擎
 * 检测代理、VPN 和数据中心 IP
 */

// 已知的云服务商/数据中心
const CLOUD_PROVIDERS = [
  'amazon', 'aws', 'google', 'microsoft', 'azure',
  'digitalocean', 'linode', 'vultr', 'ovh', 'hetzner',
  'aliyun', 'tencent', 'huawei'
];

// 已知的 VPN 服务商特征
const VPN_SIGNATURES = [
  'nordvpn', 'expressvpn', 'surfshark', 'cyberghost',
  'private internet access', 'protonvpn'
];

/**
 * 检测代理风险
 */
function detect(options = {}) {
  const { ip, ipWebrtc, proxyHeaders, userAgent } = options;
  
  const result = {
    proxyDetected: false,
    vpnDetected: false,
    torDetected: false,
    datacenter: false,
    cloudProvider: false,
    mismatch: false,
    riskScore: 0,
    riskLevel: 'low',
    reasons: [],
    isp: null,
    country: null,
    region: null,
    city: null
  };
  
  // 1. 检测 IP 不一致（WebRTC vs HTTP）
  if (ip && ipWebrtc && ip !== ipWebrtc) {
    result.mismatch = true;
    result.proxyDetected = true;
    result.riskScore += 30;
    result.reasons.push('IP 地址不一致（WebRTC 与 HTTP 不匹配）');
  }
  
  // 2. 检测代理请求头
  if (proxyHeaders) {
    const proxyHeadersList = [
      'forwarded',
      'via',
      'x-forwarded-for',
      'x-forwarded-host',
      'x-forwarded-proto',
      'x-real-ip',
      'cf-connecting-ip'
    ];
    
    const detectedHeaders = [];
    for (const header of proxyHeadersList) {
      if (proxyHeaders[header]) {
        detectedHeaders.push(header);
      }
    }
    
    if (detectedHeaders.length > 0) {
      result.proxyDetected = true;
      result.riskScore += 20;
      result.reasons.push(`检测到代理请求头：${detectedHeaders.join(', ')}`);
    }
  }
  
  // 3. 检测 ISP/云服务商
  if (userAgent) {
    const uaLower = userAgent.toLowerCase();
    
    // 检测云服务
    for (const provider of CLOUD_PROVIDERS) {
      if (uaLower.includes(provider)) {
        result.cloudProvider = true;
        result.riskScore += 15;
        result.reasons.push(`检测到云服务商：${provider}`);
        break;
      }
    }
    
    // 检测 VPN
    for (const vpn of VPN_SIGNATURES) {
      if (uaLower.includes(vpn)) {
        result.vpnDetected = true;
        result.proxyDetected = true;
        result.riskScore += 40;
        result.reasons.push(`检测到 VPN 服务：${vpn}`);
        break;
      }
    }
  }
  
  // 4. 检查是否在已知的数据中心 IP 段（需要 IP 数据库）
  // 这里简化处理，实际需要集成 MaxMind 或 IP2Location
  
  // 5. 计算风险等级
  if (result.riskScore >= 50) {
    result.riskLevel = 'high';
  } else if (result.riskScore >= 25) {
    result.riskLevel = 'medium';
  }
  
  // 6. 如果是 Tor 出口节点（需要数据库）
  // result.torDetected = checkTorExitNode(ip);
  
  return result;
}

/**
 * 检查 Tor 出口节点
 * （简化版本，实际需要数据库支持）
 */
function checkTorExitNode(ip) {
  // TODO: 集成 Tor 出口节点列表
  return false;
}

/**
 * 获取 IP 地理位置
 * （简化版本，实际可集成 MaxMind GeoIP）
 */
async function getGeoIP(ip) {
  try {
    // 这里可以调用 IP 地理位置 API
    // 或者使用本地 GeoIP 数据库
    return {
      ip,
      isp: '-',
      country: '-',
      region: '-',
      city: '-'
    };
  } catch (error) {
    console.error('GeoIP 查询失败:', error);
    return null;
  }
}

module.exports = {
  detect,
  getGeoIP,
  CLOUD_PROVIDERS,
  VPN_SIGNATURES
};
