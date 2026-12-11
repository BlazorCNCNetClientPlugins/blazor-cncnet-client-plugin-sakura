# 樱花主题插件 / Sakura Theme Plugin

给 Blazor CNCNet Client 换上一套樱花风格：粉白配色、圆润边角、磨砂面板，背景是持续飘落的樱花花瓣，鼠标点击处花瓣散开。

A sakura-styled theme for **Blazor CNCNet Client**: soft pink palette, rounded corners, frosted panels, a continuous falling-petal background, and petals scattering wherever you click.

| 日间版 / Day | 夜间版 / Night |
| --- | --- |
| ![日间版 / Day](docs/screenshot-day.png) | ![夜间版 / Night](docs/screenshot-night.png) |

---

## 特性 / Features

- **整体风格**：设计变量、面板、按钮、输入框、标签页、滚动条、弹窗一起换成樱花观感（圆角、柔和投影、磨砂），不是只换颜色。
  **Full restyle**: tokens, panels, buttons, inputs, tabs, scrollbars and dialogs are all restyled (rounded corners, soft shadows, frosted glass) — not just colors.
- **两套主题**：日间版（粉白）与夜间版（深色背景 + 粉色樱花毛玻璃）作为两套主题注册进客户端「设置 → 界面主题」，与内置主题同权、重启保留。
  **Two themes**: a day variant (pink/white) and a night variant (dark background + translucent pink glass) are registered into the client's *Settings → Interface theme* list, on par with built-in themes and persisted across restarts.
- **动态背景**：花瓣持续飘落（带摆动、旋转、透明度差异），自动适配窗口尺寸。
  **Animated background**: petals drift, sway and rotate continuously and adapt to window size.
- **点击散开**：在任意位置点击，就地绽放一小簇花瓣并逐渐消散。
  **Click burst**: clicking anywhere scatters a small cluster of petals that fades out.
- **纯资源插件**：只有 `plugin.ini` + CSS + JS，无需编译。
  **Pure asset plugin**: only `plugin.ini` + CSS + JS, no build step.
- **自动降级**：PixiJS 不可用时回退到 Canvas 2D；系统开启「减少动态效果」时只画静态花瓣。
  **Graceful fallback**: falls back to Canvas 2D when PixiJS is unavailable, and renders a static image when `prefers-reduced-motion` is on.

## 安装 / Installation

1. 复制整个目录到插件目录 / Copy the whole folder into the plugins directory:

```
<游戏根目录>/Plugins/sakura/
├─ plugin.ini
├─ sakura.css
├─ sakura-night.css
└─ sakura.js
```

2. 在 `Resources\ClientDefinitions.ini` 的 `[Plugins]` 节登记 / Register it in `Resources\ClientDefinitions.ini`:

```ini
[Plugins]
sakura=Plugins/sakura
```

3. 重启客户端，在「设置 → 界面主题」里选「樱花」（列表中出现两次，靠副标题区分：`粉白` 为日间版、`深色粉玻璃` 为夜间版）。
   Restart the client and pick *Sakura* under Settings → Interface theme. It appears twice; the subtitle tells them apart (`粉白` = day, `深色粉玻璃` = night).

> 目录名可自定义，但 `[Plugins]` 的键必须与 `plugin.ini` 的 `Id` 一致。
> The folder name is free, but the `[Plugins]` key must match `Id` in `plugin.ini`.

## 工作原理 / How It Works

- `plugin.ini` 用两段 `[Theme.*]` 把日间/夜间注册成客户端主题；宿主只在主题被选中期间注入对应的 CSS，切到别的主题就移除，所以插件不会污染其它主题。
  Two `[Theme.*]` blocks register the day/night variants as client themes. The host injects their CSS only while selected and removes it when switching away, so the plugin never leaks into other themes.
- 主题 CSS 同时关闭宿主自带的背景层（星粒 / 极光 / 网格 / 扫描线 / 暗角），设计变量统一带 `!important`，可覆盖任意内置主题。
  The theme CSS also hides the host background layers (stars / aurora / grid / scanlines / vignette) and uses `!important` tokens, so it overrides any built-in theme.
- `sakura.js` 常驻注入，但**只在当前主题是 `sakura-*` 时**才创建两层全屏画布（都不拦截鼠标），切走立即销毁：
  `sakura.js` is always loaded but only creates its two full-screen canvases (both `pointer-events: none`) while the active theme is `sakura-*`, and destroys them on switch:
  - `sk-bg`（内容之下）：持续飘落的花瓣 / ambient falling petals, behind the UI
  - `sk-fx`（内容之上）：点击散开特效 / click bursts, above the UI
- 渲染优先使用宿主已全局加载的 PixiJS v8（`lib/pixi.min.js`），花瓣贴图用 Canvas 现场绘制，不依赖任何图片或 CDN。
  Rendering uses the host's globally loaded PixiJS v8; the petal texture is drawn on a canvas at runtime — no images, no CDN.

## 两套主题 / Two Themes

| 主题键 / Key | 说明 / Look |
| --- | --- |
| `sakura-day` | 粉白渐变背景 + 奶白磨砂面板 / pink-white background, milky frosted panels |
| `sakura-night` | 深色背景 + 粉色半透明毛玻璃面板 / dark background, translucent pink glass panels |

- 切换：「设置 → 界面主题」下拉；选择写入 `ClientSettings.ini` 的 `[MultiPlayer] Theme`，重启保留。
  Switch in *Settings → Interface theme*; the choice is stored in `ClientSettings.ini [MultiPlayer] Theme` and survives restarts.
- 宿主通过 `<html data-theme="sakura-day|sakura-night">` 告知当前主题，`sakura.js` 用它判断是否该显示花瓣。
  The host exposes the active theme via `<html data-theme="sakura-day|sakura-night">`, which `sakura.js` uses to decide whether petals should run.
- 两套主题的样式都以 `sakura.css` 为基础，夜间额外叠加 `sakura-night.css`（`plugin.ini` 的 `Style` 用逗号声明，后者覆盖前者）。
  Both build on `sakura.css`; the night variant additionally loads `sakura-night.css` (comma-separated `Style`, later overrides earlier).

## 自定义 / Customization

| 想改什么 / What | 改哪里 / Where |
| --- | --- |
| 配色、圆角、面板/按钮样式 / colors, radius, component styles | `sakura.css` 顶部 `:root` 变量与各组件块 / `:root` variables and component blocks |
| 夜间版配色与毛玻璃透明度 / night palette and glass opacity | `sakura-night.css` 顶部 `:root, body` 变量块 / the variable block at the top |
| 主题在设置里的名字/副标题 / theme names in Settings | `plugin.ini` 的 `[Theme.*]` 的 `Name` / `Hint` |
| 花瓣数量、大小、速度 / petal count, size, speed | `sakura.js` 的 `ambientCount()` 与 `spawnAmbient()` |
| 点击散开数量与力度 / burst count and force | `sakura.js` 的 `burst()` |
| 花瓣形状与配色 / petal shape and colors | `sakura.js` 的 `makePetalCanvas()` 与 `TINTS` |

修改后重启客户端生效（脚本与样式在布局首帧注入）。
Restart the client after changes (assets are injected on the layout's first render).

## 调试 / Debugging

- 浏览器 DevTools 控制台：`window.sakuraUi.ping()` 返回 `true` 说明脚本已加载；`window.sakuraUi.isActive()` 表示当前是否樱花主题；`window.sakuraUi.burst(x, y)` 可手动触发一次散开。
  In DevTools: `window.sakuraUi.ping()` returns `true` once loaded; `window.sakuraUi.isActive()` tells whether a sakura theme is active; `window.sakuraUi.burst(x, y)` triggers a burst manually.
- 主题没出现在设置里：确认 `[Plugins]` 登记无误，日志有「纯资源插件已启用：sakura … 主题=sakura-day,sakura-night」与「插件主题已加载」；被 `[UI] HiddenThemes` 隐藏也会不显示。
  Theme missing from Settings: check the `[Plugins]` entry and the log lines above; `[UI] HiddenThemes` can also hide it.
- 没有花瓣：确认当前主题是樱花主题（`isActive()`），以及 `typeof PIXI !== 'undefined'`（缺失时自动回退 Canvas 2D）。系统开启「减少动态效果」时只画静态花瓣。
  No petals: confirm a sakura theme is active (`isActive()`) and `typeof PIXI !== 'undefined'` (Canvas 2D fallback otherwise). Only a static frame is drawn under reduced motion.

## 目录结构 / Repository Layout

```
blazor-cncnet-client-plugin-sakura/
├─ README.md
├─ docs/                # 示例截图 / screenshots
├─ plugin.ini           # 插件自描述 + 两套主题声明 / manifest with theme declarations
├─ sakura.css           # 日间版样式（夜间基础）/ day styles, base for night
├─ sakura-night.css     # 夜间版覆盖 / night overrides
└─ sakura.js            # 花瓣飘落与点击散开 / petals and click burst
```
