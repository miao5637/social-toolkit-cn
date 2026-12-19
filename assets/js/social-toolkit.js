/**
 * File: social-toolkit.js
 * Description: Main Alpine.js Controller for the Social Toolkit.
 * Version: 1.0.0
 */

document.addEventListener('alpine:init', () => {
  Alpine.data('socialToolkit', () => ({
    // UI State
    showModal: false,
    isGenerating: false,
    isEditing: false,
    isDragging: false,
    isFetchingModels: false,
    todayDate: new Date().toLocaleDateString('zh-CN', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }),
    toast: { show: false, msg: '' },
    copyLabel: '⎘ 复制',
    loadingMessage: '撰写中…',
    emptyStateIndex: 0,
    konamiSequence: [],

    // Core State
    aiProv: TSTStorage.getStr('tst_ai_provider', 'deepseek'),
    deepseekModel: TSTStorage.getStr('tst_deepseek_model', 'deepseek-chat'), // deepseek-chat | deepseek-reasoner
    platforms: [...TST_PLATFORMS],
    selectedPlatform: null,

    // Form Inputs
    who: '', what: '', where: '', why: '',
    whenDate: new Date().toISOString().split('T')[0],
    whenTime: new Date().toTimeString().slice(0, 5),
    hashtags: '',
    tone: 'casual',
    contentLength: 2,
    includeUrl: false,
    photos: [],
    customInstructions: TSTStorage.getStr('tst_custom_instructions', ''),

    // Output
    generatedPost: '',
    tempPost: '',
    lastUsage: null, // { prompt, completion, cached, costCNY, calls } from last generation
    scheduleDate: new Date().toISOString().split('T')[0],
    scheduleTime: new Date().toTimeString().slice(0, 5),
    schedule: TST_Schedule.load(),
    activityLogs: TSTStorage.getJSON('tst_logs', []).filter(l => l && l.msg).map((l, i) => ({ ...l, id: l.id || Date.now() + i + Math.random() })),
    postHistory: TST_History.load(),
    showHistory: TSTStorage.getBool('tst_show_history', false),

    // Help Modal System
    isHelpOpen: false,
    helpTitle: '',
    helpContent: '',

    showHelp(key) {
      const titles = {
        platforms: '平台优化',
        who: '目标受众选择',
        what: '核心信息与链接研究',
        urlToggle: '自然流量策略',
        where: '地域相关性',
        why: '情感钩子与立意',
        when: '时间背景与紧迫感',
        hashtags: '发现与标签策略',
        tone: '叙述风格',
        length: '内容深度与策略',
        generate: 'AI 内容生成',
        preview: '实时文案预览',
        photos: '视觉叙事',
        schedule: '智能内容排期',
        calendar: '内容日历与导出',
        history: '内容生成存档',
        activity: '系统活动与审计日志',
        postDirect: '直接发布策略',
        aiProvider: 'AI 引擎选择',
        apiKeys: 'API 认证与安全',
        ollama: '本地 Ollama 配置',
        customInstructions: '全局写作风格规则',
        backupRestore: '设置备份与迁移'
      };
      this.helpTitle = titles[key] || 'SocialToolkit 帮助';
      this.helpContent = TST_HELP_CONTENT[key] || '';
      this.isHelpOpen = true;
    },

    closeHelp() {
      this.isHelpOpen = false;
    },

    // Keys & Config
    keys: {
      anthropic: TSTStorage.getStr('tst_claude', ''),
      openai: TSTStorage.getStr('tst_openai', ''),
      google: TSTStorage.getStr('tst_gemini', ''),
      deepseek: TSTStorage.getStr('tst_deepseek', '')
    },
    ollamaUrl: TSTStorage.getStr('tst_ollama_url', 'http://127.0.0.1:11434'),
    ollamaModel: TSTStorage.getStr('tst_ollama_model', ''),
    ollamaModelsPath: TSTStorage.getStr('tst_ollama_models_path', ''),
    ollamaModels: [],

    init() {
      this.migrateLegacyData();
      this.selectedPlatform = this.platforms[0];

      // Sanitize stored logs: ensure every entry has a unique numeric id
      this.activityLogs = this.activityLogs.map((log, i) => ({
        ...log,
        id: (typeof log.id === 'number' && log.id > 0) ? log.id : Date.now() + i + Math.random()
      }));
      TSTStorage.set('tst_logs', this.activityLogs);
      const savedOllama = TSTStorage.getStr('tst_ollama_model', '');
      if (savedOllama) {
        this.ollamaModels = [savedOllama];
        this.$nextTick(() => { this.ollamaModel = savedOllama; });
      }
      
      // Rotate empty state messages
      setInterval(() => { this.emptyStateIndex = (this.emptyStateIndex + 1) % TST_WHIMSY.empty.length; }, 4000);
      
      // Konami code Easter egg
      document.addEventListener('keydown', (e) => {
        this.konamiSequence.push(e.key);
        this.konamiSequence = this.konamiSequence.slice(-10);
        if (this.konamiSequence.join(',') === 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a') {
          this._triggerRainbow();
        }
      });

      // Smart Auto-Selection
      this.$nextTick(() => {
        if (!localStorage.getItem('tst_ai_provider')) {
          const hasOllama = !!this.ollamaModel;
          const hasOtherKeys = this.keys.anthropic || this.keys.openai || this.keys.google || this.keys.deepseek;
          if (hasOllama && !hasOtherKeys) {
            this.aiProv = 'ollama';
            TSTStorage.set('tst_ai_provider', 'ollama');
            this.logAction('已自动选择 Ollama（唯一可用的服务商）');
          }
        }
      });
    },

    migrateLegacyData() {
      const legacyMap = {
        'pc_custom_instructions': 'tst_custom_instructions',
        'pc_sched': 'tst_sched',
        'pc_logs': 'tst_logs',
        'pc_history': 'tst_history',
        'pc_show_history': 'tst_show_history',
        'pc_claude': 'tst_claude',
        'pc_openai': 'tst_openai',
        'pc_gemini': 'tst_gemini',
        'pc_ollama_url': 'tst_ollama_url',
        'pc_ollama_model': 'tst_ollama_model',
        'pc_ai_provider': 'tst_ai_provider'
      };

      let migrated = false;
      Object.entries(legacyMap).forEach(([oldKey, newKey]) => {
        const val = localStorage.getItem(oldKey);
        if (val !== null) {
          localStorage.setItem(newKey, val);
          localStorage.removeItem(oldKey);
          migrated = true;
        }
      });

      if (migrated) {
        this.customInstructions = TSTStorage.getStr('tst_custom_instructions', '');
        this.schedule = TSTStorage.getJSON('tst_sched', []);
        this.activityLogs = TSTStorage.getJSON('tst_logs', []);
        this.postHistory = TSTStorage.getJSON('tst_history', []);
        this.showHistory = TSTStorage.getBool('tst_show_history', false);
        this.keys.anthropic = TSTStorage.getStr('tst_claude', '');
        this.keys.openai = TSTStorage.getStr('tst_openai', '');
        this.keys.google = TSTStorage.getStr('tst_gemini', '');
        this.keys.deepseek = TSTStorage.getStr('tst_deepseek', '');
        this.deepseekModel = TSTStorage.getStr('tst_deepseek_model', 'deepseek-chat');
        this.ollamaUrl = TSTStorage.getStr('tst_ollama_url', 'http://127.0.0.1:11434');
        this.ollamaModel = TSTStorage.getStr('tst_ollama_model', '');
        this.aiProv = TSTStorage.getStr('tst_ai_provider', 'gemini');
        this.logAction('已成功迁移旧版本数据 🚀');
      }
    },

    get emptyStateMessage() { return TST_WHIMSY.empty[this.emptyStateIndex]; },
    get isConfigured() { return !!(this.keys.anthropic || this.keys.openai || this.keys.google || this.keys.deepseek || (this.ollamaUrl && this.ollamaModel)); },
    get charCount() { return this.generatedPost.length; },
    // 中英混合统计：中文按字、英文按词，emoji/标点不计
    get wordCount() {
      if (!this.generatedPost) return 0;
      const text = this.generatedPost.trim();
      if (!text) return 0;
      const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
      const words = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
      return cjk + words;
    },
    get wordLabel() { return this.wordCount + ' 字/词'; },
    // 当前服务商是否支持图片输入（DeepSeek 不支持）
    get supportsPhotos() { return this.aiProv !== 'deepseek'; },
    get isReasoner() { return this.deepseekModel === 'deepseek-reasoner'; },
    // 本次生成的成本估算（人民币，DeepSeek 定价）
    get costLabel() {
      const u = this.lastUsage;
      if (!u || !u.calls) return '';
      // DeepSeek 官方价（人民币/百万 token，缓存未命中）：输入 ¥1、输出 ¥2、缓存命中 ¥0.02
      const inMiss = Math.max(0, u.prompt - u.cached);
      const cost = (inMiss / 1e6) * 1 + (u.cached / 1e6) * 0.02 + (u.completion / 1e6) * 2;
      const fmt = n => n >= 10000 ? (n / 1000).toFixed(1) + 'K' : String(n);
      return `↑${fmt(u.prompt)} ↓${fmt(u.completion)} tokens · 约 ¥${cost.toFixed(4)}`;
    },
    get charBarColor() {
      if (!this.selectedPlatform || !this.generatedPost) return 'bg-sky-400';
      const pct = this.charProgress;
      if (pct > 100) return 'bg-red-500';
      if (pct < 60) return 'bg-amber-400';
      return 'bg-emerald-400';
    },
    get charProgress() {
      if (!this.selectedPlatform) return 0;
      return (this.charCount / this.selectedPlatform.lim) * 100;
    },
    get charCountLabel() {
      if (!this.selectedPlatform) return '0 字符';
      return `${this.charCount} / ${this.selectedPlatform.lim} 字符`;
    },
    get services() {
      return [
        { id: 'deepseek', name: 'DeepSeek', sub: this.deepseekModel, icon: '🐋', link: 'https://platform.deepseek.com/api_keys', keyId: 'deepseek', placeholder: 'sk-...', showKey: false },
        { id: 'claude', name: 'Claude (Anthropic)', sub: 'claude-3-5-haiku-latest', icon: '🤖', link: 'https://console.anthropic.com/settings/keys', keyId: 'anthropic', placeholder: 'sk-ant-api03-...', showKey: false },
        { id: 'openai', name: 'OpenAI', sub: 'gpt-5-nano', icon: '✦', link: 'https://platform.openai.com/api-keys', keyId: 'openai', placeholder: 'sk-proj-...', showKey: false },
        { id: 'gemini', name: 'Google (Gemma)', sub: 'gemma-3-27b-it', icon: '🔵', link: 'https://aistudio.google.com/app/apikey', keyId: 'google', placeholder: 'AIza...', showKey: false },
        { id: 'ollama', name: 'Ollama', sub: '本地服务器', icon: '🦙', link: 'https://ollama.com/download' }
      ];
    },
    get providers() {
      return [
      { id: 'deepseek', name: 'DeepSeek', icon: '🐋', model: this.isReasoner ? 'R 推理' : 'V3 Chat', key: 'deepseek' },
      { id: 'gemini', name: 'Gemma', icon: '🔵', model: '3 27B', key: 'google' },
      { id: 'openai', name: 'OpenAI', icon: '✦', model: 'GPT-5 Nano', key: 'openai' },
      { id: 'claude', name: 'Claude', icon: '🤖', model: '3.5 Haiku', key: 'anthropic' },
      { id: 'ollama', name: 'Ollama', icon: '🦙', model: '本地' }
      ];
    },

    openModal() { this.showModal = true; },
    closeModal() { this.showModal = false; },

    isSvcReady(svc) {
      if (!svc) return false;
      if (svc.id === 'ollama') return !!(this.ollamaUrl && this.ollamaModel);
      const keyId = svc.keyId || svc.key || TST_PROVIDER_KEY_MAP[svc.id];
      return !!this.keys[keyId];
    },
    svcStatusMessage(svc) {
      if (svc?.id === 'ollama' && !this.ollamaModel) return '需要模型';
      return this.isSvcReady(svc) ? '已连接' : '需要密钥';
    },
    getProviderLabel() { return TST_PROV_LABEL[this.aiProv] || this.aiProv; },

    handleDrop(e) { this.isDragging = false; this.addFiles(e.dataTransfer.files); },
    handleUpload(e) { this.addFiles(e.target.files); },
    addFiles(files) {
      if (!this.supportsPhotos) {
        this.toastMsg('当前引擎 DeepSeek 不支持图片识别', true);
        return;
      }
      Array.from(files).forEach(f => {
        if (!f.type.startsWith('image/')) return;
        const r = new FileReader();
        r.onload = e => this.photos.push({ name: f.name, url: e.target.result });
        r.readAsDataURL(f);
      });
    },
    removePhoto(i) { this.photos.splice(i, 1); },

    pickPlatform(p) {
      this.selectedPlatform = p;
      this.logAction(`已切换到 ${p.name}（${p.lim} 字符）📱`);
    },

    startEdit() { this.tempPost = this.generatedPost; this.isEditing = true; },
    cancelEdit() { this.isEditing = false; },
    saveEdit() {
      this.generatedPost = this.tempPost;
      this.isEditing = false;
      this.logAction('文案已编辑并保存 ✍️');
      this.toastMsg('文案已更新！');
    },

    async saveKeys() {
      TSTStorage.set('tst_claude', this.keys.anthropic);
      TSTStorage.set('tst_openai', this.keys.openai);
      TSTStorage.set('tst_gemini', this.keys.google);
      TSTStorage.set('tst_deepseek', this.keys.deepseek);
      TSTStorage.set('tst_deepseek_model', this.deepseekModel);
      TSTStorage.set('tst_ollama_url', this.ollamaUrl);
      TSTStorage.set('tst_ollama_model', this.ollamaModel);
      TSTStorage.set('tst_ollama_models_path', this.ollamaModelsPath);
      TSTStorage.set('tst_ai_provider', this.aiProv);
      TSTStorage.set('tst_custom_instructions', this.customInstructions);
      this.showModal = false;
      this.toastMsg('设置已保存！');
      this.logAction('设置已保存到本地存储 💾');
    },

    persistAppData() {
      TSTStorage.set('tst_sched', this.schedule);
      TSTStorage.set('tst_history', this.postHistory);
      TSTStorage.set('tst_logs', this.activityLogs);
      TSTStorage.set('tst_show_history', this.showHistory);
    },

    async fetchOllamaModels() {
      this.isFetchingModels = true;
      try {
        const baseUrl = this.ollamaUrl.trim().replace(/\/+$/, '');
        const r = await fetch(`${baseUrl}/api/tags`, { mode: 'cors' });
        if (!r.ok) throw new Error(`服务器返回 ${r.status}`);
        const d = await r.json();
        if (d && d.models && d.models.length > 0) {
          this.ollamaModels = d.models.map(m => m.name);
          this.toastMsg(`找到 ${this.ollamaModels.length} 个模型！`);
          this.logAction(`发现 ${this.ollamaModels.length} 个 Ollama 模型 🦙`);
        } else {
          this.toastMsg('Ollama 未返回任何模型', true);
        }
      } catch (e) {
        console.error('[Ollama] Connection Error:', e);
        this.toastMsg(`Ollama: ${e.message}`, true);
      } finally {
        this.isFetchingModels = false;
      }
    },

    pickAI(id) {
      if (id !== 'ollama' && !this.keys[TST_PROVIDER_KEY_MAP[id]]) {
        this.toastMsg(`请先添加 ${id} 密钥！`, true);
        this.showModal = true;
        return;
      }
      if (id === 'ollama' && !this.ollamaModel) {
        this.toastMsg('请先选择 Ollama 模型！', true);
        this.showModal = true;
        return;
      }
      this.aiProv = id;
      TSTStorage.set('tst_ai_provider', id);
      if (id === 'deepseek' && this.photos.length > 0) {
        this.toastMsg('DeepSeek 不支持图片识别，生成时将忽略已上传的图片', true);
        this.logAction('已切到 DeepSeek：图片输入将被忽略 ⚠️');
      }
    },

    async generate() {
      if (!this.who && !this.what && !this.where && !this.why) {
        this.toastMsg('至少填写一个要素（W）！', true);
        return;
      }
      this.isGenerating = true;
      this.lastUsage = null;
      TST_AIService.resetUsage();
      // 自动重试时给用户可见反馈
      TST_AIService.onRetry = (n, max, err) => {
        this.logAction(`请求失败，正在自动重试 ${n}/${max}…（${err}）↻`);
      };
      const msgInterval = setInterval(() => {
        this.loadingMessage = TST_WHIMSY.loading[Math.floor(Math.random() * TST_WHIMSY.loading.length)];
      }, 2000);

      try {
        const p = TST_ContentEngine.buildPrompt(this);
        this.logAction(`正在用 ${this.getProviderLabel()}${this.aiProv === 'deepseek' ? '（' + this.deepseekModel + '）' : ''} 为 ${this.selectedPlatform.name} 生成文案… ⏳`);
        
        const txt = await TST_AIService.call(this.aiProv, p, this.keys, {
          photos: this.photos,
          ollamaUrl: this.ollamaUrl,
          ollamaModel: this.ollamaModel,
          deepseekModel: this.deepseekModel
        });

        this.generatedPost = txt.trim();

        // Pass 2: Final Polish if over limit
        if (this.charCount > this.selectedPlatform.lim) {
          clearInterval(msgInterval);
          this.loadingMessage = "正在润色文案以符合平台字数… 🛠️";
          this.logAction(`文案超出限制（${this.charCount}/${this.selectedPlatform.lim}），正在润色… 🛠️`);
          this.generatedPost = await TST_ContentEngine.polish(this.generatedPost, this.selectedPlatform.lim, this);
        }

        // Consolidated post-processing pipeline
        this.generatedPost = TST_ContentEngine.postProcess(this.generatedPost, this.selectedPlatform, {
          includeUrl: this.includeUrl
        });

        if (this.generatedPost.length > this.selectedPlatform.lim) {
          this.loadingMessage = "正在做最后精简以符合平台字数… 🛠️";
          this.logAction(`文案仍超限（${this.generatedPost.length}/${this.selectedPlatform.lim}），再次精简… 🛠️`);
          const trimmed = await TST_ContentEngine.polish(this.generatedPost, this.selectedPlatform.lim, this);
          this.generatedPost = TST_ContentEngine.postProcess(trimmed, this.selectedPlatform, {
            includeUrl: this.includeUrl
          });
        }

        if (this.generatedPost.length > this.selectedPlatform.lim) {
          throw new Error(`无法将文案压缩到 ${this.selectedPlatform.lim} 字符以内`);
        }

        // Auto-save to history
        this.postHistory = TST_History.add(this.postHistory, {
          id: Date.now(),
          post: this.generatedPost,
          platform: this.selectedPlatform.name,
          ai: this.getProviderLabel(),
          time: new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          date: new Date().toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
        });
        // 读取本次用量（含可能的润色调用），用于成本显示
        const su = TST_AIService.sessionUsage;
        this.lastUsage = { prompt: su.prompt, completion: su.completion, cached: su.cached, calls: su.calls };
        if (this.lastUsage.calls) this.logAction(`本次用量：↑${su.prompt} ↓${su.completion} tokens · 估算 ${this.costLabel.match(/约 ¥[\d.]+/)?.[0] || '¥0'} 💰`);
        this.toastMsg('搞定！文案已生成 🎉');
        if (typeof this._burstConfetti === 'function') this._burstConfetti();
      } catch (e) {
        this.logAction(`错误：${e.message} 🛑`);
        this.toastMsg(e.message || '哎呀…API 出错了！', true);
      } finally {
        clearInterval(msgInterval);
        this.isGenerating = false;
      }
    },

    doGenerate() { this.generate(); },
    regeneratePost() {
      if (this.isGenerating) return;
      this.logAction('正在用相同输入重新生成 ↻');
      this.generate();
    },

    async rerollPost() {
      if (!this.generatedPost || this.isGenerating || !this.selectedPlatform) return;
      this.isGenerating = true;
      TST_AIService.resetUsage();
      TST_AIService.onRetry = (n, max, err) => {
        this.logAction(`换一批请求失败，正在自动重试 ${n}/${max}… ↻`);
      };
      const msgInterval = setInterval(() => {
        this.loadingMessage = "正在换一批以符合平台字数… 🎲";
      }, 2000);

      try {
        this.loadingMessage = "正在换一批以符合平台字数… 🎲";
        this.logAction(`正在为 ${this.selectedPlatform.name} 换一批文案… 🎲`);
        
        let newPost = await TST_ContentEngine.polish(this.generatedPost, this.selectedPlatform.lim, this);
        this.generatedPost = TST_ContentEngine.postProcess(newPost, this.selectedPlatform, {
          includeUrl: this.includeUrl
        });

        // Auto-save to history
        this.postHistory = TST_History.add(this.postHistory, {
          id: Date.now(),
          post: this.generatedPost,
          platform: this.selectedPlatform.name,
          ai: this.getProviderLabel() + " (Reroll)",
          time: new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          date: new Date().toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
        });
        
        this.toastMsg('换好啦！🎲');
        if (typeof this._burstConfetti === 'function') this._burstConfetti();
      } catch (e) {
        this.logAction(`换一批出错：${e.message} 🛑`);
        this.toastMsg(e.message || '换一批时 API 出错！', true);
      } finally {
        clearInterval(msgInterval);
        this.isGenerating = false;
      }
    },

    removeFromSched(index) {
      const id = this.schedule[index]?.id;
      if (id) {
        this.schedule = TST_Schedule.remove(this.schedule, id);
        this.logAction('已从日历移除文案 🗑️');
      }
    },

    copyPost() {
      navigator.clipboard.writeText(this.generatedPost);
      this.copyLabel = '已复制！✨';
      if (typeof this._spawnSparkle === 'function') this._spawnSparkle();
      this.logAction('文案已复制到剪贴板 📋');
      this.toastMsg('已复制到剪贴板！');
      setTimeout(() => { this.copyLabel = '⎘ 复制'; }, 2000);
    },

    postDirectly() {
      if (!this.generatedPost || !this.selectedPlatform) {
        this.toastMsg('请先生成一条文案！', true);
        return;
      }
      const text = encodeURIComponent(this.generatedPost);
      let url = '';
      switch (this.selectedPlatform.key) {
        case 'twitter': url = `https://x.com/compose/tweet?text=${text}`; break;
        case 'linkedin': url = `https://www.linkedin.com/feed/?shareActive=true&text=${text}`; break;
        case 'bluesky': url = `https://bsky.app/intent/compose?text=${text}`; break;
      }
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    },

    googleSearch() {
      const q = [this.who, this.what, this.where, this.why].filter(Boolean).join(' ');
      window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}&udm=50`, '_blank');
    },

    addToSched() {
      if (!this.generatedPost) {
        this.toastMsg('请先生成一条文案！', true);
        return;
      }
      this.schedule = TST_Schedule.add(this.schedule, {
        id: Date.now(),
        ai: this.getProviderLabel(),
        platform: this.selectedPlatform.name,
        post: this.generatedPost,
        date: this.scheduleDate,
        time: this.scheduleTime
      });
      this.logAction(`已将文案加入 ${this.selectedPlatform.name} 的日历 🗓️`);
      this.toastMsg('已加入日历！');
    },

    rmvRow(id) {
      this.schedule = TST_Schedule.remove(this.schedule, id);
      this.logAction('已从日历移除文案 🗑️');
    },

    clearSched() {
      const result = TST_Schedule.clear();
      if (result !== null) {
        this.schedule = result;
        this.logAction('日历已清空 🧹');
      }
    },

    exportCSV() {
      TST_Schedule.exportCSV(this.schedule);
    },

    exportBackup() {
      const data = {
        keys: this.keys,
        ollamaUrl: this.ollamaUrl,
        ollamaModel: this.ollamaModel,
        customInstructions: this.customInstructions,
        aiProv: this.aiProv,
        selectedPlatformKey: this.selectedPlatform?.key,
        schedule: this.schedule,
        history: this.postHistory,
        logs: this.activityLogs,
        timestamp: new Date().toISOString()
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: `socialtoolkit-backup-${new Date().toISOString().split('T')[0]}.json` });
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 100);
      this.logAction('完整数据备份已导出 📦');
      this.toastMsg('完整备份已下载！');
    },

    importBackup(event) {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (confirm('导入备份？将覆盖当前设置。')) {
            Object.assign(this, data);
            if (data.selectedPlatformKey) {
              this.selectedPlatform = this.platforms.find(pl => pl.key === data.selectedPlatformKey) || this.selectedPlatform;
            }
            this.activityLogs = Array.isArray(this.activityLogs) ? this.activityLogs.filter(l => l && l.msg) : [];
            this.postHistory = Array.isArray(this.postHistory) ? this.postHistory.filter(h => h && h.post) : [];
            this.schedule = Array.isArray(this.schedule) ? this.schedule : [];
            this.showHistory = !!this.showHistory;
            this.saveKeys();
            this.persistAppData();
            this.logAction('完整数据备份已导入 📥');
            this.toastMsg('备份已恢复！');
          }
        } catch (err) { this.toastMsg('读取备份文件出错', true); }
      };
      reader.readAsText(file);
    },

    clearForm() {
      this.who = ''; this.what = ''; this.where = ''; this.why = ''; this.hashtags = '';
      this.photos = []; this.generatedPost = '';
      this.logAction('表单已清空 🧼');
      this.toastMsg('表单已清空');
    },

    toastMsg(m, err = false) {
      this.toast = { show: true, msg: m, err };
      setTimeout(() => this.toast.show = false, 3000);
    },

    logAction(m) {
      const now = new Date();
      const time = now.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      this.activityLogs.unshift({ id: now.getTime() + Math.random(), msg: m, time });
      if (this.activityLogs.length > 50) this.activityLogs.pop();
      TSTStorage.set('tst_logs', this.activityLogs);
    },

    clearLogs() {
      this.activityLogs = [];
      TSTStorage.remove('tst_logs');
      this.toastMsg('活动日志已清空');
    },

    exportLog() {
      const lines = this.activityLogs.map(l => `[${l.time}] ${l.msg}`).join('\n');
      const blob = new Blob([lines], { type: 'text/plain' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'social-toolkit-log.txt' });
      a.click();
      this.logAction('活动日志已导出 📥');
    },

    toggleHistory() {
      this.showHistory = !this.showHistory;
      TSTStorage.set('tst_show_history', this.showHistory);
    },

    clearHistory() {
      const result = TST_History.clear();
      if (result !== null) {
        this.postHistory = result;
        this.logAction('历史已清空 🧹');
      }
    },

    removeFromHistory(id) {
      this.postHistory = TST_History.remove(this.postHistory, id);
      this.logAction('已从历史移除记录 🗑️');
    },

    restoreFromHistory(entry) {
      if (!entry) return;
      this.generatedPost = entry.post;
      const p = this.platforms.find(pl => pl.name === entry.platform);
      if (p) this.selectedPlatform = p;
      this.logAction(`已从历史恢复文案（${entry.platform}）⇮`);
      this.toastMsg('文案已恢复！');
    },

    _burstConfetti() {
      const colors = ['#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe'];
      for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'tst-confetti-particle';
        p.style.left = Math.random() * 100 + 'vw';
        p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        p.style.width = Math.random() * 8 + 4 + 'px';
        p.style.height = p.style.width;
        p.style.animationDelay = Math.random() * 0.5 + 's';
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 2000);
      }
    },
    
    _spawnSparkle() {
      const s = document.createElement('div');
      s.className = 'tst-sparkle';
      s.textContent = '✨';
      s.style.left = (window.innerWidth / 2 + (Math.random() - 0.5) * 100) + 'px';
      s.style.top = (window.innerHeight / 2 + (Math.random() - 0.5) * 100) + 'px';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    },

    _triggerRainbow() {
      document.body.classList.toggle('tst-rainbow-mode');
      this.logAction('🌈 彩虹模式已激活！');
    }
  }));
});
