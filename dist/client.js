window.__ModuleLoader__.load({
	id: "dsh-plugin-skill-picker",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		'use strict';
		
		/**
		 * dsh-plugin-skill-picker — DSH Web 输入栏 Skill 选择器（自维护定制版）。
		 *
		 * 在 composer 工具行（conversation.input.right，位于 model 选择器旁边）
		 * 加一个"技能"触发器，点击弹出支持中文检索、阶段分组、收藏置顶、
		 * 重复项折叠、自定义隐藏、已选切换与键盘导航的技能面板。
		 *
		 * 选中技能后把 `/skillname ` 字面文本写入草稿（再次点击已选项可移除），
		 * 与宿主侧 dsh-tool-skill 走同一条确定性注入管线。
		 */
		
		const React = require('react');
		
		const PLUGIN_ID = 'dsh-plugin-skill-picker';
		const STORAGE_KEY_PINS = PLUGIN_ID + ':pins:v1';
		const STORAGE_KEY_HIDDEN = PLUGIN_ID + ':hidden:v1';
		const STORAGE_KEY_RECENT = PLUGIN_ID + ':recent:v1';
		const MAX_RECENT = 4;
		
		/* ------------------------------------------------------------------ */
		/* 样式（遵循 DSH Web 主题令牌，适配深浅色模式）                         */
		/* ------------------------------------------------------------------ */
		
		const STYLE_TEXT = [
		  '.dssp-root{position:relative;display:inline-flex}',
		  '.dssp-trigger{display:inline-flex;align-items:center;gap:4px;height:28px;max-width:160px;border:none;border-radius:24px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0 6px 0 8px;font:500 13px/20px var(--dsw-font-family,sans-serif);white-space:nowrap;transition:background .12s,color .12s}',
		  '.dssp-trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
		  '.dssp-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-alias-border-l3)}',
		  '.dssp-trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}',
		  '.dssp-triggerActive{color:var(--dsw-alias-label-primary)}',
		  '.dssp-triggerCount{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-size:11px;line-height:16px;font-weight:600}',
		  '.dssp-triggerLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}',
		  '.dssp-chevron{display:inline-flex;color:var(--dsw-alias-label-caption);transition:transform .14s}',
		  '.dssp-chevronOpen{transform:rotate(180deg)}',
		
		  /* 面板容器 */
		  '.dssp-menu{z-index:30;border:1px solid var(--dsw-alias-border-inverted,var(--dsw-alias-border-l2));background:var(--dsw-specific-menu,var(--dsw-alias-bg-module-platform));width:min(430px,calc(100vw - 24px));max-height:min(540px,calc(100vh - 96px));box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-primary);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;position:absolute;bottom:calc(100% + 8px);right:0}',
		
		  /* 顶部搜索栏 */
		  '.dssp-header{flex:none;padding:8px 8px 6px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.16));display:flex;flex-direction:column;gap:6px}',
		  '.dssp-searchRow{display:flex;align-items:center;gap:6px}',
		  '.dssp-searchBox{position:relative;flex:1;min-width:0}',
		  '.dssp-searchIcon{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary);pointer-events:none;display:inline-flex}',
		  '.dssp-search{width:100%;height:30px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);padding:0 26px 0 28px;font:400 13px/20px var(--dsw-font-family,sans-serif);outline:none;transition:border-color .12s}',
		  '.dssp-search:focus{border-color:var(--dsw-alias-border-l3)}',
		  '.dssp-clearBtn,.dssp-iconBtn{display:inline-flex;align-items:center;justify-content:center;border:none;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;border-radius:6px;padding:0;transition:background .12s,color .12s}',
		  '.dssp-clearBtn{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:20px;height:20px}',
		  '.dssp-iconBtn{flex:none;width:28px;height:28px;border:1px solid var(--dsw-alias-border-l2)}',
		  '.dssp-clearBtn:hover,.dssp-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
		
		  /* 分类 Tab 行 */
		  '.dssp-tabs{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;padding:1px 0}',
		  '.dssp-tabs::-webkit-scrollbar{display:none}',
		  '.dssp-tab{flex:none;height:24px;padding:0 9px;border:1px solid transparent;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:500 12px/22px var(--dsw-font-family,sans-serif);cursor:pointer;white-space:nowrap;transition:background .12s,color .12s,border-color .12s}',
		  '.dssp-tab:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
		  '.dssp-tabActive{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}',
		  '.dssp-tabCount{margin-left:3px;font-size:11px;opacity:.7}',
		
		  /* 列表区 */
		  '.dssp-list{flex:1;overflow-y:auto;overflow-x:hidden;padding:6px}',
		  '.dssp-list::-webkit-scrollbar{width:7px}',
		  '.dssp-list::-webkit-scrollbar-thumb{background:var(--dsw-alias-scrollbar-bg-l2);border-radius:4px}',
		  '.dssp-list::-webkit-scrollbar-thumb:hover{background:var(--dsw-alias-scrollbar-hover-l2)}',
		  '.dssp-group{margin-bottom:8px}',
		  '.dssp-group:last-child{margin-bottom:2px}',
		  '.dssp-groupHead{display:flex;align-items:center;justify-content:space-between;padding:4px 8px 3px;font-size:11px;line-height:16px;font-weight:600;color:var(--dsw-alias-label-tertiary);letter-spacing:.02em;user-select:none}',
		  '.dssp-groupToggle{width:100%;display:flex;align-items:center;justify-content:space-between;border:none;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:6px 8px;border-radius:8px;font:600 11px/16px var(--dsw-font-family,sans-serif);text-align:left}',
		  '.dssp-groupToggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
		
		  /* 单条技能行 */
		  '.dssp-row{position:relative;display:flex;align-items:center;gap:4px;border-radius:9px;transition:background .1s}',
		  '.dssp-row:hover,.dssp-rowActive{background:var(--dsw-alias-interactive-bg-hover)}',
		  '.dssp-rowSelected{background:color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 85%,transparent)}',
		  '.dssp-option{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;text-align:left;border:none;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;padding:7px 6px 7px 9px;font:inherit;box-sizing:border-box}',
		  '.dssp-option:focus-visible{outline:none}',
		  '.dssp-titleLine{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}',
		  '.dssp-title{font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}',
		  '.dssp-slug{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:17px;font-weight:500;color:#7dd3fc;color:light-dark(#0369a1,#7dd3fc);background:rgba(56,189,248,.13);border:1px solid rgba(56,189,248,.28);border-radius:5px;padding:0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:195px}',
		  '.dssp-badge{display:inline-flex;align-items:center;height:16px;padding:0 5px;border-radius:4px;font-size:10px;line-height:16px;font-weight:500;flex:none}',
		  '.dssp-badgeManual{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2)}',
		  '.dssp-badgeSelected{background:rgba(59,130,246,.16);color:#60a5fa;border:1px solid rgba(59,130,246,.32)}',
		  '.dssp-badgeDup{background:rgba(245,158,11,.12);color:#eab308;border:1px solid rgba(245,158,11,.25)}',
		  '.dssp-badgeEn{background:rgba(148,163,184,.14);color:var(--dsw-alias-label-tertiary)}',
		  '.dssp-desc{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
		  '.dssp-descMuted{color:var(--dsw-alias-label-tertiary);font-style:italic}',
		
		  /* 行右侧快捷操作（收藏 / 隐藏） */
		  '.dssp-actions{flex:none;display:flex;align-items:center;gap:2px;padding-right:6px;opacity:0;transition:opacity .12s}',
		  '.dssp-row:hover .dssp-actions,.dssp-rowActive .dssp-actions,.dssp-actionsVisible{opacity:1}',
		  '.dssp-actBtn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;padding:0}',
		  '.dssp-actBtn:hover{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary)}',
		  '.dssp-actPinned{color:#f59e0b}',
		
		  /* 状态与底栏 */
		  '.dssp-status,.dssp-empty{color:var(--dsw-alias-label-tertiary);padding:20px 12px;font-size:13px;line-height:20px;text-align:center}',
		  '.dssp-error{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);border-radius:8px;justify-content:space-between;align-items:center;gap:8px;margin:6px;padding:8px 10px;font-size:12px;line-height:18px;display:flex}',
		  '.dssp-retry{color:inherit;font:inherit;cursor:pointer;background:transparent;border:none;flex:none;padding:0;font-weight:600;text-decoration:underline}',
		  '.dssp-footer{flex:none;display:flex;align-items:center;justify-content:space-between;padding:5px 10px;border-top:1px solid var(--dsw-alias-border-l1,rgba(128,128,128,.16));font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}'
		].join('\n');
		
		function injectStyles() {
		  const tagId = PLUGIN_ID + '/styles';
		  if (typeof document === 'undefined') return;
		  let tag = document.querySelector('style[data-plugin-css="' + tagId + '"]');
		  if (!tag) {
		    tag = document.createElement('style');
		    tag.dataset.plugin = PLUGIN_ID;
		    tag.dataset.pluginCss = tagId;
		    document.head.appendChild(tag);
		  }
		  tag.textContent = STYLE_TEXT;
		}
		
		/* ------------------------------------------------------------------ */
		/* 本地持久化（收藏 / 隐藏 / 最近使用）                                 */
		/* ------------------------------------------------------------------ */
		
		function readStoredList(key) {
		  try {
		    if (typeof localStorage === 'undefined') return [];
		    const raw = localStorage.getItem(key);
		    if (!raw) return [];
		    const parsed = JSON.parse(raw);
		    return Array.isArray(parsed) ? parsed.filter(function (x) { return typeof x === 'string'; }) : [];
		  } catch (err) {
		    console.warn('[' + PLUGIN_ID + '] failed to read localStorage:', key, err);
		    return [];
		  }
		}
		
		function writeStoredList(key, list) {
		  try {
		    if (typeof localStorage === 'undefined') return;
		    localStorage.setItem(key, JSON.stringify(list));
		  } catch (err) {
		    console.warn('[' + PLUGIN_ID + '] failed to write localStorage:', key, err);
		  }
		}
		
		/* ------------------------------------------------------------------ */
		/* 字典                                                                */
		/* ------------------------------------------------------------------ */
		
		const NS = 'skillpicker';
		const zh = {
		  'trigger.label': '技能',
		  'trigger.aria': '选择技能',
		  'menu.aria': '技能选择器',
		  'search.placeholder': '搜索中文名、用途或 /命令…',
		  'status.loading': '正在加载技能…',
		  'error.load': '技能列表加载失败：{message}',
		  'action.retry': '重试',
		  'action.refresh': '刷新技能列表',
		  'action.clearSearch': '清空搜索',
		  'action.pin': '收藏置顶',
		  'action.unpin': '取消收藏',
		  'action.hide': '隐藏此技能',
		  'action.unhide': '恢复显示',
		  'empty.all': '没有可用的技能。',
		  'empty.filtered': '没有匹配的技能，换个关键词试试。',
		  'empty.starred': '还没有收藏或最近使用的技能，点右侧星标即可置顶。',
		  'badge.manual': '手动',
		  'badge.selected': '已选',
		  'badge.dup': '备选',
		  'badge.en': 'EN',
		  'desc.missing': '暂无说明，可直接点击按名称调用',
		  'group.pinned': '★ 已收藏',
		  'group.recent': '最近使用',
		  'group.duplicates': '重复 / 备选技能',
		  'group.hidden': '已隐藏',
		  'footer.hint': '↑↓ 选择 · Enter 插入 · Shift+点击连续选',
		  'tab.all': '全部',
		  'tab.starred': '★ 常用',
		  'tab.workflow': '开发流程',
		  'tab.design': '前端与绘图',
		  'tab.office': '文档办公',
		  'tab.tools': '工具系统'
		};
		
		const en = {
		  'trigger.label': 'Skill',
		  'trigger.aria': 'Select skill',
		  'menu.aria': 'Skill picker',
		  'search.placeholder': 'Search by name, use case, or /cmd…',
		  'status.loading': 'Loading skills…',
		  'error.load': 'Failed to load skills: {message}',
		  'action.retry': 'Retry',
		  'action.refresh': 'Refresh skills',
		  'action.clearSearch': 'Clear search',
		  'action.pin': 'Pin to top',
		  'action.unpin': 'Unpin',
		  'action.hide': 'Hide skill',
		  'action.unhide': 'Unhide skill',
		  'empty.all': 'No skills available.',
		  'empty.filtered': 'No matching skills.',
		  'empty.starred': 'No pinned or recent skills yet.',
		  'badge.manual': 'manual',
		  'badge.selected': 'added',
		  'badge.dup': 'alt',
		  'badge.en': 'EN',
		  'desc.missing': 'No description provided.',
		  'group.pinned': '★ Pinned',
		  'group.recent': 'Recent',
		  'group.duplicates': 'Duplicate / Alternative',
		  'group.hidden': 'Hidden',
		  'footer.hint': '↑↓ Navigate · Enter Insert · Shift+Click Multi-pick',
		  'tab.all': 'All',
		  'tab.starred': '★ Starred',
		  'tab.workflow': 'Dev Flow',
		  'tab.design': 'UI & Diagram',
		  'tab.office': 'Docs & Office',
		  'tab.tools': 'Tools & System'
		};
		
		/* ------------------------------------------------------------------ */
		/* 分类定义 & 中文元数据（彻底解决英文冗长、难找、重复与无描述问题）       */
		/* ------------------------------------------------------------------ */
		
		const CATEGORY_ORDER = ['workflow', 'design', 'office', 'tools'];
		
		const CATEGORY_LABEL = {
		  workflow: '开发流程（按阶段排序）',
		  design: '前端与绘图',
		  office: '文档与办公',
		  tools: '工具与系统'
		};
		
		/**
		 * 结构化元数据：
		 * - title: 简短中文名
		 * - summary: 一句话极简中文说明（≤ 34 字）
		 * - category: workflow | design | office | tools
		 * - order: 同分类内排序权重（越小越靠前）
		 * - keywords: 中文/口语检索词
		 * - dupOf: 若同名或更优技能同时存在，则自动折叠为「重复/备选」
		 */
		const SKILL_META = {
		  /* ── 1. 开发流程（严格按 需求对齐 → 规划 → 实现调试 → 验收 → 架构/复盘 排序） ── */
		  'in-your-own-words': {
		    title: '需求复述对齐',
		    summary: '用业务大白话复述目标与边界，防 AI 理解跑偏',
		    category: 'workflow',
		    order: 10,
		    keywords: '需求 对齐 理解 复述 偏差'
		  },
		  'grill-me': {
		    title: '深度追问澄清',
		    summary: '逐轮追问关键设计决策并给推荐值，把模糊想法定型',
		    category: 'workflow',
		    order: 11,
		    keywords: '需求 访谈 追问 决策 澄清 架构'
		  },
		  'reframe': {
		    title: '需求术语转译',
		    summary: '把口语化描述改写成准确领域术语与工程需求',
		    category: 'workflow',
		    order: 12,
		    keywords: '提问 改写 术语 需求 重写'
		  },
		  'sharpen': {
		    title: '深挖补齐证据',
		    summary: '查清版本契约、原始资料与量化指标，补全任务描述',
		    category: 'workflow',
		    order: 13,
		    keywords: '调研 证据 指标 细化 提示词'
		  },
		  'to-spec': {
		    title: '整理功能规格',
		    summary: '将谈定的需求整理成带 AC 验收条件与异常恢复的短规格',
		    category: 'workflow',
		    order: 20,
		    keywords: '规划 规格 文档 PRD 验收 设计'
		  },
		  'to-tickets': {
		    title: '拆解开发工单',
		    summary: '把规格拆成可独立演示与验收的垂直小任务',
		    category: 'workflow',
		    order: 21,
		    keywords: '规划 拆分 任务 工单 切片 排期'
		  },
		  'tdd': {
		    title: '测试驱动开发',
		    summary: '先写失败测试再实现重构；修 Bug 先写稳定回归测试',
		    category: 'workflow',
		    order: 30,
		    keywords: '测试 开发 修bug 回归 红绿重构'
		  },
		  'bug-hunt': {
		    title: '缺陷排查定位',
		    summary: '快速复现并定位 Bug 根因，给出最小修复与验证路径',
		    category: 'workflow',
		    order: 31,
		    keywords: '修bug 调试 排障 报错 定位'
		  },
		  'correct': {
		    title: '纠错防重犯',
		    summary: '针对 AI 反复犯的错，用类型/Lint/测试从源头堵死',
		    category: 'workflow',
		    order: 32,
		    keywords: '纠错 防重犯 规则 约束 根治'
		  },
		  'create-verification-skill': {
		    title: '新建验证技能',
		    summary: '把重复端到端验收流程做成项目专属 verify-* 技能',
		    category: 'workflow',
		    order: 40,
		    keywords: '验收 验证 截图 自动化 端到端'
		  },
		  'maintain-verification-skill': {
		    title: '维护验证技能',
		    summary: '功能变更后重跑已有 verify-* 验证并同步更新步骤',
		    category: 'workflow',
		    order: 41,
		    keywords: '验收 维护 回归 更新 验证'
		  },
		  'improve-codebase-architecture': {
		    title: '架构耦合适配优化',
		    summary: '扫描高耦合与难用接口，设计渐进式收窄封装重构',
		    category: 'workflow',
		    order: 50,
		    keywords: '架构 重构 耦合 接口 清理'
		  },
		  'bro': {
		    title: '大白话讲一遍',
		    summary: '用日常口语重讲上一条结果或代码，点出待人处理项',
		    category: 'workflow',
		    order: 60,
		    keywords: '解释 白话 进度 看不懂 总结 通俗'
		  },
		  'handoff': {
		    title: '生成会话交接',
		    summary: '核实进度、差异与测试，生成可直接开新会话的交接稿',
		    category: 'workflow',
		    order: 61,
		    keywords: '交接 换会话 上下文 压缩 续接'
		  },
		  'retro': {
		    title: '开发会话复盘',
		    summary: '复盘本次绕路和返工原因，提出工具与仓库改进建议',
		    category: 'workflow',
		    order: 62,
		    keywords: '复盘 总结 返工 改进 回顾'
		  },
		  'no-prose': {
		    title: '精简提示词规则',
		    summary: '把 AGENTS.md / 规则中可自动检查的文字转成 Lint 或测试',
		    category: 'workflow',
		    order: 63,
		    keywords: '精简 规则 指令 提示词 瘦身'
		  },
		
		  /* ── 2. 前端与绘图 ── */
		  'frontend-design': {
		    title: '前端界面设计',
		    summary: '打造高质感网页、仪表盘与 React 组件，避开模板味',
		    category: 'design',
		    order: 10,
		    keywords: '前端 页面 UI 网页 设计 审美 美化'
		  },
		  'frontend-polish': {
		    title: '界面细节打磨',
		    summary: '微调现有页面布局细节、响应式状态与视觉一致性',
		    category: 'design',
		    order: 11,
		    keywords: '前端 美化 样式 细节 响应式 精修'
		  },
		  'web-artifacts-builder': {
		    title: '多组件 HTML 产物',
		    summary: '用 React + Tailwind + shadcn/ui 构建交互式单页应用',
		    category: 'design',
		    order: 12,
		    keywords: '前端 网页 组件 react tailwind'
		  },
		  'canvas-design': {
		    title: '海报视觉设计',
		    summary: '生成原创静态平面视觉作品（海报/卡片，导出 PNG/PDF）',
		    category: 'design',
		    order: 13,
		    keywords: '海报 平面 视觉 配图 png pdf'
		  },
		  'theme-factory': {
		    title: '主题配色工厂',
		    summary: '为网页、幻灯片或文档套用 10 套预设或定制配色字体',
		    category: 'design',
		    order: 14,
		    keywords: '主题 配色 字体 换肤 风格'
		  },
		  'creating-mermaid-diagrams': {
		    title: 'Mermaid 流程图',
		    summary: '生成流程图、时序图、架构图、ER 图并可导出 SVG/PNG',
		    category: 'design',
		    order: 20,
		    keywords: '画图 流程图 时序图 架构图 mermaid'
		  },
		  'drawio-skill': {
		    title: 'Draw.io 专业架构图',
		    summary: '生成 .drawio 图表并用本地 CLI 导出高清 PNG/SVG/PDF',
		    category: 'design',
		    order: 21,
		    keywords: '画图 架构图 流程图 UML 泳道 drawio'
		  },
		  'excalidraw': {
		    title: 'Excalidraw 手绘白板',
		    summary: '生成手绘风格架构图与草图并导出 PNG/SVG',
		    category: 'design',
		    order: 22,
		    keywords: '画图 手绘 白板 架构图 草图 excalidraw'
		  },
		  'drawio': {
		    title: 'Draw.io 排版规范',
		    summary: '创建或编辑 .drawio 图表，侧重字体与布局格式规范',
		    category: 'design',
		    order: 90,
		    keywords: '画图 drawio 规范',
		    dupOf: 'drawio-skill'
		  },
		
		  /* ── 3. 文档与办公 ── */
		  'office': {
		    title: 'Office 套件总控',
		    summary: 'DSH 内置办公处理入口，统一调度 Word/PPT/Excel 流程',
		    category: 'office',
		    order: 10,
		    keywords: '办公 文档 office word ppt excel'
		  },
		  'office-docx': {
		    title: 'Word 文档（DSH 内置）',
		    summary: '创建与编辑 .docx 文档（排版、目录、表格、图片导出）',
		    category: 'office',
		    order: 11,
		    keywords: 'word docx 文档 报告 排版'
		  },
		  'office-pptx': {
		    title: 'PPT 演示文稿（DSH 内置）',
		    summary: '生成与修改 .pptx 幻灯片（版式、配色、图文演示）',
		    category: 'office',
		    order: 12,
		    keywords: 'ppt pptx 幻灯片 演示 汇报'
		  },
		  'office-xlsx': {
		    title: 'Excel 表格（DSH 内置）',
		    summary: '生成与处理 .xlsx/.csv 表格（公式、清洗、样式图表）',
		    category: 'office',
		    order: 13,
		    keywords: 'excel xlsx 表格 数据 公式 csv'
		  },
		  'pdf': {
		    title: 'PDF 全能处理',
		    summary: '提取文字表格、合并拆分、填表、加水印与扫描件 OCR',
		    category: 'office',
		    order: 14,
		    keywords: 'pdf 提取 合并 拆分 ocr 水印'
		  },
		  'doc-coauthoring': {
		    title: '技术文档共创',
		    summary: '按结构化流程协作撰写方案、技术规格与决策文档',
		    category: 'office',
		    order: 15,
		    keywords: '写作 文档 提案 方案 规格书'
		  },
		  'docx': {
		    title: 'Word 文档（通用版）',
		    summary: '外部 .docx 技能（含修订批注、模板替换等）',
		    category: 'office',
		    order: 90,
		    keywords: 'word docx 文档',
		    dupOf: 'office-docx'
		  },
		  'pptx': {
		    title: 'PPT 演示（通用版）',
		    summary: '外部 .pptx 技能（含母版、备注、拆分合并）',
		    category: 'office',
		    order: 91,
		    keywords: 'ppt pptx 幻灯片',
		    dupOf: 'office-pptx'
		  },
		  'xlsx': {
		    title: 'Excel 表格（通用版）',
		    summary: '外部 .xlsx/.csv 技能（含公式重算、图表清洗）',
		    category: 'office',
		    order: 92,
		    keywords: 'excel xlsx 表格 csv',
		    dupOf: 'office-xlsx'
		  },
		
		  /* ── 4. 工具与系统 ── */
		  'j-space': {
		    title: '深度推理工作区',
		    summary: '适合复杂推理、无执行代码追踪、安全审计与严约束任务',
		    category: 'tools',
		    order: 10,
		    keywords: '推理 思考 逻辑 证明 审计 追踪'
		  },
		  'dsh-doc': {
		    title: 'DSH 官方文档查阅',
		    summary: '查 DSH 插件开发、Preset、Cordis API 与升级权威资料',
		    category: 'tools',
		    order: 11,
		    keywords: 'dsh 文档 插件 preset cordis 配置'
		  },
		  'niri-computer-use': {
		    title: 'Niri 桌面操控',
		    summary: '截屏、读写窗口状态并操作本机 Linux GUI 应用',
		    category: 'tools',
		    order: 12,
		    keywords: '桌面 截屏 点击 窗口 gui linux niri'
		  },
		  'playwright-cli': {
		    title: '浏览器自动化 (CLI)',
		    summary: '用 Playwright CLI 操控浏览器交互、测试页面与截屏',
		    category: 'tools',
		    order: 13,
		    keywords: '浏览器 自动化 测试 网页 爬虫 playwright'
		  },
		  'webapp-testing': {
		    title: 'Web 应用自动化测试',
		    summary: '用 Playwright 脚本验证本地 Web 功能、抓日志与截图',
		    category: 'tools',
		    order: 14,
		    keywords: '测试 网页 前端 playwright 截图 日志'
		  },
		  'mcp-builder': {
		    title: 'MCP 服务器开发',
		    summary: '指导构建 Python FastMCP 或 Node/TS 版 MCP 工具服务',
		    category: 'tools',
		    order: 15,
		    keywords: 'mcp 插件 接口 服务 开发'
		  },
		  'find-skills': {
		    title: '发现与安装技能',
		    summary: '根据你的需求搜索并推荐可安装的 Agent 技能',
		    category: 'tools',
		    order: 16,
		    keywords: '找技能 安装 扩展 搜索 技能'
		  },
		  'skill-creator': {
		    title: '创建与评测技能',
		    summary: '从零编写、迭代优化并评测自定义 SKILL.md',
		    category: 'tools',
		    order: 17,
		    keywords: '创建 写技能 优化 skill'
		  },
		
		  /* ── 5. 常见社区技能兼容映射 ── */
		  'algorithmic-art': {
		    title: 'p5.js 算法艺术',
		    summary: '创作种子随机、流场与粒子交互式生成艺术',
		    category: 'design',
		    order: 50,
		    keywords: '艺术 粒子 生成 p5'
		  },
		  'brand-guidelines': {
		    title: '品牌视觉规范',
		    summary: '统一产物品牌色、字体与视觉外观规范',
		    category: 'design',
		    order: 51,
		    keywords: '品牌 规范 配色'
		  },
		  'deploy-to-vercel': {
		    title: '部署到 Vercel',
		    summary: '一键部署 Web 应用并获取线上访问链接',
		    category: 'tools',
		    order: 50,
		    keywords: '部署 发布 上线 vercel'
		  },
		  'internal-comms': {
		    title: '团队内部沟通稿',
		    summary: '撰写周报、项目进展、领导汇报与 FAQ',
		    category: 'office',
		    order: 50,
		    keywords: '周报 汇报 沟通 简报'
		  },
		  'ppt-master': {
		    title: 'SVG 高精 PPT 生成',
		    summary: '把 PDF/DOCX/Markdown 转成高质量 SVG 页面并导出 PPTX',
		    category: 'office',
		    order: 51,
		    keywords: 'ppt svg 转换 演示'
		  },
		  'remotion-best-practices': {
		    title: 'Remotion 视频编程',
		    summary: '用 React 编写视频的 Remotion 最佳实践',
		    category: 'design',
		    order: 52,
		    keywords: '视频 动画 react remotion'
		  },
		  'slack-gif-creator': {
		    title: 'Slack 动图制作',
		    summary: '制作并校验适配 Slack 的轻量化动画 GIF',
		    category: 'design',
		    order: 53,
		    keywords: 'gif 动图 表情'
		  },
		  'template-skill': {
		    title: '占位模板技能',
		    summary: '示例模板，无实际功能（建议隐藏）',
		    category: 'tools',
		    order: 99,
		    keywords: '模板 占位'
		  },
		  'vercel-react-best-practices': {
		    title: 'React/Next 性能优化',
		    summary: 'Vercel 团队总结的 React 与 Next.js 性能最佳实践',
		    category: 'workflow',
		    order: 70,
		    keywords: 'react next 性能 优化 前端'
		  },
		  'writing-guidelines': {
		    title: '写作规范审查',
		    summary: '检查文档语气、风格与写作手册合规性',
		    category: 'office',
		    order: 52,
		    keywords: '写作 规范 校对 文档'
		  }
		};
		
		/* ------------------------------------------------------------------ */
		/* 辅助函数：草稿解析、描述提炼、去重与分组                              */
		/* ------------------------------------------------------------------ */
		
		function escapeRegExp(str) {
		  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		}
		
		function hasSkillInDraft(draft, name) {
		  if (!draft) return false;
		  const re = new RegExp('(?:^|\\s)/' + escapeRegExp(name) + '(?=\\s|$)');
		  return re.test(draft);
		}
		
		function toggleSkillInDraft(draft, name) {
		  const current = draft || '';
		  const re = new RegExp('(^|\\s)/' + escapeRegExp(name) + '(?=\\s|$)', 'g');
		  if (re.test(current)) {
		    const removed = current
		      .replace(re, ' ')
		      .replace(/\s{2,}/g, ' ')
		      .replace(/^\s+/, '');
		    return { next: removed, added: false };
		  }
		  const token = '/' + name + ' ';
		  let next;
		  if (current === '') next = token;
		  else if (/\s$/.test(current)) next = current + token;
		  else next = current + ' ' + token;
		  return { next: next, added: true };
		}
		
		function isMostlyEnglish(text) {
		  if (!text) return false;
		  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
		  const latin = (text.match(/[a-zA-Z]/g) || []).length;
		  return latin > 12 && cjk === 0;
		}
		
		function shortenRawDescription(raw) {
		  if (!raw || !raw.trim()) return '';
		  let text = raw.trim().replace(/\s+/g, ' ');
		  text = text.replace(/^(Use (this skill )?(whenever|when)|Trigger (when|on)|Call this skill|Guide users through)\s+/i, '');
		  const firstSentence = text.split(/(?<=[。！？.!?])\s+/)[0] || text;
		  if (firstSentence.length <= 76) return firstSentence;
		  return firstSentence.slice(0, 74).trim() + '…';
		}
		
		function inferCategory(skill) {
		  const hay = (skill.name + ' ' + (skill.description || '')).toLowerCase();
		  if (/verify-|tdd|spec|ticket|bug|test|review|refactor|retro|handoff|grill|arch/.test(hay)) return 'workflow';
		  if (/ui|css|html|frontend|design|draw|mermaid|excalidraw|svg|canvas|theme|chart/.test(hay)) return 'design';
		  if (/doc|pdf|ppt|xls|csv|office|word|excel|slide|write|markdown/.test(hay)) return 'office';
		  return 'tools';
		}
		
		function normalizeSkills(rawList) {
		  const seen = new Set();
		  const deduped = [];
		  for (let i = 0; i < rawList.length; i++) {
		    const item = rawList[i];
		    if (!item || !item.name || seen.has(item.name)) continue;
		    seen.add(item.name);
		    deduped.push(item);
		  }
		  const presentNames = seen;
		
		  return deduped.map(function (s) {
		    const meta = SKILL_META[s.name] || null;
		    const rawDesc = (s.description || '').trim();
		    const isVerifyProjectSkill = /^verify-/.test(s.name);
		    const title = meta
		      ? meta.title
		      : (isVerifyProjectSkill ? '项目验证：' + s.name.slice(7) : s.name);
		    const summary = meta
		      ? meta.summary
		      : shortenRawDescription(rawDesc);
		    const category = meta ? meta.category : inferCategory(s);
		    const order = meta ? meta.order : (isVerifyProjectSkill ? 42 : 80);
		    const isDup = Boolean(meta && meta.dupOf && presentNames.has(meta.dupOf));
		    const dupTarget = isDup ? meta.dupOf : null;
		    const isEnFallback = !meta && isMostlyEnglish(rawDesc);
		    const searchBlob = [
		      s.name,
		      title,
		      summary,
		      meta ? (meta.keywords || '') : '',
		      CATEGORY_LABEL[category] || '',
		      rawDesc
		    ].join(' ').toLowerCase();
		
		    return {
		      name: s.name,
		      title: title,
		      summary: summary,
		      rawDesc: rawDesc,
		      category: category,
		      order: order,
		      modelInvocable: s.modelInvocable !== false,
		      isDup: isDup,
		      dupTarget: dupTarget,
		      isEnFallback: isEnFallback,
		      searchBlob: searchBlob
		    };
		  });
		}
		
		function scoreMatch(item, q) {
		  const name = item.name.toLowerCase();
		  const title = item.title.toLowerCase();
		  if (name === q || title === q) return 0;
		  if (name.startsWith(q) || title.startsWith(q)) return 1;
		  if (name.indexOf(q) !== -1 || title.indexOf(q) !== -1) return 2;
		  return 3;
		}
		
		/* ------------------------------------------------------------------ */
		/* 图标（手写极简 SVG，零外部依赖）                                     */
		/* ------------------------------------------------------------------ */
		
		function IconSpark() {
		  return React.createElement('svg', {
		    width: 14, height: 14, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': true
		  }, [
		    React.createElement('path', {
		      key: 's',
		      d: 'M8 1.5c.4 3.4 3.1 6.1 6.5 6.5-3.4.4-6.1 3.1-6.5 6.5-.4-3.4-3.1-6.1-6.5-6.5 3.4-.4 6.1-3.1 6.5-6.5Z'
		    }),
		    React.createElement('path', {
		      key: 'd',
		      d: 'M12.5 10c.15 1.3 1.2 2.35 2.5 2.5-1.3.15-2.35 1.2-2.5 2.5-.15-1.3-1.2-2.35-2.5-2.5 1.3-.15 2.35-1.2 2.5-2.5Z'
		    })
		  ]);
		}
		
		function IconChevronDown() {
		  return React.createElement('svg', {
		    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('path', { key: 'p', d: 'm4 6 4 4 4-4' })
		  ]);
		}
		
		function IconSearch() {
		  return React.createElement('svg', {
		    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('circle', { key: 'c', cx: 7, cy: 7, r: 4.5 }),
		    React.createElement('path', { key: 'p', d: 'm10.5 10.5 3 3' })
		  ]);
		}
		
		function IconClose() {
		  return React.createElement('svg', {
		    width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('path', { key: 'a', d: 'm4 4 8 8' }),
		    React.createElement('path', { key: 'b', d: 'm12 4-8 8' })
		  ]);
		}
		
		function IconRefresh() {
		  return React.createElement('svg', {
		    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('path', { key: 'a', d: 'M13.5 8a5.5 5.5 0 1 1-1.4-3.7' }),
		    React.createElement('path', { key: 'b', d: 'M13.5 2.5v2.8h-2.8' })
		  ]);
		}
		
		function IconStar(filled) {
		  return React.createElement('svg', {
		    width: 13, height: 13, viewBox: '0 0 16 16',
		    fill: filled ? 'currentColor' : 'none',
		    stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('path', {
		      key: 'p',
		      d: 'M8 1.8 9.9 5.6l4.2.6-3 2.9.7 4.2L8 11.3l-3.8 2 .7-4.2-3-2.9 4.2-.6L8 1.8Z'
		    })
		  ]);
		}
		
		function IconEyeOff(isHidden) {
		  return React.createElement('svg', {
		    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
		    'aria-hidden': true
		  }, isHidden ? [
		    React.createElement('path', { key: 'a', d: 'M1.8 8s2.3-4.2 6.2-4.2S14.2 8 14.2 8s-2.3 4.2-6.2 4.2S1.8 8 1.8 8Z' }),
		    React.createElement('circle', { key: 'b', cx: 8, cy: 8, r: 1.8 })
		  ] : [
		    React.createElement('path', { key: 'a', d: 'M2 2 14 14' }),
		    React.createElement('path', { key: 'b', d: 'M6.5 4.1A6.5 6.5 0 0 1 8 3.9c3.7 0 6 4.1 6 4.1a11 11 0 0 1-1.9 2.3' }),
		    React.createElement('path', { key: 'c', d: 'M9.8 11.7A6.5 6.5 0 0 1 8 12.1c-3.7 0-6-4.1-6-4.1a11 11 0 0 1 2.4-2.8' })
		  ]);
		}
		
		/* ------------------------------------------------------------------ */
		/* 组件                                                                */
		/* ------------------------------------------------------------------ */
		
		function SkillPicker(props) {
		  const { useInput, inputActions, t, load, refresh } = props;
		  const draft = useInput(function (state) { return state.draft; });
		
		  const [open, setOpen] = React.useState(false);
		  const [status, setStatus] = React.useState('idle');
		  const [rawSkills, setRawSkills] = React.useState([]);
		  const [error, setError] = React.useState(null);
		  const [query, setQuery] = React.useState('');
		  const [activeTab, setActiveTab] = React.useState('all');
		  const [activeIndex, setActiveIndex] = React.useState(0);
		  const [showDups, setShowDups] = React.useState(false);
		  const [showHidden, setShowHidden] = React.useState(false);
		  const [pins, setPins] = React.useState(function () { return readStoredList(STORAGE_KEY_PINS); });
		  const [hidden, setHidden] = React.useState(function () { return readStoredList(STORAGE_KEY_HIDDEN); });
		  const [recent, setRecent] = React.useState(function () { return readStoredList(STORAGE_KEY_RECENT); });
		
		  const rootRef = React.useRef(null);
		  const triggerRef = React.useRef(null);
		  const searchRef = React.useRef(null);
		  const itemRefs = React.useRef(new Map());
		  const id = React.useId();
		
		  const pinSet = React.useMemo(function () { return new Set(pins); }, [pins]);
		  const hiddenSet = React.useMemo(function () { return new Set(hidden); }, [hidden]);
		
		  const items = React.useMemo(function () {
		    return normalizeSkills(rawSkills);
		  }, [rawSkills]);
		
		  const selectedCount = React.useMemo(function () {
		    if (!draft) return 0;
		    let count = 0;
		    for (let i = 0; i < items.length; i++) {
		      if (hasSkillInDraft(draft, items[i].name)) count++;
		    }
		    return count;
		  }, [draft, items]);
		
		  const loadList = function (forceRefresh) {
		    setStatus('loading');
		    setError(null);
		    const promise = forceRefresh ? refresh() : load();
		    promise.then(function (list) {
		      setRawSkills(Array.isArray(list) ? list : []);
		      setStatus('ready');
		    }, function (err) {
		      console.error('[' + PLUGIN_ID + '] skill.list failed', err);
		      setError(err && err.message ? err.message : String(err));
		      setStatus('error');
		    });
		  };
		
		  const show = function () {
		    setOpen(true);
		    setActiveIndex(0);
		    loadList(false);
		  };
		
		  const close = function () {
		    setOpen(false);
		    setQuery('');
		    setActiveIndex(0);
		  };
		
		  const recordRecent = function (name) {
		    setRecent(function (prev) {
		      const next = [name].concat(prev.filter(function (x) { return x !== name; })).slice(0, MAX_RECENT);
		      writeStoredList(STORAGE_KEY_RECENT, next);
		      return next;
		    });
		  };
		
		  const togglePin = function (name, e) {
		    e.stopPropagation();
		    e.preventDefault();
		    setPins(function (prev) {
		      const exists = prev.indexOf(name) !== -1;
		      const next = exists ? prev.filter(function (x) { return x !== name; }) : [name].concat(prev);
		      writeStoredList(STORAGE_KEY_PINS, next);
		      return next;
		    });
		  };
		
		  const toggleHide = function (name, e) {
		    e.stopPropagation();
		    e.preventDefault();
		    setHidden(function (prev) {
		      const exists = prev.indexOf(name) !== -1;
		      const next = exists ? prev.filter(function (x) { return x !== name; }) : prev.concat([name]);
		      writeStoredList(STORAGE_KEY_HIDDEN, next);
		      return next;
		    });
		  };
		
		  const pick = function (name, keepOpen) {
		    const res = toggleSkillInDraft(draft, name);
		    inputActions.setDraft(res.next);
		    if (res.added) recordRecent(name);
		    if (!keepOpen) {
		      close();
		      queueMicrotask(function () { triggerRef.current && triggerRef.current.focus(); });
		    }
		  };
		
		  // 打开时聚焦搜索框、监听外部点击与 Escape
		  React.useEffect(function () {
		    if (!open) return;
		    searchRef.current && searchRef.current.focus();
		    const closeOutside = function (event) {
		      if (rootRef.current && !rootRef.current.contains(event.target)) close();
		    };
		    const onKey = function (event) {
		      if (event.key === 'Escape') close();
		    };
		    document.addEventListener('mousedown', closeOutside);
		    document.addEventListener('keydown', onKey);
		    return function () {
		      document.removeEventListener('mousedown', closeOutside);
		      document.removeEventListener('keydown', onKey);
		    };
		  }, [open]);
		
		  // 统计各 Tab 数量（不含隐藏项和自动折叠的重复项）
		  const tabCounts = React.useMemo(function () {
		    const counts = { all: 0, starred: 0, workflow: 0, design: 0, office: 0, tools: 0 };
		    const recentSet = new Set(recent);
		    for (let i = 0; i < items.length; i++) {
		      const it = items[i];
		      if (hiddenSet.has(it.name) || it.isDup) continue;
		      counts.all++;
		      if (counts[it.category] !== undefined) counts[it.category]++;
		      if (pinSet.has(it.name) || recentSet.has(it.name)) counts.starred++;
		    }
		    return counts;
		  }, [items, pinSet, hiddenSet, recent]);
		
		  // 构建可见分组与扁平键盘导航列表
		  const viewModel = React.useMemo(function () {
		    const q = query.trim().toLowerCase();
		    const sections = [];
		    const visibleFlat = [];
		
		    if (q !== '') {
		      const matched = items.filter(function (it) {
		        return it.searchBlob.indexOf(q) !== -1;
		      });
		      matched.sort(function (a, b) {
		        const ha = hiddenSet.has(a.name) ? 1 : 0;
		        const hb = hiddenSet.has(b.name) ? 1 : 0;
		        if (ha !== hb) return ha - hb;
		        const da = a.isDup ? 1 : 0;
		        const db = b.isDup ? 1 : 0;
		        if (da !== db) return da - db;
		        const pa = pinSet.has(a.name) ? 0 : 1;
		        const pb = pinSet.has(b.name) ? 0 : 1;
		        if (pa !== pb) return pa - pb;
		        const sa = scoreMatch(a, q);
		        const sb = scoreMatch(b, q);
		        if (sa !== sb) return sa - sb;
		        return a.order - b.order || a.name.localeCompare(b.name);
		      });
		      if (matched.length > 0) {
		        sections.push({ key: 'search', label: '搜索结果（' + matched.length + '）', items: matched, collapsible: false });
		        for (let i = 0; i < matched.length; i++) visibleFlat.push(matched[i]);
		      }
		      return { sections: sections, visibleFlat: visibleFlat };
		    }
		
		    const activeItems = [];
		    const dupItems = [];
		    const hiddenItems = [];
		    for (let i = 0; i < items.length; i++) {
		      const it = items[i];
		      if (hiddenSet.has(it.name)) hiddenItems.push(it);
		      else if (it.isDup) dupItems.push(it);
		      else activeItems.push(it);
		    }
		
		    if (activeTab === 'starred') {
		      const byName = new Map();
		      const nonHidden = activeItems.concat(dupItems);
		      for (let i = 0; i < nonHidden.length; i++) byName.set(nonHidden[i].name, nonHidden[i]);
		      const pinnedList = pins.map(function (n) { return byName.get(n); }).filter(Boolean);
		      const recentList = recent
		        .filter(function (n) { return !pinSet.has(n); })
		        .map(function (n) { return byName.get(n); })
		        .filter(Boolean);
		      if (pinnedList.length > 0) {
		        sections.push({ key: 'pinned', label: t('group.pinned'), items: pinnedList, collapsible: false });
		        pinnedList.forEach(function (x) { visibleFlat.push(x); });
		      }
		      if (recentList.length > 0) {
		        sections.push({ key: 'recent', label: t('group.recent'), items: recentList, collapsible: false });
		        recentList.forEach(function (x) { visibleFlat.push(x); });
		      }
		      return { sections: sections, visibleFlat: visibleFlat };
		    }
		
		    if (activeTab === 'all') {
		      const byName = new Map();
		      const nonHidden = activeItems.concat(dupItems);
		      for (let i = 0; i < nonHidden.length; i++) byName.set(nonHidden[i].name, nonHidden[i]);
		      const pinnedList = pins.map(function (n) { return byName.get(n); }).filter(Boolean);
		      const recentList = recent
		        .filter(function (n) { return !pinSet.has(n); })
		        .map(function (n) { return byName.get(n); })
		        .filter(Boolean);
		
		      if (pinnedList.length > 0) {
		        sections.push({ key: 'pinned', label: t('group.pinned'), items: pinnedList, collapsible: false });
		        pinnedList.forEach(function (x) { visibleFlat.push(x); });
		      }
		      if (recentList.length > 0) {
		        sections.push({ key: 'recent', label: t('group.recent'), items: recentList, collapsible: false });
		        recentList.forEach(function (x) { visibleFlat.push(x); });
		      }
		
		      const shownInTop = new Set(
		        pinnedList.map(function (x) { return x.name; }).concat(recentList.map(function (x) { return x.name; }))
		      );
		
		      for (let c = 0; c < CATEGORY_ORDER.length; c++) {
		        const cat = CATEGORY_ORDER[c];
		        const catItems = activeItems
		          .filter(function (it) { return it.category === cat && !shownInTop.has(it.name); })
		          .sort(function (a, b) { return a.order - b.order || a.name.localeCompare(b.name); });
		        if (catItems.length > 0) {
		          sections.push({ key: 'cat-' + cat, label: CATEGORY_LABEL[cat], items: catItems, collapsible: false });
		          catItems.forEach(function (x) { visibleFlat.push(x); });
		        }
		      }
		
		      const remainingDups = dupItems.filter(function (it) { return !shownInTop.has(it.name); });
		      if (remainingDups.length > 0) {
		        sections.push({
		          key: 'dups',
		          label: t('group.duplicates'),
		          items: remainingDups,
		          collapsible: true,
		          expanded: showDups,
		          onToggle: function () { setShowDups(function (v) { return !v; }); }
		        });
		        if (showDups) remainingDups.forEach(function (x) { visibleFlat.push(x); });
		      }
		
		      if (hiddenItems.length > 0) {
		        sections.push({
		          key: 'hidden',
		          label: t('group.hidden'),
		          items: hiddenItems,
		          collapsible: true,
		          expanded: showHidden,
		          onToggle: function () { setShowHidden(function (v) { return !v; }); }
		        });
		        if (showHidden) hiddenItems.forEach(function (x) { visibleFlat.push(x); });
		      }
		
		      return { sections: sections, visibleFlat: visibleFlat };
		    }
		
		    // 单一分类 Tab
		    const singleItems = activeItems
		      .filter(function (it) { return it.category === activeTab; })
		      .sort(function (a, b) {
		        const pa = pinSet.has(a.name) ? 0 : 1;
		        const pb = pinSet.has(b.name) ? 0 : 1;
		        if (pa !== pb) return pa - pb;
		        return a.order - b.order || a.name.localeCompare(b.name);
		      });
		    if (singleItems.length > 0) {
		      sections.push({ key: 'cat-' + activeTab, label: CATEGORY_LABEL[activeTab], items: singleItems, collapsible: false });
		      singleItems.forEach(function (x) { visibleFlat.push(x); });
		    }
		    const catDups = dupItems.filter(function (it) { return it.category === activeTab; });
		    if (catDups.length > 0) {
		      sections.push({
		        key: 'dups-' + activeTab,
		        label: t('group.duplicates'),
		        items: catDups,
		        collapsible: true,
		        expanded: showDups,
		        onToggle: function () { setShowDups(function (v) { return !v; }); }
		      });
		      if (showDups) catDups.forEach(function (x) { visibleFlat.push(x); });
		    }
		    return { sections: sections, visibleFlat: visibleFlat };
		  }, [items, query, activeTab, pins, pinSet, hiddenSet, recent, showDups, showHidden, t]);
		
		  // 高亮索引安全收口并滚动进视口
		  React.useEffect(function () {
		    if (!open) return;
		    if (activeIndex >= viewModel.visibleFlat.length) {
		      setActiveIndex(0);
		    }
		  }, [open, activeIndex, viewModel.visibleFlat.length]);
		
		  React.useEffect(function () {
		    if (!open) return;
		    const target = viewModel.visibleFlat[activeIndex];
		    if (!target) return;
		    const node = itemRefs.current.get(target.name);
		    if (node && typeof node.scrollIntoView === 'function') {
		      node.scrollIntoView({ block: 'nearest' });
		    }
		  }, [open, activeIndex, viewModel.visibleFlat]);
		
		  const onSearchKeyDown = function (e) {
		    const len = viewModel.visibleFlat.length;
		    if (e.key === 'ArrowDown' && len > 0) {
		      e.preventDefault();
		      setActiveIndex(function (i) { return (i + 1) % len; });
		    } else if (e.key === 'ArrowUp' && len > 0) {
		      e.preventDefault();
		      setActiveIndex(function (i) { return (i - 1 + len) % len; });
		    } else if (e.key === 'Enter' && len > 0) {
		      e.preventDefault();
		      const target = viewModel.visibleFlat[activeIndex] || viewModel.visibleFlat[0];
		      if (target) pick(target.name, e.shiftKey || e.ctrlKey || e.metaKey);
		    }
		  };
		
		  const trigger = React.createElement('button', {
		    ref: triggerRef,
		    key: 'trigger',
		    type: 'button',
		    className: 'dssp-trigger' + (selectedCount > 0 ? ' dssp-triggerActive' : ''),
		    'aria-label': t('trigger.aria'),
		    'aria-haspopup': 'listbox',
		    'aria-expanded': open,
		    title: t('trigger.label'),
		    onClick: function () { open ? close() : show(); }
		  }, [
		    React.createElement('span', { key: 'icon', style: { display: 'inline-flex', flex: 'none', color: 'inherit' } }, IconSpark()),
		    React.createElement('span', { key: 'label', className: 'dssp-triggerLabel' }, t('trigger.label')),
		    selectedCount > 0
		      ? React.createElement('span', { key: 'cnt', className: 'dssp-triggerCount' }, String(selectedCount))
		      : null,
		    React.createElement('span', { key: 'chev', className: 'dssp-chevron' + (open ? ' dssp-chevronOpen' : '') }, IconChevronDown())
		  ]);
		
		  if (!open) return trigger;
		
		  const tabs = [
		    { id: 'all', label: t('tab.all'), count: tabCounts.all },
		    { id: 'starred', label: t('tab.starred'), count: tabCounts.starred },
		    { id: 'workflow', label: t('tab.workflow'), count: tabCounts.workflow },
		    { id: 'design', label: t('tab.design'), count: tabCounts.design },
		    { id: 'office', label: t('tab.office'), count: tabCounts.office },
		    { id: 'tools', label: t('tab.tools'), count: tabCounts.tools }
		  ];
		
		  const header = React.createElement('div', { key: 'header', className: 'dssp-header' }, [
		    React.createElement('div', { key: 'srow', className: 'dssp-searchRow' }, [
		      React.createElement('div', { key: 'sbox', className: 'dssp-searchBox' }, [
		        React.createElement('span', { key: 'sicon', className: 'dssp-searchIcon' }, IconSearch()),
		        React.createElement('input', {
		          ref: searchRef,
		          key: 'sinput',
		          className: 'dssp-search',
		          type: 'text',
		          placeholder: t('search.placeholder'),
		          value: query,
		          onChange: function (e) { setQuery(e.target.value); setActiveIndex(0); },
		          onKeyDown: onSearchKeyDown
		        }),
		        query !== '' ? React.createElement('button', {
		          key: 'sclear',
		          type: 'button',
		          className: 'dssp-clearBtn',
		          title: t('action.clearSearch'),
		          'aria-label': t('action.clearSearch'),
		          onClick: function () { setQuery(''); setActiveIndex(0); searchRef.current && searchRef.current.focus(); }
		        }, IconClose()) : null
		      ]),
		      React.createElement('button', {
		        key: 'refresh',
		        type: 'button',
		        className: 'dssp-iconBtn',
		        title: t('action.refresh'),
		        'aria-label': t('action.refresh'),
		        onClick: function () { loadList(true); }
		      }, IconRefresh())
		    ]),
		    React.createElement('div', { key: 'tabs', className: 'dssp-tabs', role: 'tablist' }, tabs.map(function (tab) {
		      const active = query === '' && activeTab === tab.id;
		      return React.createElement('button', {
		        key: tab.id,
		        type: 'button',
		        role: 'tab',
		        'aria-selected': active,
		        className: 'dssp-tab' + (active ? ' dssp-tabActive' : ''),
		        onClick: function () {
		          setQuery('');
		          setActiveTab(tab.id);
		          setActiveIndex(0);
		          searchRef.current && searchRef.current.focus();
		        }
		      }, [
		        tab.label,
		        tab.count > 0 ? React.createElement('span', { key: 'c', className: 'dssp-tabCount' }, String(tab.count)) : null
		      ]);
		    }))
		  ]);
		
		  let flatCursor = 0;
		  const activeItemName = viewModel.visibleFlat[activeIndex] ? viewModel.visibleFlat[activeIndex].name : null;
		
		  const renderSkillRow = function (item, sectionKey) {
		    const idx = flatCursor++;
		    const isActive = item.name === activeItemName;
		    const isSelected = hasSkillInDraft(draft, item.name);
		    const isPinned = pinSet.has(item.name);
		    const isHidden = hiddenSet.has(item.name);
		
		    const tooltipLines = ['/' + item.name + (item.title !== item.name ? ' — ' + item.title : '')];
		    if (item.dupTarget) tooltipLines.push('功能与 /' + item.dupTarget + ' 重叠');
		    if (item.rawDesc) tooltipLines.push(item.rawDesc);
		
		    return React.createElement('div', {
		      key: sectionKey + ':' + item.name,
		      ref: function (el) {
		        if (el) itemRefs.current.set(item.name, el);
		        else itemRefs.current.delete(item.name);
		      },
		      className: 'dssp-row' + (isActive ? ' dssp-rowActive' : '') + (isSelected ? ' dssp-rowSelected' : ''),
		      onMouseEnter: function () { setActiveIndex(idx); }
		    }, [
		      React.createElement('button', {
		        key: 'opt',
		        type: 'button',
		        role: 'option',
		        'aria-selected': isSelected,
		        className: 'dssp-option',
		        title: tooltipLines.join('\n'),
		        onClick: function (e) { pick(item.name, e.shiftKey || e.ctrlKey || e.metaKey); }
		      }, [
		        React.createElement('div', { key: 'tl', className: 'dssp-titleLine' }, [
		          React.createElement('span', { key: 't', className: 'dssp-title' }, item.title),
		          item.title !== item.name
		            ? React.createElement('span', { key: 's', className: 'dssp-slug' }, '/' + item.name)
		            : null,
		          isSelected
		            ? React.createElement('span', { key: 'bs', className: 'dssp-badge dssp-badgeSelected' }, t('badge.selected'))
		            : null,
		          !item.modelInvocable
		            ? React.createElement('span', { key: 'bm', className: 'dssp-badge dssp-badgeManual' }, t('badge.manual'))
		            : null,
		          item.isDup
		            ? React.createElement('span', { key: 'bd', className: 'dssp-badge dssp-badgeDup' }, t('badge.dup'))
		            : null,
		          item.isEnFallback
		            ? React.createElement('span', { key: 'be', className: 'dssp-badge dssp-badgeEn' }, t('badge.en'))
		            : null
		        ]),
		        React.createElement('div', {
		          key: 'd',
		          className: 'dssp-desc' + (!item.summary ? ' dssp-descMuted' : '')
		        }, item.summary || t('desc.missing'))
		      ]),
		      React.createElement('div', {
		        key: 'acts',
		        className: 'dssp-actions' + (isPinned ? ' dssp-actionsVisible' : '')
		      }, [
		        !isHidden ? React.createElement('button', {
		          key: 'pin',
		          type: 'button',
		          className: 'dssp-actBtn' + (isPinned ? ' dssp-actPinned' : ''),
		          title: isPinned ? t('action.unpin') : t('action.pin'),
		          'aria-label': isPinned ? t('action.unpin') : t('action.pin'),
		          onClick: function (e) { togglePin(item.name, e); }
		        }, IconStar(isPinned)) : null,
		        React.createElement('button', {
		          key: 'hide',
		          type: 'button',
		          className: 'dssp-actBtn',
		          title: isHidden ? t('action.unhide') : t('action.hide'),
		          'aria-label': isHidden ? t('action.unhide') : t('action.hide'),
		          onClick: function (e) { toggleHide(item.name, e); }
		        }, IconEyeOff(isHidden))
		      ])
		    ]);
		  };
		
		  const body = (function () {
		    if (status === 'loading' && rawSkills.length === 0) {
		      return React.createElement('div', { key: 'status', className: 'dssp-status' }, t('status.loading'));
		    }
		    if (status === 'error') {
		      return React.createElement('div', { key: 'error', className: 'dssp-error' }, [
		        React.createElement('span', { key: 'msg' }, t('error.load', { message: error })),
		        React.createElement('button', {
		          key: 'retry', type: 'button', className: 'dssp-retry', onClick: function () { loadList(true); }
		        }, t('action.retry'))
		      ]);
		    }
		    if (items.length === 0) {
		      return React.createElement('div', { key: 'empty', className: 'dssp-empty' }, t('empty.all'));
		    }
		    if (viewModel.sections.length === 0) {
		      return React.createElement('div', { key: 'empty2', className: 'dssp-empty' },
		        activeTab === 'starred' && query === '' ? t('empty.starred') : t('empty.filtered')
		      );
		    }
		
		    return React.createElement('div', {
		      key: 'list', className: 'dssp-list', role: 'listbox', 'aria-label': t('menu.aria')
		    }, viewModel.sections.map(function (sec) {
		      if (sec.collapsible) {
		        return React.createElement('div', { key: sec.key, className: 'dssp-group' }, [
		          React.createElement('button', {
		            key: 'toggle',
		            type: 'button',
		            className: 'dssp-groupToggle',
		            'aria-expanded': Boolean(sec.expanded),
		            onClick: sec.onToggle
		          }, [
		            React.createElement('span', { key: 'l' }, sec.label + '（' + sec.items.length + '）'),
		            React.createElement('span', {
		              key: 'c',
		              className: 'dssp-chevron' + (sec.expanded ? ' dssp-chevronOpen' : '')
		            }, IconChevronDown())
		          ]),
		          sec.expanded
		            ? React.createElement('div', { key: 'items' }, sec.items.map(function (it) { return renderSkillRow(it, sec.key); }))
		            : null
		        ]);
		      }
		
		      return React.createElement('div', { key: sec.key, className: 'dssp-group' }, [
		        React.createElement('div', { key: 'head', className: 'dssp-groupHead' }, [
		          React.createElement('span', { key: 'l' }, sec.label),
		          React.createElement('span', { key: 'n' }, String(sec.items.length))
		        ]),
		        React.createElement('div', { key: 'items' }, sec.items.map(function (it) { return renderSkillRow(it, sec.key); }))
		      ]);
		    }));
		  })();
		
		  const footer = React.createElement('div', { key: 'footer', className: 'dssp-footer' }, [
		    React.createElement('span', { key: 'hint' }, t('footer.hint')),
		    React.createElement('span', { key: 'stat' }, status === 'loading' ? t('status.loading') : (tabCounts.all + ' 项可用'))
		  ]);
		
		  return React.createElement('div', { ref: rootRef, key: 'root', className: 'dssp-root' }, [
		    trigger,
		    React.createElement('div', {
		      key: 'menu', id: id + '-menu', className: 'dssp-menu', role: 'dialog', 'aria-label': t('menu.aria')
		    }, [header, body, footer])
		  ]);
		}
		
		/* ------------------------------------------------------------------ */
		/* 插件主体                                                            */
		/* ------------------------------------------------------------------ */
		
		const inject = ['sessions', 'slots', 'locale', 'remote', 'remote.skills'];
		
		function apply(ctx) {
		  injectStyles();
		  ctx.effect(function () {
		    return ctx.locale.register(NS, { zh: zh, en: en });
		  }, 'ui-skill-picker: dictionaries');
		
		  const sessions = ctx.get('sessions');
		  const skillsApi = ctx.remote.skills;
		  const fetches = new Map();
		
		  const invalidate = function (key) {
		    const entry = fetches.get(key);
		    if (entry === undefined) return;
		    fetches.delete(key);
		    entry.abort.abort();
		  };
		
		  const clearAll = function () {
		    for (const key of Array.from(fetches.keys())) invalidate(key);
		  };
		
		  const fetchCatalog = function (sessionId, forceRefresh) {
		    if (sessions.subagentAddress(sessionId) !== undefined) return Promise.resolve([]);
		    if (forceRefresh) invalidate(sessionId);
		    const existing = fetches.get(sessionId);
		    if (existing !== undefined) return existing.promise;
		    const abort = new AbortController();
		    const promise = sessions.using(sessionId, { source: 'skillCatalog', signal: abort.signal }, async function (reference) {
		      abort.signal.throwIfAborted();
		      const snapshot = reference.binding.session.getSnapshot();
		      if (snapshot.openState !== 'open') {
		        throw snapshot.openError ?? new Error('会话尚未打开');
		      }
		      const result = await skillsApi.list({ sessionId: sessionId }, abort.signal);
		      abort.signal.throwIfAborted();
		      if (!result.ok) throw new Error(result.error.code + ': ' + result.error.message);
		      return result.value.skills;
		    });
		    const entry = { promise: promise, abort: abort };
		    fetches.set(sessionId, entry);
		    promise.then(function (skills) {
		      entry.settled = skills;
		    }, function () {
		      if (fetches.get(sessionId) === entry) fetches.delete(sessionId);
		    });
		    return promise;
		  };
		
		  ctx.remote.$on('agent-preset/selected', invalidate);
		  ctx.remote.$on('plugin-manager/changed', clearAll);
		  ctx.on('connection/reset', clearAll);
		
		  const slots = ctx.get('slots');
		  slots.inject('conversation.input.right', function () {
		    return slots.register({
		      name: 'conversation.input.right',
		      id: 'skill-picker',
		      order: 10,
		      locale: NS,
		      inject: function (sessionId) {
		        return {
		          load: function () { return fetchCatalog(sessionId, false); },
		          refresh: function () { return fetchCatalog(sessionId, true); }
		        };
		      }
		    }, SkillPicker);
		  });
		
		  ctx.effect(function () {
		    return function () { clearAll(); };
		  }, 'ui-skill-picker: catalog');
		}
		
		module.exports = {
		  name: PLUGIN_ID,
		  inject: inject,
		  apply: apply,
		  __internal: {
		    normalizeSkills: normalizeSkills,
		    toggleSkillInDraft: toggleSkillInDraft,
		    hasSkillInDraft: hasSkillInDraft,
		    shortenRawDescription: shortenRawDescription,
		    SKILL_META: SKILL_META
		  }
		};
		
		return module.exports;
	}
});
