# 留标 · 我们的足迹

嘉怡和政兴的旅行相册与故事。静态单页官网（GitHub Pages）+ 原生微信小程序，品牌为「留标」。

- 地球：globe.gl（MIT）
- 国家轮廓：Natural Earth（公有领域）；中国省界：ECharts 4.9.0 china.json（Apache 2.0）

## 接手先读

**[AGENTS.md](AGENTS.md)** 是唯一权威：系统对接全景、源码/生成物、当前产品结构、全部改动、修改 SOP、验证命令、红线、现状与待办、给下一个 AI 的接手指令，都在那里。
[HANDOFF.md](HANDOFF.md) 是逐轮历史过程归档，**里面的版本号和测试命令已过时，不要当现状**。

## 最短路径

- 可编辑源码在 `src/`，**不要手改**根目录 `index.html`（生成物）。
- 官网：`python3 build.py`；本地预览 `node tools/serve.js`（Node 脚本，默认 `http://127.0.0.1:8809/`）。
- 小程序公开目录 `miniprogram/data/catalog.js` 也是生成物，公开数据变化后跑 `python3 tools/generate_miniprogram_catalog.py`。
- 加一段新旅行见 [HOW-TO-ADD-A-TRIP.md](HOW-TO-ADD-A-TRIP.md)；小程序功能与本机数据见 [miniprogram/README.md](miniprogram/README.md)。
- 给家人看的静态预览页 / 自包含分享页在 [deliverables/wechat-release/](deliverables/wechat-release/)，两份 HTML 同源，改一份要同步另一份；重出二维码、内联资源重做、线上分享渠道的规则见同目录 README.md。
- 改完跑 AGENTS.md §6 的整套验证，再 `git push origin main`（凭据已托管，直接推即可）。
