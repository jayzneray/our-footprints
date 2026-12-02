# 旅行日志交接说明

本文件说明如何在本仓库里直接修改旅行日志，而不必手改生成后的 `index.html`，也不依赖某台机器上的绝对路径。

- 仓库：https://github.com/jayzneray/our-footprints
- 正式站（GitHub Pages）：https://jayzneray.github.io/our-footprints/
- 正式首页 = 仓库根 `index.html`（生成物）。当前版本：文件 287381 字节，sha256 `81516e02c6878b016e114701efb966342260747841ff5107a891aa04b6766504`（`python3 build.py` 打印字符数 282643）。
- 不写死 commit hash：提交本身会让 hash 变化，写死必然过时。用 `git log -1` 查当前 HEAD。另有 WorkBuddy 分享链接渠道，见第 9 节。

规则摘要见 [AGENTS.md](AGENTS.md)。**接手前先读第 9 节「接手状态快照」。**

## 1. 已测与未测

已测：

- 桌面键盘：进入首页首卡 → 返回 → 再进入；灯箱开关与左右键。
- 桌面视觉复验：「去见她之前」地图在 1320×743 已画出国家轮廓、格拉斯哥—爱丁堡路线和地名；双列大照片；高地行程 7 段路线正常。
- 正式 Pages 已 success；2026-11-24 11:28（Asia/Shanghai）线上浏览器抽检通过，26 张主图 HTTP 200。
- **2026-11-24 / 12-02 补测**：390 宽手机视口已验——首尔城市图点/标签可读、OSM 署名完整换行（旧版被裁成 `contribut`）、索引筛选条不吸顶遮挡；桌面索引页、详情页、地图联动、缩放/复位/重播均通过，控制台 0 报错。逐页清单见第 9 节。

未测：

- 早期记录的两项（390 宽手机视口、OSM 署名贴边）已在上面补测并确认修复，不再是未测项。
- 仍未做：真机验证（iOS Safari / Android Chrome）。自动化只覆盖 Chrome headless 的 1440px 与 390px 视口。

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
# 81516e02c6878b016e114701efb966342260747841ff5107a891aa04b6766504
```

可选环境变量：

- `USE_BRIEF=0`：不把短句打进 `BRIEF`。
- `USE_CAPTIONS=1`：把 `data/photo-captions.draft.json` 打进灯箱。默认关闭，未批准不要开。仓库里默认没有这份草稿。
- `SITE_ROOT`：含有 `public/data/places.json` 的站点根。源码目录和站点目录暂时分开时才需要。
- `OUT`：输出 HTML 路径，默认是 `build.py` 所在目录下的 `index.html`。

威尔士 `2025-wales` 的 `line` 按批准原文整句写入，不会被 20 字裁切；其他过长的 `line` 会在逗号/句号处裁切（构建时会打印 `clipped`）。

本地预览（`tools/serve.js` 是 Node 脚本，不是 Python）：

```bash
node tools/serve.js
# http://127.0.0.1:8809/
# 默认站点根 = tools/ 的上一级（仓库根）。可用 PORT、ROOT 或 SITE_ROOT 覆盖。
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

- 根目录 `index.html`：文件 287381 字节，sha256 `81516e02c6878b016e114701efb966342260747841ff5107a891aa04b6766504`（`python3 build.py` 打印 282643），由 `python3 build.py` 从 `src/` 生成。改 `src/` 后必须重建再提交，**不要手改 `index.html`**。
- **`#/map` 是足迹页，不再是地球的别名。** `#/globe` 仍滚到首页地球。足迹页用已有 `places.json` 点亮山东、河北、江苏、江西，城市来自国内日记的 6 个地点，不编路线、不写日记。省界仍是仓库里的 ECharts 4.9.0 `public/data/china-provinces.json`（Apache-2.0），这次没有新增地图文件。中国地图的 `FlatMap.base` 是固定全国窗口，不要改回东部城市 bbox。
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
