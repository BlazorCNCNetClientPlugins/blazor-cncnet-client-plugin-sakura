# 樱花主题插件 / Sakura Theme Plugin

给 Blazor CNCNet Client 换上一套樱花风格：粉白配色、圆润边角、磨砂面板，背景是持续飘落的樱花花瓣，鼠标点击处花瓣散开。

A sakura-styled theme for **Blazor CNCNet Client**: soft pink palette, rounded corners, frosted panels, a continuous falling-petal background, and petals scattering wherever you click.

---

## 特性 / Features

- **整体风格**：设计变量、面板、按钮、输入框、标签页、滚动条、弹窗一起换成樱花观感（圆角、柔和投影、磨砂），不是只换颜色。
  **Full restyle**: tokens, panels, buttons, inputs, tabs, scrollbars and dialogs are all restyled (rounded corners, soft shadows, frosted glass) — not just colors.
- **两套主题**：日间版（粉白）与夜间版（深色背景 + 粉色樱花毛玻璃）同在一个插件里，右上角樱花按钮一键切换。
  **Two themes**: a day variant (pink/white) and a night variant (dark background + translucent pink glass) ship in one plugin; switch with the sakura button in the top-right corner.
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

3. 重启客户端。/ Restart the client.

> 目录名可自定义，但 `[Plugins]` 的键必须与 `plugin.ini` 的 `Id` 一致。
> The folder name is free, but the `[Plugins]` key must match `Id` in `plugin.ini`.

## 工作原理 / How It Works

- `sakura.css` 在宿主 `app.css` 与主题 CSS 之后注入，设计变量统一带 `!important`，因此可以覆盖任意内置主题；同时关闭宿主自带的背景层（星粒 / 极光 / 网格 / 扫描线 / 暗角）。
  `sakura.css` is injected after `app.css` and theme CSS and uses `!important` tokens, so it overrides any built-in theme; it also hides the host background layers.
- `sakura.js` 创建两层全屏画布（都不拦截鼠标）：
  `sakura.js` creates two full-screen canvases (both `pointer-events: none`):
  - `sk-bg`（内容之下）：持续飘落的花瓣 / ambient falling petals, behind the UI
  - `sk-fx`（内容之上）：点击散开特效 / click bursts, above the UI
- 渲染优先使用宿主已全局加载的 PixiJS v8（`lib/pixi.min.js`），花瓣贴图用 Canvas 现场绘制，不依赖任何图片或 CDN。
  Rendering uses the host's globally loaded PixiJS v8; the petal texture is drawn on a canvas at runtime — no images, no CDN.

## 两套主题 / Two Themes

| 主题 / Theme | 说明 / Look |
| --- | --- |
| 日间 `day`（默认） | 粉白渐变背景 + 奶白磨砂面板 / pink-white background, milky frosted panels |
| 夜间 `night` | 深色背景 + 粉色半透明毛玻璃面板 / dark background, translucent pink glass panels |

- 切换方式：点击右上角圆形樱花按钮。选择只在本次运行内有效——宿主的 WebView 每次启动使用临时配置目录，`localStorage` 不跨重启，重启后回到默认主题。
  Toggle with the round sakura button in the top-right corner. The choice only lasts for the current run: the host WebView uses a temporary profile per launch, so `localStorage` does not survive a restart and the default theme comes back.
- 夜间样式由 `sakura.js` 按自身所在目录注入 `sakura-night.css`（宿主 `plugin.ini` 的 `Style` 只能声明一个文件），全部规则挂在 `html[data-sakura-theme="night"]` 下，未切到夜间时完全不生效。
  The night stylesheet is injected by `sakura.js` from its own directory; every rule is scoped to `html[data-sakura-theme="night"]`, so it stays inert in day mode.
- 控制台可直接切换 / From DevTools: `window.sakuraUi.setTheme('night')`、`window.sakuraUi.toggleTheme()`、`window.sakuraUi.getTheme()`。
- 想改默认主题：把 `sakura.js` 里 `readTheme()` 的回退值 `'day'` 改成 `'night'`。
  To change the default, edit the `'day'` fallback in `readTheme()`.

## 自定义 / Customization

| 想改什么 / What | 改哪里 / Where |
| --- | --- |
| 配色、圆角、面板/按钮样式 / colors, radius, component styles | `sakura.css` 顶部 `:root` 变量与各组件块 / `:root` variables and component blocks |
| 夜间版配色与毛玻璃透明度 / night palette and glass opacity | `sakura-night.css` 顶部 `html[data-sakura-theme="night"]` 变量块 / the variable block at the top |
| 切换按钮位置与样式 / toggle button position and style | `sakura.css` 第 14 节 `.sk-toggle`（夜间配色在 `sakura-night.css` 末尾） |
| 花瓣数量、大小、速度 / petal count, size, speed | `sakura.js` 的 `ambientCount()` 与 `spawnAmbient()` |
| 点击散开数量与力度 / burst count and force | `sakura.js` 的 `burst()` |
| 花瓣形状与配色 / petal shape and colors | `sakura.js` 的 `makePetalCanvas()` 与 `TINTS` |

修改后重启客户端生效（脚本与样式在布局首帧注入）。
Restart the client after changes (assets are injected on the layout's first render).

## 调试 / Debugging

- 浏览器 DevTools 控制台：`window.sakuraUi.ping()` 返回 `true` 说明脚本已挂载；`window.sakuraUi.burst(x, y)` 可手动触发一次散开；`window.sakuraUi.setTheme('night' | 'day')` 切换主题。
  In DevTools: `window.sakuraUi.ping()` returns `true` once mounted; `window.sakuraUi.burst(x, y)` triggers a burst manually; `window.sakuraUi.setTheme('night' | 'day')` switches the theme.
- 样式未生效：确认 `[Plugins]` 登记无误、插件日志里有「纯资源插件已启用：sakura」，并检查 `link[data-plugin="sakura"]` 是否 404。
  Styles not applied: check the `[Plugins]` entry, the "pure asset plugin enabled: sakura" log line, and whether `link[data-plugin="sakura"]` returns 404.
- 没有花瓣：确认 `typeof PIXI !== 'undefined'`；若 PixiJS 缺失会自动回退到 Canvas 2D。系统开启「减少动态效果」时不会播放动画。
  No petals: check `typeof PIXI !== 'undefined'` (Canvas 2D fallback otherwise). Animation is disabled when reduced motion is requested.

## 目录结构 / Repository Layout

```
blazor-cncnet-client-plugin-sakura/
├─ README.md
├─ plugin.ini           # 插件自描述 / plugin manifest
├─ sakura.css           # 日间版样式 / day theme styles
├─ sakura-night.css     # 夜间版样式 / night theme styles
└─ sakura.js            # 花瓣飘落、点击散开、主题切换 / petals, click burst, theme toggle
```
