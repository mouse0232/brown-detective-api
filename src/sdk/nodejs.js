/**
 * 布朗探长 Node.js SDK
 * 用于后端服务集成
 */

const axios = require('axios');

class BrownDetectiveClient {
  /**
   * 构造函数
   */
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.BROWN_API_KEY;
    this.apiUrl = options.apiUrl || process.env.BROWN_API_URL || 'http://localhost:8000';
    this.timeout = options.timeout || 5000;
    
    // 创建 Axios 实例
    this.client = axios.create({
      baseURL: this.apiUrl,
      timeout: this.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    // 响应拦截器
    this.client.interceptors.response.use(
      response => response,
      error => {
        if (error.response) {
          throw new BrownDetectiveError(
            error.response.data.error?.code || 'API_ERROR',
            error.response.data.error?.message || error.message,
            error.response.status
          );
        }
        throw error;
      }
    );
  }
  
  /**
   * 检测浏览器风险
   */
  async detect(options) {
    const { fingerprint, browserData, ip, ipWebrtc, proxyHeaders } = options;
    
    const response = await this.client.post('/api/v1/detect', {
      fingerprint,
      browserData,
      ip,
      ipWebrtc,
      proxyHeaders,
      timestamp: Date.now()
    });
    
    return response.data;
  }
  
  /**
   * 检测 IP 风险
   */
  async checkIP(ip, options = {}) {
    const response = await this.client.post('/api/v1/ip-check', {
      ip,
      ipWebrtc: options.ipWebrtc,
      proxyHeaders: options.proxyHeaders
    });
    
    return response.data;
  }
  
  /**
   * 验证设备指纹
   */
  async verifyDevice(deviceId, fingerprint) {
    const response = await this.client.post('/api/v1/verify-device', {
      deviceId,
      fingerprint
    });
    
    return response.data;
  }
  
  /**
   * 健康检查
   */
  async health() {
    const response = await this.client.get('/api/health');
    return response.data;
  }
}

/**
 * 自定义错误类
 */
class BrownDetectiveError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = 'BrownDetectiveError';
    this.code = code;
    this.status = status;
  }
}

module.exports = {
  BrownDetectiveClient,
  BrownDetectiveError
};
