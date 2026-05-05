/**
 * 风险评分引擎
 * 计算浏览器风险评分
 */

/**
 * 计算风险评分
 */
function calculate(browserData) {
  const scores = {
    browser: 0,
    hardware: 0,
    system: 0,
    behavior: 0,
    automation: 0,
    network: 0
  };
  
  // 1. 浏览器特征检测
  if (browserData?.navigator) {
    scores.browser = detectBrowserRisk(browserData.navigator);
  }
  
  // 2. 硬件特征
  if (browserData?.webgl || browserData?.canvas) {
    scores.hardware = detectHardwareRisk(browserData);
  }
  
  // 3. 系统特征
  if (browserData?.fonts || browserData?.timezone) {
    scores.system = detectSystemRisk(browserData);
  }
  
  // 4. 行为特征（需要额外的行为数据）
  scores.behavior = 0; // 预留
  
  // 5. 自动化工具检测
  if (browserData?.navigator) {
    scores.automation = detectAutomationRisk(browserData.navigator);
  }
  
  // 6. 网络特征（由 IP 检测提供）
  scores.network = 0; // 由 IP 检测引擎处理
  
  return scores;
}

/**
 * 检测浏览器风险
 */
function detectBrowserRisk(navigator) {
  let risk = 0;
  
  // 检查不常见的 User Agent
  if (navigator.userAgent && navigator.userAgent.length < 50) {
    risk += 10;
  }
  
  // 检查语言设置
  if (navigator.language && navigator.language.includes('-')) {
    // 正常的语言格式
  } else {
    risk += 5;
  }
  
  return Math.min(25, risk);
}

/**
 * 检测硬件风险
 */
function detectHardwareRisk(browserData) {
  let risk = 0;
  
  // Canvas 指纹已采集
  if (browserData?.canvas) {
    risk += 15;
  }
  
  // WebGL 信息
  if (browserData?.webgl?.renderer) {
    // GPU 型号过于具体
    risk += 10;
  }
  
  return Math.min(30, risk);
}

/**
 * 检测系统风险
 */
function detectSystemRisk(browserData) {
  let risk = 0;
  
  // 字体列表过长
  const fonts = browserData?.fonts?.list || browserData?.fontFaceLoadFonts || [];
  if (fonts.length > 100) {
    risk += 15;
  } else if (fonts.length > 50) {
    risk += 10;
  }
  
  // 时区异常
  if (browserData?.timezone) {
    // 检查时区格式
  }
  
  return Math.min(20, risk);
}

/**
 * 检测自动化工具
 */
function detectAutomationRisk(navigator) {
  let risk = 0;
  
  // WebDriver 特征
  if (navigator.webdriver === true) {
    risk += 40;
  }
  
  // Selenium 特征
  if (navigator.userAgent.includes('Selenium')) {
    risk += 50;
  }
  
  // Headless Chrome
  if (navigator.userAgent.includes('HeadlessChrome')) {
    risk += 50;
  }
  
  return Math.min(100, risk);
}

module.exports = {
  calculate,
  detectBrowserRisk,
  detectHardwareRisk,
  detectSystemRisk,
  detectAutomationRisk
};
