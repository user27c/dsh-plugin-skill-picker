window.__ModuleLoader__.load({
	id: "dsh-plugin-skill-picker",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		'use strict';
		
		/**
		 * dsh-plugin-skill-picker — DSH Web 输入栏 Skill 选择器（浏览器半侧）。
		 *
		 * 在 composer 工具行（conversation.input.right，位于 model 选择器旁边）
		 * 加一个"技能"触发器，点击弹出技能下拉菜单（数据来自 skill.list RPC，
		 * 与 '/' slash 菜单同源），选中技能后把 `/skillname ` 字面文本写入草稿。
		 *
		 * 为什么落字面文本：宿主侧 dsh-tool-skill 在 pre-step 手势边界识别用户消息
		 * 中任意位置、以空白为界的 `/name` token，并为每个入口注入渲染后的
		 * <skill_content>。因此菜单点选与手动键入 `/name` 走同一条确定性加载管线，
		 * 无需任何宿主侧改动——本插件只做 UI 侧的"选择器"。
		 *
		 * 构建方式：build.mjs 把本文件包进 window.__ModuleLoader__.load({ id, factory })
		 * 格式；require() 由 ModuleLoader 在浏览器端运行时解析（react 为 external）。
		 */
		
		const React = require('react');
		
		const PLUGIN_ID = 'dsh-plugin-skill-picker';
		
		/* ------------------------------------------------------------------ */
		/* 样式                                                                */
		/* ------------------------------------------------------------------ */
		
		const STYLE_TEXT = [
		  /* 触发器：仿 model 选择器的 pill 按钮 */
		  '.dssp-root{position:relative;display:inline-flex}',
		  '.dssp-trigger{display:inline-flex;align-items:center;gap:4px;height:28px;max-width:160px;border:none;border-radius:24px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;padding:0 4px 0 8px;font:500 13px/20px var(--dsw-font-family, sans-serif);white-space:nowrap}',
		  '.dssp-trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}',
		  '.dssp-trigger:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-alias-border-l3)}',
		  '.dssp-trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}',
		  '.dssp-triggerLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}',
		  '.dssp-chevron{display:inline-flex;color:var(--dsw-alias-label-caption);transition:transform .12s}',
		  '.dssp-chevronOpen{transform:rotate(180deg)}',
		  /* 菜单：仿 model 菜单的浮层 */
		  '.dssp-menu{z-index:20;border:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:min(280px,calc(100vw - 32px));max-height:min(400px,calc(100vh - 96px));box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-primary);border-radius:12px;flex-direction:column;padding:4px;display:flex;position:absolute;bottom:calc(100% + 8px);right:0;overflow:hidden}',
		  '.dssp-searchWrap{flex:none;padding:4px}',
		  '.dssp-search{width:100%;height:28px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-primary);padding:0 8px;font:400 13px/20px var(--dsw-font-family, sans-serif);outline:none}',
		  '.dssp-search:focus{border-color:var(--dsw-alias-border-l3)}',
		  '.dssp-status,.dssp-empty{color:var(--dsw-alias-label-tertiary);padding:10px;font-size:13px;line-height:20px}',
		  '.dssp-error{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);border-radius:8px;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;padding:7px 8px;font-size:12px;line-height:18px;display:flex}',
		  '.dssp-retry{color:inherit;font:inherit;cursor:pointer;background:transparent;border:none;flex:none;padding:0;font-weight:600}',
		  '.dssp-list{flex:auto;flex-direction:column;overflow-y:auto;overflow-x:hidden;padding:0 0 4px}',
		  '.dssp-list::-webkit-scrollbar{width:8px}',
		  '.dssp-list::-webkit-scrollbar-thumb{background:var(--dsw-alias-scrollbar-bg-l2);border-radius:4px}',
		  '.dssp-list::-webkit-scrollbar-thumb:hover{background:var(--dsw-alias-scrollbar-hover-l2)}',
		  '.dssp-option{display:flex;align-items:flex-start;gap:8px;width:100%;text-align:left;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;padding:6px 8px;font:inherit;box-sizing:border-box}',
		  '.dssp-option:hover{background:var(--dsw-alias-interactive-bg-hover)}',
		  '.dssp-option:focus-visible{outline:none;background:var(--dsw-alias-interactive-bg-hover)}',
		  '.dssp-optionName{display:block;font-size:13px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}',
		  '.dssp-optionDesc{display:block;margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
		  '.dssp-optionBadge{display:inline-block;margin-right:4px;color:var(--dsw-alias-label-caption);font-weight:400}'
		].join('\n');
		
		function injectStyles() {
		  const tagId = PLUGIN_ID + '/styles';
		  if (typeof document === 'undefined' || document.querySelector('style[data-plugin-css="' + tagId + '"]')) return;
		  const tag = document.createElement('style');
		  tag.dataset.plugin = PLUGIN_ID;
		  tag.dataset.pluginCss = tagId;
		  tag.textContent = STYLE_TEXT;
		  document.head.appendChild(tag);
		}
		
		/* ------------------------------------------------------------------ */
		/* 字典                                                                */
		/* ------------------------------------------------------------------ */
		
		/** `skillpicker` namespace dictionaries. */
		const NS = 'skillpicker';
		const zh = {
		  'trigger.label': '技能',
		  'trigger.aria': '选择技能',
		  'menu.aria': '技能列表',
		  'search.placeholder': '搜索技能…',
		  'status.loading': '正在加载技能…',
		  'error.load': '技能列表加载失败：{message}',
		  'action.retry': '重试',
		  'empty.all': '没有可用的技能。',
		  'empty.filtered': '没有匹配的技能。',
		  'badge.userOnly': '仅用户 · '
		};
		const en = {
		  'trigger.label': 'Skill',
		  'trigger.aria': 'Select skill',
		  'menu.aria': 'Skills',
		  'search.placeholder': 'Search skills…',
		  'status.loading': 'Loading skills…',
		  'error.load': 'Failed to load skills: {message}',
		  'action.retry': 'Retry',
		  'empty.all': 'No skills available.',
		  'empty.filtered': 'No matching skills.',
		  'badge.userOnly': 'user-only · '
		};
		
		/* ------------------------------------------------------------------ */
		/* 技能中文概述映射表                                                    */
		/* ------------------------------------------------------------------ */
		
		/**
		 * 技能名 → 中文概述。显示逻辑：命中此表显示中文，未命中回退英文原描述。
		 * 新增技能后在此补充一条（或告诉我，我帮你补）；不补充则显示英文原描述。
		 */
		const ZH_DESC = {
		  'algorithmic-art': '用 p5.js 创作算法艺术：种子随机 + 交互式参数探索，可生成流场、粒子系统等生成艺术',
		  'brand-guidelines': '应用 Anthropic 官方品牌色与字体，为产物统一品牌外观与设计规范',
		  'canvas-design': '用设计方法论创作 .png/.pdf 精美静态视觉作品（海报、艺术图、设计稿）',
		  'deploy-to-vercel': '把应用/网站部署到 Vercel，一键发布并获取线上链接',
		  'doc-coauthoring': '结构化协作撰写文档：技术文档、提案、规格书、决策文档等',
		  'docx': '创建/读取/编辑 Word 文档（.docx）：目录、页眉页码、图表、查找替换、批注、图片等',
		  'find-skills': '帮你发现并安装 agent 技能："怎么做某件事"、找技能、扩展能力',
		  'frontend-design': '打造高设计质量的前端界面：网站、落地页、仪表盘、React 组件、HTML/CSS',
		  'internal-comms': '撰写公司内部沟通材料：状态报告、领导更新、新闻简报、FAQ、项目更新',
		  'mcp-builder': '创建高质量 MCP 服务器对接外部 API/服务（Python FastMCP 或 Node/TypeScript）',
		  'pdf': '处理 PDF：提取文字/表格、合并拆分、旋转、水印、表单填写、加密、OCR 扫描',
		  'ppt-master': '多角色协作，把 PDF/DOCX/URL/Markdown 转成高质量 SVG 页面并导出 PPTX',
		  'pptx': '创建/读取/编辑 .pptx 演示文稿：幻灯片、母版、备注、合并拆分、模板',
		  'remotion-best-practices': 'Remotion 视频创作最佳实践（用 React 写视频）',
		  'skill-creator': '创建或更新 agent 技能：专业知识、工作流、工具集成，扩展模型能力',
		  'slack-gif-creator': '制作适配 Slack 的动画 GIF：约束、校验工具与动画概念',
		  'template-skill': '（占位模板技能）尚无实际用途，可删除',
		  'theme-factory': '为产物套用主题：幻灯片、文档、报表、HTML 落地页；10 套预设主题或即时生成新主题',
		  'vercel-react-best-practices': 'Vercel 工程团队的 React/Next.js 性能优化最佳实践',
		  'web-artifacts-builder': '用 React + Tailwind + shadcn/ui 构建多组件复杂 HTML 产物',
		  'webapp-testing': '用 Playwright 测试本地 Web 应用：功能验证、UI 调试、截图、浏览器日志',
		  'writing-guidelines': '审查文档是否符合写作规范：语气、风格、手册合规检查',
		  'xlsx': '处理电子表格（.xlsx/.csv 等）：读取编辑、公式、图表、格式化、格式转换'
		};
		
		/* ------------------------------------------------------------------ */
		/* 图标（手写 SVG，避免依赖图标包）                                      */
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
		    width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('path', { key: 'p', d: 'm4 6 4 4 4-4' })
		  ]);
		}
		
		function IconSearch() {
		  return React.createElement('svg', {
		    width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none',
		    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
		    'aria-hidden': true
		  }, [
		    React.createElement('circle', { key: 'c', cx: 7, cy: 7, r: 4.5 }),
		    React.createElement('path', { key: 'p', d: 'm10.5 10.5 3 3' })
		  ]);
		}
		
		/* ------------------------------------------------------------------ */
		/* 组件                                                                */
		/* ------------------------------------------------------------------ */
		
		/**
		 * SkillPicker：composer 工具行右侧的"技能"触发器 + 下拉菜单。
		 *
		 * @param props - owner share（session/input 快照）+ 标准 kit（useInput、
		 *   inputActions、sessionId）+ 注入面（load 技能列表）+ locale seat。
		 */
		function SkillPicker(props) {
		  const { useInput, inputActions, t, load } = props;
		  const draft = useInput(state => state.draft);
		  const [open, setOpen] = React.useState(false);
		  const [status, setStatus] = React.useState('idle'); // idle | loading | ready | error
		  const [skills, setSkills] = React.useState([]);
		  const [error, setError] = React.useState(null);
		  const [query, setQuery] = React.useState('');
		  const rootRef = React.useRef(null);
		  const triggerRef = React.useRef(null);
		  const searchRef = React.useRef(null);
		  const id = React.useId();
		
		  const pick = function (name) {
		    const token = '/' + name + ' ';
		    const current = draft;
		    let next;
		    if (current === '') next = token;
		    else if (/\s$/.test(current)) next = current + token;
		    else next = current + ' ' + token;
		    inputActions.setDraft(next);
		    setOpen(false);
		    setQuery('');
		    queueMicrotask(function () { triggerRef.current && triggerRef.current.focus(); });
		  };
		
		  const show = function () {
		    setOpen(true);
		    setStatus('loading');
		    setError(null);
		    load().then(function (list) {
		      setSkills(list);
		      setStatus('ready');
		    }, function (err) {
		      console.error('[' + PLUGIN_ID + '] skill.list failed', err);
		      setError(err && err.message ? err.message : String(err));
		      setStatus('error');
		    });
		  };
		
		  const close = function () {
		    setOpen(false);
		    setQuery('');
		  };
		
		  // 菜单打开时：外部点击关闭 + 聚焦搜索框 + Escape 关闭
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
		    // eslint-disable-next-line react-hooks/exhaustive-deps
		  }, [open]);
		
		  const filtered = query === '' ? skills : skills.filter(function (s) {
		    return s.name.toLowerCase().indexOf(query.toLowerCase()) !== -1 ||
		      (s.description || '').toLowerCase().indexOf(query.toLowerCase()) !== -1;
		  });
		
		  const trigger = React.createElement('button', {
		    ref: triggerRef,
		    key: 'trigger',
		    type: 'button',
		    className: 'dssp-trigger',
		    'aria-label': t('trigger.aria'),
		    'aria-haspopup': 'listbox',
		    'aria-expanded': open,
		    title: t('trigger.label'),
		    onClick: function () { open ? close() : show(); }
		  }, [
		    React.createElement('span', { key: 'icon', style: { display: 'inline-flex', flex: 'none', color: 'inherit' } }, IconSpark()),
		    React.createElement('span', { key: 'label', className: 'dssp-triggerLabel' }, t('trigger.label')),
		    React.createElement('span', { key: 'chev', className: 'dssp-chevron' + (open ? ' dssp-chevronOpen' : '') }, IconChevronDown())
		  ]);
		
		  if (!open) return trigger;
		
		  const searchBox = React.createElement('div', { key: 'search', className: 'dssp-searchWrap' }, [
		    React.createElement('div', { key: 'box', style: { position: 'relative' } }, [
		      React.createElement('span', {
		        key: 'icon',
		        style: { position: 'absolute', left: 7, top: 7, color: 'var(--dsw-alias-label-tertiary)', pointerEvents: 'none' }
		      }, IconSearch()),
		      React.createElement('input', {
		        ref: searchRef,
		        key: 'input',
		        className: 'dssp-search',
		        type: 'text',
		        placeholder: t('search.placeholder'),
		        value: query,
		        onChange: function (e) { setQuery(e.target.value); },
		        onKeyDown: function (e) {
		          if (e.key === 'Enter') {
		            const first = filtered[0];
		            if (first) pick(first.name);
		          }
		        }
		      })
		    ])
		  ]);
		
		  const body = (function () {
		    if (status === 'loading') {
		      return React.createElement('div', { key: 'status', className: 'dssp-status' }, t('status.loading'));
		    }
		    if (status === 'error') {
		      return React.createElement('div', { key: 'error', className: 'dssp-error' }, [
		        React.createElement('span', { key: 'msg' }, t('error.load', { message: error })),
		        React.createElement('button', {
		          key: 'retry', type: 'button', className: 'dssp-retry', onClick: show
		        }, t('action.retry'))
		      ]);
		    }
		    if (skills.length === 0) {
		      return React.createElement('div', { key: 'empty', className: 'dssp-empty' }, t('empty.all'));
		    }
		    if (filtered.length === 0) {
		      return React.createElement('div', { key: 'empty2', className: 'dssp-empty' }, t('empty.filtered'));
		    }
		    return React.createElement('div', {
		      key: 'list', className: 'dssp-list', role: 'listbox', 'aria-label': t('menu.aria')
		    }, filtered.map(function (s) {
		      const desc = s.modelInvocable === false
		        ? React.createElement('span', { key: 'badge', className: 'dssp-optionBadge' }, t('badge.userOnly'))
		        : null;
		      return React.createElement('button', {
		        key: s.name,
		        type: 'button',
		        role: 'option',
		        className: 'dssp-option',
		        onClick: function () { pick(s.name); },
		        title: '/' + s.name
		      }, [
		        React.createElement('span', { key: 'copy', style: { flex: 'auto', minWidth: 0 } }, [
		          React.createElement('span', { key: 'name', className: 'dssp-optionName' }, s.name),
		          (function () {
		            const zhDesc = ZH_DESC[s.name];
		            const text = zhDesc || s.description;
		            if (!text) return null;
		            return React.createElement('span', { key: 'desc', className: 'dssp-optionDesc' }, [desc, text]);
		          })()
		        ])
		      ]);
		    }));
		  })();
		
		  return React.createElement('div', { ref: rootRef, key: 'root', className: 'dssp-root' }, [
		    trigger,
		    React.createElement('div', {
		      key: 'menu', id: id + '-menu', className: 'dssp-menu', role: 'dialog', 'aria-label': t('menu.aria')
		    }, [searchBox, body])
		  ]);
		}
		
		/* ------------------------------------------------------------------ */
		/* 插件主体                                                            */
		/* ------------------------------------------------------------------ */
		
		/** Required services: session face, slot registry, locale, remote events & skills RPC. */
		const inject = ['sessions', 'slots', 'locale', 'remote', 'remote.skills'];
		
		/**
		 * Client plugin body: register the 'skillpicker' dictionaries and the
		 * composer tool-row skill picker over a per-session single-flight catalog.
		 * @param ctx - client root context.
		 */
		function apply(ctx) {
		  injectStyles();
		  ctx.effect(function () {
		    return ctx.locale.register(NS, { zh: zh, en: en });
		  }, 'ui-skill-picker: dictionaries');
		
		  const sessions = ctx.get('sessions');
		  const skillsApi = ctx.remote.skills;
		  const fetches = new Map(); // sessionId -> { promise, settled? }
		
		  const fetchCatalog = function (sessionId) {
		    if (sessions.subagentAddress(sessionId) !== undefined) return Promise.resolve([]);
		    const existing = fetches.get(sessionId);
		    if (existing !== undefined) return existing.promise;
		    const abort = new AbortController();
		    const promise = sessions.using(sessionId, { source: 'skillCatalog', signal: abort.signal }, async function (reference) {
		      abort.signal.throwIfAborted();
		      const snapshot = reference.binding.session.getSnapshot();
		      if (snapshot.openState !== 'open') {
		        throw snapshot.openError ?? new Error('会话尚未打开');
		      }
		      const result = await skillsApi.list({ sessionId }, abort.signal);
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
		
		  const invalidate = function (key) {
		    const entry = fetches.get(key);
		    if (entry === undefined) return;
		    fetches.delete(key);
		    entry.abort.abort();
		  };
		
		  const clearAll = function () {
		    for (const key of Array.from(fetches.keys())) invalidate(key);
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
		          load: function () { return fetchCatalog(sessionId); }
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
		  apply: apply
		};
		
		return module.exports;
	}
});
