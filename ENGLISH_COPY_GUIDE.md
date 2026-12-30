# 英文文案维护指南

> 面向对象：本项目的维护人员、内容维护者和后续接手开发的人。
> 本文不是给普通访客看的站点介绍，而是修改英文文案时的操作手册。

维护英文文案时，先按下面的工作流执行；原则是：

**界面文案放字典，页面内容放 `docs/en`，不要把两者混在一起。**

## 0. 维护人员工作流

1. 确认当前分支和工作区状态：

   ```powershell
   git status
   git log --oneline -5
   ```

2. 判断要改的是 UI 文案还是页面内容，查本文第 1 节。
3. 只修改对应来源文件；不要直接改 `dist/`、缓存目录或生成的 HTML。
4. 修改后按第 7 节运行单元测试和构建；涉及页面行为时再跑 E2E。
5. 提交前按第 8 节清单逐项检查，并在提交信息中写清是文案调整还是结构变化。

## 1. 先判断改的是哪一类

调整前先确认目标属于哪一类：

| 类型 | 例子 | 修改位置 |
| --- | --- | --- |
| 界面 UI 文案 | 导航、按钮、状态标签、404 标题、品牌字标、语言切换辅助文本 | `src/i18n/messages.js` |
| 首页页面文案 | 首页标题、简介、区块正文、游戏目录文案 | `docs/en/home/*.md`、`docs/en/index.md` |
| 游戏页文案 | 游戏标题、简介、正文、游戏状态、入场动画文案 | `docs/en/games/<slug>/index.md` |
| 页面 SEO | title、description、canonical、hreflang、og:locale | VitePress frontmatter 与 `docs/.vitepress/config.mjs` |

不确定时，先在仓库里搜索现有字符串，不要直接复制一份新的文案逻辑。

## 2. UI 文案：修改 `src/i18n/messages.js`

所有界面文案集中放在：

```text
src/i18n/messages.js
```

字典按语言分为 `root`（中文）和 `en`（英文）。修改时必须同时检查两边：

```js
export const messages = {
  root: {
    brandWordmark: '元星联邦',
    homeTitle: '元星联邦',
    // ...
  },
  en: {
    brandWordmark: 'YuanXing',
    homeTitle: 'YuanXing Federation',
    // ...
  }
}
```

常见字段：

- `navAriaLabel`：导航的无障碍名称；
- `brandHomeLabel` / `brandAlt` / `brandWordmark`：品牌按钮标签、图片 alt 和品牌字标；
- `homeTitle`：首页主标题；
- `gameStatus`：游戏状态标签；
- `notFoundTitle` / `notFoundDescription`：404 页面；
- `languageSwitchLabel`：语言切换按钮的目标语言提示。

组件通过 `useUiMessages()` 读取文案，不要在 Vue 组件里重新写死英文句子：

```js
const ui = useUiMessages()
```

### 当前状态标签约定

英文 `gameStatus.translating` 当前显示为：

```text
translating
```

如果维护规则或产品要求改成 `Translating` 或其他写法，需要同时修改：

1. `src/i18n/messages.js` 的 `en.gameStatus.translating`；
2. `tests/unit/i18n.test.js` 对状态标签的断言；
3. 相关维护文档中的状态示例，避免文档和代码不一致。

## 3. 首页文案：修改 `docs/en/home`

英文首页内容位于：

```text
docs/en/index.md
docs/en/home/about.md
docs/en/home/games.md
docs/en/home/links.md
```

其中 `docs/en/home/*.md` 被 VitePress 的 `srcExclude` 排除独立路由，只作为首页 section 的数据源；不要把它们改成新页面。

每个 section 的 frontmatter 字段必须保持：

```yaml
---
id: about
title: About Us
navLabel: About
order: 10
---
```

- `id` 是锚点和导航键，不能翻译、不能改；
- `navLabel` 是导航栏英文标签；
- `order` 控制区块顺序，不要为了文案调整随意改。

如果新增 section，除了 Markdown 文件，还要同步：

1. `docs/en/index.md` 的 section 组件映射；
2. `src/components/chrome/useSiteNavigation.js` 的 `SECTION_POSITIONS`（桌面和手机坐标）；
3. 桌面、手机导航的截图验证。

## 4. 游戏页文案：修改 `docs/en/games/<slug>/index.md`

英文游戏页与中文页面保持相同目录层级：

```text
docs/games/<slug>/index.md
docs/en/games/<slug>/index.md
```

翻译正文时只改英文文件，不要改：

- 目录名 `<slug>` 和 frontmatter 的 `id`；
- `order`、`cover`、`entryAnimation` 等结构性字段；
- `docs/games/**` 中文原文；
- 中英文共享的图片路径。

游戏页 frontmatter 示例：

```yaml
---
type: game
id: example-game
title: Example Game
description: A short English description.
status: translating
order: 20
cover: /images/games/example-game.webp
entryAnimation: burn
entryOptions:
  lines:
    - The first English line
---
```

注意：

- `status` 使用状态值 `planned` / `translating` / `released` / `paused`，显示文案由 `messages.js` 决定；
- `entryOptions.lines` / `hint` 等入场动画文案属于英文页面内容，直接写英文；
- 正文图片统一使用 `docs/public/images/games/wiki/<slug>/` 下的共享文件，不要按语言复制一套图片；
- 游戏详情页默认只有中文。英文详情定稿后，在 `docs/games/<slug>/index.md` frontmatter 写 `detailLanguage: en` 并替换 `docs/en/games/<slug>/index.md`；不写时英文首页卡片回退中文详情。

## 5. 品牌字标和特殊术语

英文品牌字标当前标准写法是：

```text
YuanXing
```

不要写成：

```text
Yuanxing
Yuan Xing
Yuanxing Federation
```

品牌相关字段：

- 品牌字标：`brandWordmark`；
- 品牌图片 alt：`brandAlt`；
- 品牌按钮无障碍标签：`brandHomeLabel`。

如果修改品牌字标本身，还需要同步 `src/components/chrome/brandGeometry.js` 里的字标宽度系数：

- `元星联邦` 使用 `3.9`；
- `YuanXing` 使用 `4.48`。

品牌玻璃宽度依赖这个系数；不更新会导致英文品牌字标超出毛玻璃，或手机端语言按钮与品牌按钮宽度关系失效。

## 6. 语言切换的约束

语言切换由整页导航完成，不在客户端原地切换状态：

- 目标地址计算在 `src/i18n/useLanguageSwitch.js`；
- 中文使用 `/`，英文使用 `/en/`，不要新增 `/zh/`；
- 首页切换语言时保留当前 section 的 hash，例如 `#about`；
- 只有 `detailLanguage: en` 的游戏详情页才在 `/games/<slug>/` 与 `/en/games/<slug>/` 间切换；其余中文详情页的语言入口回退英文首页游戏区 `/en/#games`；
- 语言切换不应重新播放游戏入场动画（由 `entrySession` 的一次性跳过标记处理）。

不要在页面 Markdown 里写语言切换按钮，也不要通过客户端全局状态模拟语言切换。

## 7. 修改后的验证

在项目根目录执行：

```powershell
npm run test:unit
npm run build
```

涉及页面行为时再执行：

```powershell
$env:PLAYWRIGHT_BROWSER_CHANNEL='msedge'
npm run test:e2e
```

至少检查：

- `/` 与 `/en/` 都能正常打开；
- 中英文导航、按钮和状态标签没有混用；
- 页面 title、description、canonical / hreflang 没有因文案修改失效；
- 390px 手机宽度没有横向溢出；
- 带入场动画的游戏页能正常进入，语言切换不会重复播放入场动画；
- 如果改了品牌字标，检查手机端品牌玻璃和语言按钮是否仍对齐。

## 8. 提交前检查清单

- [ ] 确认改的是 UI 文案还是页面内容；
- [ ] UI 文案同时检查 `root` 和 `en`；
- [ ] 没有把 UI 文案写回 Markdown；
- [ ] 没有改路由、slug、`id`、`order` 等结构性字段；
- [ ] 没有复制语言专属图片目录；
- [ ] 状态标签、品牌名、无障碍文案已同步；
- [ ] `test:unit` 和 `build` 通过；
- [ ] 必要时 `test:e2e` 通过；
- [ ] 如架构或规则变化，同步更新 `AGENTS.md` 和维护文档。

## 9. 快速定位命令

在仓库根目录搜索文案：

```powershell
Select-String -Path src\**\*.js,src\**\*.vue,docs\**\*.md,tests\**\*.js -Pattern '要搜索的文案'
```

查找英文页面：

```powershell
Get-ChildItem docs\en -Recurse -Filter index.md
```

查找所有带入场动画的游戏页：

```powershell
Select-String -Path docs\games\**\index.md,docs\en\games\**\index.md -Pattern 'entryAnimation'
```
