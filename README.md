<div align="center">

# Social Toolkit · 中文版

**一个浏览器优先的 AI 社交媒体文案生成工具 —— 全中文界面，原生支持 DeepSeek。**

<p>
  <img src="assets/img/hero-banner.jpg" alt="Social Toolkit Banner" width="720">
</p>

<p>
  <img src="https://img.shields.io/badge/界面-简体中文-blue?style=flat-square" alt="中文界面">
  <img src="https://img.shields.io/badge/引擎-DeepSeek%20%7C%20Claude%20%7C%20OpenAI%20%7C%20Gemma%20%7C%20Ollama-green?style=flat-square" alt="AI 引擎">
  <img src="https://img.shields.io/badge/无需后端-纯前端-orange?style=flat-square" alt="纯前端">
  <img src="https://img.shields.io/badge/密钥-仅存本地-lightgrey?style=flat-square" alt="本地密钥">
</p>

</div>

---

## 这是什么

**Social Toolkit 中文版**是一个面向内容运营、自媒体作者和中小团队的 AI 文案工作台。你只需填入几个要素（受众、内容、地点、原因、时间），它就能调用大语言模型，为 X / Instagram / LinkedIn / Reddit 等 8 个平台**分别生成符合各自字数与调性的文案**。

它最大的特点是 **零后端、零登录、零数据收集**：整个应用就是一组静态文件，你的 API 密钥只保存在浏览器本地，文案生成时由浏览器直连 AI 服务商，不经过任何中间服务器。

## 核心特性

- **全中文界面** —— 按钮、帮助、提示、日志、CSV 表头全部为简体中文，符合中文用户习惯
- **DeepSeek 原生支持** —— 一键填入 DeepSeek API Key 即可生成，性价比高、中文表现好
- **多平台适配** —— 8 个主流平台，各自独立的字数上限与写作风格（X 280 字、LinkedIn 3000 字……）
- **五要素输入** —— Who / What / Where / Why / When，结构化喂给 AI，产出更精准
- **可编辑与换一批** —— 生成后可手动微调，或一键 Reroll 换一种表达
- **内容日历** —— 给文案排期，支持导出 CSV 到表格管理
- **历史与日志** —— 自动保存最近生成的文案，活动日志可追溯、可导出
- **隐私优先** —— 密钥仅存于浏览器 `localStorage`，不上传、不收集
- **配置备份** —— 一键导出/导入全部设置，换设备无缝迁移

## 支持的 AI 服务商

| 服务商 | 模型 | 特点 |
|---|---|---|
| **DeepSeek** | `deepseek-chat` | 默认引擎，性价比高、中文出色 |
| Claude | `claude-3-5-haiku-latest` | 创意文案强 |
| OpenAI | `gpt-5-nano` | 稳定高效 |
| Google Gemma | `gemma-3-27b-it` | 免费额度友好 |
| Ollama | 自定义本地模型 | 完全离线、零费用 |

## 快速开始

### 方式一：直接打开（最简单）

```bash
# 克隆仓库
git clone https://github.com/miao5637/social-toolkit-cn.git
cd social-toolkit-cn

# 直接用浏览器打开主文件
# Windows: 双击 index.html
# macOS:   open index.html
```

> 提示：部分浏览器在 `file://` 协议下会因 CORS 拦截跨域 API 请求。若生成时报 CORS 错误，请用方式二启动本地服务器。

### 方式二：本地服务器（推荐）

```bash
# 项目是纯静态文件，无需安装依赖
python -m http.server 8765

# 浏览器访问 http://localhost:8765
```

### 配置密钥

1. 点击页面右上角 **「API 密钥」**
2. 在 **DeepSeek** 卡片粘贴你的密钥（`sk-` 开头，从 [platform.deepseek.com/api_keys](https://platform.deepseek.com/api_keys) 获取）
3. 点击 **「保存设置」**
4. 回到主界面，选择平台、填写五要素，点击 **「生成文案」**

密钥只保存在你的浏览器本地，除直接发送给对应 AI 服务商外不会传往任何地方。

## 使用流程

```text
填五要素 → 选平台 → 选 AI 引擎 → 生成文案
              ↓
     可编辑 / 换一批 / 复制 / 加入日历 / 导出
```

1. **目标受众（Who）** —— 描述你要触达的人群
2. **核心信息（What）** —— 想传达的内容，可粘贴链接做背景调研
3. **地点（Where）** —— 增强本地相关性（可选）
4. **原因（Why）** —— 情感钩子，为什么这件事重要
5. **时间（When）** —— 时机与紧迫感（可选）

## 技术实现

- **前端**：原生 HTML + CSS + JavaScript，基于 [Alpine.js](https://alpinejs.dev/) 做响应式交互
- **样式**：Tailwind CSS（本地构建产物）
- **架构**：单页应用（SPA），AI 调用层 `tst-services.js` 统一封装各服务商
- **存储**：浏览器 `localStorage`，无后端、无数据库
- **版本**：v1.0.0

### 项目结构

```text
social-toolkit-cn/
├── index.html   # 主页面（Alpine.js 应用）
├── assets/
│   ├── css/                     # 样式
│   ├── img/                     # 图片资源
│   └── js/
│       ├── social-toolkit.js    # 主控制器
│       ├── tst-services.js      # AI 服务调用层
│       ├── tst-content.js       # 提示词构建与文案处理
│       ├── tst-config.js        # 配置与帮助文案
│       ├── tst-history.js       # 历史管理
│       ├── tst-schedule.js      # 排期与 CSV 导出
│       └── tst-utils.js         # 工具函数
├── README.md
└── CHANGELOG.md
```

## 版本与演进

本项目持续迭代中，完整变更记录见 [CHANGELOG.md](CHANGELOG.md)：

- 全界面、提示、日志、帮助文档均为简体中文
- DeepSeek 作为一等服务商并设为默认引擎
- 生成文案默认使用简体中文输出
- 支持成本估算、失败自动重试、DeepSeek 推理模型切换等增强特性

## 许可

可自由使用、分享与修改，用于非商业目的。欢迎 Star 与反馈。

---

<div align="center">

Made with ❤️ for content creators

</div>
