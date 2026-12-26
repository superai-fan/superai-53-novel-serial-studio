export type T = (zh: string, en: string) => string
export type Plan = { premise: string; genre: number; count: number; volumes: number }
export const initial: Plan = { premise: '', genre: 1, count: 200, volumes: 8 }
export const pad = (n: number) => String(n).padStart(2, '0')
export const book = (t: T) => t('长夜问道', 'Path of Night')
export const genres = (t: T) =>
  t(
    '都市脑洞|玄幻成长|悬疑推理|科幻星际|历史架空',
    'Urban fantasy|Epic fantasy|Mystery|Space opera|Alternate history',
  ).split('|')
export const volume = (v: number, t: T) => t(`第${'一二三四五六七八九十'[v - 1]}卷`, `Vol. ${v}`)
export const chapter = (n: number, t: T) => t(`第${n}章`, `Ch. ${n}`)
export const premise = (t: T) =>
  t(
    '长夜吞没九州，少年沈砚提着一盏以记忆为灯油的古灯，寻找最后一次日出。',
    'Night has swallowed the realm. Shen carries a lantern that burns memories in search of the last sunrise.',
  )
export const volumeName = (v: number, t: T) =>
  t(
    '云海初境|无声城|镜河故人|雪落天门|灯塔之下|永夜行军|日轮重铸|万家灯火|归途|天光',
    'Sea of Clouds|Silent City|Mirror River|Snow Gate|Below the Beacon|Night March|Sunforge|Home Fires|Return|Daybreak',
  ).split('|')[v - 1]
export const volOf = (n: number, p: Plan) => Math.floor(((n - 1) * p.volumes) / p.count) + 1
export function chapters(v: number, p: Plan) {
  const offset = Math.ceil(((v - 1) * p.count) / p.volumes)
  return Array.from({ length: Math.ceil((v * p.count) / p.volumes) - offset }, (_, i) => offset + i + 1)
}
export const act = (v: number, p: Plan) =>
  v <= Math.round(p.volumes * 0.25) ? 0 : v <= Math.round(p.volumes * 0.75) ? 1 : 2
export function title(n: number, t: T, p: Plan) {
  const early = t(
    '长夜将至|山门故人|破碎的玉简|渡河人|剑鸣九霄|雾海孤灯|不速之客|古塔回声|照夜之约|深渊来信|无名碑|月下归途',
    'Nightfall|An Old Friend|The Jade Shard|The Ferryman|Singing Steel|A Light in the Mist|The Stranger|Tower Echoes|A Pact at Night|A Letter from Below|Nameless Stone|Moonlit Return',
  ).split('|')
  if (n <= early.length && p.genre === 1) return early[n - 1]
  const place = t('旧城|孤峰|暗巷|星港|皇城', 'Old Town|Lone Peak|Dark Alley|Starport|Citadel').split('|')[
    p.genre
  ]
  const a = t(
    '寒江|断桥|暮雪|孤舟|长街|薄雾|朝露|枯井|月影|空谷|白塔|北境|霜林|旧梦|深夜|风起|无眠|荒原|南山',
    'River|Bridge|Snow|Boat|Street|Mist|Dew|Well|Moon|Valley|Tower|North|Forest|Dream|Night|Wind|Vigil|Plain|Hill',
  ).split('|')
  const b = t(
    '密语|归客|残卷|追凶|秘境|裂痕|来信|相逢|遗孤|旧闻|真相|余烬',
    'Whispers|Return|Scroll|Hunt|Secrets|Rift|Letter|Encounter|Orphan|Rumors|Truth|Embers',
  ).split('|')
  return [n % 20 === 0 ? place : a[(n % 20) - 1], b[Math.floor(n / 20)]].join(t('', ' · '))
}
export const tension = (n: number) => [24, 47, 35, 64, 49, 86, 57, 72, 54, 94][(n - 1) % 10]
export const goal = (n: number) => 2400 + (n % 5) * 200
export function hook(n: number, t: T, p: Plan) {
  const clue = t(
    '失踪的引路人|一份被改写的契约|没有影子的孩子|倒转的时钟|第二封遗书|雾中的孤灯|错位的脚印',
    'a missing guide|a rewritten pact|a child with no shadow|a reversed clock|a second will|a light in the mist|a displaced footprint',
  ).split('|')[(n - 1) % 7]
  const action = t(
    '暴露了主角的秘密|让同伴陷入两难|揭穿了城主的身世|指向一条危险的捷径|预示更大的背叛',
    'exposes a secret|divides the allies|reveals the ruler’s past|offers a dangerous shortcut|foretells betrayal',
  ).split('|')[n % 5]
  return (
    t(`追查${clue}时，一条新线索${action}。`, `While tracking ${clue}, a discovery ${action}.`) +
    (n === 1 ? ' ' + (p.premise || premise(t)) : '')
  )
}
export function prose(n: number, t: T, p: Plan) {
  if (n !== 6 || p.genre !== 1)
    return [
      hook(n, t, p),
      t(
        `沈砚在纸上写下“${title(n, t, p)}”四个字。墨还未干，窗外便传来一阵叩门声。`,
        `Shen wrote “${title(n, t, p)}” on the page. Before the ink dried, a knock sounded at the door.`,
      ),
      t(
        '他没有应声。那扇门的另一侧，是万丈深渊。',
        'He did not answer. Beyond that door lay a bottomless gorge.',
      ),
    ]
  return t(
    `雾，是从海底升起来的。
沈砚立在断崖边，脚下是翻涌不息的云海。远处群峰如墨，在月色里时隐时现，仿佛一头头蛰伏了千年的巨兽。
他低头看了看手中的青铜古灯。灯芯早已燃尽，可那一点幽蓝的火苗，却在风里静静地亮着。
“三百年了，终于有人走到了这里。”
声音从雾里传来，很轻，却像一柄薄刃，贴着他的脊背缓缓划过。沈砚猛地回头，身后空无一人。
唯有那条来时的石阶，不知何时，已经消失在了夜色之中。
他握紧剑柄。掌心的旧伤又开始发烫了。
“前辈既然等了这么久，何不现身一见？”
没有人回答。片刻之后，雾海深处亮起了第二盏灯。
紧接着是第三盏，第四盏……星星点点的微光连成一条蜿蜒的长河，流向天际那座倒悬的古塔。
那是师父在临终前，亲手从地图上抹去的地方。
沈砚忽然明白过来。这些灯，根本不是用来照路的。
每一盏灯下，都站着一个和他一模一样的人。`,
    `The mist rose from the bottom of the sea.
Shen stood on the broken cliff above a restless tide of clouds. In the moonlight the distant peaks came and went like ink-black beasts stirring from a thousand years of sleep.
He looked down at the bronze lantern in his hand. The wick had burned away, yet a blue flame stood perfectly still in the wind.
“Three hundred years. At last someone has made it this far.”
The voice came from the fog, soft as a blade sliding down his spine. He spun around. No one.
Even the stone steps he had climbed had vanished into the dark.
His grip tightened on the sword. The scar on his palm burned again.
“If you have waited so long, why not show yourself?”
Silence. Then a second lantern flared in the mist.
A third, a fourth. A river of sparks wound toward an inverted tower on the horizon.
His master had erased that tower from the map with a dying hand.
Suddenly Shen understood. These lights were never meant to guide him.
Under each lantern stood a man with his face.`,
  ).split('\n')
}
export function escapeHtml(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
export const paragraphs = (lines: string[]) => lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')
export function plain(html: string) {
  const node = document.createElement('template')
  node.innerHTML = html.replace(/<br\s*\/?>|<\/(p|div|h2|blockquote|li)>/gi, '\n')
  return node.content.textContent?.trim() || ''
}
export function words(s: string) {
  return s.match(/\p{Script=Han}|[a-zA-Z0-9’\x27]+/gu)?.length || 0
}
export type Action = 'continue' | 'expand' | 'polish'
export const actions = (t: T) => ({
  continue: t('AI 续写', 'AI Continue'),
  expand: t('扩写细节', 'Expand'),
  polish: t('文笔润色', 'Polish'),
})
export function revision(action: Action, text: string, t: T) {
  const lines = text.split('\n').filter(Boolean)
  if (action === 'continue')
    return t(
      '沈砚吹灭了手中的灯。\n隔着千丈云海，那些人也同时低下头去。只有最远处的那一点光，逆着风，朝他走了过来。\n“别回头，”那人说，“这一次，换我送你出去。”',
      'Shen blew out his lantern.\nAcross the sea of clouds the others bowed their heads in unison. Only the farthest light came closer, moving against the wind.\n“Don’t turn around,” the stranger said. “This time I’ll lead you out.”',
    )
  if (action === 'expand')
    return [
      lines[0],
      t(
        '潮气沿着衣袖一寸寸往里渗，带着铁锈和松脂混杂的气味。每呼出一口气，睫毛上便多结一层细白的霜。',
        'Damp crawled up his sleeves, smelling of iron and pine. Each breath left a thread of frost on his lashes.',
      ),
      ...lines.slice(1),
    ].join('\n')
  return lines
    .map((line, i) => {
      const changed = line
        .replace('雾，是从海底升起来的。', '起初，海底只浮起一缕薄雾。')
        .replace('翻涌不息', '奔涌')
        .replace('静静地亮着', '凝作一粒幽蓝的星')
        .replace(
          'The mist rose from the bottom of the sea.',
          'From the seabed, a single ribbon of mist unfurled.',
        )
        .replace('perfectly still', 'motionless')
      return !i && line === changed ? t('夜色渐深。', 'Night deepened. ') + line : changed
    })
    .join('\n')
}
