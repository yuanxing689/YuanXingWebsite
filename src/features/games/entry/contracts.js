/**
 * 入场动画契约。
 *
 * 职责边界：
 * - 动画组件只负责画面与“何时结束”，只接收 options、只 emit done；
 * - 宿主 GameEntryOverlay 负责按 frontmatter 选择动画、合并默认参数、
 *   会话去重、挂载与卸载；
 * - 注册表 registry 负责 id → 组件、默认参数和会话键。
 *
 * 组件必须满足：
 * 1. 根节点覆盖整个视口，fading / done 期间不拦截交互；
 * 2. 任何分支最终都要 emit('done')，内部要有超时兜底，不能永久占屏；
 * 3. 所有定时器、rAF 和全局监听在卸载时清理；
 * 4. 不读写 sessionStorage，不访问路由，不做导航。
 *
 * @typedef {object} EntryAnimationOptions
 * @property {string[]} [lines] 燃烧动画的引言文案
 * @property {string} [hint] 燃烧动画的点击提示文案
 * @property {boolean} [autoScroll] 结束后是否回到页面顶部
 * @property {boolean} [debug] 是否输出调试日志
 * @property {number} [delayBefore] 太阳动画开始前停留时间（毫秒）
 * @property {number} [duration] 太阳动画时长（毫秒）
 * @property {number} [sunTargetX] 太阳落点在封面原图中的横向比例（默认 0.5058）
 * @property {number} [sunTargetY] 太阳落点在封面原图中的纵向比例（默认 0.4188）
 * @property {number} [sunTargetSize] 太阳落点圆点直径占封面宽度的比例（默认 0.0292）
 * @property {number} [holdAfter] 动画结束后保持时间（毫秒）
 * @property {number} [fade] 淡出时长（毫秒）
 * @property {number} [eyeOpenDuration] 黑泪浪潮动画的裂口划开并挤出第一滴泪的时长（毫秒），参数名沿用
 * @property {number} [tearDuration] 黑泪浪潮动画的泪滴拉丝坠落时长（毫秒）
 * @property {number} [waveDuration] 黑泪浪潮动画的液面上涨铺满时长（毫秒）
 * @property {number} [chargeDuration] 机械门动画的警示灯与齿轮充能时长（毫秒）
 * @property {number} [unlockDuration] 机械门动画的锁栓回收与中缝发亮时长（毫秒）
 * @property {number} [openDuration] 机械门动画的两扇门滑开时长（毫秒）
 * @property {boolean} [oncePerSession] 同一标签页会话是否只播一次
 *
 * @typedef {object} EntryAnimationDefinition
 * @property {Function} component 动画组件（props: options，emits: done）
 * @property {EntryAnimationOptions} defaults 组件默认参数
 * @property {string} sessionKey 会话去重键
 */

export {}
