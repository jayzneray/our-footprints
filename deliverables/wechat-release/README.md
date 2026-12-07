# 交付页 · 静态预览 / 分享页（留标）

> 本目录 2026-12-07 起**已纳入 git**（此前只在任务根目录 `.../10-03-23-e219f55b/deliverables/`，clone 仓库看不到）。
> 这里的东西**不是小程序本体**，也**不是官网**：是给不方便扫真机二维码的人（例如家人）在浏览器里看界面用的静态还原页。
> 改小程序正式功能请去 `miniprogram/`，改官网请去 `src/` + `python3 build.py`（见仓库根 `AGENTS.md`）。

## 文件清单

| 文件 | 作用 | 是否可编辑 |
|---|---|---|
| `preview-ui.html` | 本地看的界面还原页：二维码 + 首屏点亮地图 + 旅行卡片 + 点选国家代表照 + 一键生成足迹海报（浏览器版 canvas，可下载 PNG） | **是，源文件** |
| `share/index.html` | 发给别人看的自包含分享页，内容与 `preview-ui.html` 同源，仅二维码说明文案和发布平台注入的统计脚本不同 | **是，源文件，改完要与上一份同步** |
| `preview-1.2.4.png` | 当前 1.2.4 开发版二维码（扫码需先被加为体验成员） | 生成物，用 CLI 重新出 |
| `upload-1.2.4.log` | 1.2.4 开发版上传记录 | 记录，不手改 |

两个 HTML 都是**单文件自包含**：封面（26 张 400px JPEG q42）、世界地图、二维码全部 base64 内联，无外部依赖，双击即可用 `file://` 打开（不需要起服务器）。品牌位全是「留标」，0 处旧名残留。

## 两份 HTML 是同源副本（重要）

`diff preview-ui.html share/index.html` 只有约 10 行差异，只在：

- `share/index.html` 多了发布平台注入的 `<script async src=".../workbuddy-analytics...">`（可保留，不影响功能）
- 二维码下方 `qr-sub` 说明文案不同
- 右下 `side-note` 说明文案不同

**改页面逻辑 / 样式 / 数据时，两份都要改**，否则本地预览和发出去的链接会分叉。建议：先改 `preview-ui.html`，用 `diff` 确认只有上述 3 处差异，再把同样的改动同步到 `share/index.html`。浏览器版海报生成的关键常量两份一致：`W=750, H=1240, S=2`、`MAP={x:40,y:452,w:670,h:394}`、`PH={x:40,y:892,w:670,h:116,gap:12,count:4}`。

## 内联资源从哪来（照片或公开数据变了才要重做）

| 内联内容 | 生成脚本（仓库内） | 产物 |
|---|---|---|
| 26 张封面 base64 | `tools/generate_miniprogram_covers.py` | `miniprogram/data/covers.js` |
| 世界地图 base64 PNG | `tools/generate_miniprogram_worldmap.py` | `miniprogram/data/world-map.js`（投影常量必须与 `miniprogram/pages/trips/index.js` 的 `PROJ` 一致） |
| 旅程目录 | `tools/generate_miniprogram_catalog.py` | `miniprogram/data/catalog.js` |

这两个 HTML 里的 `COVERS` / `DATA` 是**手工同步**进去的快照，没有自动生成脚本。若封面或地图重做，需要把新的 base64 与数据替换进两份 HTML；改完按下方自检确认仍是自包含、无旧品牌名。

## 重新出二维码 / 重新上传开发版

```bash
CLI=/Applications/wechatwebdevtools.app/Contents/MacOS/cli
R=<仓库绝对路径>
"$CLI" islogin
"$CLI" preview --project "$R/miniprogram" --qr-output "$R/deliverables/wechat-release/preview-<新版本>.png"
"$CLI" upload  --project "$R/miniprogram" -v <新版本> -d "改动说明"   # 不要带 -i
```

`preview` 出的是**开发版二维码**，不等于审核或上架。上传后把新版本号同步改到两份 HTML 的 `qr-sub` 文案里。

## 线上分享链接（不走 git）

`https://liubiao-preview.app.workbuddy.host/?sharecode=PTGJQKUKIP` 是 WorkBuddy 托管渠道，发布的是 `share/index.html`，**独立于 git，改完仓库必须单独重新发布才会生效**。2026-12-06 实测该链接返回 **HTTP 502**（沙箱实例已停），需要重新发布才能恢复；重新发布属对外动作，需本人确认。

## 历史构建包不入库

任务根目录 `.../10-03-23-e219f55b/deliverables/` 下还留着各版 `compiled.zip` / `source.zip`、旧二维码、旧日志、`our-footprints-main.bundle` 等历史产物。它们是构建输出，不进仓库；需要时从 `miniprogram/` 源码重新打包即可，别拿旧 zip 当源码改。

## 改完自检

```bash
R=<仓库绝对路径>/deliverables/wechat-release
diff "$R/preview-ui.html" "$R/share/index.html" | wc -l     # 应仍是个位数差异
grep -c "旅行日志\|兴兴嘉怡旅行日志" "$R/preview-ui.html" "$R/share/index.html"   # 应为 0 0
grep -o -E 'src="https?://[^"]+|href="https?://[^"]+' "$R/preview-ui.html"        # 应为空（自包含）
```
