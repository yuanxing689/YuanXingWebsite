import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getEntryAnimationId,
  getEntryAnimationOptions
} from '../../src/features/games/entry/entryConfig.js'
import {
  consumeEntrySkip,
  hasPlayedEntry,
  markEntrySkip,
  markEntryPlayed
} from '../../src/features/games/entry/entrySession.js'

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value))
    },
    removeItem: (key) => {
      map.delete(key)
    }
  }
}

test('entryAnimation 是唯一的入场动画声明字段', () => {
  assert.equal(getEntryAnimationId({ entryAnimation: 'burn' }), 'burn')
  assert.equal(getEntryAnimationId({ entryAnimation: ' sunrise ' }), 'sunrise')
  assert.equal(getEntryAnimationId({ entryAnimation: ' tearwave ' }), 'tearwave')
  assert.equal(getEntryAnimationId({ entryAnimation: ' blastdoor ' }), 'blastdoor')
  assert.equal(getEntryAnimationId({ entryAnimation: '' }), null)
  assert.equal(getEntryAnimationId({ entryAnimation: 42 }), null)
  assert.equal(getEntryAnimationId({}), null)
  assert.equal(getEntryAnimationId(null), null)
})

test('未注册的动画 id 视同没有入场动画', () => {
  assert.equal(getEntryAnimationId({ entryAnimation: 'glitch' }), null)
  assert.equal(getEntryAnimationId({ entryAnimation: 'BURN' }), null)
})

test('旧版布尔字段不再生效，只认 entryAnimation', () => {
  assert.equal(getEntryAnimationId({ burnIntro: true }), null)
  assert.equal(getEntryAnimationId({ sunriseEntry: true }), null)
  assert.equal(getEntryAnimationId({ burnLines: ['旧文案'] }), null)
  assert.equal(
    getEntryAnimationId({ burnIntro: true, entryAnimation: 'sunrise' }),
    'sunrise'
  )
})

test('entryOptions 只接受对象，燃烧文案统一成数组', () => {
  assert.deepEqual(getEntryAnimationOptions({}, 'burn'), {})
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: { lines: '单行文案' } }, 'burn'),
    { lines: ['单行文案'] }
  )
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: { lines: ['一', '二'] } }, 'burn'),
    { lines: ['一', '二'] }
  )
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: ['bad'] }, 'burn'),
    {}
  )
  // 旧 burnLines 不再回填。
  assert.deepEqual(
    getEntryAnimationOptions({ burnLines: ['旧文案'] }, 'burn'),
    {}
  )
  // 非燃烧动画不规范化 lines。
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: { duration: 900 } }, 'sunrise'),
    { duration: 900 }
  )
})

test('tearwave 的时序参数按原样透传，不做燃烧文案规范化', () => {
  assert.deepEqual(
    getEntryAnimationOptions(
      { entryOptions: { eyeOpenDuration: 1600, tearDuration: 2000 } },
      'tearwave'
    ),
    { eyeOpenDuration: 1600, tearDuration: 2000 }
  )
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: { lines: '不相关' } }, 'tearwave'),
    { lines: '不相关' }
  )
})

test('blastdoor 的时序参数按原样透传，不做燃烧文案规范化', () => {
  assert.deepEqual(
    getEntryAnimationOptions(
      {
        entryOptions: {
          chargeDuration: 1000,
          unlockDuration: 600,
          openDuration: 1800
        }
      },
      'blastdoor'
    ),
    { chargeDuration: 1000, unlockDuration: 600, openDuration: 1800 }
  )
  assert.deepEqual(
    getEntryAnimationOptions({ entryOptions: { lines: '不相关' } }, 'blastdoor'),
    { lines: '不相关' }
  )
})

test('会话去重按动画键分别记录，存储不可用时静默退回播放', () => {
  const storage = createStorage()
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-burn'), false)
  markEntryPlayed(storage, 'yuanxing-entry-burn')
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-burn'), true)
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-sunrise'), false)
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-tearwave'), false)
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-blastdoor'), false)
  markEntryPlayed(storage, 'yuanxing-entry-tearwave')
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-tearwave'), true)
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-blastdoor'), false)
  assert.equal(hasPlayedEntry(storage, 'yuanxing-entry-sunrise'), false)

  assert.equal(hasPlayedEntry(null, 'yuanxing-entry-burn'), false)
  assert.equal(hasPlayedEntry(storage, ''), false)
  markEntryPlayed(null, 'yuanxing-entry-burn')

  const broken = {
    getItem() {
      throw new Error('denied')
    },
    setItem() {
      throw new Error('denied')
    }
  }
  assert.equal(hasPlayedEntry(broken, 'yuanxing-entry-burn'), false)
  markEntryPlayed(broken, 'yuanxing-entry-burn')
})

test('语言切换跳过标记只消费一次', () => {
  const storage = createStorage()

  assert.equal(consumeEntrySkip(storage), false)
  markEntrySkip(storage)
  assert.equal(consumeEntrySkip(storage), true)
  assert.equal(consumeEntrySkip(storage), false)

  markEntrySkip(null)
  assert.equal(consumeEntrySkip(null), false)
})
