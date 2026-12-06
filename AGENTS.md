# 留标（our-footprints）· 维护总纲 / AI 接手入口

> **本文件是唯一权威现状与修改规则。任何 AI 或人在改动前先读这里。**
> `HANDOFF.md` 是逐轮历史过程归档，里面的版本状态、标签命名、测试命令、发布进度**已被后续轮次覆盖**，不要当作现状引用。
> 状态一律用命令现查，不凭聊天摘要或文档里的旧数字推断（见 §7、§9）。

## 0. 一句话与文档地图

**留标 = 兴兴和嘉怡的旅行相册与故事。一段旅行一页，按时间看，也能按地点回看。**
品牌名「留标」，AppID `wx8c2b08a9b79b642a`。三块东西：静态官网（GitHub Pages）、原生微信小程序、可选的云同步（未联通）。

| 文件 | 角色 | 权威性 |
|---|---|---|
| `AGENTS.md`（本文件） | 唯一权威现状 + 对接全景 + 修改 SOP + 验证 + 红线 + 接手指令 | **权威，先读** |
| `HANDOFF.md` | 逐轮历史过程、验收记录、排查留档（§1–§13） | 归档，**勿当现状** |
| `README.md` | 面向人的项目简介 | 指向本文件 |
| `miniprogram/README.md` | 小程序功能、本机数据键、云同步启用步骤 | 专项说明，状态以本文件为准 |
| `HOW-TO-ADD-A-TRIP.md` | 加一段新旅行的操作手册 | 操作手册 |
| `tools/README.md` | 字体子集与本地预览工具 | 工具说明 |

## 1. 系统对接全景（全部的对接）

| 系统 / 产物 | 地址或标识 | 数据来自 | 更新方式 | 现状 |
|---|---|---|---|---|
| Git 仓库 | `github.com/jayzneray/our-footprints`（`main`） | 本地源码 | `git push origin main`（凭据已托管，见下） | 已同步，工作区干净 |
| GitHub Pages 正式站 | `https://jayzneray.github.io/our-footprints/` | `main` 根路径 | 推送后自动构建；`.nojekyll` 跳过 Jekyll | **新版已上线** |
| 官网首页 | 根 `index.html`（**生成物**） | `src/` + `public/data/*.json` + `data/trips-brief.kimi.json` | `python3 build.py` | 与线上 sha256 一致 |
| 小程序公开目录 | `miniprogram/data/catalog.js`（**生成物**） | 同批公开数据 | `python3 tools/generate_miniprogram_catalog.py` | 942 条远程照片 URL |
| 小程序运行时照片 | `jayzneray.github.io/.../public/photos/*` | 官网已公开照片 | 远程加载，**需联网**；失败显示「留标」占位 | 未打包进小程序 |
| 小程序本机数据 | `wx.storage`（`our-footprints.content.v2` 等） | 用户编辑 / 备份导入 | 设备内独立保存 | 与官网不自动互通 |
| 云同步（可选） | `cloudfunctions/footprints` + `cloudbase_auth` | 云端数据库 | 需开通云开发、部署云函数、填 `envId` | **未联通**，`envId` 为空 |
| 微信开发者工具 | `/Applications/wechatwebdevtools.app/Contents/MacOS/cli` | `miniprogram/` | `cli upload` 传开发版 | 1.2.1 开发版已上传 |
| 微信公众平台 | 小程序账号 `wx8c2b08a9b79b642a` | — | 名称/备案/认证/审核/发布，需本人扫码或短信 | 未审核、未上架 |
| WorkBuddy 分享链接 | `https://our-footprints-48410.app.workbuddy.host/` | 本地目录打包 | **独立渠道，不走 git**，需单独重新发布 | 未同步新版；直接访问返回 403 |
| 凭据 | macOS 系统钥匙串 | — | 条目「github.com / 留标项目 / WorkBuddy 托管」+ `git credential`（`osxkeychain`）中的长期 PAT | 已配置，直接 `git push` 即可 |

**数据链路（改数据时照这条走，别只改一头）：**

```
public/data/trips.json ─┐
public/data/places.json ─┼──→ build.py ──→ index.html ──→ git push ──→ GitHub Pages 正式站
data/trips-brief.kimi.json ┘        │
                                    └──→ generate_miniprogram_catalog.py ──→ miniprogram/data/catalog.js
data/trips-story.json ───→ 官网运行时 fetch（行程正文、按天日记）
public/photos/*  ───────→ 官网展示 + 小程序远程图片 URL（同一份照片）
```

> 官网与小程序的**公开基线来自同一批数据**。改了 `public/data/*.json` 或 brief，两边都要重新生成，否则内容会分叉。
> 小程序里用户自己新增/编辑的旅行、随记、上传照片是**设备本地数据**，不在这条链路里，也不自动回写官网。

## 2. 源码 vs 生成物（硬规则）

| 路径 | 角色 |
|---|---|
| `src/app1.js`…`app5.js`、`src/body.html`、`src/style.css`、`src/manager.css`、`src/sync.js` | 官网**唯一 UI 源码**（`app1`–`app5` + `sync.js` 由 `build.py` 拼成同一个 IIFE） |
| `build.py` | 官网唯一构建入口 |
| `public/data/trips.json`、`places.json`、`world-countries.json`、`china-provinces.json` | 官网运行时数据 |
| `data/trips-story.json`、`data/trips-brief.kimi.json` | 行程正文 / 已批准首页短句 |
| `index.html` | **生成物**，禁止手改 |
| `miniprogram/data/catalog.js` | **生成物**，禁止手改；用生成脚本 |
| `miniprogram/pages/**`、`utils/**`、`app.*` | 小程序原生 WXML/WXSS/JS 源码，可直接改 |
| `preview/` | 旧预览快照，**不是源码** |
| `deliverables/`（在**任务根目录**，不在本仓库内） | 二维码、源码包、上传记录、bundle 等交付物 |

## 3. 当前产品结构（最终状态，非历史）

**官网**：顶部只有「旅行 / 足迹 / 随记」，手机底栏三格；打开根地址直接进旅行目录（三列大图卡片、照片为主），筛选默认折叠；已去掉「记一笔」「管理」常驻按钮、继续阅读浮层、加载遮罩、装饰英文、重复入口。世界地图保留（可点国家跳转，实际有用）。`renderHome()` 等旧代码仍在 bundle 但正常路由不进入，**不要恢复旧大首页**。

**小程序**：底部三标签 **旅行 / 足迹 / 随记**。
- 三页 `disableScroll: true` + 外层 `scroll-view scroll-y`，`utils/tabSwipe.js` 横滑切相邻标签、两端不滑出空白、纵向滚动不误触；足迹/随记页仍用统一 `.page-head` / `.head-action`。
- 「旅行」首屏是**「点亮地图」hero**：「留下标记」眉标 + 品牌名「留标」+「每走过一处，就在这里留一个标」；三列大数字（国家/城市/段旅行，取 `content.stats()`，进页面 720ms count-up）；下方是一张**暗色欧亚非世界地图**（`data/world-map.js` 内联 PNG，由 `tools/generate_miniprogram_worldmap.py` 从 `public/data/world-countries.json` 生成），17 个国家按**真实经纬度**投成金色光点，按首次到访顺序依次点亮（`animation-delay`）；点光点放大 + 光晕扩散，弹出该国家详情卡（城市/照片/旅行数、首次到访），「看看这一站」跳 `/pages/atlas/country?name=…`。**不要再回去做无意义的方块点阵**。投影常量 `PROJ` 必须与地图生成脚本一致，否则点会偏。
- 首屏下是**全部 / 国际旅行 / 国内旅行**切换（`region` + `isChina`），搜索＋筛选面板（已移除重复的「国内旅行」chip），**单列大图卡片**（420rpx 封面 + 日期/标题/一句话/元信息含照片数），右上角只保留收藏小标志，**图片上不再有「N 张」椭圆徽章**，「新增」改成纯文字。
- 列表底部有醒目的金色「＋ 留下一段新旅程」大按钮（`createTrip`），页头右上 ＋ 保留。
- **封面加载（零网络）**：26 张封面压成 400px JPEG q42 后以 base64 内联进 `miniprogram/data/covers.js`（`tools/generate_miniprogram_covers.py` 生成，勿手改），`pages/trips/index.js` 在 `loadTrips()` 给每条旅行加 `coverInline`；WXML `src="{{item.coverInline || item.coverUrl}}"`，失败降级远程 thumb、再失败显示「留标」占位。**原因**：CLI upload/preview 走编译缓存，`assets/` 静态资源不保证进包，1.2.2 的「本地封面」真机实测无效、仍走 GitHub Pages 远程图，国内很慢。`utils/catalog.js` 的 `decorate` 只保留 `coverUrl`/`coverLarge`/`thumbUrl`/`isChina`，已删 `coverLocal`；`packOptions.include` 改回 `[]`，`miniprogram/assets/covers/` 为废弃生成物、不再引用。1.2.3 上传包 898.4 KB（1.2.2 为 308 KB），增量即内联资源，可据此验证是否进包。
- **足迹海报（1.2.4）**：首屏「生成足迹海报 ↗」按钮 → 弹层预览 → 保存到相册。`utils/poster.js` 用 canvas 2d 画 750×1240 设计稿（2 倍输出 1500×2480 JPG）：品牌、三列数字、世界地图+17 国金色光点与连线、4 张代表照、17 国名单、落款。**静态出图，不加动画**。图片走 `wx.getFileSystemManager().writeFile` 落临时文件再 `createImage`（data URI 在部分基础库不支持），失败自动降级仍出图；导出显式传 `width/height = canvas.width/height` 避免裁切。`pages/trips/index.js` 的 `openPoster/buildPoster/savePoster` + `poster.test.js`（假 canvas 单测，含图片全失败降级）。
- **点选国家代表照**：`buildMarks` 只存 `coverKey`（不把 base64 塞进首屏 setData），`onMarkTap` 时才把单张 `COVERS[coverKey]` 放进 `selectedMark.cover`，详情卡顶部显示。
- 「足迹」分 **国际旅行 / 国内旅行**：国际按国家 → 该国旅行与照片；国内按**省份 → 城市 → 照片**。无原生 `<map>` 组件，路线用文字呈现。
- 「随记」只放还没整理成旅行的一句话 + 一张照片。
- 备份、云同步、恢复原版收在「设置」页，不占主标签。
- 相册/相机调用已接 `utils/privacy.js` 的 `wx.onNeedPrivacyAuthorization` + `open-type="agreePrivacyAuthorization"` 弹窗，`project.config.json` 开了 `usePrivacyCheck`。
- 原站与新增旅行共用 `pages/trip/editor.*` 统一相册，新旧照片都能上传、删除、排序、换封面；没有独立「补充照片」模块。

## 4. 全部改动清单（2026-12-04 → 12-05）

提交序列（用 `git log --oneline 976c07a..HEAD` 现查）：`dc09323` → `0a34609` → `19623a9` → `0f68830` → `9c467c3` → `261e33e` → `e68c81f`。

- **命名统一**：品牌定「留标」；网页 title、分享文案、IDE `projectname`、测试日志一致；「全球足迹/国内日记」→「国际旅行/国内旅行」；「记录」标签 →「随记」；删除「慢慢走遍大好河山」装饰 summary 和各国英文装饰。
- **小程序主体验**：旅行页由「统计数字 + 筛选 chip + 小缩略图文字列表」重做为**单列大图卡片**，与官网「照片为主」统一；随记页从混杂工具页纯化为「一句话 + 一张照片」；足迹页改照片卡片、国家/省份分级；详情页「上传照片／编辑／分享」三个并排实心按钮收为「编辑／分享」两个轻量文字按钮，并删掉统计数字条。
- **交互修复**：三页锁滚动、横滑切标签、页头/按钮/字号统一、修掉 686rpx 固定宽度；去掉原生地图；照片加载失败显示「留标」品牌占位。
- **合规**：接入相册/相机隐私授权弹窗；`usePrivacyCheck: true`。
- **官网做减法**：首页大图卡片、筛选默认折叠、修掉 `display:contents` 控件重叠、去掉重复按钮与装饰英文、底栏三格、去掉 `world.topo.json` 无用 preload 和加载遮罩。
- **数据链路**：`data/trips-brief.kimi.json` 与 `tools/generate_miniprogram_catalog.py` 的 `china-diary` 标题改「国内旅行」，重新生成 `catalog.js`。
- **交付**：上传 1.2.0、1.2.1 开发版；`git push` 推上 7 个提交（含二进制 `marker.png` 与完整历史）；官网 Pages 新版上线；凭据托管进钥匙串；`HANDOFF.md` 增补 13.7–13.10 交接记录。
- **1.2.2（2026-12-05 晚，按本人反馈改版）**：首屏加「留标 / 留下标记」点亮统计 hero；旅行页加国内/国际切换；列表底部加金色大号「留下一段新旅程」；去掉卡片图片上的椭圆「N 张」徽章与「新增」椭圆，照片数并入文字元信息；封面由 960px 远程大图改为本地 480px 打包封面 + 远程 thumb 两级降级（`decorate` 新增 `coverLocal`/`coverLarge`/`isChina`，`onCoverError` 两级降级）；`project.config.json` 加 `packOptions.include` 强制打包 assets；新增 `tools/generate_miniprogram_covers.py`。
- **1.2.3（2026-12-05 深夜，按本人第二轮反馈重做首屏）**：本人反馈「方块点阵不知道啥意思、没有留标的感觉、交互不行」，且图片仍慢、收藏星标是丑椭圆。① 首屏换成真实经纬度驱动的**点亮地图**（暗色欧亚非底图 + 17 国金色标记 + 依次点亮 + 点选详情 + 跳国家页），数字 count-up，slogan 改「每走过一处，就在这里留一个标」；② 收藏 `<button>` 改 `<view>`（全局 `button { width:auto }` 把圆标撑成横向椭圆），只留右上角无底小星标 + 文字阴影；③ 封面改为 base64 内联进代码包，彻底零网络。新增 `tools/generate_miniprogram_worldmap.py`、`miniprogram/data/world-map.js`；`tools/generate_miniprogram_covers.py` 改为输出 `data/covers.js`。静态预览页同步内嵌封面与地图。验证 8 组测试、JS 语法、WXML 20 个事件绑定、官网 build.py sha256 一致全绿。
- **1.2.4（2026-12-06 凌晨，按对象反馈做「可分享的一张图」）**：对象看完在线预览后认可「可以上架了」，并提后续想法「主页大图能不能生成动画 / 每个国家有图片出现」（她自己说明是后续精进）。本人拍板「继续搞」。判断：截图是静帧，动画对传播无益，改为**一键生成足迹海报**；「每国图片」落在点选国家详情卡与海报代表照，不铺满地图。新增 `miniprogram/utils/poster.js`、`miniprogram/tests/poster.test.js`；静态预览页 `preview-ui.html` 与 `share/index.html` 同步浏览器版海报生成 + PNG 下载 + 点选国家代表照，在线链接重新发布（链接不变）。11 组测试、JS 语法、118 个 WXML 绑定、官网 build.py sha256 一致全绿。
- **2026-12-06 白天（认证通过后的改名牌与上架核实）**：本人称「今天打电话说通过了」。实查公众平台：通过的是**微信认证**（名称认证 + 资质认证成功，第三方审核公司来电），账号**名称已自动生效为「留标」**、头像/介绍已换；但**简称被清空仍「未设置」**、**小程序备案被「管局驳回」**（12-05 通过初审后被打回），线上版本仍「尚未提交线上版本」，**因此还不能上架**。按本人「全部改成留标」：官网 `build.py` meta 描述改「留标：走过的城市和路线，每走过一处就留一个标。」、旧快照 `preview/index.html` 的「旅行日志」品牌位全改「留标」；小程序/预览页/分享页品牌位此前已全是「留标」，无需再动；故事正文与 `who` 三句人物文案属内容，按 §8 不动。验证：官网构建 sha256 可复现 `14783284…`、11 组测试全过、全部 JS 语法、官网整包语法全绿。**未重新上传小程序包**（小程序代码未变，1.2.4 仍是最新开发版）。
- **2026-12-06 傍晚（短信验证完成后的状态复核）**：本人「下午完成了短信验证，现在还需要我做什么」。重新登录公众平台（Chrome 快捷登录 Heading Ray，token 变为 `1434655026`），逐页实查：① 通知中心由 7 条增至 **9 条**，新增「小程序简称修改成功」「小程序留标备案通过初审通知」；② 账号设置 → 基本设置：**小程序名称「留标」、简称「留标」**、头像/介绍均已换，**「全部改成留标」平台侧彻底完成**；微信认证「已认证」（2026-12-06 完成，主体类型个人，AppID `wx8c2b08a9b79b642a`）；**小程序备案「管局审核中」**（由驳回转审核中，短信核验生效）；③ 首页发布流程：基础信息/类目已完成、备案「管局审核中」、认证已完成；④ 版本管理：线上版本「尚未提交线上版本」、审核版本空、开发版 **1.2.4**（2026-12-06 00:40:04，Heading Ray）带绿色「提交审核」；⑤ **实测点「提交审核」被平台拦截**，弹窗「**无法提交审核：需将当前类目『工具 > 备忘录』设置为主营类目后，才可提交审核**」（有「立即设置」按钮）——这是新发现的提交审核硬前置，AI 点「立即设置」因浏览器工具超时未跳转，未代做。结论：备案已不阻塞提交代码审核（平台原文「备案可与小程序代码开发并行，在上架发布前完成即可」），但**阻塞最终发布**；当前卡在主营类目。**本轮未改任何代码、未上传新包、未提交审核**（对外动作留本人）。

## 5. 标准作业流程（以后怎么改）

**5.1 改官网界面 / 样式**
```bash
# 只改 src/ 下的文件，绝不手改 index.html
python3 build.py
```

**5.2 改首页短句 / 数据**
编辑 `data/trips-brief.kimi.json` 或 `public/data/*.json` 后：
```bash
python3 build.py                                   # 官网
python3 tools/generate_miniprogram_catalog.py       # 小程序公开目录，同批数据必须同步
```

**5.3 加一段新旅行**
按 `HOW-TO-ADD-A-TRIP.md` 操作（放照片 → `places.json` → `trips.json`），然后同样跑 5.2 的两条生成命令。
> 注意：`build_photos.py` **已不存在**，不要引用；本地预览用 `node tools/serve.js`（默认 `http://127.0.0.1:8809/`），字体子集用 `tools/font-subset.py`。详见 `tools/README.md`。

**5.4 改小程序页面 / 样式**
直接编辑 `miniprogram/pages/**`、`utils/**`、`app.*`。新增 WXML 事件绑定必须有对应 JS 方法（§6 会校验）。改完跑 §6 全套验证。

**5.5 上传小程序开发版**
```bash
CLI=/Applications/wechatwebdevtools.app/Contents/MacOS/cli
"$CLI" islogin
"$CLI" upload --project "<仓库绝对路径>/miniprogram" -v 1.2.2 -d "改动说明"
```
> `--project` 指向含 `project.config.json` 的 `miniprogram/` 目录；**不要带 `-i`**（指向不存在的文件会报 `code 17/19`）。上传 = 开发版，不等于审核或上架。

**5.6 本地预览官网**
```bash
node tools/serve.js          # Node 脚本，不要用 python3 跑；页面要 fetch JSON，不能用 file://
```

**5.7 更新小程序内联封面与点亮地图（公开数据或照片变了就跑）**
```bash
python3 tools/generate_miniprogram_covers.py     # 26 张封面 -> miniprogram/data/covers.js
python3 tools/generate_miniprogram_worldmap.py   # 世界地图 -> miniprogram/data/world-map.js
```
不要手改 `miniprogram/data/covers.js` / `world-map.js`，都是生成物；`miniprogram/assets/covers/` 是 1.2.2 废弃产物，不再引用。

**5.7 提交与推送**
```bash
git add -A && git commit -m "留标：……" && git push origin main
```
凭据已在 macOS 钥匙串（`credential.helper=osxkeychain`），**直接推即可，无需登录**。推送后 Pages 自动重建；若连续推送出现 `Page build failed`（`duration: 0`），用 API 请求一次干净重构建：
```bash
curl -X POST -H "Authorization: Bearer <PAT>" \
  https://api.github.com/repos/jayzneray/our-footprints/pages/builds
```

**5.8 提交审核 / 发布**
只能在微信公众平台操作，且需管理员扫码、备案核验等前置条件（§9），AI 无法代做。

## 6. 验证清单（每次改完必须跑，可直接复制）

```bash
R=<仓库绝对路径>

# 1) 官网构建可复现：前后 sha256 必须一致
B=$(shasum -a 256 "$R/index.html" | cut -d' ' -f1)
(cd "$R" && python3 build.py >/dev/null)
A=$(shasum -a 256 "$R/index.html" | cut -d' ' -f1)
[ "$B" = "$A" ] && echo "BUILD_REPRODUCIBLE_OK $A" || echo "INDEX_CHANGED"

# 2) 小程序 8 组测试
(cd "$R" && node --test miniprogram/tests/*.test.js 2>&1 | tail -8)

# 3) 全部小程序 JS 语法
find "$R/miniprogram" -name '*.js' -not -path '*/node_modules/*' -print0 | xargs -0 -n1 node --check && echo "JS_SYNTAX_OK"

# 4) WXML 事件绑定 → JS 方法（应全部有对应实现）
python3 - <<'PY'
import re
from pathlib import Path
root=Path("<仓库绝对路径>/miniprogram/pages")
problems=[];checked=0
for wxml in sorted(root.rglob("*.wxml")):
    js=wxml.with_suffix(".js")
    if not js.exists(): problems.append(f"NO_JS {wxml}"); continue
    src=js.read_text(encoding="utf-8"); text=wxml.read_text(encoding="utf-8")
    for m in re.finditer(r'\b(?:bind|catch):?[A-Za-z]+\s*=\s*"([A-Za-z_$][\w$]*)"',text):
        n=m.group(1); checked+=1
        if not re.search(r'\b'+re.escape(n)+r'\s*[(:]',src): problems.append(f"{wxml.name} -> {n}")
print(f"{checked} bindings:", "OK" if not problems else problems)
PY

# 5) 线上官网与本地一致
curl -s https://jayzneray.github.io/our-footprints/ | shasum -a 256
shasum -a 256 "$R/index.html"
```

官网整包 JS 语法校验（**不要单独 `node --check src/app1.js`**，分片同属一个 IIFE，单独检查会误报 `Unexpected end of input`）：
```bash
node -e "const s=require('fs').readFileSync('index.html','utf8');const m=s.match(/<script>([\s\S]*)<\/script>/);new Function(m[1]);console.log('bundle ok')"
```

## 7. 当前状态（唯一真相，用命令现查）

- **代码**：小程序与官网改动全部落地；`git status -sb` 干净，本地 = 远程。
- **官网**：线上新版已上线，线上 `index.html` 与本地 sha256 一致。
- **小程序**：1.2.4 开发版已上传（代码包 910.8 KB = 898.4 KB + 海报代码），**未提交审核、未上架**。线上无发布版本。1.2.4 新增一键足迹海报与点选国家代表照；封面仍零网络。
- **品牌名统一（2026-12-06）**：小程序 app.json／页面 json／project.config.json、官网 `build.py`+`index.html`、静态预览页 `preview-ui.html`／分享页 `share/index.html` 的品牌位此前已全部是「留标」；本轮把官网 meta 描述「兴兴嘉怡一起的留标」改为「留标：走过的城市和路线，每走过一处就留一个标。」，并把旧快照 `preview/index.html` 里残留的「旅行日志」全部改为「留标」。故事正文与 `who` 三句人物文案（嘉怡一个人／兴兴一个人／兴兴嘉怡一起）属内容，按 §8 红线**不改**。
- **GitHub**：推送完成，凭据已托管，本环境可直接 `git push`。
- **云同步**：未联通。`public/data/sync-config.json` 的 `envId` 为空，云函数未部署，此前 `cloud env list` 返回 `ret: 1000`。
- **第二条渠道**：WorkBuddy 分享链接 `https://liubiao-preview.app.workbuddy.host/?sharecode=PTGJQKUKIP`（给对象看的静态预览页）独立于 git；2026-12-06 实测 **HTTP 502**（沙箱实例已停），需单独重新发布才能恢复访问。该链接是网页预览，**不是小程序上架**。
- **公众平台（2026-12-06 实查）**：微信认证 **已通过**（名称认证 + 资质认证成功通知，第三方审核公司来电即此事）；账号**名称已生效为「留标」**、头像与介绍均已更换；首页「小程序基础信息」「小程序类目」显示已完成；**简称仍「未设置」**（认证改名时被平台清空，通知中心有「小程序简称清空通知」）。**小程序备案显示「管局驳回」**（12-05 通过初审后被打回，需重新补充备案信息，平台注明"备案可与代码开发并行，在小程序上架发布前完成即可"）。版本管理：线上版本「尚未提交线上版本」，审核版本空，开发版 1.2.4 有「提交审核」按钮。UGC 场景声明与隐私保护指引待平台侧配置。

> **不要把本地保存、预览二维码、上传开发版、`git commit`、`git push` 说成云端同步、审核通过或上架。**

## 8. 硬约束 / 红线

**内容（不要「顺便改掉」）**
- 人物只有三句文案：`嘉怡一个人` / `兴兴一个人` / `兴兴嘉怡一起`；`who` 字段只映射到这三句，不新增第四种。
- 首页行程倒序：按 `start` 从新到旧，最后才是 `uk-years`、`china-diary`。
- 转机不算游览：`legs` 的中转只画地图，不计入 `cityCount`；莫斯科、雅加达保持去程/回程标注。
- 国家用完整轮廓 `public/v9/detail-hi.topo.json`，不要改回简化层。
- 伊比利亚 `2024-iberia-may`：26 张图（巴塞罗那 7 / 托萨德马尔 7 / 里斯本 12），目录 `iberia-t56-*`，不要用回 `iberia24`。
- 首尔：清楚地点标记 + 真实汉江/OSM，不画密集路网线团；仁川机场不算市内游览点。
- 阿加迪尔转折段原文必须是「2024 年 12 月 22 日，我们的第一次出行。」（在 `src/app3.js`）。
- `data/trips-story.json` 里 `draft: true` 的日子不展示；字幕/故事草稿不进正式 build（默认 `USE_CAPTIONS` 关闭，不要开）。
- 竖图封面不强裁横幅；苏格兰两卡是「标题和照片在上、宽地图在下」，改通用 `.trip.pt.l-b` 前先看 `HANDOFF.md` 的 CSS 特异性说明。

**结构**
- 不手改 `index.html` / `miniprogram/data/catalog.js` 这两个生成物。
- 不恢复旧大首页、不把大图卡片退回文字表格、不恢复独立「补充照片」模块、不恢复原生地图组件。
- 不重构站点、不扩大功能范围，除非用户明确要求。
- **不提交**：密码 / AppSecret / 私钥 / `project.private.config.json`（已被 `.gitignore` 忽略）/ IDE 存储 / QA 截图 / 私人原片。`preview/` 是旧快照，不是源码。

**流程**
- 先复现再修改；改完跑 §6 全套验证；Node 测试通过 ≠ 真机或云端同步通过。
- 状态用命令查（`git log -1`、`git status -sb`、`shasum`、Pages API、公众平台页面），不写死 commit hash 或构建字节数——提交本身会改变它们。
- 外部阻塞明确列出，**不要循环重试**（见 §9）。

## 9. 仍需本人完成（外部依赖，AI 做不了）

> 2026-12-06 傍晚实查更新（本人下午完成短信验证后）：**简称已补设成功、备案已由「管局驳回」转为「管局审核中」**；新发现提交审核的硬前置是**主营类目未设置**。详见下方第 1、2、7 项。

1. **设置主营类目（当前「提交审核」的硬阻塞，最先做）**：在版本管理点 1.2.4 的「提交审核」会弹「**无法提交审核：需将当前类目『工具 > 备忘录』设置为主营类目后，才可提交审核**」，弹窗内有「立即设置」按钮。需本人在账号设置／类目页把「工具 > 备忘录」设为主营类目，可能需管理员扫码。AI 尝试点「立即设置」但浏览器工具超时未能代做。
2. **等备案管局结果**：本人 2026-12-06 下午完成负责人短信核验，通知中心新增「小程序留标备案通过初审通知」，首页／账号设置均显示**「管局审核中」**（不再是驳回）。此步无需本人操作，等管局结果即可；若被驳回，按平台**真实驳回意见**补资料（不要猜、不要编造备案主体信息）。平台原文「备案可与小程序代码开发并行，在小程序上架发布前完成即可」→ **备案不阻塞提交代码审核，但阻塞最终发布**。
3. **补齐平台合规**：UGC／用户生成内容场景声明、用户隐私保护指引平台侧配置。提交审核时平台会继续校验，未配置会再弹提示，按提示补即可（本次未在后台确认到这两项状态，不编造）；名称搜索受限原因核实（不要编造原因）。
4. ~~补设简称~~ **已完成**（2026-12-06 通知中心「小程序简称修改成功」，账号设置显示简称「留标」）。名称、头像、介绍亦全部为「留标」，平台侧品牌统一完成。
5. ~~微信认证审核~~ **已通过**（2026-12-06 名称认证 + 资质认证成功，第三方审核公司来电即此事；已认证，有效期至 2027-12-06）。
6. **联通云开发**：解决 `ret: 1000`，创建环境、部署两个云函数、设 `FOOTPRINTS_MANAGER_KEY` 环境变量（只放云端，不进源码）、填 `public/data/sync-config.json` 的 `envId` 并重新 build、配置网页鉴权；然后用测试旅行做小程序 ↔ 官网真实新增/上传/修改/删除/再次同步验收。
7. **真机全量回归**：清理 IDE 模拟器里的本地 QA 数据；在手机上验三个标签、横滑、国内省份城市、国际国家目录、详情路线、统一相册、随记、备份。
8. **提交审核并发布**：清掉第 1 项主营类目 + 第 3 项合规校验后，在版本管理选 **1.2.4** 点「提交审核」（按钮已在开发版卡片显示），填功能页面/测试账号，管理员扫码；审核通过且**备案也已通过**后再点发布。只有平台显示线上版本才算上架。**提交审核/发布需管理员扫码，AI 代做不了**。
9. **WorkBuddy 分享渠道**：单独重新发布，它不走 git。

## 10. 给下一个 AI 的标准接手指令（可直接复制）

```text
接手 jayzneray/our-footprints（品牌「留标」）。

先读仓库根 AGENTS.md——它是唯一权威现状、对接全景、修改 SOP、验证清单、红线和当前状态。HANDOFF.md 只是历史过程归档，里面的版本状态/标签命名/测试命令已被后续轮次覆盖，不要当现状，也不要凭聊天摘要推断发布状态。

流程：先复现再修改。改官网只动 src/ 与数据源，跑 python3 build.py，禁止手改 index.html；改了公开数据就同时跑 python3 tools/generate_miniprogram_catalog.py 同步小程序目录。改小程序直接编辑 miniprogram/ 原生 WXML/WXSS/JS，保留三标签「旅行/足迹/随记」、统一 .page-head、单列大图卡片、disableScroll + scroll-view + tabSwipe、隐私授权弹窗、统一相册；不要恢复旧大首页、文字表格、独立「补充照片」或原生地图。

改完跑 AGENTS.md §6 全套验证（构建可复现、8 组 node --test、JS 语法、WXML 事件绑定、Pages 线上 sha256 一致），并在真实浏览器/微信界面验收。

状态用命令现查：git status -sb / git log -1 / shasum / Pages API / 公众平台页面。GitHub 凭据已托管在 macOS 钥匙串，直接 git push origin main；小程序开发版用开发者工具 CLI 上传（不带 -i）。不要把上传开发版、commit、push 说成云端同步、审核通过或上架。

当前：官网新版已上线；小程序 1.2.1 为已上传开发版（未审核未上架）；云同步未联通（envId 空）；GitHub 推送完成。外部阻塞（管理员扫码改名、备案短信核验、认证、UGC/隐私声明、云环境、真机回归、提交审核发布、WorkBuddy 渠道）列在 AGENTS.md §9，逐项如实列出、不要循环重试。

完成后更新 AGENTS.md §4 改动清单与 §7 当前状态，再提交推送；不提交任何凭据、私有配置、QA 数据或私人原片。
```
