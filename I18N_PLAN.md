# 元星联邦官网 i18n 改造计划

> 文档状态：已实施
> 基线提交：`895d229`（`main`）
> 目标分支：`i18n`
> 更新日期：2026-12-13

## 1. 目标与边界

### 1.1 目标

- 中文继续使用根路径 `/`，现有中文 URL、页面内容和交互保持不变。
- 英文使用 `/en/`，通过 VitePress 原生 `locales` 构建。
- 英文站使用独立英文 UI 文案：导航、按钮、游戏状态、轮播提示、404 等。
- 游戏详情 Wiki 页和首页「关于我们」暂不翻译；英文路由下这些内容与中文页面完全一致。
- 不引入后端、数据库或运行时语言服务，继续走 GitHub Pages 静态部署。

### 1.2 非目标

- 不把中文迁到 `/zh/`，不改变现有中文 URL。
- 不在本次改造中翻译游戏详情 Wiki 正文和首页「关于我们」正文。
- 不引入 `vue-i18n`；当前 UI 文案量小，使用项目内轻量字典。
- 不修改 GitHub Pages 的部署归属；`.github/workflows/pages.yml` 目前只在 `yuanxing689/YuanXingWebsite` 运行，`yusunz` fork 的 Pages 配置另议。

### 1.3 验收标准

- `/` 的中文首页、游戏页、导航、转场和历史行为与改造前一致。
- `/en/` 首页可访问，`<html lang="en">`，英文导航和按钮文案正确。
- 所有 9 个 `/en/games/<slug>/` 页面可访问；游戏标题、简介、正文与中文页一致。
- `/en/` 的「关于我们」标题和正文与中文一致；导航标签显示英文 `About`。
- 语言切换可以在 `/` 与 `/en/` 的对应路径之间往返，首页切换保留 hash。
- `canonical`、`hreflang`、`og:locale`、`sitemap.xml` 的语言信息正确。
- `npm run build`、`npm run test:unit`、`npm run test:e2e` 全部通过。
- 桌面宽度和 390px 手机宽度无横向溢出，控制台无未捕获错误、无失败请求。

## 2. URL 与 locale 策略

```text
/                         中文首页
/games/<slug>/            中文游戏详情
/en/                      英文首页
/en/games/<slug>/         英文游戏详情
```

- VitePress `locales` 使用 `root` + `en`，不增加 `/zh/`。
- `root` 配置 `lang: 'zh-CN'`；`en` 配置 `lang: 'en'`、`link: '/en/'`。
- 保持 `cleanUrls: true`，构建产物为 `dist/index.html`、`dist/en/index.html`。
- 不做浏览器语言自动跳转；语言切换由用户显式点击完成，避免根路径 SEO 和分享链接不稳定。
- 继续使用现有 `SITE_BASE` 机制；子路径部署时英文地址自动变为 `<base>/en/`。

## 3. 内容范围与冻结策略

### 3.1 需要本地化的内容

| 内容 | 位置 | 说明 |
| --- | --- | --- |
| 站点标题与描述 | `docs/.vitepress/config.mjs` | 中文、英文分别配置 |
| 英文首页入口 | `docs/en/index.md` | 英文 title、description |
| 首页游戏/链接 section | `docs/en/home/games.md`、`docs/en/home/links.md` | 标题、导航标签、正文翻译 |
| UI 文案 | `src/i18n/messages.js` | 导航、按钮、状态、404、轮播、空状态 |
| 语言切换 | `src/components/chrome/SiteLanguageSwitch.vue` | 固定右上角，复用低模 3D 星星；不属于导航项 |

### 3.2 暂时冻结、保持中文原文的内容

| 内容 | 处理方式 |
| --- | --- |
| 首页「关于我们」 | `docs/en/home/about.md` 的 `title` 和正文原样复制 `docs/home/about.md`；`navLabel` 是导航 UI，英文站使用 `About` |
| 9 个游戏详情页 | `docs/en/games/<slug>/index.md` 的 `title`、`description`、正文原样复制中文页；目录名、`id`、`order`、`status`、`cover`、`entryAnimation`、`entryOptions` 保持一致 |
| 游戏卡片标题 | 英文首页游戏卡继续使用中文页的 `title`；卡片与详情页共用同一份 frontmatter |
| 燃烧动画引言 | `entryOptions.lines` 保持中文；只有 `entryOptions.hint` 作为 UI 提示使用英文 |

### 3.3 游戏清单

| 目录 | id | title | order | status | entryAnimation |
| --- | --- | --- | ---: | --- | --- |
| `BIG SIR` | `big sir` | 大鸡巴先生 | 100 | released | - |
| `FELICITY` | `FELICITY` | FELICITY | 40 | translating | `tearwave` |
| `markskeys` | `Mark's Keys` | 马克的钥匙 | 90 | released | `burn` |
| `Prehistoric Relations` | `Prehistoric Relations` | 史前之恋 | 70 | translating | - |
| `roadsyettraveled` | `roadsyettraveled` | 未行之途 | 10 | translating | - |
| `SihaiDatingSimR` | `SihaiDatingSimR` | 四海的遗产 | 30 | translating | `blastdoor` |
| `Silverstone` | `Silverstone` | 银石镇 | 60 | translating | - |
| `UNDERHEAVEN` | `UNDER\|HEAVEN` | 天堂下 | 20 | translating | `sunrise` |
| `WANDERER` | `WANDERER` | 游荡者 | 50 | released | - |

冻结不是永久方案：游戏 Wiki 或「关于我们」翻译定稿后，直接替换 `docs/en/games/**`、`docs/en/home/about.md` 即可，不需要改路由、导航或数据加载器。

## 4. 技术设计

### 4.1 配置与 SEO

修改 `docs/.vitepress/config.mjs`：

- 增加 `locales.root` 与 `locales.en`，分别提供 `label`、`lang`、`title`、`description`。
- 站点文案改为中英文常量，例如：

```js
const SITE_TEXTS = {
  root: {
    title: '元星联邦汉化组',
    description: '元星联邦汉化组——一个独立兽人视觉小说的中文本地化组织'
  },
  en: {
    title: 'YuanXing Federation',
    description: 'YuanXing Federation — an independent Chinese localization group for visual novels'
  }
}
```

- `srcExclude` 增加 `en/home/**`、`en/games/README.md`，避免英文首页文案和英文说明成为公开路由。
- `transformHead` 根据页面路径判断语言：
  - `canonical` 使用当前页面 URL；
  - 输出 `hreflang="zh-CN"`、`hreflang="en"`、`hreflang="x-default"`；
  - 输出 `og:locale`（`zh_CN` / `en_US`）和 `og:locale:alternate`；
  - `og:site_name` 按语言选择站点标题；
  - `og:type` 对 `/` 和 `/en/` 使用 `website`，其余页面使用 `article`。
- `sitemap` 依赖 VitePress 对 `root` / `en` 同路径页面的自动分组；构建后检查 `sitemap.xml` 是否包含成对的 `xhtml:link`。
- `siteJsonLd` 的 `WebSite.inLanguage` 调整为 `['zh-CN', 'en']`；`Organization.alternateName` 保留 `YuanXing Federation`。

### 4.2 数据加载器

新增：

```text
docs/.vitepress/data/home.en.data.js
docs/.vitepress/data/games.en.data.js
```

将现有 `home.data.js` / `games.data.js` 的过滤、映射和排序逻辑抽成共享 loader 工厂，避免中英文两份逻辑漂移：

```js
// docs/.vitepress/data/home.loader.js
import { createContentLoader } from 'vitepress'

export function createHomeLoader(pattern) {
  return createContentLoader(pattern, {
    render: true,
    transform(items) {
      return items
        .filter((item) => item.frontmatter.id)
        .map((item) => ({
          id: item.frontmatter.id,
          meta: item.frontmatter,
          html: item.html || '',
          url: item.url
        }))
    }
  })
}
```

```js
// docs/.vitepress/data/games.loader.js
import { createContentLoader } from 'vitepress'
import { getEntryAnimationId } from '../../../src/features/games/entry/entryConfig.js'

export function createGamesLoader(pattern, locale = 'zh-CN') {
  return createContentLoader(pattern, {
    transform(items) {
      return items
        .filter(
          (item) =>
            item.frontmatter.type === 'game' &&
            item.frontmatter.draft !== true
        )
        .map((item) => ({
          id: item.frontmatter.id || item.url,
          title: item.frontmatter.title || '未命名游戏',
          description: item.frontmatter.description || '',
          status: item.frontmatter.status || '',
          cover: item.frontmatter.cover || '',
          order: item.frontmatter.order ?? 999,
          url: item.url,
          hasEntryAnimation: Boolean(getEntryAnimationId(item.frontmatter))
        }))
        .sort(
          (a, b) =>
            a.order - b.order ||
            a.title.localeCompare(b.title, locale)
        )
    }
  })
}
```

- `home.data.js` → `createHomeLoader('home/*.md')`
- `home.en.data.js` → `createHomeLoader('en/home/*.md')`
- `games.data.js` → `createGamesLoader('games/**/*.md', 'zh-CN')`
- `games.en.data.js` → `createGamesLoader('en/games/**/*.md', 'en')`

### 4.3 导航与首页路径

当前自定义主题有多处硬编码根路径，必须统一改为 locale-aware `homeHref`：

- `src/app/runtime/useSiteApplication.js`
  - 根据 `localeIndex` 计算 `homeHref`：`/` 或 `/en/`（经过 `toSiteHref` 叠加 `SITE_BASE`）。
  - `siteHomePath = normalizeSitePath(homeHref)`；`isHome` 使用当前语言首页判断。
  - `brandHref` 与 `homeHref` 使用同一个值；`brandMarkSrc` 仍使用站点根品牌图。
- `src/app/navigation/useSiteRouteTransitions.js`
  - 增加 `homeHref` 参数。
  - `handleGameCatalogReturn()` 使用 `homeHref + '#games'`。
  - `handleHomeNavigation()` 使用 `homeHref` 返回当前语言首页。
- `src/features/home/history/useHomeHistory.js`
  - `getSectionHref()` 使用 `homeHref + '#section'`。
- `src/components/chrome/useSiteNavigation.js`
  - 增加 `homeHref` 参数，导航链接由它生成。
- `src/components/chrome/PersistentSiteChrome.vue`
  - 将 `brandHref` 作为 `homeHref` 传给 `useSiteNavigation`。
- `src/app/NotFoundPage.vue`
  - 增加 `homeHref` prop；返回首页和游戏目录使用当前语言首页。
- `docs/.vitepress/theme/Layout.vue`
  - 从 `useData()` 读取 `localeIndex`；
  - 同时导入 `home.data.js` 和 `home.en.data.js`，按 locale 选择 `homeSections`；
  - 隐藏 `h1` 按语言输出；
  - 向 `NotFoundPage` 传递当前 `brandHref`。

### 4.4 UI 文案字典

新增：

```text
src/i18n/messages.js
src/i18n/useUiMessages.js
```

字典至少覆盖：

- `navAriaLabel`
- `brandHomeLabel`、`brandAlt`
- `gameStatus.planned/translating/released/paused/unknown`
- `gameUntitled`、`gameCoverAlt`
- `carouselAriaLabel`、`currentGame`
- `aboutFallback`、`gamesFallback`、`linksFallback`
- `contentEmpty`、`gamesEmpty`
- `notFoundTitle`、`notFoundDescription`、`notFoundPathLabel`、`notFoundHome`、`notFoundGames`
- `languageSwitchLabel`

示例：

```js
export const messages = {
  root: {
    navAriaLabel: '主导航',
    brandHomeLabel: '返回元星联邦首页',
    gameStatus: {
      planned: '计划中',
      translating: '汉化中',
      released: '已发布',
      paused: '暂停',
      unknown: '状态待补充'
    }
  },
  en: {
    navAriaLabel: 'Main navigation',
    brandHomeLabel: 'Back to YuanXing Federation home',
    gameStatus: {
      planned: 'Planned',
      translating: 'In translation',
      released: 'Released',
      paused: 'Paused',
      unknown: 'Status pending'
    }
  }
}
```

`useUiMessages.js` 基于 `useData().localeIndex` 返回当前字典。`gameStatus.js` 改为 `getGameStatusLabel(status, locale)`，保留默认中文行为。

涉及组件：

- `SiteNavigation.vue`：导航 aria-label。
- `SiteBrandButton.vue`：品牌链接 aria-label、alt。
- `GameCarousel.vue`：轮播 aria-label、当前游戏提示。
- `GameCarouselCard.vue`：封面 alt。
- `GameArticleHero.vue`：未命名游戏、封面 alt、状态标签。
- `HomeAboutSection.vue`、`HomeGamesSection.vue`、`HomeLinksSection.vue`：空状态和兜底标题。
- `NotFoundPage.vue`：404 全部文案。
- `Layout.vue`：首页隐藏 h1。

### 4.5 燃烧动画提示

- `BurnEntry.vue` 的「点 击 点 燃」改为读取 `options.hint`。
- `registry.js` 的 burn 默认参数增加 `hint: '点 击 点 燃'`。
- `contracts.js` 的 `EntryAnimationOptions` 增加 `hint` 字段。
- 英文 `markskeys` 页面的 `entryOptions` 增加 `hint: CLICK TO IGNITE`；`lines` 保持中文。

### 4.6 语言切换

新增 `src/components/chrome/SiteLanguageSwitch.vue`，由 `useLanguageSwitch.js` 计算目标地址：

- 固定右上角，不进入 `useSiteNavigation` 的导航项列表，也不进入底部导航。
- 语言按钮的星星复用导航星的低模几何与动画；标签为 `中 / EN`，当前语言高亮。
- 首页刚打开时也保持在右上角，不随导航落位移动。
- 通过 `toSitePath(route.path)` 去掉部署 base 后映射：
  - `/` ↔ `/en/`
  - `/games/<slug>/` ↔ `/en/games/<slug>/`
- 首页切换保留 `window.location.hash`。
- 使用 `target="_self"` 绕过 VitePress SPA 路由拦截，做整页切换。
- 使用 `hreflang` 和可访问名称；`touch-action: manipulation`，不依赖 hover。

### 4.7 图片资产

将正文图片从各游戏目录迁到共享 public 目录：

```text
docs/games/<slug>/images/  →  docs/public/images/games/wiki/<slug>/
```

中文和英文 Markdown 都改用站点绝对路径：

```md
![图片](/images/games/wiki/<slug>/example.webp)
```

保留 `docs/public/images/games/` 下现有封面文件不变；同步更新 `README.md`、`AGENTS.md`、`docs/games/README.md` 中关于正文图片路径的说明。

## 5. 文件改动清单

### 5.1 新增

```text
I18N_PLAN.md
docs/en/index.md
docs/en/home/about.md
docs/en/home/games.md
docs/en/home/links.md
docs/en/games/<slug>/index.md              # 9 个游戏
docs/.vitepress/data/home.loader.js
docs/.vitepress/data/games.loader.js
docs/.vitepress/data/home.en.data.js
docs/.vitepress/data/games.en.data.js
src/i18n/messages.js
src/i18n/useUiMessages.js
src/components/chrome/SiteLanguageSwitch.vue
tests/e2e/i18n.spec.js
tests/unit/i18n.test.js
```

### 5.2 修改

```text
docs/.vitepress/config.mjs
docs/.vitepress/theme/Layout.vue
src/app/runtime/useSiteApplication.js
src/app/navigation/useSiteRouteTransitions.js
src/features/home/history/useHomeHistory.js
src/components/chrome/useSiteNavigation.js
src/components/chrome/PersistentSiteChrome.vue
src/components/chrome/SiteNavigation.vue
src/components/chrome/SiteBrandButton.vue
src/features/games/gameStatus.js
src/features/games/components/GameCarousel.vue
src/features/games/components/GameCarouselCard.vue
src/features/games/components/GameArticleHero.vue
src/features/home/components/HomeAboutSection.vue
src/features/home/components/HomeGamesSection.vue
src/features/home/components/HomeLinksSection.vue
src/app/NotFoundPage.vue
src/features/games/entry/animations/burn/BurnEntry.vue
src/features/games/entry/registry.js
src/features/games/entry/contracts.js
package.json
tests/e2e/helpers/site.js
README.md
AGENTS.md
docs/games/README.md
```

### 5.3 迁移

```text
docs/games/<slug>/images/ → docs/public/images/games/wiki/<slug>/
```

并更新 9 个中文游戏页的图片引用。

## 6. 实施阶段

### Phase 0：分支与计划

1. 从 `main`（`895d229`）创建 `i18n` 分支。
2. 在根目录创建 `I18N_PLAN.md`。
3. 本阶段不修改业务代码。

### Phase 1：配置与数据层

1. 修改 `config.mjs` 的 `locales`、`srcExclude`、`transformHead`、`sitemap`、`siteJsonLd`。
2. 抽出 home/games loader 工厂。
3. 新增 `home.en.data.js`、`games.en.data.js`。

### Phase 2：主题路由与 UI 文案

1. 在 `useSiteApplication` 引入 `homeHref`。
2. 修改 `useSiteRouteTransitions`、`useHomeHistory`、`useSiteNavigation`、`PersistentSiteChrome`、`NotFoundPage`。
3. 新增 `src/i18n/messages.js`、`useUiMessages.js`。
4. 逐个替换组件 UI 文案。
5. 新增 `SiteLanguageSwitch.vue`，把语言按钮固定到右上角。

### Phase 3：英文内容骨架

1. 新增 `docs/en/index.md`。
2. 新增 `docs/en/home/{about,games,links}.md`；`about` 保持中文原文，`games`/`links` 翻译。
3. 复制 9 个中文游戏页到 `docs/en/games/<slug>/index.md`，保持 frontmatter 与正文一致。
4. `markskeys` 英文页增加 `entryOptions.hint: CLICK TO IGNITE`。

### Phase 4：图片与 SEO

1. 迁移正文图片到 `docs/public/images/games/wiki/`。
2. 更新中文、英文 Markdown 的图片路径。
3. 检查 `sitemap.xml`、canonical、hreflang、`og:locale`。

### Phase 5：测试与文档

1. 更新 `package.json` 的 E2E 脚本与 `tests/e2e/helpers/site.js`。
2. 新增 `tests/e2e/i18n.spec.js`、`tests/unit/i18n.test.js`。
3. 更新 `README.md`、`AGENTS.md`、`docs/games/README.md`。
4. 在 `PROJECT_LOG.md` 追加实施记录。

## 7. 测试计划

### 7.1 自动化

```bash
npm run test:unit
npm run build
npm run test:e2e
```

本机使用系统 Edge：

```powershell
$env:PLAYWRIGHT_BROWSER_CHANNEL='msedge'
npm run test:e2e
```

新增单元测试：

- `homeHref` 在 root/en 下的路径生成。
- 语言切换路径映射和首页 hash 保留。
- UI 字典 fallback 和游戏状态标签。
- 冻结内容正文与中文页一致性检查。

新增 E2E 覆盖：

- `/en/` 首页渲染，`html lang="en"`，英文导航和按钮。
- `/en/games/<slug>/` 全部 9 个游戏可访问。
- `/en/` 的 About 正文与 `docs/home/about.md` 一致。
- 语言切换 `/` ↔ `/en/`，包括游戏页路径映射。
- 390px 英文首页和游戏页无横向溢出。
- 控制台无未捕获错误、无失败请求。
- canonical / hreflang / sitemap alternates 正确。

### 7.2 人工检查

- 桌面 1440px、手机 390px 各检查一次。
- 首页开场、导航收拢、游戏卡片进入/返回、浏览器后退。
- `prefers-reduced-motion` 和 WebGL 降级。
- 英文页游戏卡标题、状态标签、语言切换位置。

## 8. 风险与回滚

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| 自定义导航硬编码根路径 | 英文首页被当普通文章、返回中文首页 | 统一 `homeHref`，补 E2E |
| 图片迁移路径错误 | 正文图片 404 | 逐页检查 9 个页面和构建产物 |
| 冻结内容与中文漂移 | 英文页内容过期 | 冻结期间同步更新；单元测试比对正文 |
| 英文 `/en/games/**` 与中文重复 | SEO 重复内容 | 翻译完成前 `noindex, follow` 或 canonical 指向中文页 |
| 英文标题较长 | 卡片/导航溢出 | 390px 和长标题人工检查；必要时扩展布局 |
| fork Pages 配置 | fork 不自动部署 | 本次不改 workflow，另开部署配置 |

回滚方式：`i18n` 分支独立于 `main`；删除分支或 revert 即可恢复原状。图片迁移使用 `git mv`，可通过 Git 历史恢复。

## 9. 明确假设

1. 「英文页面保持和中文一致」按字面理解为：About 板块和游戏详情页的标题、简介、正文、游戏名称均沿用中文原文；只有导航标签、状态标签、按钮、ARIA 等 UI 文案使用英文。
2. 英文首页 `games` / `links` 两个 section 可以翻译；`about` section 不翻译。
3. 英文游戏卡片使用中文 `title`，因为卡片与详情页共用同一份 frontmatter；待游戏翻译定稿后统一替换。
4. 不引入 `vue-i18n`。
5. 图片采用共享 `docs/public/images/games/wiki/`，不按语言复制。
6. 实施在 `i18n` 分支进行；默认不自动 push，推送由维护者决定。

## 10. 后续工作

- 游戏详情 Wiki 完成英文翻译后，替换 `docs/en/games/**`，删除冻结说明。
- 首页「关于我们」完成英文翻译后，替换 `docs/en/home/about.md`。
- 视需要增加 `/ja/` 等新 locale；此时再评估官方语言选择页或全前缀方案。
