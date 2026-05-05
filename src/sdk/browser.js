/**
 * 布朗探长浏览器 SDK
 * 用于前端浏览器指纹采集和检测
 */

class BrownDetectiveSDK {
  constructor() {
    this.config = {
      apiUrl: '',
      apiKey: '',
      timeout: 10000,
      autoCheck: false,
      cacheEnabled: true,
      cacheTTL: 300000,
      sampling: 1.0,
      onResult: null,
      onError: null
    };
    
    this.cachedResult = null;
    this.cacheTimestamp = 0;
  }
  
  /**
   * 初始化 SDK
   */
  init(options) {
    this.config = { ...this.config, ...options };
    
    // 检查是否自动检测
    if (this.config.autoCheck) {
      this.check();
    }
    
    return this;
  }
  
  /**
   * 采集指纹数据
   */
  async collectFingerprint() {
    const fingerprint = {
      fingerprint: this.generateFingerprint(),
      browserData: {
        navigator: this.collectNavigator(),
        screen: this.collectScreen(),
        timezone: this.collectTimezone(),
        webgl: await this.collectWebGL(),
        canvas: await this.collectCanvas(),
        fonts: await this.collectFonts()
      },
      timestamp: Date.now()
    };
    
    return fingerprint;
  }
  
  /**
   * 执行检测
   */
  async check() {
    return new Promise(async (resolve, reject) => {
      try {
        // 采样检查
        if (Math.random() > this.config.sampling) {
          resolve(null);
          return;
        }
        
        // 检查缓存
        if (this.config.cacheEnabled) {
          const cached = this.getCache();
          if (cached) {
            if (this.config.onResult) this.config.onResult(cached);
            resolve(cached);
            return;
          }
        }
        
        // 采集指纹
        const fingerprint = await this.collectFingerprint();
        
        // 发送到后端
        const report = await this.sendToBackend(fingerprint);
        
        // 缓存结果
        if (this.config.cacheEnabled) {
          this.setCache(report);
        }
        
        // 调用回调
        if (this.config.onResult) {
          this.config.onResult(report);
        }
        
        resolve(report);
        
      } catch (error) {
        console.error('[BrownDetective] 检测失败:', error);
        
        if (this.config.onError) {
          this.config.onError(error);
        }
        
        reject(error);
      }
    });
  }
  
  /**
   * 发送到后端 API
   */
  async sendToBackend(fingerprint) {
    const response = await fetch(this.config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify(fingerprint)
    });
    
    if (!response.ok) {
      throw new Error(`API 请求失败：${response.status}`);
    }
    
    const result = await response.json();
    return result.data;
  }
  
  /**
   * 获取缓存
   */
  getCache() {
    if (!this.cachedResult) return null;
    
    const age = Date.now() - this.cacheTimestamp;
    if (age > this.config.cacheTTL) {
      return null;
    }
    
    return this.cachedResult;
  }
  
  /**
   * 设置缓存
   */
  setCache(result) {
    this.cachedResult = result;
    this.cacheTimestamp = Date.now();
  }
  
  /**
   * 生成指纹 ID
   */
  generateFingerprint() {
    const components = [
      navigator.userAgent,
      screen.width,
      screen.height,
      navigator.language,
      Date.now()
    ];
    
    return btoa(components.join('|')).substring(0, 32);
  }
  
  /**
   * 采集 Navigator 信息
   */
  collectNavigator() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      languages: navigator.languages,
      hardwareConcurrency: navigator.hardwareConcurrency || 4,
      deviceMemory: navigator.deviceMemory || 8,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      webdriver: navigator.webdriver || false,
      cookieEnabled: navigator.cookieEnabled,
      doNotTrack: navigator.doNotTrack
    };
  }
  
  /**
   * 采集屏幕信息
   */
  collectScreen() {
    return {
      width: screen.width,
      height: screen.height,
      availWidth: screen.availWidth,
      availHeight: screen.availHeight,
      colorDepth: screen.colorDepth,
      pixelRatio: window.devicePixelRatio,
      orientation: screen.orientation?.type || 'unknown'
    };
  }
  
  /**
   * 采集时区信息
   */
  collectTimezone() {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const offset = -new Date().getTimezoneOffset() / 60;
    
    return {
      timezone,
      offset,
      language: Intl.DateTimeFormat().resolvedOptions().locale
    };
  }
  
  /**
   * 采集 WebGL 信息
   */
  async collectWebGL() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (!gl) {
        return null;
      }
      
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      
      return {
        vendor: gl.getParameter(gl.VENDOR),
        renderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : 'Unknown',
        version: gl.getParameter(gl.VERSION),
        shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION)
      };
    } catch (error) {
      return null;
    }
  }
  
  /**
   * 采集 Canvas 指纹
   */
  async collectCanvas() {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = 200;
      canvas.height = 50;
      
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillStyle = '#f60';
      ctx.fillRect(0, 0, 100, 50);
      
      ctx.fillStyle = '#069';
      ctx.fillText('BrownDetective 🕵️', 2, 15);
      
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('BrownDetective 🕵️', 4, 17);
      
      return {
        hash: this.hashCode(canvas.toDataURL())
      };
    } catch (error) {
      return null;
    }
  }
  
  /**
   * 采集字体列表
   */
  async collectFonts() {
    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    const testFonts = [
      'Arial', 'Verdana', 'Helvetica', 'Times New Roman',
      'Georgia', 'Palatino', 'Garamond', 'Bookman',
      'Comic Sans MS', 'Trebuchet MS', 'Arial Black', 'Impact'
    ];
    
    const detected = [];
    
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.font = '72px monospace';
      const baselineWidth = ctx.measureText('mmmmmmmmmmlli').width;
      
      for (const font of testFonts) {
        ctx.font = `72px "${font}", ${baseFonts[0]}`;
        const width = ctx.measureText('mmmmmmmmmmlli').width;
        
        if (width !== baselineWidth) {
          detected.push(font);
        }
      }
      
      return { list: detected };
    } catch (error) {
      return { list: [] };
    }
  }
  
  /**
   * 简单哈希函数
   */
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }
}

// 导出单例
const BrownDetective = new BrownDetectiveSDK();

// 自动初始化
if (typeof window !== 'undefined') {
  window.BrownDetective = BrownDetective;
}

module.exports = BrownDetective;
