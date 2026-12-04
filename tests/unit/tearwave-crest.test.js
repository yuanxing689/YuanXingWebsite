import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCrestPaths,
  CREST_PROFILES
} from '../../src/features/games/entry/animations/tearwave/tearwaveTexture.js'

// 提取曲线各段的终点，用来核对范围和前后两层的关系
// crest 形如 "M0 199 C…"，closed 形如 "M0 922 L0 199 C…"，上缘起点都是 (0, y)
function endpoints(path) {
  const start = path.match(/^(?:M0 [\d.-]+ L0 |M0 )([\d.-]+)/)
  const list = [[0, Number(start[1])]]
  for (const match of path.matchAll(/C[\d.-]+ [\d.-]+ [\d.-]+ [\d.-]+ ([\d.-]+) ([\d.-]+)/g)) {
    list.push([Number(match[1]), Number(match[2])])
  }
  return list
}

// 1280×720 的视口，基线上方留 202px 余量，容器高 922
const SIZE = [1280, 720, 202, 922]

test('同一组参数生成的轮廓一致，换种子才会变样', () => {
  const a = buildCrestPaths(...SIZE, 7, CREST_PROFILES.front)
  const b = buildCrestPaths(...SIZE, 7, CREST_PROFILES.front)
  const c = buildCrestPaths(...SIZE, 8, CREST_PROFILES.front)
  assert.equal(b.crest, a.crest)
  assert.equal(b.closed, a.closed)
  assert.notEqual(c.crest, a.crest)
})

test('凸起全部落在基线上方的余量内，闭合区域带左右两条竖边', () => {
  const { closed } = buildCrestPaths(...SIZE, 7, CREST_PROFILES.front)
  for (const [, y] of endpoints(closed)) {
    assert.ok(y >= 0 && y <= 922, `y=${y} 超出容器，会被裁掉`)
  }
  // 缺任何一条竖边，Z 都会斜着闭合，漏出一块三角
  assert.ok(closed.startsWith('M0 922 L0 '))
  assert.ok(closed.endsWith('L1280 922 Z'))
})

test('上缘从左端单调画到右端', () => {
  const list = endpoints(buildCrestPaths(...SIZE, 7, CREST_PROFILES.front).crest)
  assert.equal(list[0][0], 0)
  assert.equal(list.at(-1)[0], 1280)
  for (let i = 1; i < list.length; i++) {
    assert.ok(list[i][0] > list[i - 1][0], `第 ${i} 段往回折了`)
  }
})

test('前后两层共用同一条形状，后层处处更高才能露出亮边', () => {
  const front = endpoints(buildCrestPaths(...SIZE, 7, CREST_PROFILES.front).crest)
  const back = endpoints(buildCrestPaths(...SIZE, 7, CREST_PROFILES.back).crest)
  assert.equal(back.length, front.length)
  for (let i = 0; i < front.length; i++) {
    assert.equal(back[i][0], front[i][0])
    assert.ok(back[i][1] <= front[i][1], `第 ${i} 个点后层反而更低`)
  }
})
