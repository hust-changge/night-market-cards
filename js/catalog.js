'use strict'

// 牌面取值 0..51，花色顺序为黑桃、红桃、梅花、方块。
const SUITS = ['黑桃', '红桃', '梅花', '方块']
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
const NUM = '一二三四五六七八九十'
const HANDS = [
  ['高牌', 6, 1, '未组成其他牌型，只计最大的一张', [12]],
  ['一对', 14, 2, '两张点数相同', [9, 22]],
  ['两对', 26, 3, '两组不同点数的对子', [8, 34, 3, 16]],
  ['三条', 35, 4, '三张点数相同', [5, 18, 31]],
  ['顺子', 44, 5, '五张连续，A 可接 2 或 K', [14, 2, 29, 43, 5]],
  ['同花', 48, 5, '五张花色相同', [14, 16, 20, 21, 23]],
  ['葫芦', 60, 6, '三条加一对', [6, 19, 32, 9, 48]],
  ['四条', 80, 8, '四张点数相同', [10, 23, 36, 49]],
  ['同花顺', 110, 10, '同一花色的五张顺子', [28, 29, 30, 31, 32]],
  ['皇家同花顺', 150, 14, '同花色的 10、J、Q、K、A', [47, 48, 49, 50, 51]]
].map((r, id) => ({ id, name:r[0], chips:r[1], mult:r[2], text:r[3], example:r[4] }))

// 每一街先打普通局，再挑战有专属规则的守关首领。
const STAGES = [
  { place:'糖灯巷', boss:'糖串狸', skill:'串糖', rule:'少于 3 张，得分减半', tip:'试试在对子旁再添一张牌。', line:'想过这条街？先把糖串起来！', goals:[650, 1800], color:'#ffab52' },
  { place:'听雨楼', boss:'玉兔茶师', skill:'浅盏', rule:'本局只有 1 次换牌机会', tip:'先打小牌，留好顺子和同花。', line:'好茶只续一盏，落子可要想清楚。', goals:[3700, 4800], color:'#7ee6cf' },
  { place:'百戏台', boss:'千面狐', skill:'变脸', rule:'连续打出相同牌型，得分减半', tip:'交替打出不同牌型，就能破解。', line:'同一出好戏，我可不看第二遍。', goals:[5700, 6500], color:'#ffa1c7' },
  { place:'雷鼓门', boss:'白虎将军', skill:'催阵', rule:'本局只能出牌 3 次', tip:'多用换牌，争取每手都打出高分。', line:'三通鼓响，胜负已定！', goals:[7000, 7200], color:'#89cbff' },
  { place:'凌霄阁', boss:'烛夜龙王', skill:'龙鳞', rule:'不足 3 种花色，得分减半', tip:'尽量凑三种花色，留意预估分。', line:'把三色灯火，一起点亮吧。', goals:[9000, 10800], color:'#ffde82' }
].map((s, id) => Object.assign({ id, art:'boss' + (id+1) }, s))

// 每种判定同时提供图鉴文案和执行函数，预览和实际结算使用同一逻辑。
const CONDITIONS = {
  any: ['每次出牌', f => true],
  mix: ['红黑都有', f => f.red > 0 && f.black > 0],
  red: ['至少 2 张红牌', f => f.red >= 2],
  black: ['至少 2 张黑牌', f => f.black >= 2],
  red3: ['至少 3 张红牌', f => f.red >= 3],
  black3: ['至少 3 张黑牌', f => f.black >= 3],
  allred: ['全红且至少 2 张', f => f.red === f.n && f.n >= 2],
  allblack: ['全黑且至少 2 张', f => f.black === f.n && f.n >= 2],
  split: ['红黑各 2 张', f => f.red === 2 && f.black === 2],
  even: ['至少 2 张偶数牌', f => f.even >= 2],
  odd: ['至少 2 张奇数牌', f => f.n-f.even >= 2],
  even3: ['至少 3 张偶数牌', f => f.even >= 3],
  odd3: ['至少 3 张奇数牌', f => f.n-f.even >= 3],
  parity: ['奇偶都有', f => f.even > 0 && f.even < f.n],
  quad: ['集齐四种花色', f => f.colors === 4],
  tri: ['至少 3 种花色', f => f.colors >= 3],
  duo: ['恰好 2 种花色', f => f.colors === 2],
  mono: ['同一花色至少 3 张', f => f.sameSuit >= 3],
  mono4: ['同一花色至少 4 张', f => f.sameSuit >= 4],
  pure: ['同一花色且至少 2 张', f => f.colors === 1 && f.n >= 2],
  heart: ['含红桃', f => f.suits[1] > 0],
  spade: ['含黑桃', f => f.suits[0] > 0],
  club: ['含梅花', f => f.suits[2] > 0],
  dia: ['含方块', f => f.suits[3] > 0],
  hearts: ['至少 2 张红桃', f => f.suits[1] >= 2],
  spades: ['至少 2 张黑桃', f => f.suits[0] >= 2],
  clubs: ['至少 2 张梅花', f => f.suits[2] >= 2],
  dias: ['至少 2 张方块', f => f.suits[3] >= 2],
  rose: ['同时含红桃和方块', f => f.suits[1] && f.suits[3]],
  ink: ['同时含黑桃和梅花', f => f.suits[0] && f.suits[2]],
  buds: ['同时含梅花和红桃', f => f.suits[2] && f.suits[1]],
  peaks: ['同时含黑桃和方块', f => f.suits[0] && f.suits[3]],
  twins: ['同时含黑桃和红桃', f => f.suits[0] && f.suits[1]],
  sparks: ['同时含梅花和方块', f => f.suits[2] && f.suits[3]],
  pair: ['有相同点数', f => f.sameRank >= 2],
  pairs: ['至少两组对子', f => f.pairs >= 2],
  triple: ['有 3 张点数相同', f => f.sameRank >= 3],
  exactpair: ['牌型为一对', f => f.type === 1],
  two: ['牌型为两对', f => f.type === 2],
  rare: ['三条或更高牌型', f => f.type >= 3],
  solid: ['两对或更高牌型', f => f.type >= 2],
  single: ['牌型为高牌', f => f.type === 0],
  run2: ['有 2 个连续点数', f => f.run >= 2],
  run3: ['有 3 个连续点数', f => f.run >= 3],
  run4: ['有 4 个连续点数', f => f.run >= 4],
  run5: ['有 5 个连续点数', f => f.run >= 5],
  distinct: ['至少 4 种点数', f => f.distinct >= 4],
  different: ['恰好 3 种点数', f => f.distinct === 3],
  uniq: ['至少 3 张且点数各异', f => f.distinct === f.n && f.n >= 3],
  ace: ['含 A', f => f.ranks[14] > 0],
  king: ['含 K', f => f.ranks[13] > 0],
  queen: ['含 Q', f => f.ranks[12] > 0],
  jack: ['含 J', f => f.ranks[11] > 0],
  ten: ['含 10', f => f.ranks[10] > 0],
  nine: ['含 9', f => f.ranks[9] > 0],
  lucky: ['含 8', f => f.ranks[8] > 0],
  seven: ['含 7', f => f.ranks[7] > 0],
  six: ['含 6', f => f.ranks[6] > 0],
  five: ['含 5', f => f.ranks[5] > 0],
  four: ['含 4', f => f.ranks[4] > 0],
  three: ['含 3', f => f.ranks[3] > 0],
  deuce: ['含 2', f => f.ranks[2] > 0],
  face: ['含 J、Q 或 K', f => f.faces > 0],
  face2: ['至少 2 张 J/Q/K', f => f.faces >= 2],
  plain: ['至少 3 张且无 J/Q/K', f => f.n >= 3 && !f.faces],
  high: ['至少 2 张 10 至 A', f => f.high >= 2],
  low: ['至少 2 张 2 至 5', f => f.low >= 2],
  mid: ['至少 2 张 6 至 9', f => f.mid >= 2],
  wide: ['有 2~5 也有 10~A', f => f.low > 0 && f.high > 0],
  range: ['低、中、高牌都有', f => f.low && f.mid && f.high],
  one: ['只出 1 张', f => f.n === 1],
  small: ['最多 3 张', f => f.n <= 3],
  short: ['恰好 2 张', f => f.n === 2],
  third: ['恰好 3 张', f => f.n === 3],
  threeUp: ['至少 3 张', f => f.n >= 3],
  fourOnly: ['恰好 4 张', f => f.n === 4],
  fourUp: ['至少 4 张', f => f.n >= 4],
  full: ['出满 5 张', f => f.n === 5],
  light: ['牌面分合计不超过 18', f => f.sum <= 18],
  weight: ['牌面分合计至少 32', f => f.sum >= 32],
  heavy: ['牌面分合计至少 40', f => f.sum >= 40],
  oddsum: ['牌面分之和为奇数', f => f.sum % 2 === 1],
  evensum: ['牌面分之和为偶数', f => f.sum % 2 === 0]
}

const ITEMS = [
  ['铜钱','any',10,0],  ['灯笼','red',0,2], ['折扇','black',0,2], ['金铃','pair',18,0],
  ['糖串','threeUp',16,0], ['茶壶','small',10,1], ['锦鲤','mono',0,4], ['玉兔','low',0,3],
  ['纸伞','fourUp',19,0], ['狐面','face',0,2], ['弯月','high',0,2], ['流星','run3',0,3],
  ['葫芦','odd',19,0], ['腰鼓','any',0,1], ['桃花','heart',0,2], ['青龙','ace',0,3]
].map((r,id) => ({id, name:r[0], cond:r[1], chips:r[2], mult:r[3], text:CONDITIONS[r[1]][0]}))

module.exports = { NUM, SUITS, RANKS, HANDS, STAGES, CONDITIONS, ITEMS }
