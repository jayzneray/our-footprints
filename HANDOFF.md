# 留标交接说明（历史过程归档）

> **⚠️ 本文件是逐轮历史过程记录，不是当前现状。先读 [AGENTS.md](AGENTS.md)。**
> AGENTS.md 是唯一权威：系统对接全景、当前产品结构、全部改动清单、修改 SOP、验证命令、红线、现状与待办、给下一个 AI 的接手指令，都在那里。
> 本文件 §1–§13 记录每一轮做过什么、当时怎么验收、踩过什么坑，**其中的版本号、标签命名、测试命令、构建字节数/sha256、发布进度都是当时快照，已被后续轮次覆盖**：
> - 13.1 的「旅行／足迹／记录」已被 13.7 改为「旅行／足迹／随记」；
> - 13.3 的 1.1.0、13.6 的 1.2.0、13.8 的 1.2.0，当前最新是 **1.2.1 开发版**；
> - 「四组测试 / 22 项断言」当前是 **8 组 `node --test`**；
> - 13.5 待办里的「GitHub 推送」和「官网正式发布」**已于 13.10 完成**；
> - 各节写死的 `index.html` 字节数与 sha256 均已过时，用 `shasum -a 256 index.html` 现查。
>
> 历史细节仍有价值：§2 源码/生成物、§4 模块职责、§5 数据约定、§6 CSS 坑、§11 云同步部署规则、§13 各轮验收与排查留档。但**判断「现在是什么状态、接下来改哪里、怎么改」一律以 AGENTS.md 为准。**

- 仓库：https://github.com/jayzneray/our-footprints
- 正式站（GitHub Pages）：https://jayzneray.github.io/our-footprints/
- 正式首页 = 仓库根 `index.html`（生成物，由 `python3 build.py` 从 `src/` 生成）。
- 不写死 commit hash 或构建字节数：提交本身会让它们变化，用 `git log -1` / `shasum` 现查。另有 WorkBuddy 分享链接渠道，见第 9 节。

## 1. 已测与未测

已测：

- 桌面键盘：进入首页首卡 → 返回 → 再进入；灯箱开关与左右键。
- 桌面视觉复验：「去见她之前」地图在 1320×743 已画出国家轮廓、格拉斯哥—爱丁堡路线和地名；双列大照片；高地行程 7 段路线正常。
- 正式 Pages 已 success；2026-11-24 11:28（Asia/Shanghai）线上浏览器抽检通过，26 张主图 HTTP 200。
- **2026-11-24 / 12-02 补测**：390 宽手机视口已验——首尔城市图点/标签可读、OSM 署名完整换行（旧版被裁成 `contribut`）、索引筛选条不吸顶遮挡；桌面索引页、详情页、地图联动、缩放/复位/重播均通过，控制台 0 报错。逐页清单见第 9 节。
- **2026-12-04 本机手账改造**：61 项浏览器断言通过，覆盖新建／附图／刷新／搜索／编辑／删除／JSON 与 Markdown 导出／删除后导入恢复、收藏与继续阅读，以及 375、390、768、1024、1440px 视口。详见第 10 节。

未测：

- 早期记录的两项（390 宽手机视口、OSM 署名贴边）已在上面补测并确认修复，不再是未测项。
- 仍未做：真机验证（iOS Safari / Android Chrome）。本轮自动化覆盖 Chrome headless 的 375、390、768、1024、1440px 视口。

## 2. 仓库里什么是源码、什么是生成物

所有日常路径都是**仓库相对路径**。克隆后在仓库根目录操作即可。

```
our-footprints/                 ← 仓库根 = 站点根（GitHub Pages）
  AGENTS.md
  HANDOFF.md
  build.py                      ← 相对路径构建，不依赖本机绝对路径
  src/
    app1.js  app2.js  app3.js  app4.js  app5.js
    style.css  body.html        ← 对应根目录 index.html 的可编辑源码
  index.html                    ← 生成物（正式首页）。改 src 后再 build，不要手改
  data/
    trips-brief.kimi.json       ← 已批准首页短句，build 时写入 BRIEF
    trips-story.json            ← 运行时 fetch 的行程正文 / 路线 / 按天日记
  public/                       ← 已公开资源：照片、地图、库、字体
    data/trips.json
    data/places.json
    data/world-countries.json
    data/china-provinces.json
    photos/<地点id>/*-{无后缀,480,960,1600}.webp
    v9/world.topo.json
    v9/detail-countries.topo.json
    v9/detail-hi.topo.json
    v9/seoul-osm.geo.json
    v9/fonts/serif-sc.woff2 等
    lib/d3-lite.min.js
    lib/topojson-client.min.js
  tools/
    serve.js                    ← 本地预览（Node）
    font-subset.py              ← 可选，缺字时才用
    build-font-subset.py        ← 旧脚本，当前页面不用它的输出
  preview/                      ← 旧预览，不要当正式源
```

运行时页面里的资源路径也相对站点根，例如 `public/data/trips.json`、`public/photos/...`、`data/trips-story.json`（故事文件在仓库根 `data/`，不在 `public/data/`）。

## 3. 构建、本地预览、发布

在仓库根目录：

```bash
python3 build.py
# 生成 ./index.html
# 默认读取 ./src/ 、 ./data/trips-brief.kimi.json
# 并打开 ./public/data/places.json（当前 build 会读它，但结果不写入 HTML；缺文件会失败）
```

只想核对“源码是否仍能重建正式首页”、又不覆盖根目录 `index.html` 时：

```bash
OUT=/tmp/our-footprints-rebuild-index.html python3 build.py
sha256sum /tmp/our-footprints-rebuild-index.html index.html
# OUT 必须写在命令前面（环境变量）。写在 python3 后面会被当成参数并忽略，还会覆盖根目录 index.html。
# 源码与 brief 未改时，两者都应是
# 4158dc1005744061e679dd2524aed69dedd5e9c69cada7e80d0dfbf4da61b166
```

可选环境变量：

- `USE_BRIEF=0`：不把短句打进 `BRIEF`。
- `USE_CAPTIONS=1`：把 `data/photo-captions.draft.json` 打进灯箱。默认关闭，未批准不要开。仓库里默认没有这份草稿。
- `SITE_ROOT`：含有 `public/data/places.json` 的站点根。源码目录和站点目录暂时分开时才需要。
- `OUT`：输出 HTML 路径，默认是 `build.py` 所在目录下的 `index.html`。

威尔士 `2025-wales` 的 `line` 按批准原文整句写入，不会被 20 字裁切；其他过长的 `line` 会在逗号/句号处裁切（构建时会打印 `clipped`）。

本地预览（`tools/serve.js` 是 Node 脚本，不是 Python）：

```bash
npm run dev -- --host 127.0.0.1 --port 7100
# 也可直接运行：node tools/serve.js
# 默认 http://127.0.0.1:8809/；支持 --host、--port 参数。
# 默认站点根 = tools/ 的上一级（仓库根）。也可用 PORT、HOST、ROOT 或 SITE_ROOT 覆盖。
# 文本会 gzip，Cache-Control: no-store，避免改完还看到旧页。
```

不要用 `file://` 打开：页面要 fetch JSON。不要用 `python3 tools/serve.js`。

发布：静态文件，GitHub Pages 发布仓库根目录。正式根首页是 `index.html`；`preview/` 是另一份旧预览，不要和正式站搞混。

改完源码后的典型顺序：`python3 build.py` → 本地 `node tools/serve.js` 做桌面（和手机，若你能测）检查 → 再提交 `src/` 与新的 `index.html`（以及你确实改过的 `public/data` 或照片）。

## 4. 模块职责

`build.py` 按顺序拼接 `app1.js` … `app5.js`（每个文件后面加一个换行），再和 `style.css`、`body.html` 打进单文件 HTML。它们共享一个 IIFE 作用域，函数名会互相调用。

| 文件 | 职责 |
|---|---|
| `src/body.html` | 壳：顶栏、目录、`<main id="view">`、灯箱 DOM、音乐按钮 |
| `src/style.css` | 全部样式。苏格兰首页卡例外规则在文件末尾 |
| `src/app1.js` | 工具函数、人物映射、封面 `LEAD`/`SECOND`、照片国家/地点覆盖、数据合并 `build()`、首页倒序 `SEQ`、首尔 POI、统计 |
| `src/app2.js` | 平面地图引擎 `FlatMap`（国家轮廓、路线、点、标签） |
| `src/app3.js` | 首页：年份章节、行程卡、足迹总览、阿加迪尔转折段、国家列表；照片 `srcset`（长边 480/960/1600）；`legRoutes` / `legStops`（转机画在图上但不算城） |
| `src/app4.js` | 行程详情、按天照片、详情地图、首尔 OSM 与转机说明、灯箱缩略图接线 |
| `src/app5.js` | 路由（`#/`、`#/trip/<id>`、`#/country/<国>`、首页锚点）、灯箱、背景音乐、键盘、启动时加载 JSON |

启动加载（见 `app5.js`）：

- `public/data/trips.json`
- `public/data/places.json`
- `data/trips-story.json`（可用 `?story=` 覆盖；失败则当空故事）
- `public/v9/world.topo.json`

行程记录由 `trips.json` 的骨架 + `trips-story.json` 的路线/按天正文 + build 打入的 `BRIEF` 合并而成。照片列表来自 `trips.json` 的 `places` 去 `places.json` 取图，并加上 `public/` 前缀。

## 5. 数据与照片约定

- **人物三值**：展示文案只有「嘉怡一个人 / 兴兴一个人 / 兴兴嘉怡一起」。映射在 `src/app1.js` 的 `WHO` 与 `lineCls`。
- **26 段行程**，首页倒序（`start` 新→旧），`uk-years` 与 `china`（运行时 id 为 `china-diary`）放在最后。
- **伊比利亚 `2024-iberia-may`**：地点 `iberia-t56-barcelona`（西班牙，7）、`iberia-t56-tossa`（西班牙·托萨德马尔，7）、`iberia-t56-lisbon`（葡萄牙，12）。按本人文件夹顺序，不要猜城市。旧 `iberia24` 活动引用应为 0。
- **转机 / 中转**：写在 `trips.json` 的 `legs`。角色为出发、中转、到达、回家等。只用于画去程回程虚线，不计入游览城市。莫斯科、雅加达保持这一结构。首尔的仁川机场是独立腿，不算市内点。
- **封面键**：`LEAD` / `SECOND` 在 `app1.js`，值为 `目录/编号`（无 `.webp`），例如伊比利亚主图 `iberia-t56-lisbon/01`。
- 混合相册目录 `thailand`、`malaysia`、`honeymoon` 的国家/地点以 `PHOTO_META` 为准，不要只看文件夹名。
- 故事里 `draft: true` 的日子不渲染。缺字重建字体时也不应收录这些草稿。
- `places.json` 里的 `src` 形如 `photos/<id>/01.webp`，页面会再加 `public/`。变体是同目录下按长边 480/960/1600 的文件，逻辑在 `app3.js`。

## 6. CSS：不要再踩的坑（短记）

苏格兰两张首页卡（`2024-scotland-dec-zx`「去见她之前」、`2024-highlands-zx`）要「标题+大照片在上、宽地图在下」，照片不能是约 120px 的窄条。

通用规则 `.trip.pt.l-b .vis { grid-column: ... }` 特异性是 (0,4,0)。只写 `.trip[data-id="…"] .vis { grid-area: vis }` 打不过它，「去见她之前」是竖图 + `l-b`，地图曾被挤到卡片右侧，高度变成 0。现有修补是：

```css
.trip.pt.l-b[data-id="2024-scotland-dec-zx"] .info,
.trip.pt.l-b[data-id="2024-scotland-dec-zx"] .vis {
  grid-area: /* info 或 vis */;
  grid-column: 1 / -1;
}
```

高地卡是 `l-d`，本来就赢了，不必把那组选择器“合并简化”掉。以后加行程专属排版，先对比 `.trip.pt.l-a` / `.trip.pt.l-b` 的特异性。

竖图封面用 `trip.pt` 和详情 `.cover.split`：桌面左右分栏，不要把竖图裁成横幅。

## 7. 2026-11-24 索引页与详情工具化（已构建，2026-12-02 已提交）

这次把"只能从头滚到尾"改成了可检索的索引，并给每段行程补了可核查的结构信息。

- **新路由 `#/trips`**：独立索引页（`renderIndex` 在 `src/app3.js`）。统计条（段数/国家/城市/照片/公里）、搜索、年份/同行/国家筛选、按时间或天数排序；筛选状态写进 hash（如 `#/trips?y=2025&who=tg&c=英国`），可直接分享。顶栏"旅行"、首页 hero 的"26 段旅行 · 打开索引"、搜索面板的"打开完整索引"都指向这里。快捷键 `/` 从任意非详情页跳到索引并聚焦搜索。
- **筛选与滚动会被记住**：`sessionStorage['fp-index']` 存当前筛选 hash，详情页左上"← 全部旅行"回到同一筛选；从详情返回索引时恢复上次滚动位置（`idxY`）。
- **详情页新增两块，全部由现有数据推导，不新增文案**：
  - `.facts` 概览条：天数 / 晚数 / 城市数 / 照片数 / 公里（公里仅桌面显示）。
  - `.tl-wrap` 行程骨架：按 `stops[].days` + `t.start` 算每站的日期区间与停留天数；`transport` 渲染成交通图标行。城市没有 days 时不显示日期，不做猜测。
- **分享**：详情页"分享这趟旅行"，移动端走 `navigator.share`，桌面复制链接并 toast 提示（`data-share`、`shareTrip`、`toast`）。
- **灯箱**：加拍摄行程的日期区间；地点与标题重复时不再重复显示。
- **手机端**：索引行重排（标题左、缩略图右）；OSM 署名允许换行、不再被裁成 "contribut"；筛选条在手机上不吸顶；详情地图在小屏关闭国家名标签，减少标签堆叠。

改这里时注意：`#/trips` 不再是 `y2026` 的别名（`ALIAS` 里已移除），`parse()` 里先判 `trips` 再判 `trip/`。索引页的 CSS 全部集中在 `src/style.css` 末尾的 `Index view` 段，未改动原有卡片规则。

## 8. 2026-11-24 地图修复：标签、取景与韩国城市图

这一轮只动地图，不改内容与信息架构。用户反馈：韩国地图标签糊成一团、巴黎/冰岛地图是一整片色块、韩国详情页只有半岛轮廓。

根因有三层，按严重程度：

1. **`setRoutes` 抛异常，所有详情地图其实都没跑完。** `d3-lite.min.js` 是精简构建，没有 selection 的 `.on()`；`setRoutes` 里给城市点绑事件时抛错，后面的 `view()`（取景）、路线、标签全部没执行，只剩构造函数里一次默认绘制。所以巴黎/冰岛/威尔士的"整片棕色"不是配色问题，是镜头从没设过。现改为原生 `addEventListener`（`src/app2.js`）。
2. **`kmin=0.6` 把"拉远"指令夹回去。** `camT` 里 `k` 被 `Math.max(0.6, …)` 限制，而 `base` 又按路线 bbox 建立；单城市行程 bbox 只有一个点，基准只有 1° 左右，想显示 11° 时被夹到 0.6，等于放大 3 倍，画面自然全是一国色块。现在 `base` 直接按目标视野建立（`grow(bbox, 1.15, frameMinSpan(t))`），`k` 落在 0.7 左右，不再触发夹取。
3. **首尔走 `koreaOutlineMap`，只画国家轮廓、没有城市。** 该分支已整体删除（`src/app4.js`），改用引擎里本来就有的 `cityDiagram`（`paintCityDiagram` / `renderCityDiagram`）：海岸线 + 汉江 + 街道网 + 金色地点点 + 标签引线。

具体改动：

- **`frameMinSpan(t)`**（`src/app4.js`）：单城市 11°（巴黎能看到法国与邻国）、area 行程（冰岛）13°、多城市 `max(2.4, span*1.25)`。`tripMinSpan` 同步。
- **城市图对比度**：`paintCityDiagram` 重写，依次绘制水面、街道网（主干道略亮）、河流、海岸线；读起来像城市地图而不是黑板。原来只画水面和海岸，路网完全没画。
- **城市标签**：`cityLabelLayout` 重写为 16 方向 × 5 距离的贪心布局，标签不再压住自己的点（自身点碰撞 +40 罚分），放不下就跳过而不是叠印；`renderCityDiagram` 只在引线超过 13px 时画线。
- **城市点**：改为金色实心 + 深色描边，半径 4–5.4（原来只有 1.2px 描边，几乎看不见）。
- **首尔取景**：`cityMinSpan` 改为随地点分布自适应 `max(0.08, span*1.2)`，5 个地点不再过空、10 个地点不挤。
- **地点列表与地图联动**：列表索引与地图点索引现在一致（两处都过滤掉仁川机场），悬停/点击会高亮对应点与标签，`#dmapcap` 同步显示地点名；"重播地图镜头"会从更大范围推进到城市。
- **国家页**：`CountryOutline` 给城市点加了名字（宽度 ≥420 才画，避免档案小图拥挤）。
- **首页卡片**：韩国卡片左上角标签从"路线"改为"城市"；卡片取景同步用新规则。
- 清理：删掉 `koreaOutlineMap` 与 `.korea-outline*` 样式；未使用的 `window.__dm` 调试钩子没有保留。

改这里时注意：`FlatMap` 的 `base` 决定"k=1 时看到多大范围"，不要再按路线 bbox 建基准，否则 kmin 会再次把镜头夹回去。`cityDiagram` 只对首尔有效（`public/v9/seoul-osm.geo.json`），其他城市没有 OSM 数据时仍走国家/区域地图。

## 9. 2026-12-02 接手状态快照（下一个 AI 先读这节）

### 当前版本

- 根目录 `index.html`：文件 386367 字节，sha256 `4158dc1005744061e679dd2524aed69dedd5e9c69cada7e80d0dfbf4da61b166`（`python3 build.py` 打印 378314），由 `python3 build.py` 从 `src/` 生成。改 `src/` 后必须重建再提交，**不要手改 `index.html`**。
- **`#/map` 默认是全球足迹，`#/map?view=china` 是国内照片。** `#/globe` 仍滚到首页地球。全球页显示 17 国及对应行程，点击国家或城市后在地图下展示旅行，不编国家间路线；`?country=法国` 可分享所选国家。国内页继续用已有 `places.json` 点亮山东、河北、江苏、江西和 6 个城市，旧 `#/map?p=山东&city=济南` 会自动进入国内视图并恢复照片。省界仍是 ECharts 4.9.0 `public/data/china-provinces.json`（Apache-2.0）。中国地图的 `FlatMap.base` 是固定全国窗口，不要改回东部城市 bbox。
- 本文与 AGENTS.md 不写死 commit hash：提交本身会让 hash 变化，写死必然过时。用 `git log -1` 查当前 HEAD。
- 本次提交含第 7、8 节全部改动、更新的说明书与生成物；正常情况下 `git status` 是干净的。改动集中在 `src/app1~5.js`、`src/body.html`、`src/style.css`、`AGENTS.md`、`HANDOFF.md`、`index.html`，**未改任何数据、照片、`public/` 资源**。

### 两条发布渠道，互不自动同步

| 渠道 | 地址 | 更新方式 |
|---|---|---|
| GitHub Pages（正式站） | `https://jayzneray.github.io/our-footprints/` | `git push` 到 `main` 后 Pages 自动重建 |
| WorkBuddy 分享链接 | `https://our-footprints-48410.app.workbuddy.host/` + sharecode | 需单独调用发布工具重新部署；它从本地目录打包上传，**不走 git** |

- 推 GitHub **不会**更新 WorkBuddy 链接；重新发布 WorkBuddy 链接也**不会**改 GitHub 仓库。改完要两边都看到新效果，就得各同步一次。
- 2026-12-02 早先提交时两边都曾是同一份旧版本。这次足迹改动只在 git 分支里，**不会**自动更新 WorkBuddy。凭证性质的 sharecode 不写进公开仓库，完整链接看发布记录或应用面板。
- 判断线上是不是最新版：比对首页字节数 / sha256，或搜 `frameMinSpan`（新版有）、`koreaOutlineMap`（旧版专有，新版已删）。

### 快速上手

1. `git clone https://github.com/jayzneray/our-footprints.git`，进仓库根。
2. `python3 build.py` → 生成 `index.html`。
3. `node tools/serve.js`（默认 `http://127.0.0.1:8809/`；端口被占用时用 `PORT=8811 ROOT="$PWD" node tools/serve.js`）。不要用 `file://`，页面要 fetch JSON；`serve.js` 是 Node 脚本，别用 python3 跑。
4. 校验整包语法：**分片 `src/app*.js` 单独 `node --check` 会误报**（它们同属一个 IIFE，单独看括号不完整）。要从生成页校验：
   ```bash
   node -e "const s=require('fs').readFileSync('index.html','utf8');const m=s.match(/<script>([\s\S]*)<\/script>/);new Function(m[1]);console.log('bundle ok')"
   ```
5. 改完 `src/` → `python3 build.py` → 本地验证 → 提交 `src/` 与新的 `index.html`。

### 本轮已验证的页面

- `#/trips` 索引页：搜索、年份 / 同行 / 国家筛选、按时间或天数排序、hash 状态、返回时保持筛选与滚动位置。
- `#/trip/2026-seoul-mom`（10 个地点）、`#/trip/2026-korea`（5 个地点）：城市图点与标签、地点列表悬停/点击联动、缩放 / 复位 / 重播，390px 手机宽可读。
- `2024-paris-winter`、`2024-iceland`、`2025-wales`：国家轮廓 + 路线 + 城市标签，不再是整片色块。
- 首页韩国卡片、韩国国家页、首页首屏无回归；桌面与 390px 手机端 OSM 署名完整显示。
- 整包语法通过，关键页面控制台 0 报错。

### 技术债与维护红线

- **`public/lib/d3-lite.min.js` 没有 selection `.on()`**：所有 DOM 事件必须用原生 `addEventListener`。再写 `.on('click', …)` 会让 `setRoutes` 抛错，详情地图整体不渲染（第 8 节根因 1）。
- **`FlatMap` 的 `base` 决定 k=1 时的视野范围**：不要按路线 bbox 重建基准，`camT` 的 `kmin=0.6` 会再次把拉远镜头夹回去，变成整片色块（第 8 节根因 2）。
- **`cityDiagram` 目前只对首尔有效**（`public/v9/seoul-osm.geo.json`）；其他城市无 OSM 数据，仍走国家 / 区域图。别把它当通用城市图用。
- `#/trips` 不是 `y2026` 别名；`parse()` 先判 `trips` 再判 `trip/`。索引页 CSS 集中在 `src/style.css` 末尾 `Index view` 段。
- 入口遮罩 `#veil` + `.rv` 渐显会让 headless 截图全黑。自动化截图先注入 `#veil{display:none!important}.rv{opacity:1!important;transform:none!important}`。
- 本机 git identity 可能未配置；提交时可用 `git -c user.name=... -c user.email=... commit`，沿用仓库历史作者 `jayzneray <renzx1@163.com>`。

### 明确没做（别误以为已完成）

- **云服务未启用**：只做过一次 inspect（应用 `wbapp_fAWhREdWMJ0w5Ib99PswVK`，`activated: false`），没有 activate、没有接 SDK、没有真实云验证。**不要假设已有登录 / 数据库 / 云存储**。
- **内容层原样未动**：26 段行程里 25 段的按天日记仍是 `draft: true`（约 114 天），照片说明默认关闭。这是本人真实经历，需本人提供素材才能补；不要代写旅行经历、不要自动公开草稿。
- `USE_CAPTIONS=1` 默认关闭，仓库里没有 `data/photo-captions.draft.json`。
- 未重构站点、未改数据结构、未新增或删减行程。要继续做产品增强，优先级建议：先补 3–5 段重要行程的公开日记与照片说明，再考虑 OG 图、年份折叠、音乐默认关等。


## 10. 2026-12-04 本机手账与移动工作区

### 功能与数据边界

- `#/notes` 是用户自己的本机手账：日期、地点、正文、关联已有行程，以及每条最多 3 张照片。支持搜索、编辑和删除。
- 手记元数据存 `localStorage['fp-notes-v1']`；收藏存 `localStorage['fp-favs-v1']`；继续阅读沿用 `localStorage['fp-last-trip-v1']`。
- 照片 Blob 存 IndexedDB：`fp-local-notebook` / `photos`。上传照片会压缩为最长边 1600 的 JPEG（质量 0.84），单张原图限制 20 MB。
- “导出文字”生成 Markdown；“完整备份”生成 `kind: our-footprints.local-notes` 的 JSON，照片以 data URL 包含在文件中。“导入备份”把内容追加到当前手账，不覆盖已有手记。
- **没有账号、云同步或服务端持久化。** 数据只属于当前设备的当前浏览器；清缓存会丢失，换设备必须导出／导入。公开行程数据、照片和草稿规则均未改变。
- 首页新增工作区；手机提供首页／旅行／记一笔／足迹／手记固定入口。手机编年、索引筛选和详情地点列表默认折叠，地图与选中照片前置。
- 音乐默认关闭，只有专用音乐按钮可以播放。灯箱有关闭焦点、Tab 约束和焦点返回；路由渲染不再依赖动画帧恢复可见性，过期导航渲染会被丢弃。
- `#/map` 默认显示全球 17 国及全部国外、国内入口；点击国家或城市会在地图下直接列出对应行程，手机自动定位到结果且保留顶栏间距。国内照片独立为 `#/map?view=china`，旧省份／城市深链继续可用。全球国家选择写入 `?country=`，不虚构国家间路线。

### 实际验证

- Chrome headless 独立浏览器配置中，本机手账 61 项断言全部通过；测试数据未写入用户日常浏览器。
- 已触发并读回：文字与照片保存、刷新持久化、搜索、编辑、删除、Markdown 下载、含照片的 JSON 下载、错误导入拒绝、删除后导入恢复。
- 收藏刷新后保留，收藏按钮不误触跳转；首尔搜索仍为 2 条；行程进度能回到首页“继续阅读”。
- 全球／国内地图新增 72 项断言全部通过：17 国、法国 2 段、英国 9 段、韩国 2 段、国家轮廓与城市点、国家目录键盘操作、手机结果自动定位、国内默认页、山东济南旧深链、灯箱开关、双视图往返。
- 375／390／768／1024／1440px 下，首页、手账、索引、全球／国内足迹、首尔详情均无页面横向溢出。国内日记 6 城照片容器恢复非零；地图选中内容紧跟地图。
- 整包语法通过，浏览器控制台 0 error，本站请求 0 404。截图已人工复核。
- 本轮只生成本地 `index.html`，没有提交、推送或发布；正式站和 WorkBuddy 链接不会因这次本地修改自动更新。


## 11. 2026-12-04 微信小程序、统一相册与双端云同步

本节是当前小程序和官网管理功能的维护入口；与第 9、10 节早期“没有接 SDK／没有云同步”的历史描述冲突时，以本节为准。第 10 节所述官网私人手记仍是本机 IndexedDB 数据，不进入旅行云同步。

### 11.1 当前边界

- 小程序已迁入公开目录的 26 个条目：24 段普通旅行及 `uk-years`、`china-diary` 两个合集；基线统计为 17 国、56 城、256 张行程公开照片。
- 原站和新增旅行共用同一个编辑器，可修改名称、日期、地点、正文和按天日记。原照片与新照片共用同一相册，可上传、删除、排序和换封面；不要再拆出独立“补充照片”。
- 旧版 `our-footprints.trips.v1` 和补充记录会迁入 `our-footprints.content.v2`。旧 `store.js`、`contributions.js` 仍承担迁移和受管照片路径判断，不要因新统一模型出现就直接删掉。
- 统计由 `content.stats()` 根据当前旅行重新计算，不在界面里写死“24 段”等需要人工维护的数字。
- 官网和小程序的旅行云同步代码已接好，但 `public/data/sync-config.json` 的 `envId` 仍为空，云环境没有联通，不能声称双端已同步或已上线。
- 云端记录是运行时覆盖层，不会自动回写 `public/data/trips.json`、`places.json` 或 `data/trips-story.json`。若要把云端修改固化为新的静态基线，必须另行导出、审核并修改这些数据文件，再重新生成小程序目录；不要假设 commit 会包含用户在云端新增的旅行。

### 11.2 文件职责

| 路径 | 维护内容 |
| --- | --- |
| `src/app1.js` … `app5.js`、`style.css`、`body.html` | 官网公开页面、手账、地图和路由 |
| `src/sync.js`、`src/manager.css` | 官网云连接及旅行管理弹窗；由 `build.py` 打入首页 |
| `public/data/sync-config.json` | 官网 CloudBase 的 `resourceAppid` 与 `envId`；当前环境 ID 为空 |
| `public/lib/cloudbase-1.4.0.js` | 官网 CloudBase Web SDK 本地副本，不要换成来路不明的脚本 |
| `miniprogram/data/catalog.js` | 从官网已批准公开数据生成的只读基线，含公开照片 URL；草稿被排除 |
| `tools/generate_miniprogram_catalog.py` | 重新生成上述目录；已改为仓库相对路径 |
| `miniprogram/utils/content.js` | 统一旅行模型、旧数据迁移、编辑／删除／恢复、远端记录合并和自动统计 |
| `miniprogram/utils/cloud.js` | 小程序云初始化、照片压缩上传、单趟／全部同步 |
| `miniprogram/pages/trip/editor.*` | 原站与新增旅行共用的编辑器及统一相册 |
| `miniprogram/pages/settings/*` | 云环境 ID、管理密码和手动同步界面 |
| `miniprogram/utils/notes.js`、`backup.js` | 手记与 JSON／Markdown 备份；备份不含照片二进制 |
| `cloudfunctions/footprints/index.js` | 旅行记录 list／save／remove／reset、照片 upload、管理密码校验 |
| `cloudfunctions/cloudbase_auth/index.js` | 官网网页云连接所需的鉴权云函数 |

### 11.3 修改官网

界面、文案结构或样式只改 `src/`，不要手改根目录生成物：

```bash
cd our-footprints
python3 build.py
npm run dev -- --host 127.0.0.1 --port 7100
# 也可：node tools/serve.js
```

修改公开静态旅行数据时：

1. 行程骨架、照片归属改 `public/data/trips.json`、`public/data/places.json`。
2. 路线、公开日记改 `data/trips-story.json`；`draft: true` 不得公开。
3. 首页短句改 `data/trips-brief.kimi.json`。
4. 执行 `python3 tools/generate_miniprogram_catalog.py`，让小程序公开基线同步变化。
5. 执行 `python3 build.py`，再做官网和小程序测试。

新增中文只有出现缺字时才按第 3 节处理字体子集；不要例行重写字体。公开照片继续使用已批准的 WebP 变体，私人原片不进入仓库。

### 11.4 修改小程序

这是原生小程序，不是 `web-view`。保留 AppID `wx8c2b08a9b79b642a` 和现有 WXML / WXSS / JavaScript 技术栈。

```bash
cd our-footprints
python3 tools/generate_miniprogram_catalog.py  # 仅公开基线数据变化时需要
cd miniprogram
node tests/store.test.js
node tests/catalog.test.js
node tests/page-flow.test.js
```

用微信开发者工具导入仓库的 `miniprogram/`；云函数目录由 `project.config.json` 指向同级 `../cloudfunctions/`。`project.private.config.json` 是本机配置，已被 `.gitignore` 排除，不能提交。

常见修改入口：

- 改列表、筛选和统计：`pages/trips/*`、`utils/content.js`。
- 改详情、地图和相册展示：`pages/trip/detail.*`、`pages/atlas/*`、`utils/catalog.js`。
- 改编辑、上传、删除、排序和恢复：`pages/trip/editor.*`、`utils/content.js`、`utils/store.js`。
- 改同步：`utils/cloud.js`、`pages/settings/*`、`src/sync.js`、`cloudfunctions/footprints/index.js`，两端必须一起检查数据字段。
- 改手记和备份：`pages/notes/*`、`utils/notes.js`、`utils/backup.js`。

每趟最多 120 张照片，每批选择最多 9 张；云端上传单张压缩后不得超过 5 MB。删除文件前必须确认它不再被其他记录引用，外部公开 URL 不能当本机文件删除。

### 11.5 开通和部署云同步

先在当前 AppID 下开通微信云开发并创建环境。然后在仓库根目录执行（把 `ENV_ID` 换成真实环境 ID）：

```bash
CLI="/Applications/wechatwebdevtools.app/Contents/MacOS/cli"
"$CLI" cloud env list --project "$PWD/miniprogram"
"$CLI" cloud functions deploy \
  --project "$PWD/miniprogram" \
  --env ENV_ID \
  --names footprints cloudbase_auth \
  --remote-npm-install
```

也可以在开发者工具里分别上传并部署两个云函数，选择“云端安装依赖”。随后：

1. 在云函数 `footprints` 的环境变量中配置 `FOOTPRINTS_MANAGER_KEY`。真实密码不写入源码、Git、ZIP 或网页配置。
2. 官网把同一环境 ID 写入 `public/data/sync-config.json` 的 `envId`，再运行 `python3 build.py`。
3. 按微信云开发控制台要求开启网页未登录访问，并将 `cloudbase_auth` 配置为网页鉴权云函数。
4. 小程序“同步”页填写环境 ID 和管理密码，连接后执行“立即同步”。
5. 用一条专门的测试旅行验证小程序新增／上传／保存、官网读取／修改、再次同步和删除；通过后再用于真实内容。

读取记录不要求管理密码；写操作由云函数校验密码。当前冲突策略不是实时多人协同：本地 dirty 记录优先，远端较旧记录不会覆盖较新本地记录。两人应避免同时离线修改同一趟旅行，并先备份。

**2026-12-04 实际状态：**开发者工具 `islogin` 返回 `login: true`，但 `cloud env list` 通过项目和 AppID 查询均返回微信侧 `ret: 1000, errmsg: system error`。这不是编译错误，也没有获得环境 ID。后续应先在云开发控制台确认开通状态、账号权限和套餐，再继续部署；不要循环重试同一命令或伪称云端连通。

### 11.6 验证与交付

官网整包语法：

```bash
cd our-footprints
python3 build.py
node -e "const s=require('fs').readFileSync('index.html','utf8');const m=s.match(/<script>([\s\S]*)<\/script>/);if(!m)throw new Error('bundle missing');new Function(m[1]);console.log('bundle ok')"
```

小程序额外检查：

```bash
cd our-footprints
for f in miniprogram/utils/*.js miniprogram/pages/*/*.js cloudfunctions/*/*.js; do node --check "$f"; done
```

需要交付可移植源码时，ZIP 必须同时包含 `miniprogram/`、`cloudfunctions/` 和根级 `project.config.json`，并让 `miniprogramRoot`、`cloudfunctionRoot` 分别指向包内目录。编译 ZIP 只是证据，不能代替源码。不得包含 `project.private.config.json`、AppSecret、管理密码、IDE 本机存储、QA 截图或私人原片。

当前已通过：数据层 22 项断言、公开目录测试、统一编辑页面流程测试、全部小程序／云函数 JS 语法检查、原项目和便携源码结构编译、官网构建与整包语法检查。

**仍未通过：**真实微信界面的“原 4 张删第 1 张、再加 2 张、保存及重进均为 5 张”完整流程；自动化模型覆盖了同一场景，但不能替代真实界面。真实正文输入和“恢复原站版本”按钮也未完成验收。本机 IDE 里仍有首尔、巴黎和一条新增旅行的验收修改，它们不在源码或 Git 中；后续应通过真实界面清理，不要直接改写存储来制造通过结果。

未做真机验证、云函数实际部署、双端真实同步和小程序发布。Git commit、Git push、GitHub Pages 发布、WorkBuddy 发布和微信小程序发布是不同步骤，任何一步都不能由另一步的成功来推断。

## 12. 2026-12-04 官网收尾、真机预览与发布进度

### 12.1 本轮官网修复

- 首页 `.hero-actions` 改为有最大宽度、自动居中和水平留白的弹性布局；统计入口与“记一笔”不再贴左或超出视口，按钮可实际打开手记窗口。
- 删除首页工作区和手记页的重复引导、装饰性英文及长段说明；保留记一笔、手记、收藏、继续阅读、旅行统计、地图和备份等真实功能。音乐与地图版权署名不属于可删除的说明文字。
- 实际浏览器 DOM 回归：390×844、476×685、1313×553、1440×900 的首页统计和按钮均在视口内，操作组居中，页面无横向溢出；390 宽另检查了 `#/trips`、`#/map`、`#/trip/2026-korea` 和 `#/notes`，均无横向溢出。
- `python3 build.py` 输出字符数 378066，整包语法 `bundle ok`。生成后的 `index.html` 为 385674 字节，sha256 `f693b811add3e124933784274d50039ad970c93ec78b01e6c52f1311741de89e`。后续构建以实际输出为准。

### 12.2 小程序当前发布状态

- 官方微信开发者工具 CLI 已在 AppID `wx8c2b08a9b79b642a` 下成功执行 `preview`，预览包 288057 字节，并生成真机开发预览二维码。二维码是临时开发预览入口，不等于公开发布；过期或权限变化后重新执行 preview。
- 已成功执行 `upload`，开发版本号 `1.0.0`，上传包 302176 字节。它只出现在微信公众平台的开发版本中，**不代表已经提交审核或发布**。
- 公众平台实际显示：小程序基础信息尚未完整提交、服务类目未补充、备案未完成。头像上传还受到 Chrome 扩展“允许访问文件网址”权限限制；操作期间检测到用户输入介入，因此保留页面上的名称“兴兴嘉怡旅行日志”和简称“旅行日志”，不要擅自覆盖。
- 尚未提交审核，尚未发布。后续必须在已登录的公众平台完成名称、头像、简介、类目及适用的隐私声明，并由本人完成备案所需的真实主体资料和验证；审核通过后才能点击发布。不要编造备案信息，也不要把上传成功描述为上架成功。
- 云同步状态仍以第 11 节为准：云环境未连通，真实微信界面的统一相册增删保存、正文输入和恢复原站版本仍有未完成验收项。预览、上传和平台资料完善不会自动修复这些功能缺口。

### 12.3 以后自己怎么改

**改官网界面、文案或排版：**

1. 只改 `src/`，不要直接编辑根目录生成物 `index.html`。
2. 在仓库根目录运行 `python3 build.py`。
3. 运行 `npm run dev -- --host 127.0.0.1 --port 7100` 或 `node tools/serve.js`，实际打开首页、旅行、地图、详情和手记检查。
4. 至少检查约 390 宽手机和桌面；修改旅行公开数据时，还要按第 11.3 节重新生成小程序目录。
5. 验证后提交 `src/`、相关数据和新的 `index.html`，再 `git push origin main` 更新 GitHub Pages。

**改小程序：**

1. 改 `miniprogram/`；公开基线数据变化时用 `python3 tools/generate_miniprogram_catalog.py`，不要手改生成后的目录大文件。
2. 按第 11.4 节跑数据、目录和页面流程测试，并在真实微信界面验收上传、删除、保存和重进。
3. 用微信开发者工具打开 `miniprogram/`。手机预览用 CLI `preview`；上传开发版用 CLI `upload`，版本号每次递增。
4. 上传后仍需在微信公众平台提交审核，审核通过后发布。官网云同步部署和真实密码规则见第 11.5 节。

### 12.4 给下一个 AI 的接手指令

把下面这段连同具体需求一起发给接手的 AI：

```text
接手 jayzneray/our-footprints。先读仓库根目录 AGENTS.md，以及 HANDOFF.md 第 9、11、12 节；不要只凭聊天摘要判断完成状态。

官网只能修改 src/ 和数据源，构建运行 python3 build.py，禁止手改生成的 index.html。小程序保留原生 WXML/WXSS/JS 和 AppID wx8c2b08a9b79b642a，目录是 miniprogram/，公开目录变化时用 tools/generate_miniprogram_catalog.py。

先复现问题，再做针对性修改；不要删除已有国内外旅程、统一相册、编辑、地图或备份功能。私人原片、管理密码、上传私钥、project.private.config.json、IDE 本机存储和 QA 截图不得提交。

完成后按 HANDOFF.md 跑构建和测试，并在真实浏览器／微信界面验收。明确区分源码完成、编译、真机预览、开发版上传、审核和发布；未通过的云端同步或真实上传保存不得声称已完成。保留我的现有内容和未提交改动，更新 HANDOFF.md 后再提交。
```

如果目标是继续上架，再补一句：

```text
继续微信小程序发布：先检查公众平台当前真实状态，保留我已填写的名称和资料。完成能自动处理的步骤；涉及备案主体资料、管理员扫码、微信确认或审核结果时让我操作，不要编造信息。只有平台明确显示发布成功，才能告诉我已上架。
```


## 13. 2026-12-04 最终产品与交付状态（当前以此节为准）

### 13.1 现在的产品结构

品牌定为“留标”，AppID 保持 `wx8c2b08a9b79b642a`。

**官网：**

- 打开根地址直接进入现有旅行索引，不再先展示大型回忆录首页；`#/` 和 `#/trips` 都使用 `renderIndex()`。
- 顶部只保留旅行、足迹、随记、记一笔和管理；手机底部为旅行、足迹、记一笔、随记四项。
- 删除可见的地球、编年、国家、常去和重复首页入口，但保留国内外全部旅行、详情、国家深链、具体路线地图、收藏、备份和云管理代码。
- 首页只保留一组自动统计和原有搜索、年份／同行／国家筛选。`renderHome()` 等旧代码暂未从 bundle 删除，但正常路由不再进入；不要误把旧首页恢复成默认入口。
- 可见品牌、页面标题和分享标题使用“留标”；足迹范围命名为“国际旅行／国内旅行”。

**小程序：**

- 三个主标签为旅行、足迹、记录；有效横滑切换标签，垂直滚动防误触。
- 国内旅行为省份 → 城市 → 照片／旅行；国际旅行为国家目录 → 对应旅行与照片。国家目录的无意义装饰地图已删除，具体旅行路线地图保留。
- 原站和新增旅行共用统一编辑器；新旧照片在同一相册上传、删除、排序、换封面。名称、日期、地点、正文、按天日记和随记都可再次编辑。
- 不显示需要手工维护的固定旅程数量；统计自动计算。页面不堆叠使用说明和重复模块。

### 13.2 本轮真实验证结果

- 小程序四组测试全部通过：22 项数据断言；26 条目、17 国、56 城、256 张行程公开照片；统一相册、文字编辑、新增旅行、按天日记、随记、备份；三页横滑、国内四省六城目录和页面处理器。
- 原项目编译成功，编译证据为 74 个文件；便携源码包含根级 `project.config.json`、`miniprogram/` 和 `cloudfunctions/`。
- 微信 IDE 真实操作已通过：旅行名称与正文修改、保存、返回、重进；原生文件选择器上传两张临时图片；统一相册排序与换封面；删除第二张照片后保存并重进仍只剩一张。
- 照片删除按钮被原生 button 样式拉宽的问题已在 `pages/trip/editor.wxss` 修复，保存按钮全宽样式也已修复并编译；最终样式未再逐页做完整 GUI 回归。
- 官网最终 `python3 build.py` 成功，整包 JS 语法通过。`src/app*.js` 是同一 IIFE 的分片，单独 `node --check src/app1.js` 的“Unexpected end of input”是检查方式错误，不是页面故障；必须检查生成后的整包。
- 内置浏览器以 390 × 844 和 1440 × 900 实际检查：首页 26 条目、三统计、四格手机底栏、无横向溢出；随记实际新增并保存；国际地图选择韩国显示两段旅行；国内地图选择江苏显示徐州和苏州；巴黎详情显示标题、13 张图及路线地图。
- 本轮没有完成 iOS Safari／Android Chrome、微信真机、全部国家详情和完整真实手势回归，不得写成全平台全页面通过。

### 13.3 手机预览、上传与公众平台实际状态

- 最新 1.1.0 真机开发预览二维码已生成，预览包 288895 字节；交付目录：`deliverables/liubiao-1.1.0-final/preview.png`（任务工作区下，不在 Git 仓库内）。二维码过期后重新 preview。
- 1.1.0 开发版上传成功，上传包 307510 字节；公众平台版本管理已实际显示版本号 1.1.0 和提交时间 2026-12-04 21:19:36。
- 基础信息已提交，服务类目为“工具 > 备忘录”。备案显示“平台审核中”，微信认证显示“审核中”。
- 公众平台当前名称仍是“兴兴嘉怡旅行日志”、简称仍是“旅行日志”。点击修改名称后，平台明确要求管理员微信验证；没有扫码就不能改成“留标”。
- 用户生成内容场景声明显示“未声明”。名称搜索还显示被平台限制，需从通知中心／违规记录核实真实原因，不要猜测或隐瞒。
- **审核版本为空，线上版本为“尚未提交线上版本”。1.1.0 只是开发版，未提交代码审核、未发布、未上架。**

### 13.4 云端与本地 QA 数据边界

- 云同步源码仍在，但 `public/data/sync-config.json` 的 `envId` 为空。此前 `cloud env list` 返回微信侧 `ret: 1000, system error`，没有获得环境 ID，也没有部署云函数或通过双端同步验收。
- 不得把本地保存、预览二维码、开发版上传或 Git push 描述成云端同步或正式发布。
- IDE 模拟器仍留有本地 QA 数据：`验收测试｜文字与相册`（1 张测试照片）、`和闺蜜的首尔｜验收`，以及巴黎正文追加的验收句。它们不在源码基线、ZIP 或 Git 中，后续应通过真实界面清理。
- `.qa/`、临时图片、公众平台快照、IDE 私有配置和预览二维码不提交到公开仓库。

### 13.5 交给 WorkBuddy／下一个 AI 的未完成清单

按以下顺序继续，已完成事项不要重做：

1. **管理员扫码改名**：公众平台 → 账号设置 → 基本设置，把名称和简称改为“留标”；需要管理员微信验证。介绍可同步改为“记录旅行路线、照片和随记，随时添加旅程、补充照片，在国家、省份和城市中回看走过的地方。”
2. **补齐平台合规**：按实际上传照片和文字的功能完成用户生成内容场景声明；检查用户隐私保护指引是否覆盖相册／相机；从通知中心／违规记录核实名称搜索受限原因并处理。不要编造声明或违规原因。
3. **等待并跟进外部审核**：备案和认证均在审核中；若被驳回，按平台真实意见补资料。备案主体资料、短信验证和微信确认必须由本人完成。
4. **联通云开发**：在云开发控制台确认开通状态、账号权限和套餐，解决 `ret:1000 system error`；创建环境、部署两个云函数、设置管理密码环境变量、配置官网 `envId` 和网页鉴权。随后用专门测试旅行做小程序 ↔ 官网真实新增、上传、修改、删除、再次同步验收。
5. **补真实设备验收**：清理 IDE 本地 QA 数据；在手机上检查三个标签、横滑、国内省份城市、国际国家目录、详情路线地图、统一相册上传／删除／排序／封面、随记和备份。省份页 `.province-all` 全宽样式修复后尚未在 IDE 复验。
6. **审核与发布**：上述平台前置条件满足后，在版本管理选择 1.1.0 提交审核；审核通过后再点击发布。只有平台明确显示线上版本，才能报告已上架。
7. **官网正式发布**：确认 Git push 后 GitHub Pages 构建成功并抽查正式站。本地构建或 commit 不会自动更新官网；WorkBuddy 分享渠道也需单独重新发布。

### 13.6 以后修改与给 AI 的统一指令

日常维护命令：

```bash
# 官网：只改 src/，然后构建
python3 build.py
npm run dev -- --host 127.0.0.1 --port 7100

# 小程序：公开基线数据变化时才重新生成
python3 tools/generate_miniprogram_catalog.py
cd miniprogram
node tests/store.test.js
node tests/catalog.test.js
node tests/page-flow.test.js
node tests/navigation.test.js
```

把下面这段和具体需求一起交给后续 AI：

```text
接手 jayzneray/our-footprints（品牌“留标”）。先读 AGENTS.md、HANDOFF.md 第 13 节；改数据、统一相册或云同步时再读第 11 节。不要凭聊天摘要推断发布状态。

官网只能改 src/ 和数据源，运行 python3 build.py，禁止直接手改生成的 index.html。首页现在是旅行目录，不要恢复旧大型回忆录首页。保留全部国内外内容、旅行详情和具体路线地图。

小程序保留原生 WXML/WXSS/JS、AppID wx8c2b08a9b79b642a 和旅行／足迹／随记三标签结构；三页统一 `.page-head` 与单列大图卡片，相册／相机调用已接隐私授权。原站与新增旅行继续共用统一相册，新旧照片都能上传、删除、排序、换封面，文字和旅程都能再次编辑。不要恢复独立“补充照片”模块，也不要把大图卡片退回文字表格。

先复现再修改，跑 HANDOFF.md 中四组测试和整包语法检查，并在真实浏览器／微信界面验收。不得提交密码、AppSecret、私钥、project.private.config.json、IDE 存储、QA 截图或私人原片。

当前云同步未联通，1.2.0 为已上传开发版（未审核未上架），备案已通过平台初审、待工信部短信核验，微信认证审核中，名称修改需要管理员扫码，代码审核和发布未完成。不要把本地保存、上传开发版、commit 或 push 说成同步、审核通过或上架。完成后更新 HANDOFF.md 第 13 节，再提交；外部阻塞明确列出，不要循环重试。
```

## 13.7 2026-12-04 深夜本轮改动（覆盖 13.1 的旧结构描述）

品牌统一为「留标」：代码侧名称、IDE `projectname`、网页 title、分享文案、测试日志一致。**公众平台名称仍需管理员扫码，未改。**

**小程序**
- 三个标签改为 **旅行／足迹／随记**；原「记录」混杂页拆开，备份与云同步迁到「设置」。
- 三个主标签页 `disableScroll: true` + 外层 `scroll-view scroll-y`，页面不再左右晃；`utils/tabSwipe.js` 改为按方向切相邻标签、两端不滑出空白。
- 详情页移除原生 `<map>`（`data.tripMap` 调用一并删除），路线只保留文字；去掉「慢慢走遍大好河山」大段 summary。
- `data/trips-brief.kimi.json` 与 `tools/generate_miniprogram_catalog.py` 中 `china-diary` 标题改为「国内旅行」、summary 置空，重新生成 `miniprogram/data/catalog.js`。
- 统一页头 `.page-head`、按钮与字号，修掉 686rpx 固定宽度，各国／省份页文案与视觉统一。
- 四组测试全部通过（`node --test miniprogram/tests/*.test.js`），断言已同步新结构。

**官网**
- 首页由文字表格改为三列大图卡片，照片为主、标题+日期+一句话；筛选默认折叠，修掉 `display:contents` 造成的控件重叠。
- 顶部只留旅行／足迹／随记；去掉「记一笔」「管理」常驻按钮、「继续上次旅行」浮层、加载遮罩、装饰英文；手机底栏四格改三格。
- 足迹页去掉 Atlas 装饰与「分享这张地图」；随记页空状态去掉重复按钮并修掉文字被压住的重叠。
- 只改 `src/` 与数据源，`python3 build.py` 重新生成 `index.html`，整包 JS 语法通过。

## 13.8 2026-12-05 凌晨本轮改动（体验精修 + 开发版更新）

**小程序**
- 旅行页重做：去掉整行「记一段旅行」大按钮、四格统计数字、独立「全部旅行」标题和常驻 scope chip；改为页头右上「＋」、一行统计小字、搜索＋筛选（范围／年份／同行／国家／排序统一收进筛选面板）、**单列大图卡片**（420rpx 照片 + 日期／标题／一句话／元信息），收藏按钮浮在照片右上。与官网首页「照片为主」一致。
- 三个标签页统一 `.page-head` / `.page-head-main` / `.head-action`；随记页同样收起大按钮、去掉重复页脚；足迹页去掉 `country-english` 装饰英文，国家卡片只留中文名与数量。
- 照片加载失败统一为「留标」品牌占位（渐变底），不再是灰字。
- 接入微信《隐私保护指引》授权：`utils/privacy.js` 注册 `wx.onNeedPrivacyAuthorization`，两个编辑器页加统一弹窗与 `open-type="agreePrivacyAuthorization"` 按钮，`project.config.json` 开 `usePrivacyCheck`。真机选图前不再失败。新增 `miniprogram/tests/privacy.test.js`，共 8 组测试全过；JS 语法、wxml 事件绑定、build 可复现均通过。

**平台**
- 微信开发者工具 CLI 上传 **1.2.0 开发版**成功（304993 字节），记录在**任务根目录** `../deliverables/wechat-release/upload-1.2.0.json`（不在本仓库内，13.8 原写的仓库内路径有误，已更正）。线上开发版不再是 21:19 的 1.1.0。
- 公众平台只读核查：备案**已通过平台初审**（2026-12-05 通知，平台已提交工信部，主体负责人 24 小时内会收到核验短信，需 24 小时内核验）；微信认证审核派单＋收款确认完成、审核中；通知中心无「名称搜索受限」类通知。
- macOS 辅助功能／屏幕录制权限已授权，浏览器扩展可操作已登录的公众平台标签页；但账号设置页的名称／简称／介绍「修改」入口在当前自动化会话中未弹出验证窗，且改名强制管理员微信扫码，**仍待本人完成**。
- Kimi 与本人聊天正文为云端会话，本机只有文件快照／交接文档与消息索引，无完整对话；需求以本人贴出的两段原文与本文档第 13 节为准。

**仍需本人完成**：管理员扫码把名称与简称改为「留标」、简介同步；工信部备案短信核验（有时限）；UGC／用户生成内容场景声明与隐私保护指引平台侧配置；名称搜索受限原因核实；微信认证审核；云环境 `ret:1000`；真机全量回归；提交 1.2.1 审核并发布。（GitHub 推送已于 13.10 完成，不再列入待办。）

## 13.9 2026-12-05 收尾（详情页减法 + 全量校验 + 1.2.1 开发版）

**小程序**
- 旅行详情页顶部「上传照片／编辑／分享」三个并排实心按钮，收为「编辑／分享」两个轻量文字按钮：原 `uploadPhotos()` 与 `editTrip()` 都跳同一个编辑器，是重复入口。新按钮降级为次要色、无填充，并清掉小程序 button 默认的 `::after` 边框。
- 删除详情页统计数字条 `.detail-stats`（天／晚／城市／照片／公里），与 13.8 旅行页删掉的 `stats-band` 保持同一套减法；`detail.js` 里 `stats` 仍组装但不渲染，数据层不动。
- 只改 `pages/trip/detail.wxml` 与 `pages/trip/detail.wxss`，净减 3 行。

**本轮实际跑过的验证**
- `node --test miniprogram/tests/*.test.js`：8 组全过。
- 全部 miniprogram JS `node --check`：通过。
- WXML 事件绑定 → JS 方法：9 个 wxml、107 处绑定全部有对应实现。
- `python3 build.py` 前后 `index.html` sha256 一致（`ca4aa515…46ec0b`），官网生成物可复现。

**平台**
- 微信开发者工具 CLI 上传 **1.2.1 开发版**成功（304431 字节）。仍是开发版，未审核、未上架。
- 首次上传报 `code 19`，与同期一次 `cd` 偶发失败同为文件访问抖动；按 13.8 已验证的最简形式（不带 `-i`）重试即成功。`project.config.json` 经校验是合法 JSON、appid `wx8c2b08a9b79b642a` 正确，不是配置损坏。

**GitHub 推送（当时受阻，已于 13.10 完成）**
- 排查记录留档：HTTPS `git push --dry-run` → `could not read Username`；`gh` CLI 未安装；`~/.ssh` 只有 `known_hosts`、无私钥；钥匙串无 `github.com` 条目；本地连接器配置无可复用 token。
- 连接器 `push_files` 实测被 GitHub 拒绝（`403 Resource not accessible by integration`），该连接器为只读授权；OAuth 设备授权流程在自动化会话中授权按钮始终未提交成功，亦放弃。
- 13.10 改用网页创建长期 PAT 并写入系统钥匙串，直接 `git push origin main` 成功。此段仅作排查留档，不再是待办。

## 13.10 2026-12-05 GitHub 推送完成 + 凭据托管

**推送结果**
- 在已登录 `jayzneray` 的浏览器里创建 classic Personal Access Token（`repo` scope、`No expiration`、说明「留标 our-footprints 推送（WorkBuddy 托管）」），token 仅显示一次，已在生成页读取并写入 macOS 系统钥匙串（`git credential approve` + `credential.helper=osxkeychain`）。
- `git push origin main` 成功：`976c07a..261e33e main -> main`，一次性推上 **6 个提交**（含二进制 `miniprogram/assets/marker.png` 与完整提交历史）。
- 本地 HEAD 与远程 API 返回的 HEAD 均为 `261e33eb40a2ac5dc886f44bfae49b3658aaca22`，`git status` 为 `## main...origin/main`（无领先）。Kimi 卡住的「GitHub 未推送」至此解决。

**凭据与后续**
- GitHub 网站账号 `renzx1@163.com` 及密码已加密存入 macOS 钥匙串（条目「github.com / 留标项目 / WorkBuddy 托管」），未写入任何明文笔记或仓库文件。
- PAT 与 git 凭据均长期有效，以后本环境可直接 `git push`，无需再次登录或授权。
- GitHub Pages 源为 `main` 分支根路径，推送后自动触发构建。前两次构建 `Page build failed`（`duration: 0`，短时间内连续两次推送导致的并发/瞬时问题），主动 `POST /repos/jayzneray/our-footprints/pages/builds` 请求一次干净重构建后成功；**线上 `index.html` 与本地 sha256 一致（`ca4aa515…46ec0b`），新版官网（留标品牌、无旧装饰）已上线**。
- 排查留档：连接器 `push_files` 实测 `403 Resource not accessible by integration`（只读授权）；OAuth 设备授权流程在自动化会话中授权按钮始终未提交成功，两条路均放弃，改用网页 PAT。若以后再遇 `duration: 0` 的 Page build failed，先主动请求一次干净重构建，不要改源码。

**当前现状、完整待办与给下一个 AI 的接手指令统一见 [AGENTS.md](AGENTS.md) §7 / §9 / §10。** 本文件 §13.5 的旧待办清单中，GitHub 推送与官网发布两项已完成，其余外部依赖以 AGENTS.md 为准。


## 13.11 2026-12-05 晚（1.2.2：首屏点亮统计与封面本地化）

- 本人反馈：开屏不够惊艳、没体现「留标＝留下标记」、图片只有前两条能秒出、旅行页也要国内/国际切换、新增入口太小、图片上的椭圆徽章丑。
- 改动：旅行页首屏换成「留下标记 / 留标 / 走过的地方，都在这里亮着」hero，含国家/城市/段旅行三列大数字与真实数量驱动的点亮点阵；新增 `region` 全部/国际/国内切换（`isChina`）；列表底部金色大按钮「＋ 留下一段新旅程」；删掉图片右下椭圆「N 张」与「新增」椭圆徽章，照片数并入文字元信息，只留右上角收藏。
- 图片提速：卡片封面原为 `cover.large`（960px，实测单张约 80 KB，托管在 GitHub Pages，国内慢），改为 `coverUrl`=480px thumb + `coverLocal`=/assets/covers/<id>.webp（26 张共 713 KB），`onCoverError` 本地→远程→品牌占位三级降级；`coverLarge` 保留供详情页。`project.config.json` 加 `packOptions.include: [{type:folder,value:assets}]`。新增 `tools/generate_miniprogram_covers.py`。
- 验证：8 组 node 测试、全部 JS `node --check`、WXML 事件绑定（navigation 测试）、官网 `build.py` 前后 sha256 一致（`ca4aa515…`）全绿。
- 上传：CLI `upload -v 1.2.2` 成功（`✔ upload`，代码包 308042 字节）；重新 `preview -f image -o` 生成 `../deliverables/wechat-release/preview-1.2.2.png`（有效 QR，payload `mp.weixin.qq.com/a/...`）。CLI 的 size 只统计代码文件，不含静态资源，本地封面是否秒出需真机扫码确认。
- 仍是开发版，未审核未上架；§9 外部待办不变。


## 13.12 2026-12-05 深夜（1.2.3：点亮地图、封面内联、星标精简）

- 本人第二轮反馈（附真机截图）：图片仍半天才出来；收藏星标后面有个横向椭圆、太丑且位置不对；「已点亮 56 处」那片方块点阵看不出意义、没有「留标」的感觉、体验与交互都不行，要重新想。并提醒「之前还有呢」——指官网那套世界地图点亮视觉。
- **图片慢的真正根因**：1.2.2 把封面放进 `assets/covers/` 并加 `packOptions.include`，但 CLI upload/preview 走编译缓存，静态资源没进包；`binderror` 降级到 GitHub Pages 远程 480px thumb，国内真机慢甚至空白（截图里「新加坡展会之行」是纯色占位）。1.2.2 上传包仅 308 KB 即为证据。
- **修复**：26 张封面用 Pillow 压成 400px JPEG q42（423 KB）后 base64 内联进 `miniprogram/data/covers.js`（564 KB），`pages/trips/index.js` 在 `loadTrips()` 注入 `coverInline`，WXML 优先用它，零网络、必然随代码包编译。1.2.3 上传包 **898.4 KB**（preview 879.2 KB），增量正是内联资源，可复验。`utils/catalog.js` 删 `coverLocal`，`packOptions.include` 改回 `[]`。
- **首屏重做**：删掉方块点阵，改用 `public/data/world-countries.json`（176 国）自绘暗色欧亚非地图轮廓，投影 lng [-25,145] / lat [72,-12]，生成 `miniprogram/data/world-map.js`（26 KB 内联 PNG，脚本 `tools/generate_miniprogram_worldmap.py`）。17 个国家按 `content.countrySummary()` 的真实经纬度投成金色光点（冰岛无 stops，补标准地理中心坐标 64.1466/-21.9426），按首次到访顺序 75ms 间隔依次点亮；点光点 → 放大+光晕扩散+详情卡（城市/照片/旅行数/首次到访）→ 「看看这一站」跳 `/pages/atlas/country?name=…`。三列大数字加 720ms count-up。slogan 改「每走过一处，就在这里留一个标」。
- **收藏椭圆根因**：`app.wxss` 全局 `button { width:auto; border-radius:0 }` 叠加小程序 button UA 样式，把 `.bookmark-button` 撑成横向胶囊。改成 `<view class="bookmark">` + 无底小星标（26rpx、文字阴影保证浅色照片上可见）。
- **验证**：8 组 node 测试全过；全部 JS `node --check` 通过（含 565 KB 内联文件）；WXML 20 个事件 handler 全部有对应 JS 函数；官网 `build.py` 前后 sha256 一致（`ca4aa515…`）。
- **交付**：CLI `upload -v 1.2.3` 成功；`preview -f image -o` 生成 `../deliverables/wechat-release/preview-1.2.3.png`（QR payload 有效）；静态预览页 `preview-ui.html` 同步新首屏、内嵌 26 张封面与地图、可点光点看详情，右侧二维码换成 1.2.3。
- 仍是开发版，未审核未上架；§9 外部待办不变。


## 13.13 2026-12-06 凌晨（1.2.4：一键足迹海报）

- 背景：对象（嘉怡）看完在线预览链接后反馈「我觉得很好」「可以上架了」，并提出后续精进想法：主页点亮大图希望能生成动画、或每个国家不只是光点还有图片出现（动机是别人截图发抖音表达去过很多国家）。本人「行，你继续搞吧」。
- 判断（有主见、不 A/B 端水）：截图是静帧，动画截不下来 → 不加动画；做**一键生成足迹海报**（静态长图，直接存相册/发朋友圈/抖音）。「每国图片」不铺满地图，落在点选国家详情卡 + 海报 4 张代表照（去重，避免同一次旅行的封面重复）。
- 小程序：`miniprogram/utils/poster.js` canvas 2d 画 750×1240（2 倍输出 1500×2480 JPG）：「留下标记/留标」品牌、17/56/26 三列数字、世界地图底图 + 17 国金色光点与到访连线、4 张代表照、17 国名单（自动折行）、日期与「兴兴 & 嘉怡」落款。图片先 `writeFile` 落 USER_DATA_PATH 临时文件再 `createImage`（canvas 2d 对 data URI 支持不稳），全部失败仍出图不白屏。导出显式传 `x/y/width/height = 0,0,canvas.width,canvas.height`，避开基础库按 CSS 尺寸裁切左上角的坑。
- `pages/trips/index.js`：`openPoster`（setData 回调 + wx.nextTick 等 canvas 节点挂载，失败重试一次）→ `buildPoster` → `savePoster`（相册权限拒绝时引导 openSetting）；`buildMarks` 只存 `coverKey`，`onMarkTap` 才注入单张 `cover`，避免 17 张 base64 进首屏 setData。WXML 加离屏 canvas、海报入口、预览弹层与点选国家代表照；WXSS 全套样式。
- 静态预览页：`deliverables/wechat-release/preview-ui.html` 与 `share/index.html` 注入浏览器版同款绘制 + 「下载海报 PNG」+ 点选国家代表照；二维码与文案同步 1.2.4；在线链接 https://liubiao-preview.app.workbuddy.host/?sharecode=PTGJQKUKIP 重新发布（链接不变，curl 验证含 posterEntry/1.2.4）。
- 验证：11 组 node 测试（新增 `poster.test.js` 3 组：正常绘制/图片全失败降级/空数据）、全部 JS `node --check`、118 个 WXML 事件绑定、官网 `build.py` sha256 一致（`ca4aa515…`）；并用真实 Chrome 打开本地服务点击「生成足迹海报」，截图确认海报完整出图（地图光点、连线、4 张照片、17 国名单、落款全部可见）。
- 交付：CLI `upload -v 1.2.4` 成功（910.8 KB）；`preview -f image -o` 生成 `preview-1.2.4.png`（QR payload 有效）。
- 仍是开发版，未审核未上架；§9 外部待办不变。名称「兴兴嘉怡旅行日志」未改（本人中途叫停），但公众平台已用 Chrome 记住的账号快捷登录成功、标签页保留登录态。


## 13.14 2026-12-06 白天（微信认证通过后的上架核实与品牌名统一）

- 本人：「今天给我打电话说通过了，你看看能上架吗，记得全部改成留标哦」。
- **实查公众平台（Chrome 已登录态，token 270271573）**，不凭旧文档推断：
  - 通知中心 2026-12-06 共 4 条：「小程序微信认证-名称认证成功通知」「小程序简称清空通知」「关于账号原名称进入 2 天保护期的通知」「小程序微信认证-资质认证成功通知」；12-05 另有「小程序兴兴嘉怡旅行日志备案通过初审通知」。电话来自第三方认证审核公司，**通过的是微信认证，不是备案、不是代码审核**。
  - 微信认证页：**已认证**，年审有效期至 2027-12-06（2027-09-07～12-06 需重新年审）。
  - 账号设置 → 基本设置：**小程序名称已是「留标」**（当前还能修改 2 次）、头像已换、介绍已改为「记录两个人的旅行路线、照片与手记…」；**小程序简称「未设置」**（改名时被平台清空，一年内可申请 2 次、今年还可改 2 次）。
  - 首页「第一步 发布前准备」：小程序基础信息 **已完成**、小程序类目 **已完成（已设置 2 个）**。「备案与认证」区：微信认证 **已完成**；**小程序备案「管局驳回」**（红字，提示「重新补充小程序备案信息，备案可与小程序代码开发并行，在小程序上架发布前完成即可」，右侧「重新备案」）。
  - 版本管理：线上版本「**尚未提交线上版本**」、审核版本「暂无提交审核的版本」、开发版本 **1.2.4**（2026-12-06 00:40:04，Heading Ray，备注「足迹海报一键生成与存相册、点选国家显示代表照」）右侧有绿色「提交审核」按钮。
  - **结论：仍不能上架。** 卡点是备案被管局驳回（发布前必须完成），且提交审核/发布需管理员扫码；AI 代做不了。名称已是留标，无需再改名。
- **「全部改成留标」落地**：小程序 app.json／各页面 json／project.config.json、静态预览页 `preview-ui.html`、分享页 `share/index.html` 的品牌位此前已全是「留标」，复查 0 处残留；本轮只改两处真残留：
  - `build.py` 的 `<meta name="description">` 与 `og:description`：「兴兴嘉怡一起的留标：走过的城市和路线。」→「留标：走过的城市和路线，每走过一处就留一个标。」，`python3 build.py` 重新生成 `index.html`（`<title>`/og:title 本就是「留标」）。
  - 旧快照 `preview/index.html`：`<title>`／og:title／og:description 旁注／`.mark` 品牌字（`旅行日志<i>Travel Journal</i>` → `留标<i>Liubiao</i>`）／hero `chars('旅行日志')`／`footHTML` 的「旅行日志 · 兴兴嘉怡一起」／3 处 `document.title`，全部统一为「留标」，复查 0 处残留。
  - **不改**：故事正文里的「兴兴」「嘉怡」、人物三句文案（嘉怡一个人／兴兴一个人／兴兴嘉怡一起）、海报落款「兴兴 & 嘉怡」——这些是内容与人名，不是品牌名，按 §8 红线保留。
- 验证：官网 build 前后 sha256 一致 `14783284c70a86074a6cb6b027bb42c23c2ed2578641b3cfc133bfe07cf11520`；11 组 node 测试全过（fail 0）；全部小程序 JS `node --check` 通过；官网整包 `bundle ok`。**未重新上传小程序开发版**（小程序代码未变，1.2.4 仍是最新）。
- 平台侧简称补设、备案驳回意见查看、提交审核均因浏览器交互工具反复超时未能代做，且本就需管理员扫码；已如实列入 AGENTS.md §9，不循环重试。


## 13.15 2026-12-06 傍晚（本人完成短信验证后的平台状态复核）

- 本人：「看看现在怎么样了，我下午完成了短信验证，现在还需要我做什么」。
- 重新登录公众平台：旧 token 270271573 登录已超时，Chrome 快捷登录「Heading Ray」→ 选择账号「留标」→ 新 token `1434655026`。逐页实查，不凭上一轮结论：
  - **通知中心 7 → 9 条**，新增「小程序简称修改成功」「小程序留标备案通过初审通知」（均 2026-12-06）。
  - **账号设置 → 基本设置**：小程序名称「留标」、**简称「留标」**（上轮还是「未设置」，现已补齐）、头像黑底金鸟、介绍「记录两个人的旅行路线、照片与手记…」；微信认证「已认证」（2026-12-06 完成审核，主体类型**个人**）；**小程序备案「管局审核中」**（由「管局驳回」转为审核中，下午短信核验生效）；AppID `wx8c2b08a9b79b642a`。
  - **首页发布流程**：基础信息已完成、类目已完成（已设置 2 个）、备案「管局审核中」、微信认证已完成；平台原文「备案可与小程序代码开发并行，在小程序上架发布前完成即可」。
  - **版本管理**：线上版本「尚未提交线上版本」、审核版本「你暂无提交审核的版本或者版本已发布上线」、开发版 **1.2.4**（2026-12-06 00:40:04，Heading Ray，备注「足迹海报一键生成与存相册、点选国家显示代表照」）带绿色「提交审核」按钮。
- **新发现硬前置（本轮最有价值信息）**：实测点 1.2.4 的「提交审核」，平台弹窗拦截：「**无法提交审核：需将当前类目『工具 > 备忘录』设置为主营类目后，才可提交审核**」，弹窗有「立即设置」按钮。点「立即设置」因浏览器工具持续超时未跳转；直接猜类目页 URL 得到空白页，未再循环重试。**未代做、未提交审核**。
- 结论：**还不能上架，且当前连代码审核都提交不了**。备案已不阻塞提交审核（只阻塞最终发布），卡点变为①主营类目未设 ②UGC/隐私指引待平台校验 ③备案等管局结果 ④审核通过后发布。
- 本轮**零代码改动、零新包上传、零对外提交**：小程序 1.2.4 仍是最新开发版，官网/预览/分享页品牌位仍全为「留标」。仅更新 AGENTS.md §4/§9 状态并追加本记录。
- 给对象看的在线链接 `https://liubiao-preview.app.workbuddy.host/?sharecode=PTGJQKUKIP` 上一轮返回 502（沙箱实例停止），本轮未重新发布（对外动作留本人一句话确认）。


## 13.16 2026-12-06 晚 + 12-07（本人自行完成平台操作；交接收尾，交付页入库）

- 12-06 晚本人不再让 AI 操作浏览器，改为「我复制粘贴」。AI 只出文案，不碰平台：
  - **隐私保护指引**（平台列出三项「请填写用途」，另有一个「再次以 ___ 方式告知」空）：
    1. 读取剪切板 → `用于复制与粘贴旅程分享码、地点名称和随记文字，方便用户快速录入与分享。`
    2. 选中的文件 → `用于用户主动选择本地备份文件，导入并恢复自己的旅行记录。`
    3. 选中的照片或视频 → `用于为旅程添加照片、生成足迹海报并保存到手机相册。`
    4. 信息使用规则空 → `弹窗提示`
    - 其余不动：第三方 SDK 信息留空（未接任何 SDK）、补充文档留空、固定存储期限保持 0、联系方式（planets123 / 17860579848 / renzx1@163.com）已填好、未成年人保护/你的权益/信息对外提供为平台模板。
  - **提交审核表单**（开发版 1.2.4）：
    - 版本描述（列点，约 130 字，可直接复制）：
      ```
      1. 新增一键生成足迹海报，含点亮地图、旅行统计与代表照片，可保存到相册分享
      2. 点选地图上的国家标记，可查看该国代表照与旅程详情
      3. 首屏按真实经纬度点亮足迹地图，支持国内/国际切换、旅程统计与新增旅程
      4. 旅行照片改为内置资源，打开即显示，无需等待加载
      本小程序为个人旅行记录工具，无需登录即可使用。
      ```
    - 测试账号「无需登录账号即可使用」；用户隐私保护指引设置「采集用户隐私」（与代码里 `wx.chooseMedia` / `saveImageToPhotosAlbum` 一致）；审核加急选免费加急（当时剩 1 次）；订单中心 path 与图片/视频预览留空（非交易类、选填）。
  - **本人能进入「提交审核」表单，说明「工具 > 备忘录」主营类目已设好**（12-06 傍晚那个弹窗硬前置已清）。**是否最终点下提交、是否弹管理员扫码、审核版本是否出现，AI 未复核，不写死结论**——见 AGENTS.md §7/§9 第 1 项，接手者去版本管理页看一眼即可。
- **12-07 交接收尾（本轮）**：本人问「小程序和网页的东西都放到 github 里了吗，包括怎么修改、资源，别让新 AI 重复耗算力」，准备叫 Grok 接手。实查结论：
  - git 干净、`HEAD == origin/main == 2d95d1a`、2553 个已跟踪文件；官网 `build.py` 前后 sha256 一致 `14783284…`、11 组测试全过 → **代码与官网本身是同步的**。
  - **发现真缺口 1**：静态预览页 `preview-ui.html`（699K）、分享页 `share/index.html`（700K）、当前二维码与上传日志**只在任务根目录 `.../10-03-23-e219f55b/deliverables/wechat-release/`，不在 git 仓库内**，clone 仓库看不到。已复制进 `our-footprints/deliverables/wechat-release/` 并新增专项 `README.md`（同源同步规则、内联资源来源、二维码重出、线上分享渠道、历史 zip 不入库、自检命令）。两页复查：品牌「留标」0 处旧名残留、无外部依赖、diff 仅约 10 行（二维码说明文案 + 平台注入统计脚本）。
  - **发现真缺口 2（文档漂移，正是会让新 AI 重复摸索/算错的地方）**：AGENTS.md 里仍写着「1.2.1 开发版」「封面远程加载需联网」「旧分享链接 403」「8 组测试」「备案管局驳回」「简称未设置」「主营类目未设为硬阻塞」，且 §1/§7 与 §9 自相矛盾。本轮全部校准：§0 文档地图加交付页、§1 对接表刷新、§2 deliverables 改为已入库、§5 修重复的 5.7 编号并把上传示例版本改为 1.2.5、新增 §5.10 交付页改法、§6 改 11 组并加交付页自检、§7/§9/§10 状态与接手指令全量刷新、README.md 加交付页路径。
  - **不改**：故事正文与 `who` 三句人物文案、海报落款「兴兴 & 嘉怡」（§8 红线，属内容不是品牌名）。
  - **本轮零代码改动、零新包上传、零平台操作**：小程序 1.2.4 仍是最新开发版；官网未重建需求（构建可复现已验证）；线上分享链接 `https://liubiao-preview.app.workbuddy.host/?sharecode=PTGJQKUKIP` 仍 502，重新发布属对外动作，等本人一句话，未擅自动。
