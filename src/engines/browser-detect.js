/**
 * 浏览器检测引擎
 * 识别指纹浏览器和自动化工具
 */

// 已知的指纹浏览器特征
const FINGERPRINT_BROWSERS = [
  {
    name: 'AdsPower',
    signatures: ['ads power', 'ads_power', 'AdsPower']
  },
  {
    name: 'HubStudio',
    signatures: ['hubstudio', 'HubStudio']
  },
  {
    name: 'VMLogin',
    signatures: ['vmlogin', 'VMLogin']
  },
  {
    name: 'BitBrowser',
    signatures: ['bitbrowser', 'BitBrowser', '比特浏览器']
  },
  {
    name: 'Incogniton',
    signatures: ['incogniton', 'Incogniton']
  },
  {
    name: 'Multilogin',
    signatures: ['multilogin', 'Multilogin']
  },
  {
    name: 'Linken Sphere',
    signatures: ['sphere', 'Sphere']
  },
  {
    name: 'Ghost Browser',
    signatures: ['ghostbrowser', 'GhostBrowser']
  }
];

// 自动化工具特征
const AUTOMATION_TOOLS = [
  {
    name: 'Selenium',
    signatures: ['Selenium', 'webdriver', 'selenium']
  },
  {
    name: 'Puppeteer',
    signatures: ['Puppeteer', 'puppeteer']
  },
  {
    name: 'Playwright',
    signatures: ['Playwright', 'playwright']
  },
  {
    name: 'WebDriver',
    signatures: ['WebDriver', 'webdriver']
  },
  {
    name: 'Headless Chrome',
    signatures: ['HeadlessChrome', 'headless']
  }
];

/**
 * 检测指纹浏览器
 */
function detect(browserData) {
  const result = {
    detected: [],
    automation: [],
    reasons: []
  };
  
  if (!browserData) {
    return result;
  }
  
  // 1. 检测 User Agent
  const userAgent = browserData?.navigator?.userAgent || '';
  
  // 检测指纹浏览器
  for (const browser of FINGERPRINT_BROWSERS) {
    for (const sig of browser.signatures) {
      if (userAgent.toLowerCase().includes(sig.toLowerCase())) {
        result.detected.push(browser.name);
        result.reasons.push(`UserAgent 包含 ${browser.name} 特征`);
        break;
      }
    }
  }
  
  // 检测自动化工具
  for (const tool of AUTOMATION_TOOLS) {
    for (const sig of tool.signatures) {
      if (userAgent.toLowerCase().includes(sig.toLowerCase())) {
        result.automation.push(tool.name);
        result.reasons.push(`检测到 ${tool.name} 特征`);
        break;
      }
    }
  }
  
  // 2. 检测 WebDriver
  if (browserData?.navigator?.webdriver === true) {
    result.automation.push('WebDriver');
    result.reasons.push('navigator.webdriver = true');
  }
  
  // 3. 检测 Headless 特征
  if (isHeadless(browserData)) {
    result.automation.push('Headless Browser');
    result.reasons.push('检测到无头浏览器特征');
  }
  
  // 4. 检测 Selenium 特征
  if (hasSeleniumSignatures(browserData)) {
    result.automation.push('Selenium');
    result.reasons.push('检测到 Selenium 特征');
  }
  
  // 去重
  result.detected = [...new Set(result.detected)];
  result.automation = [...new Set(result.automation)];
  
  return result;
}

/**
 * 检测无头浏览器特征
 */
function isHeadless(browserData) {
  const nav = browserData?.navigator || {};
  
  // 检查 Headless 特征
  if (nav.userAgent?.includes('Headless')) return true;
  if (nav.platform === 'headless') return true;
  
  return false;
}

/**
 * 检测 Selenium 特征
 */
function hasSeleniumSignatures(browserData) {
  // 这里可以添加更多的 Selenium 检测逻辑
  // 例如检测 document.$cdc_... 等特征
  
  return false;
}

module.exports = {
  detect,
  FINGERPRINT_BROWSERS,
  AUTOMATION_TOOLS
};
