/**
 * 黑泪浪潮的纯计算部分：液面轮廓与表面皱纹贴图。
 * 不依赖 Vue、路由和存储；轮廓是纯函数可直接单测，贴图需要 canvas 2D。
 */

/**
 * 确定性伪随机（mulberry32）：同一视口下每次生成的轮廓一致，刷新不会变样。
 * @param {number} seed
 */
function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value) => Math.round(value * 10) / 10
// 从 [min, max] 区间取一个随机值
const between = (rnd, [min, max]) => min + rnd() * (max - min)

/**
 * 液面轮廓的形状参数（前后两层共用同一形状，只差抬高量和拉伸比）。
 * 间距是轮廓宽度的百分比，高度是视口高度的百分比（vh）。
 */
const CREST_SHAPE = Object.freeze({
  // 相邻控制点的间距，决定鼓包的宽窄
  spacing: [5, 9],
  // 低频涌浪的幅度，让整条边缘有大起大落而不是机械地回到基线
  swell: [0.8, 1.6],
  // 圆鼓包在涌浪之上再拱起的高度：谷底回到基线附近，峰才拔得高
  mounds: [0, 8],
  spikeChance: 0.26,
  // 尖爪：粘稠液面被拉起的细长液柱
  spike: [12, 22]
})

export const CREST_PROFILES = Object.freeze({
  // 前层：液面主体
  front: { ...CREST_SHAPE, lift: 0, stretch: 1 },
  // 后层：同一条轮廓略微抬高并拉伸，露出来的一圈亮边是液面上沿的高光线
  back: { ...CREST_SHAPE, lift: 4, stretch: 1.06 }
})

/**
 * 生成液面轮廓：连续起伏的圆润边缘，偶尔拔起一根细尖爪，
 * 复刻粘稠液面被拉出的不规则形状。
 * 坐标原点在容器左上角，基线在 y = baseline，向上凸起为 y 负方向。
 * 凸起必须落在 [0, baseline] 之内，否则会被元素盒外的裁剪切掉。
 *
 * @param {number} width 轮廓宽度（像素）
 * @param {number} viewportHeight 视口高度（像素），把凸起幅度换算成视口比例
 * @param {number} baseline 基线到容器顶的距离（像素），即凸起的可用空间
 * @param {number} depth 闭合区域向下延伸到的高度（像素），即容器底
 * @param {number} seed 随机种子
 * @param {(typeof CREST_PROFILES)[key]} profile 形态参数
 * @returns {{ crest: string, closed: string }} crest 是开放的上缘，closed 是可直接裁剪的闭合区域
 */
export function buildCrestPaths(width, viewportHeight, baseline, depth, seed, profile) {
  const rnd = seededRandom(seed)
  const unit = viewportHeight / 100
  const phaseA = rnd() * Math.PI * 2
  const phaseB = rnd() * Math.PI * 2
  const swellA = between(rnd, profile.swell)
  const swellB = swellA * 0.45

  // 先铺一串控制点：涌浪 + 圆鼓包，按概率替换成尖爪
  const points = []
  let afterSpike = false
  for (let x = 0; ; x = Math.min(width, x + ((afterSpike ? 2.5 : between(rnd, profile.spacing)) / 100) * width)) {
    const t = x / width
    let y =
      (swellA * Math.sin(t * Math.PI * 2.2 + phaseA) + swellB * Math.sin(t * Math.PI * 5.4 + phaseB)) *
      unit
    let spikeDepth = 0
    afterSpike = false
    if (x > 0 && x < width) {
      if (rnd() < profile.spikeChance) {
        spikeDepth = between(rnd, profile.spike)
        y += spikeDepth * unit
        // 尖爪要细：把前一个点拉近，让它两侧的区间都短，底才窄
        const anchor = points[points.length - 2]
        if (anchor) points[points.length - 1].x = Math.max(anchor.x + 1, x - width * 0.02)
        afterSpike = true
      } else {
        y += between(rnd, profile.mounds) * unit
      }
    }
    points.push({ x, y, spikeDepth })
    if (x >= width) break
  }

  const lift = profile.lift
  const stretch = profile.stretch
  const Y = (y) => round(baseline - y * stretch - lift)
  const commands = []

  // 用三次贝塞尔连接控制点：普通点两侧水平相切，所以鼓包和波谷都是圆的；
  // 尖爪两侧以很陡的角度进出，得到底宽顶细的尖。
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i]
    const q = points[i + 1]
    const dx = q.x - p.x
    const c1x = p.x + dx * (p.spikeDepth ? 0.12 : 0.38)
    const c1y = Y(p.y - p.spikeDepth * 0.6)
    const c2x = q.x - dx * (q.spikeDepth ? 0.12 : 0.38)
    const c2y = Y(q.y - q.spikeDepth * 0.6)
    commands.push(`C${round(c1x)} ${c1y} ${round(c2x)} ${c2y} ${round(q.x)} ${Y(q.y)}`)
  }

  const startY = Y(points[0].y)
  const curve = commands.join(' ')
  const bottom = Math.ceil(depth)
  return {
    crest: `M0 ${startY} ${curve}`,
    // 左右两条竖边都要显式画出，否则 Z 会斜着闭合，漏出一块三角
    closed: `M0 ${bottom} L0 ${startY} ${curve} L${round(width)} ${bottom} Z`
  }
}

function hash(ix, iy, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * 周期化 value noise：lattice 坐标对 period 取模，保证贴图四周无缝。
 * 调用方保证 x、y 非负。
 */
function valueNoise(x, y, period, seed) {
  const x0 = x | 0
  const y0 = y | 0
  const fx = x - x0
  const fy = y - y0
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
  const xa = x0 % period
  const xb = (xa + 1) % period
  const ya = y0 % period
  const yb = (ya + 1) % period
  const a = hash(xa, ya, seed)
  const b = hash(xb, ya, seed)
  const c = hash(xa, yb, seed)
  const d = hash(xb, yb, seed)
  const top = a + (b - a) * u
  return top + ((c + (d - c) * u) - top) * v
}

// 周期化分形噪声：每个倍频程的周期同比翻倍，整张图仍以 period 为周期
function fractalNoise(x, y, period, octaves, seed) {
  let sum = 0
  let amplitude = 0.5
  let norm = 0
  let p = period
  let f = 1
  for (let k = 0; k < octaves; k++) {
    sum += amplitude * valueNoise(x * f, y * f, p, seed + k * 101)
    norm += amplitude
    amplitude *= 0.5
    p *= 2
    f *= 2
  }
  return sum / norm
}

/** 皱纹贴图的边长与周期：周期 5 表示一张贴图里大约有 5 个大漩涡。 */
export const INK_TILE = Object.freeze({ size: 256, period: 5 })

/**
 * 生成液面表面的皱纹贴图。
 *
 * 做法：周期化分形噪声先互相扭曲（domain warp）得到漩涡状的高度场，
 * 再按法线做一次光照，最后编码成可无缝平铺的“明暗叠加层”——亮处是带透明度的
 * 银紫白，暗处是带透明度的黑，叠在任何底色上都是粘稠液体的质感。
 * 纯整数哈希，不依赖各浏览器不同的噪声实现，结果处处一致。
 *
 * 直接返回 canvas：调用方用 createPattern 放大填充，连续采样不会有平铺接缝。
 *
 * @returns {HTMLCanvasElement | null} 拿不到 canvas 2D 时返回 null
 */
export function createInkTile() {
  const { size, period } = INK_TILE
  const warp = 2.2
  const octaves = 4
  const seed = 11
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null

  // 位移场是低频的，按 1/4 分辨率采样再双线性插值即可；网格首尾同点，插值跨界也连续。
  const grid = size / 4 + 1
  const warpX = new Float32Array(grid * grid)
  const warpY = new Float32Array(grid * grid)
  for (let j = 0; j < grid; j++) {
    for (let i = 0; i < grid; i++) {
      const u = (i / (grid - 1)) * period
      const v = (j / (grid - 1)) * period
      warpX[j * grid + i] = (fractalNoise(u + 3.1, v + 1.7, period, 2, seed) - 0.5) * 2 * warp
      warpY[j * grid + i] = (fractalNoise(u + 9.4, v + 5.3, period, 2, seed + 37) - 0.5) * 2 * warp
    }
  }

  // 高度场；整体加一个整数偏移，保证传给 valueNoise 的坐标非负
  const offset = 16
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * (grid - 1)
    const j = Math.min(gy | 0, grid - 2)
    const fy = gy - j
    const rowTop = j * grid
    const rowBottom = rowTop + grid
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * (grid - 1)
      const i = Math.min(gx | 0, grid - 2)
      const fx = gx - i
      const tx = warpX[rowTop + i]
      const bx = warpX[rowBottom + i]
      const dx = (tx + (warpX[rowTop + i + 1] - tx) * fx) * (1 - fy) + (bx + (warpX[rowBottom + i + 1] - bx) * fx) * fy
      const ty = warpY[rowTop + i]
      const by = warpY[rowBottom + i]
      const dy = (ty + (warpY[rowTop + i + 1] - ty) * fx) * (1 - fy) + (by + (warpY[rowBottom + i + 1] - by) * fx) * fy
      height[y * size + x] = fractalNoise(
        (x / size) * period + dx + offset,
        (y / size) * period + dy + offset,
        period,
        octaves,
        seed + 71
      )
    }
  }

  // 光照：光从左上方来；法线用取模的邻域差分，贴图边缘同样无缝
  const lightX = -0.42
  const lightY = -0.58
  const lightZ = 0.7
  const slope = 9
  const ambient = 0.14
  const diffuseStrength = 1.2
  const specularStrength = 0.45
  const image = context.createImageData(size, size)
  const data = image.data
  for (let y = 0; y < size; y++) {
    const up = ((y - 1 + size) % size) * size
    const down = ((y + 1) % size) * size
    const row = y * size
    for (let x = 0; x < size; x++) {
      const left = height[row + ((x - 1 + size) % size)]
      const right = height[row + ((x + 1) % size)]
      const nx0 = (left - right) * slope
      const ny0 = (height[up + x] - height[down + x]) * slope
      const inv = 1 / Math.sqrt(nx0 * nx0 + ny0 * ny0 + 1)
      const nx = nx0 * inv
      const ny = ny0 * inv
      const nz = inv
      const lambert = Math.max(0, nx * lightX + ny * lightY + nz * lightZ)
      const specular = lambert ** 26 * specularStrength
      const delta = ambient + lambert * diffuseStrength - 1 + specular
      const index = (row + x) * 4
      if (delta >= 0) {
        data[index] = 204
        data[index + 1] = 197
        data[index + 2] = 226
        data[index + 3] = Math.min(255, delta * 255)
      } else {
        data[index] = 0
        data[index + 1] = 0
        data[index + 2] = 0
        data[index + 3] = Math.min(255, -delta * 255)
      }
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}
