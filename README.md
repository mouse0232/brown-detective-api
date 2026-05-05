# 布朗探长 API

> 🕵️ 开源反指纹浏览器检测解决方案 - 轻量级、高精度、易集成

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/docker-latest-blue.svg)](https://hub.docker.com/r/brownexplorer/api)

---

## 🌟 特性

- 🔍 **高精度检测** - 识别 10+ 种指纹浏览器和自动化工具
- 🚀 **轻量级** - SDK < 50KB，不影响页面性能
- 🛠️ **易集成** - 3 行代码接入，10 分钟部署
- 🔒 **可自托管** - 完整开源，数据完全私有
- 📦 **多语言 SDK** - JavaScript/Node.js/Python/Go

---

## 🚀 快速开始

### 方式 1：Docker 部署（推荐）

```bash
docker run -d \
  -p 8000:8000 \
  -e API_KEY=your_secret_key \
  --name brown-detective \
  brownexplorer/api:latest
```

### 方式 2：Node.js 部署

```bash
# 克隆仓库
git clone https://github.com/brown-explorer/api.git
cd api

# 安装依赖
npm install

# 启动服务
npm start
```

### 验证部署

```bash
curl http://localhost:8000/api/health
```

---

## 📦 SDK 使用

### 浏览器集成

```html
<script src="https://cdn.jsdelivr.net/npm/@brown-explorer/browser-sdk"></script>
<script>
  BrownDetective.init({
    apiUrl: 'http://localhost:8000/api/v1/detect',
    apiKey: 'your_api_key',
    onResult: (report) => {
      if (report.riskScore > 70) {
        alert('高风险浏览器，拒绝访问');
      }
    }
  });
</script>
```

### Node.js 集成

```bash
npm install @brown-explorer/node-sdk
```

```javascript
const { BrownDetectiveClient } = require('@brown-explorer/node-sdk');

const client = new BrownDetectiveClient({
  apiKey: 'your_api_key',
  apiUrl: 'http://localhost:8000'
});

const report = await client.detect({
  fingerprint: 'fp_123',
  browserData: {...},
  ip: '202.107.67.27'
});

console.log('风险评分:', report.data.riskScore);
```

---

## 📚 API 文档

### 基础信息

- **Base URL**: `http://localhost:8000/api`
- **认证**: Bearer Token (Header: `Authorization: Bearer YOUR_API_KEY`)
- **格式**: JSON

### 主要端点

#### 1. 浏览器检测

```bash
POST /api/v1/detect
Content-Type: application/json
Authorization: Bearer your_api_key

{
  "fingerprint": "fp_123",
  "browserData": {
    "navigator": {
      "userAgent": "Mozilla/5.0...",
      "webdriver": false
    },
    "screen": {
      "width": 1920,
      "height": 1080
    }
  },
  "ip": "202.107.67.27"
}
```

**响应**:

```json
{
  "success": true,
  "data": {
    "riskScore": 25,
    "riskLevel": "low",
    "isBot": false,
    "detectedBrowsers": [],
    "automationDetected": false,
    "proxyDetected": false,
    "deviceId": "afa0e17daa9c530e...",
    "recommendation": "allow"
  }
}
```

#### 2. IP 风险检测

```bash
POST /api/v1/ip-check

{
  "ip": "202.107.67.27",
  "ipWebrtc": "202.107.67.27"
}
```

#### 3. 设备指纹验证

```bash
POST /api/v1/verify-device

{
  "deviceId": "afa0e17daa9c530e...",
  "fingerprint": "fp_123"
}
```

---

## ⚙️ 配置

### 环境变量

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `PORT` | 否 | 8000 | 服务端口 |
| `API_KEY` | 是 | - | API 密钥（支持多个，逗号分隔） |
| `NODE_ENV` | 否 | development | 运行环境 |
| `LOG_LEVEL` | 否 | info | 日志级别 |
| `DATABASE_URL` | 否 | sqlite:///data/brown.db | 数据库路径 |
| `RATE_LIMIT` | 否 | 1000 | 每分钟请求限制 |
| `CACHE_TTL` | 否 | 300 | 缓存有效期（秒） |

### 示例 `.env` 文件

```bash
NODE_ENV=production
PORT=8000
API_KEY=your_secret_key_123456
LOG_LEVEL=info
DATABASE_URL=sqlite:///data/brown.db
RATE_LIMIT=1000
CACHE_TTL=300
```

---

## 📊 风险评分说明

| 分数范围 | 等级 | 建议操作 |
|---------|------|---------|
| 0-20 | 🟢 低风险 | 放行 |
| 21-50 | 🟡 中风险 | 监控 |
| 51-75 | 🟠 高风险 | 验证码 |
| 76-100 | 🔴 严重风险 | 拦截 |

### 评分维度

- **浏览器特征** (0-25 分)
- **硬件特征** (0-30 分)
- **系统特征** (0-20 分)
- **行为特征** (0-15 分)
- **自动化工具** (0-40 分)
- **网络特征** (0-30 分)

---

## 🛠️ 开发

### 本地开发

```bash
npm install
npm run dev
```

### 运行测试

```bash
npm test
```

### 代码规范

```bash
npm run lint
```

---

## 📖 更多文档

- [API 详细文档](docs/api.md)
- [SDK 使用指南](docs/sdk.md)
- [部署指南](docs/deployment.md)
- [检测原理](docs/how-it-works.md)

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 📞 支持

- 📧 Email: support@brownexplorer.com
- 💬 Discord: 待创建
- 📚 文档：https://docs.brownexplorer.com

---

**Built with ❤️ by BrownExplorer Team**
