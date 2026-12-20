'use strict'
const { ITEMS, CONDITIONS } = require('./catalog')

// 上三角表。每行是该灵物与右侧所有灵物的配方。字段为名称、条件、底分、倍率。
// 使用稳定的双编号作为图鉴存档键，调整数值不影响已收集的配方。
const RECIPES = [
  [ // 铜钱
    ['红火开市','mix',14,1], ['招财进宝','lucky',25,3], ['金玉齐鸣','pair',15,2],
    ['满贯糖钱','threeUp',18,1], ['一壶千金','small',20,2], ['锦鲤送财','mono',26,2],
    ['玉兔捣金','low',30,2], ['财源如雨','fourOnly',18,2], ['点石成金','face',14,2],
    ['月满金樽','weight',16,2], ['天降横财','run3',24,2], ['福禄双全','duo',22,2],
    ['一鼓生财','evensum',12,2], ['花开富贵','heart',17,1], ['金龙献瑞','ace',26,3]
  ],
  [ // 灯笼
    ['灯影摇风','split',28,3], ['灯铃报喜','rose',18,2], ['糖灯如昼','red3',21,2],
    ['围炉煮茶','allred',26,2], ['鱼灯巡游','hearts',30,3], ['兔灯迎春','deuce',28,3],
    ['雨巷流光','fourUp',12,1], ['狐火燎原','face2',24,3], ['海上明灯','dia',18,1],
    ['万家灯火','distinct',18,2], ['灯下小酌','odd',12,2], ['锣鼓张灯','full',20,1],
    ['花灯良宵','red',14,2], ['火树银花','quad',30,3]
  ],
  [ // 折扇
    ['清风鸣铃','ink',18,2], ['扇底生甜','three',24,3], ['清茗拂暑','allblack',26,2],
    ['扇动碧波','spades',28,3], ['玉兔追风','four',28,3], ['呼风唤雨','black3',21,2],
    ['藏面玄机','queen',28,3], ['风清月白','spade',18,1], ['星驰电掣','run4',36,4],
    ['乘风归去','odd3',22,2], ['长风擂鼓','black',14,2], ['桃花入扇','buds',21,2],
    ['风起云涌','tri',13,2]
  ],
  [ // 金铃
    ['三声糖响','triple',38,4], ['壶中清响','short',20,3], ['双鱼衔铃','pairs',28,3],
    ['银铃跃兔','even',15,2], ['雨打风铃','two',28,4], ['铃动千面','jack',27,3],
    ['月下双响','exactpair',18,2], ['星铃成串','run2',12,2], ['壶铃叮当','parity',14,1],
    ['金鼓齐鸣','solid',19,2], ['花铃相映','twins',21,2], ['龙吟九霄','nine',26,3]
  ],
  [ // 糖串
    ['甜茶暖心','third',24,2], ['糖衣锦鳞','dias',30,3], ['月兔偷糖','plain',16,2],
    ['蜜雨穿街','full',12,2], ['糖画灵狐','king',26,3], ['冰糖映月','high',15,2],
    ['连珠星雨','run5',48,5], ['蜜酿葫芦','different',18,2], ['串鼓连声','run3',18,3],
    ['桃花蜜露','heart',10,2], ['画龙点睛','rare',26,3]
  ],
  [ // 茶壶
    ['茶池游鲤','pure',28,2], ['玉盏浮香','light',21,2], ['檐下听雨','club',16,1],
    ['青丘茶会','face',21,1], ['杯中映月','one',42,3], ['星落茶汤','seven',26,3],
    ['以茶代酒','short',32,2], ['晨钟暮鼓','six',28,3], ['桃花春茗','hearts',25,4],
    ['龙井问茶','ace',32,2]
  ],
  [ // 锦鲤
    ['鱼跃玉池','low',22,3], ['伞下观鱼','mono4',34,4], ['锦鳞幻影','single',26,3],
    ['鲤跃寒潭','spades',36,2], ['鱼贯星河','run4',44,3], ['酒池鱼乐','pure',22,3],
    ['碧波鼓浪','mono',18,3], ['落花流水','clubs',30,3], ['鲤跃龙门','rare',32,3]
  ],
  [ // 玉兔
    ['兔踏春雨','even3',21,3], ['狡兔三窟','three',36,2], ['嫦娥奔月','queen',34,2],
    ['玉兔摘星','uniq',17,2], ['仙药入壶','five',28,3], ['玉杵捣药','even',22,1],
    ['春兔衔花','buds',28,1], ['玉兔乘龙','wide',16,2]
  ],
  [ // 纸伞
    ['烟雨迷踪','quad',24,4], ['月色朦胧','black3',30,1], ['流星雨落','distinct',26,1],
    ['醉步听雨','oddsum',12,2], ['骤雨如鼓','fourOnly',24,2], ['桃花细雨','red3',30,1],
    ['云布甘霖','full',17,2]
  ],
  [ // 狐面
    ['狐步月影','face2',32,2], ['戏法流星','run2',18,1], ['醉里看花','jack',35,2],
    ['百戏开场','king',32,2], ['人面桃花','rose',26,2], ['龙狐争辉','heavy',23,3]
  ],
  [ // 弯月
    ['众星拱月','ten',26,3], ['举杯邀月','oddsum',20,1], ['月圆更鼓','mid',14,2],
    ['花好月圆','allred',18,3], ['明珠照夜','peaks',21,2]
  ],
  [ // 流星
    ['星斗满壶','seven',34,2], ['星鼓连天','mid',21,2], ['星落繁花','sparks',21,2],
    ['飞龙在天','run3',32,2]
  ],
  [ // 葫芦
    ['酒酣击鼓','nine',34,2], ['桃花酿酒','odd3',15,3], ['醉龙出海','heavy',31,2]
  ],
  [ // 腰鼓
    ['花鼓迎春','tri',19,1], ['龙腾虎跃','solid',12,3]
  ],
  [ // 桃花
    ['十里春风','range',23,2]
  ]
]

function key(a,b) { return a < b ? a+'-'+b : b+'-'+a }
const LINKS = []
const INDEX = {}
RECIPES.forEach((row,a) => {
  if (row.length !== ITEMS.length-a-1) throw new Error('灵物配方数量不符 '+a)
  row.forEach((data,i) => {
    const b = a+i+1
    const link = {id:key(a,b), no:LINKS.length+1, a, b, name:data[0], cond:data[1], chips:data[2], mult:data[3], text:CONDITIONS[data[1]][0]}
    LINKS.push(link)
    INDEX[link.id] = link
  })
})
function link(a,b) { return INDEX[key(a,b)] }
function linksFor(ids) {
  const result = []
  for (let i=0; i<ids.length; i++) {
    for (let j=i+1; j<ids.length; j++) result.push(link(ids[i],ids[j]))
  }
  return result
}
function bonus(item) {
  return [(item.chips ? '底分+'+item.chips : ''), (item.mult ? '倍率+'+item.mult : '')].filter(Boolean).join('  ')
}

module.exports = {LINKS, INDEX, link, linksFor, bonus}
