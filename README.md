<div align="center">

# SuperAI Serial Novel Studio

**SuperAI 长篇网文工坊**

[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg?style=flat-square)](./LICENSE)
[![SuperAI Plugin](https://img.shields.io/badge/SuperAI-Plugin%20v1-111111.svg?style=flat-square)](./superai-plugin.json)
[![Website](https://img.shields.io/badge/Website-superai.fan-000000.svg?style=flat-square)](https://superai.fan)
[![Registry](https://img.shields.io/badge/Registry-superai--plugin--registry-222222.svg?style=flat-square)](https://github.com/superai-fan/superai-plugin-registry)

[SuperAI Official Website](https://superai.fan) · [Official Plugin Registry](https://github.com/superai-fan/superai-plugin-registry) · [Plugin Manifest](./superai-plugin.json)

</div>

---

## Overview / 项目简介

- **English**: Long-form serial fiction workstation with world-bible continuity memory, chapter pacing outlines, and character arc tracking.
- **中文**: 长篇连载小说创作工作台，内置设定集记忆防吃书、章节细纲推演与人物弧光追踪。

| Field / 字段 | Value / 说明 |
| :--- | :--- |
| **Plugin ID** | `superai-53` |
| **Slug** | `novel-serial-studio` |
| **Category / 分类** | `writing-office` |
| **Execution Mode / 运行模式** | `hybrid` |
| **Ecosystem Compat / 兼容生态** | `superai, mcp, skill_md, dsh` |
| **License / 开源协议** | `MIT` |

**Intent Tags / 意图标签**: `writing` · `novel` · `storytelling` · `outline` · `character` · `网文创作` · `长篇小说` · `写作`

---

## Quick Start / 快速启动

```bash
git clone https://github.com/superai-fan/superai-53-novel-serial-studio.git
cd superai-53-novel-serial-studio
npm install
npm run dev
```

Build for production / 生产构建:

```bash
npm run build
```

### Local Bridge / 本地桥接服务 (`bridge/`)

This plugin includes an optional `bridge/` service for local tool orchestration and hybrid execution.

```bash
cd bridge
npm install
npm start
```

---

## SuperAI Ecosystem / SuperAI 开源生态

This repository is part of the **SuperAI Open-Source Community** and ships with a standard [`superai-plugin.json`](./superai-plugin.json) manifest registered in [`superai-fan/superai-plugin-registry`](https://github.com/superai-fan/superai-plugin-registry).

- Official Portal / 官网: [https://superai.fan](https://superai.fan)
- Plugin Registry / 插件注册中心: [https://github.com/superai-fan/superai-plugin-registry](https://github.com/superai-fan/superai-plugin-registry)

## License / 许可证

Released under the [MIT License](./LICENSE).
