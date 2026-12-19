/**
 * File: tst-config.js
 * Description: Configuration and static data for the Social Toolkit.
 * Version: 1.0.0
 */

/* --- Platform Registry (single source of truth) --- */
const TST_PLATFORMS = [
  { name: 'Reddit', key: 'reddit', lim: 10000, markdown: true },
  { name: 'X', key: 'twitter', lim: 280, canDirect: true, markdown: false },
  { name: 'Instagram', key: 'instagram', lim: 2200, markdown: false },
  { name: 'Facebook', key: 'facebook', lim: 63206, markdown: false },
  { name: 'Threads', key: 'threads', lim: 500, markdown: false },
  { name: 'LinkedIn', key: 'linkedin', lim: 3000, canDirect: true, markdown: false },
  { name: 'Bluesky', key: 'bluesky', lim: 300, canDirect: true, markdown: false },
  { name: 'Mastodon', key: 'mastodon', lim: 500, markdown: true }
];

/* --- Provider Metadata --- */
const TST_PROV_LABEL = { 
  claude: 'Claude 3.5 Haiku', 
  openai: 'GPT-5 Nano', 
  gemini: 'Gemma 3 27B', 
  ollama: 'Ollama',
  deepseek: 'DeepSeek V3'
};

/* Maps provider IDs to their key names in the keys object */
const TST_PROVIDER_KEY_MAP = {
  claude: 'anthropic',
  openai: 'openai',
  gemini: 'google',
  google: 'google',
  ollama: null,
  deepseek: 'deepseek'
};

const TST_PLATFORM_GUIDE = {
  twitter: { style: 'X (280-char limit): STRICT HARD LIMIT: 280 characters. Target range: 240–280 characters. Strong hook, key detail, emotional punch, CTA. 2–4 emojis.' },
  instagram: { style: 'Instagram (2,200-char limit): STRICT HARD LIMIT: 2,200 characters. Target range: 1,800–2,200 characters. Vivid story, personal insight, clear CTA. 8–12 emojis.' },
  linkedin: { style: 'LinkedIn (3,000-char limit): STRICT HARD LIMIT: 3,000 characters. Target range: 2,500–3,000 characters. Professional story, key takeaway, professional tone. 4–6 emojis.' },
  facebook: { style: 'Facebook (STRICT HARD LIMIT: 63,206 chars): Target range: 2,000–3,000 characters. Conversational story, relatable moment, clear CTA. 6–10 emojis.' },
  threads: { style: 'Threads (500-char limit): STRICT HARD LIMIT: 500 characters. Target range: 460–500 characters. Authentic and human. 3–5 emojis.' },
  bluesky: { style: 'Bluesky (300-char limit): STRICT HARD LIMIT: 300 characters. Target range: 260–300 characters. Conversational, authentic, and tech-aware. 2–4 emojis.' },
  reddit: { style: 'Reddit (10,000-char limit): Community-first, conversational, and transparent. Avoid "corporate speak". Reddit users value authenticity, personal perspective, and structured value (lists/bolding). Provide a strong hook or question. 1–3 emojis max.' },
  mastodon: { style: 'Mastodon (500-char limit): STRICT HARD LIMIT: 500 characters. Target range: 460–500 characters. Community-oriented, tech-savvy, and anti-corporate. Values decentralization and open-source ethos. 2–4 emojis.' }
};

const TST_HELP_CONTENT = {
  platforms: "每个平台都有自己的调性！我们会调整风格和字数，帮你的文案脱颖而出。带绿色下划线的平台支持「直接发布」功能。",
  who: "了解受众能帮助 AI 选对用词和语气。你面对的是长期支持者，还是第一次参与的志愿者？",
  what: "这是你的核心信息。如果粘贴链接，我们会用它做背景调研，让文案更准确！",
  urlToggle: "算法偏爱原生内容！如果你更想把链接放在第一条评论里以提升自然流量，就取消勾选。",
  where: "填写地点有助于增强本地相关性，特别适合社区活动或地区动态！",
  why: "「为什么」是你的情感钩子。告诉我们这件事为何重要，我们会让它真正打动读者。",
  when: "时机就是一切！用它来帮 AI 理解文案的紧迫感或时令背景。",
  hashtags: "几个精选话题标签能帮别人发现你的内容。留空的话我们会自动推荐！",
  tone: "选择文案的风格个性。从报告的「专业正式」到周五下午逗人一笑的「幽默风趣」都可以！",
  length: "定制内容的深度。选「精简」发短平快的动态，选「深入」写详细的故事或长帖。",
  generate: "准备好了吗？它会用上面收集的所有信息，生成专属于你的文案。奇迹就在这里发生！",
  preview: "这是针对所选平台实时生成的文案预览。你可以直接编辑文字做微调，或用「重新生成」换个完全不同的思路！\n\n小技巧：先点「编辑」起草，再点「保存」，然后点「换一批」。🍰",
  photos: "让你的故事可视化！AI 可以描述你的图片，帮助写出更吸引人的文案。注意：DeepSeek 不支持图片识别，选它时上传区会变灰且图片会被忽略；想用图片请切换到 Claude / OpenAI / Gemma / Ollama。",
  schedule: "提前规划！设置日期和时间，记住每条文案该何时发布。这样能保持稳定更新，又不用天天操心。",
  calendar: "一目了然地查看你的内容策略。可把排期导出为 CSV 在表格里管理，或点「清空」重置视图。清空只会移除本地视图里的条目，不会删除已发布到社交平台的文案。",
  history: "不再错失好点子。我们会保存你最近生成的文案，方便你随时回到某个版本继续打磨。",
  activity: "工具的心跳。观察 AI 的思考过程、查看 API 状态，追踪文案生成的每一步。",
  postDirect: "目前 X（推特）、LinkedIn 和 Bluesky 支持直接发布。Instagram、Facebook 等平台对网页工具自动发布有更严格的 API 限制，建议使用「复制」功能手动发布。",
  aiProvider: "选择你的「大脑」！每家 AI 服务商的个性和速度都不同。DeepSeek 性价比高、中文出色，Gemma 胜在均衡，Claude 擅长创意，OpenAI 效率出众，本地 Ollama 则最适合追求 100% 隐私。",
  apiKeys: "这些密钥让工具代替你与 AI 服务商通信。它们只保存在你的浏览器里，绝不会接触我们的服务器。",
  ollama: "Ollama 在你本机运行！完全隐私、每条文案零费用，但需要 Ollama 应用在后台保持运行。",
  customInstructions: "你的专属「风格指南」。在这里输入的任何内容，都会成为 AI 生成每条文案时必须遵守的规则（例如「最多用 2 个表情符号」）。",
  backupRestore: "安全第一！把设置导出为文件，方便在另一台浏览器或设备上轻松恢复。",
};

const TST_WHIMSY = {
  empty: [
    '你的大作正在酝酿中… ☕',
    '空白画布正等着你的才华 ✨',
    '给我几个要素，我来施展魔法 🪄',
    '准备好创造非凡内容了吗 🚀',
    '等待灵感降临 ⚡'
  ],
  loading: [
    '召唤灵感中…',
    '精心创作中…',
    '挥洒文字魔法中…',
    '引导创意中…',
    '调配隐喻中…',
    '润色文字中…'
  ]
};
