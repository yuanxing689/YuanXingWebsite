# 仓库协作规范（AGENTS.md）

> 给 AI 代理和维护者看的执行手册：动手前先读完本文件。
> 所有路径以仓库根为基准，命令在仓库根执行；不要凭记忆猜文件名，先看目录。

## 0. 快速接手（AI 先读这一节）

### 0.1 三十秒建立认知

- 静态站：VitePress 1.6 + Vue 3.5 + Three.js 0.172，没有后端、没有数据库。
- 两个内容入口：中文 `docs/index.md` + `docs/games/<slug>/index.md`，英文 `docs/en/index.md` + `docs/en/games/<slug>/index.md`。
- 一个组合根：`Layout.vue` 管持久导航、页面内容、游戏头部和入场动画宿主。
- 三个全局单例：`useHomePageState`（首页滚动/视口）、`usePersistentCosmicScenes`（Three.js 循环）、`GameEntryOverlay`（入场动画）。
- 一个导航入口：`navigationCoordinator`；组件不要直接 `router.go` 或 `history.back()`。

### 0.2 接手先做什么（按顺序）

1. `git log --oneline -8` 看最近改动，`git status` 确认工作区状态。
2. 读 `README.md` 的「目录结构 / 页面架构 / 内容维护」三节。
3. 跑 `npm run test:unit` 和 `npm run build`，先建立基线。
4. 需要看页面时 `npm run dev`；首页用 `/?intro=off` 跳过开场。减少动态效果没有 URL 参数，用浏览器或 Playwright 的 reduced motion（`page.emulateMedia({ reducedMotion: 'reduce' })`）。
5. 只改任务涉及的文件和测试，不顺手重构无关模块。

### 0.3 任务 → 先看哪里

| 任务 | 先看 | 不要动 |
| --- | --- | --- |
| 新增游戏 | `docs/games/README.md`、新页面 frontmatter、`games.data.js` | 不要手改游戏列表 |
| 改某游戏的入场文案 | 该页 `entryOptions`、`registry.js` 默认值 | 不要复制动画组件 |
| 新增入场动画 | `src/features/games/entry/`（§6.3） | 不要改 Layout 加 `v-if` |
| 改卡片/返回转场 | `navigationIntent.js`、`GameCarouselCard.vue`、`GameArticleHero.vue`、`transitionOrchestrator.js` | 不要在目标页渲染后再判断 |
| 改首页文案/区块 | `docs/home/*.md`、`docs/index.md`、`useSiteNavigation.js` | 不要另起滚动监听 |
| 改开场 | `useIntroController.js`、`intro.js`、`introState.js` | 不要阻塞滚动/键盘 |
| 改视觉/Three.js | `src/visuals/cosmos/`、`theme.css` | 不要起第二个渲染循环 |
| 改移动端交互 | `src/styles/global.css`、对应组件样式 | 不要用 hover 表达触摸状态 |
| 改导航/历史 | `src/app/navigation/`、`useSiteRouteTransitions.js` | 不要绕过协调器提交 |
| 改多语言 | `docs/en/**`、`src/i18n/messages.js`、`config.mjs` 的 locales | 不要把英文 UI 文案写进 Markdown |

### 0.4 五条会立刻改坏的规则

1. 有入场动画的详情页从卡片进入必须走 `FADE`，并在导航开始前由 `hasEntryAnimation` 决定。
2. View Transition 快照在顶层，不要用 `z-index`、`mix-blend-mode` 或命名浮层去抢。
3. 入场动画组件只接收 `options`、只 `emit('done')`；挂载、默认值和卸载归宿主。
4. 全站只保留一个 Three.js 循环和一个首页滚动监听。
5. 生成物、调试脚本、截图和隐私数据不进提交。

### 0.5 最近一次改动（2026-12）

- 入场动画迁出主题目录，统一为 `entryAnimation` + 注册表。
- 带入场动画的页面从卡片进入改用淡入，不再做共享元素过渡。
- 移动端点按的 UA 蓝色高亮和 `.dl-btn` 粘滞 hover 已修掉。
- 2026-12-13 增加 `/en/` 英文站、共享正文图片目录和 UI 文案字典；详见 §11。
- 细节见 §8；改这些区域前先读 §6。

### 0.6 本地维护文件

- `PROJECT_LOG.md`、`PROJECT_PLAN.md`、`TODO.md` 被 `.git/info/exclude` 排除，只在维护者本地存在，不随仓库分发。
- 如果工作区有这些文件，阶段性改动后追加日志；新克隆没有它们属于正常情况。

## 1. 项目是什么

元星联邦汉化组官网：VitePress 静态站 + Vue 3 自定义主题 + Three.js 视觉层。
主要体验分两块：

- 首页：开场时间轴、整屏章节滚动、游戏轮播、3D 导航星、持久导航。
- 游戏详情页：frontmatter 头部、Markdown 正文、可选的整屏入场动画、共享元素返回动画。

## 2. 目录与职责

```text
docs/
├─ index.md                     # 首页：注册 section 组件
├─ home/{about,games,links}.md  # 首页文案源（被 srcExclude 排除独立路由）
├─ games/<slug>/index.md
├─ en/                          # 英文页面与首页文案
├─ public/images/games/wiki/    # 中英文共享的正文图片
├─ fixtures/                    # 仅测试夹具，生产构建排除
├─ public/                      # 站点根静态资源（封面、品牌图）
└─ .vitepress/
   ├─ config.mjs                # base、srcExclude、head、sitemap
   ├─ data/{home.data.js,home.en.data.js,games.data.js,games.en.data.js}
   ├─ markdown/{mediaContainers.js,siteImages.js}
   └─ theme/{index.js,Layout.vue,theme.css,components/Tabber.vue}
src/
├─ app/
│  ├─ navigation/               # 意图、上下文、路由适配、历史桥接、协调器
│  ├─ runtime/                  # 应用组合服务、启动参数
│  ├─ transitions/              # 转场编排与原生/CSS 驱动
│  └─ NotFoundPage.vue
├─ assets/fonts/
├─ components/chrome/           # 持久导航、品牌、字标、背景、导航位置模型
├─ i18n/                        # UI 文案字典与 locale 读取
├─ features/
│  ├─ games/                    # 轮播、卡片、详情头部、游戏状态、入场动画
│  └─ home/                     # 首页状态、滚动、开场、历史、恢复、section 组件
├─ styles/{global.css,fonts.css}
└─ visuals/cosmos/              # 唯一 Three.js 循环、主星/导航星场景与材质
tests/{unit,e2e}                 # node:test 契约 + Playwright 行为
```

职责边界：

- `Layout.vue` 是组合根：持久导航、页面内容、游戏头部、入场动画宿主。不要往 Layout 塞业务监听或滚动逻辑。
- `src/app/navigation/` 是导航唯一入口：`navigationIntent.js` 生成意图，`navigationCoordinator.js` 提交，`useSiteRouteTransitions.js` 处理页面级返回与恢复，`historyTransitionBridge.js` 处理浏览器后退的同 URL 桥接。
- `src/app/transitions/` 只负责转场执行：`transitionOrchestrator.js` 选策略，`nativeViewTransition.js` / `cssRouteTransition.js` 执行。
- `src/components/chrome/useSiteNavigation.js` 是导航位置的唯一模型；`PersistentSiteChrome.vue` 渲染持久导航 DOM。
- `src/features/home/state/useHomePageState.js` 是首页滚动、视口、活动区块的唯一状态所有者；`scroll/usePageSectionSnap.js` 负责对齐与取消，`scroll/useSectionReveal.js` 只负责显现。
- `src/features/games/entry/` 是游戏入场动画的唯一实现区；主题目录只放站点级组件。
- 生成物（`dist/`、`docs/.vitepress/cache/`、`.screenshots/`、`tools/`、`playwright-report/`、`test-results/`）不编辑、不提交。

## 3. 命令与验证

- `npm install` 安装依赖。
- `npm run dev` 本地开发，VitePress 默认 `http://localhost:5173`。
- `npm run build` 生产构建，输出 `dist/`。
- `npm run preview` 预览生产构建。
- `npm run test:unit` 运行 `tests/unit/*.test.js`（node:test）。
- `npm run test:e2e` 运行 CI 行为套件（Playwright）。
- `npm run test:e2e:visual` 人工视觉基准，不属于 CI 必过。

每次改动至少做到：

1. `npm run build` 通过。
2. 改到导航、首页、游戏页时跑对应单测和 `npm run test:e2e`。
3. 桌面宽度和 390px 手机宽度各看一遍；检查控制台无未捕获错误、无请求失败。
4. 视觉改动附前后截图；性能、可访问性、WebGL 降级的影响要主动说明。

测试约定：

- CI 行为测试使用 `/fixtures/media-layout/`，不依赖具体生产游戏页；夹具通过 `SITE_INCLUDE_TEST_FIXTURES=true` 启用。
- 不要为了让视觉快照通过而更新基准图；像素差异要解释来源。
- 新增纯逻辑优先补 `tests/unit`，不要为测试给业务组件加 `data-testid`，沿用语义和现有类名。

## 4. 编码与样式

- ES modules、Vue 3 `<script setup>`、两空格缩进、单引号、不写分号。
- 组件 PascalCase（`GameCarouselCard.vue`），函数/变量 camelCase，CSS 类 kebab-case/BEM（`game-card__name`）。
- 注释用中文，解释目的、边界、不变量和设计原因，不复述代码；配置文件的注释从简。
- 样式作用于容器，不写内联 `text-align`；正文对齐用 Markdown 属性 `{.text-left}` / `{.text-center}` / `{.text-right}`。
- Three.js 只保留一个持续渲染循环（`cosmicLoop`），复用几何与材质，卸载时释放资源；不要在组件里另起 `requestAnimationFrame` 循环。
- 所有动画尊重 `prefers-reduced-motion`；减少动态效果时直接呈现终态。
- 移动端交互：
  - 不要依赖 `:hover` 表达状态。hover 规则必须包在 `@media (hover: hover) and (pointer: fine)` 里，触摸端用 `:active` 或状态类。
  - 点按控件不要出现 UA 蓝色高亮；全局已在 `src/styles/global.css` 把 `-webkit-tap-highlight-color` 置为透明，不要在新组件里重新引入。
  - 按钮类元素加 `touch-action: manipulation`；需要避免长按选字时加 `user-select: none`（正文链接保持可选）。

## 5. 新增游戏

1. 新建 `docs/games/<slug>/index.md`。`slug` 用稳定的英文或拼音，发布后不要改名（URL 由目录名决定）。
2. 封面放 `docs/public/images/games/`，frontmatter 用站点绝对路径引用；正文图放 `docs/public/images/games/wiki/<slug>/`，中英文 Markdown 都用站点绝对路径。
3. 写 frontmatter：

```yaml
---
type: game
id: example-game
title: 示例游戏
titleTemplate: true
description: 一句话简介。
status: translating
order: 20
cover: /images/games/example-game.webp
draft: false
# 需要入场动画时才写：
# entryAnimation: burn
# entryOptions:
#   lines:
#     - 第一句
---
```

字段规则：

- `type` 必须是 `game`，否则不进游戏目录。
- `id` 全站唯一，用于卡片键、共享元素名和历史恢复；不要随标题改。
- `order` 用唯一数值，越小越靠前。
- `status` 支持 `planned` / `translating` / `released` / `paused`，未知值原样显示。
- `cover` 建议用 `1920×1080` 横版；缺省显示星形占位。
- `draft: true` 只过滤首页卡片，页面仍会构建并进 sitemap；不希望被收录的页面放 `docs/fixtures/`。
- 入场动画只有 `entryAnimation` 一个字段（`burn` / `sunrise` / `tearwave` / `blastdoor`），不存在的 id 视同没写；不要新增动画专属布尔字段。

正文只写内容：不要重复一级标题、不要重复“汉化状态”行；图片用 `media-block` / `media-flow` / `media-grid` / `media-strip` 容器，具体写法见 `docs/games/README.md`。

不要手改 `games.data.js` 里的游戏列表：它由 `docs/games/**/*.md` 自动生成。加完页面后验证：首页轮播出现该卡、卡片进入、返回目录、浏览器后退、390px、构建通过、控制台无错误。

## 6. 过场动画与游戏入场动画

先分清两套东西：

- **路由转场**：卡片进入详情、返回目录、浏览器后退。
- **入场动画**：详情页路由提交后，覆盖整屏的燃烧 / 太阳浮层。

两者同时出现时，View Transition 快照在顶层（top layer），会盖住任何 `z-index` 的浮层。因此规则是：**带入场动画的页面不做共享元素过渡**。

### 6.1 路由转场

- 策略定义在 `src/app/navigation/contracts.js`：`SHARED_ELEMENTS`、`FADE`、`FALLBACK`、`NONE`。
- `transitionOrchestrator.js` 的行为：
  - `NONE` 或减少动态效果：直接提交，不启动 View Transition。
  - `FADE`：不抓快照，执行 140ms 内容淡出后提交（`runCssRouteTransition`）。
  - `SHARED_ELEMENTS` / `FALLBACK`：先尝试原生过渡；API 不可用或启动失败时降级为 140ms CSS 淡出，超时只跳过未结束的原生过渡。
- 共享元素来源：`GameCarouselCard.vue` 在点击时设置 `view-transition-name`；`GameArticleHero.vue` 提供详情页目标；`gameCarouselState.js` 恢复活动卡片。
- 返回方向（详情 → 目录 / 浏览器后退）仍走共享元素，不要顺手删掉 hero 上的 `view-transition-name`，否则回程动画会消失。

硬约束：

- “目标页有没有入场动画”必须在**导航开始前**决定（快照在路由提交时已经抓完）。首页只有 `games.data.js` 投影出的 `hasEntryAnimation`，用它判断，不要在目标页渲染后再判断。
- 带入场动画的页面：卡片不设 `view-transition-name`，intent 用 `FADE`；其余游戏保持 `SHARED_ELEMENTS`。
- 不要用提高 `z-index`、改 `mix-blend-mode`、给浮层加 `view-transition-name` 的方式抢层级。

### 6.2 入场动画结构

```text
src/features/games/entry/
├─ GameEntryOverlay.vue   # 唯一挂载点：解析、合并默认值、会话去重、卸载
├─ entryConfig.js         # frontmatter → id / 参数，唯一判定
├─ registry.js            # id → 组件、默认参数、sessionKey
├─ entrySession.js        # 会话去重（默认关闭）
├─ contracts.js           # 组件契约（JSDoc）
└─ animations/
   ├─ burn/{BurnEntry.vue,burn.css,burnSound.js}
   ├─ sunrise/{SunriseEntry.vue,sunrise.css}
   ├─ tearwave/{TearwaveEntry.vue,tearwave.css,tearwaveTexture.js}
   └─ blastdoor/{BlastdoorEntry.vue,blastdoor.css,blastdoorSound.js}
```

组件契约：

- 只接收 `options`、只 `emit('done')`；不读写 `sessionStorage`、不访问路由、不做导航。
- 任何分支最终都要结束；内部要有超时兜底（燃烧用 4.5s 看门狗）。
- 卸载时清理定时器、`rAF` 和全局监听。
- 根节点整屏覆盖，淡出后不拦截交互。

宿主职责：解析 `entryAnimation`、合并注册表默认值、处理 `oncePerSession`、按路由重新挂载、收到 `done` 后卸载。注册表保持静态导入：浮层必须在路由提交后的第一帧挂载，动态 `import()` 会先露出详情页。

### 6.3 新增一个入场动画

1. 新建 `animations/<id>/<Id>Entry.vue` 和 `<id>.css`，按上面的契约实现画面和结束时机。
2. 在 `entryConfig.js` 的 `ENTRY_ANIMATIONS` 增加 id。
3. 在 `registry.js` 注册：`component`、`defaults`、`sessionKey`。
4. 内容侧写 `entryAnimation: <id>`，参数写 `entryOptions`。
5. 补 `tests/unit/entry-animation.test.js` 的解析用例；本地核对首帧、结束、减少动态效果、390px。
6. 不需要改 `Layout.vue`、`games.data.js` 的判定逻辑或卡片过渡代码。

### 6.4 修改现有动画

- 文案只改 frontmatter 的 `entryOptions.lines`，不要复制组件。
- `SunriseEntry` 的 `duration` / `delayBefore` 等参数目前只控制卸载计时，CSS 关键帧时长仍写死在 `sunrise.css`；改时长要两边一起改。
- 四个动画都已处理 `prefers-reduced-motion`；新增动画要同样支持减少动态效果，直接呈现终态，不要只关掉 CSS 动画。
- 未注册 id 会被当作“没有入场动画”，不会报错；新增 id 必须同时改 `ENTRY_ANIMATIONS` 和注册表。

## 7. 首页维护

内容源与组件：

- 文案在 `docs/home/{about,games,links}.md`，由 `home.data.js` 加载；这些文件被 `srcExclude` 排除独立路由。
- section 的 frontmatter：`id`（锚点、导航键）、`title`、`navLabel`、`order`。
- `docs/index.md` 负责把 section 映射到组件（`HomeAboutSection` / `HomeGamesSection` / `HomeLinksSection`）。
- 新增 section 的步骤：写 Markdown → 在 `docs/index.md` 注册组件 → 在 `useSiteNavigation.js` 的 `SECTION_POSITIONS` 配桌面/手机坐标 → 检查导航星位置与移动端玻璃。

导航与滚动：

- `useSiteNavigation.js` 是位置唯一模型（散落坐标、收拢位置、活动态）；不要在组件里另算一套。
- `useHomePageState.js` 是滚动、视口、活动区块的唯一监听者；不要新增全局 `scroll` / `resize` 监听。
- `usePageSectionSnap.js` 负责对齐、取消和键盘滚动；`useSectionReveal.js` 只负责显现，不改滚动位置。
- 显式导航用 `pushState`，滚动与吸附用 `replaceState`；首页历史由 `useHomeHistory.js` 统一维护。

返回与恢复：

- `homeRestorationService.js` + `homeReturnSnapshot.js` 负责快照、活动卡片和滚动位置；`gameCarouselState.js` 负责卡片键。
- 恢复时机是“目标 DOM 挂载后、下一帧绘制前”同步恢复，不要用定时器猜。
- 浏览器后退在详情页回首页时走 `historyTransitionBridge.js` 的单次同 URL 桥接；不要绕过协调器直接 `router.go`。

开场与三维：

- 开场由 `useIntroController.js` 驱动 `intro.js` + `introState.js`；启动参数 `intro=on|off`（`freeze-<秒>` 仅调试）在 `bootParams.js` 首次加载时冻结。
- 同一标签页只播一次（`sessionStorage` 键 `yuanxing:intro-seen`）；减少动态效果跳过。
- 开场 chunk 加载失败要落静态终态并解锁输入，不能卡住页面。
- `usePersistentCosmicScenes.js` 统一管理两块 canvas 和唯一 `cosmicLoop`；首页用 `logoScene`，详情页用 `navigationScene`，共用 `cosmicRuntime` 的参数。跨路由保持相位，不要重建场景或起第二个循环。
- WebGL 失败时走静态降级；改视觉时同时验证正常与降级。

图片与排版：

- 正文图片容器：`media-block`（单图定位）、`media-flow`（段落即一行）、`media-grid`（固定列）、`media-strip`（图标条）。
- 容器负责布局，图片和链接只管内容；换行、浮动和 `media-stop` 的规则见 `README.md`。
- 字体、正文颜色和标题层级在 `theme.css` / `global.css`，改字号或颜色要跑 `typography` 测试。

## 8. 这次变更涉及的规则（2026-12）

- 入场动画从主题目录迁到 `src/features/games/entry/`；`Layout.vue` 只挂 `GameEntryOverlay`，不再为单个动画写 `v-if`。
- frontmatter 统一为 `entryAnimation` + `entryOptions`；`burnIntro`、`sunriseEntry`、`burnLines` 已移除，不再兼容。
- 新增 `TRANSITION_STRATEGIES.FADE`：带入场动画的详情页从卡片进入时淡出淡入，不启动 View Transition；其余游戏保持共享元素 morph。
- `games.data.js` 用 `entryConfig` 投影 `hasEntryAnimation`，保证“浮层是否挂载”和“是否让出过渡”同源。
- 移动端点按：全局禁用 UA tap highlight；`.dl-btn` 的 hover 只在指针设备生效，触摸端用轻量 `:active`，不铺蓝色底。
- 新增游戏或动画时不要重复上面这些判断，直接复用现有函数和注册表。

## 9. 提交与协作

- 提交信息用 `feat:` / `fix:` / `chore:` + 中文摘要，例如 `fix: 修复降级星开场闪烁`。
- 一个提交只做一件事；生成物、调试脚本、截图不要进提交。
- PR 说明动机、改动范围、验证步骤和截图；标注性能、可访问性、WebGL 影响。
- `AGENTS.md` 随仓库分发；`PROJECT_LOG.md`、`PROJECT_PLAN.md`、`TODO.md` 被 `.git/info/exclude` 排除，只在本地维护，不要求其他协作者更新。
- 不要提交真实姓名、本机绝对路径、证件号、邮箱、内网 IP、SSH 目标、token、cookie 或含凭据的 URL。需要示例时用占位值。

## 10. 禁区速查

- 不改 `dist/`、`docs/.vitepress/cache/`、`.screenshots/`、`tools/`、`playwright-report/`、`test-results/`。
- 不在 `Layout.vue` 里堆首页滚动、导航点击或动画逻辑。
- 不给游戏卡片和详情 hero 另起第二套共享元素命名规则。
- 不用 `z-index` 解决 View Transition 覆盖问题。
- 不在路由提交之后再决定“要不要共享元素”。
- 不给入场浮层加 `view-transition-name`（快照会冻结动画）。
- 不在入场动画组件里读写存储或路由。
- 不新增动画专属布尔 frontmatter 字段。
- 不新增第二个 Three.js 渲染循环或全局滚动监听。
- 不在按钮上依赖 hover 表达移动端状态。
- 不在源码、日志、提交信息里写未脱敏凭据。

## 11. 多语言（2026-12）

- 中文是默认语言，继续使用根路径 `/`；英文使用 `/en/`，不要新增 `/zh/`。
- 英文页面镜像放在 `docs/en/`，目录层级和中文保持一致；`docs/en/games/<slug>/index.md` 对应 `/en/games/<slug>/`。
- 英文 UI 文案统一放在 `src/i18n/messages.js`，组件通过 `useUiMessages()` 读取；不要把 UI 文案写进 Markdown。
- 首页路径必须统一使用 `homeHref`（`/` 或 `/en/`），不要在 `useSiteRouteTransitions`、`useHomeHistory`、`useSiteNavigation` 或 404 里重新写死根路径。
- 语言切换使用 `useLanguageSwitch.js` 计算目标地址，由 `SiteLanguageSwitch.vue` 固定在右上角；它复用导航星的低模 3D 星星，但不进入导航项列表。
- 游戏详情页语言开关在中文游戏页 frontmatter 的 `detailLanguage`（`zh | en`，缺省 `zh`）。只有 `en` 才生成英文详情并开放 `/games/<slug>/` ↔ `/en/games/<slug>/` 切换；其余英文首页卡片回退中文详情。判定统一走 `src/features/games/detailLanguage.js` 的 `getDetailLanguage`，loader 投影 `detailLanguage` + `detailPath`，卡片链接用 `detailPath`；`config.mjs` 按同一索引把未开放的英文页从 `srcExclude` 排除，并不输出 `hreflang=en` / `og:locale:alternate`。
- 正文图片统一放在 `docs/public/images/games/wiki/<slug>/`，中英文共用，不要按语言复制图片。
