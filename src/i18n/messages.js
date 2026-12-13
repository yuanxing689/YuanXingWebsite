/**
 * 站点 UI 文案字典。
 *
 * 这里只放导航、按钮、状态、错误页等界面文案；页面正文和游戏 Wiki
 * 仍由 docs 下的 Markdown 维护。
 */
export const messages = {
  root: {
    navAriaLabel: '主导航',
    brandHomeLabel: '返回元星联邦首页',
    brandAlt: '元星联邦',
    brandWordmark: '元星联邦',
    homeTitle: '元星联邦',
    gameUntitled: '未命名游戏',
    gameCoverAlt: (title) => `${title} 封面`,
    gameStatus: {
      planned: '计划中',
      translating: '汉化中',
      released: '已发布',
      paused: '暂停',
      unknown: '状态待补充'
    },
    carouselAriaLabel: '汉化游戏列表',
    currentGame: (title) => `当前游戏：${title}`,
    aboutFallback: '汉化组介绍',
    gamesFallback: '汉化游戏目录',
    linksFallback: '社交链接',
    contentEmpty: '内容待补充。',
    gamesEmpty: '游戏目录整理中。',
    notFoundTitle: '这颗星不在星图上',
    notFoundDescription: '你要访问的页面可能已被移动、更名，或者从未存在过。',
    notFoundPathLabel: '请求路径',
    notFoundHome: '返回首页',
    notFoundGames: '浏览游戏目录',
    languageSwitchLabel: 'English'
  },
  en: {
    navAriaLabel: 'Main navigation',
    brandHomeLabel: 'Back to YuanXing Federation home',
    brandAlt: 'YuanXing Federation',
    brandWordmark: 'YuanXing',
    homeTitle: 'YuanXing Federation',
    gameUntitled: 'Untitled game',
    gameCoverAlt: (title) => `${title} cover`,
    gameStatus: {
      planned: 'Planned',
      translating: 'In translation',
      released: 'Released',
      paused: 'Paused',
      unknown: 'Status pending'
    },
    carouselAriaLabel: 'Localized games',
    currentGame: (title) => `Current game: ${title}`,
    aboutFallback: 'About the group',
    gamesFallback: 'Localized Games',
    linksFallback: 'Social Links',
    contentEmpty: 'Content coming soon.',
    gamesEmpty: 'Game catalog coming soon.',
    notFoundTitle: 'This star is not on the star map',
    notFoundDescription: 'The page you are looking for may have been moved, renamed, or never existed.',
    notFoundPathLabel: 'Requested path',
    notFoundHome: 'Back home',
    notFoundGames: 'Browse games',
    languageSwitchLabel: '简体中文'
  }
}

export function getMessages(localeIndex) {
  return messages[localeIndex] || messages.root
}
