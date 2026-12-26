# dsh-plugin-skill-picker（自维护定制版）

> **上游来源说明**：本仓库基于 [`haozhu11/dsh-plugin-skill-picker`](https://github.com/haozhu11/dsh-plugin-skill-picker)（commit `1850523`）改造并独立维护，已适配 `dsh Web 0.2.2-rc.5+`，新增中文元数据、阶段分类排序、智能去重折叠、星标置顶/隐藏与键盘导航。

DSH Web 输入栏技能选择器插件，在输入框右侧提供类似模型选择器的「技能」弹窗，选中后自动将 `/skill-name` 写入草稿并走 DSH 原生技能注入管线。

## 界面预览

![技能选择器弹窗](docs/screenshots/picker.png)

## 核心特性

- **清晰中文名 + 一句话摘要**：内置常用 50+ 技能中文名、精简用途与检索同义词；对未知英文长描述自动压缩首句并标注 `EN`，无描述技能友好兜底，悬停可看完整原文。
- **分类 Tab + 开发阶段排序**：支持 `全部 / ★ 常用 / 开发流程 / 前端与绘图 / 文档办公 / 工具系统` 一键筛选；「开发流程」严格按 **需求对齐 → 规划拆解 → 实现调试 → 验收维护 → 架构/交接复盘** 排序。
- **智能去重与一键隐藏**：自动同名去重，并将功能重叠的外部技能（如 `docx` vs `office-docx`、`drawio` vs `drawio-skill`）默认折叠进底部「重复 / 备选技能」；支持对任意技能点星标置顶、点眼睛隐藏并持久化到 `localStorage`。
- **高效交互**：支持中英文/别名搜索、`↑/↓` 键盘导航、`Enter` 确认、已选高亮与点击取消、`Shift/Ctrl+点击` 连续多选、顶部按钮手动刷新技能目录。

## 开发与构建

```bash
node build.mjs          # 从 src/client.js 构建 dist/client.js
node build.mjs --watch  # 监听源码改动自动重建
```
