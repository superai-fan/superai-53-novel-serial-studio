import { useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  CircleCheck,
  Network,
  ScanLine,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  act,
  chapter,
  chapters,
  genres,
  goal,
  hook,
  pad,
  premise,
  tension,
  title,
  volume,
  volumeName,
  type Plan,
  type T,
} from './story'

export function Outline({
  p,
  t,
  run,
  busy,
  go,
}: {
  p: Plan
  t: T
  run: (p: Plan) => void
  busy: boolean
  go: (n: number) => void
}) {
  const [draft, set] = useState(p)
  const [custom, edit] = useState(!!p.premise)
  const [open, toggle] = useState([1])
  const acts = t('启程|对抗|终局', 'Setup|Conflict|Resolution').split('|')
  return (
    <section className="panel work">
      <h1>{t('分卷大纲', 'Volume outline')}</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(draft)
        }}
      >
        <label>
          {t('一句话故事', 'One-sentence premise')}
          <textarea
            rows={2}
            value={custom ? draft.premise : premise(t)}
            onChange={(e) => {
              edit(true)
              set({ ...draft, premise: e.target.value })
            }}
            required
          />
        </label>
        <div className="fields">
          <label>
            {t('题材', 'Genre')}
            <select value={draft.genre} onChange={(e) => set({ ...draft, genre: +e.target.value })}>
              {genres(t).map((g, i) => (
                <option value={i} key={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('目标章节', 'Chapters')}
            <input
              type="number"
              min={draft.volumes}
              max={200}
              value={draft.count || ''}
              required
              onChange={(e) => set({ ...draft, count: +e.target.value })}
            />
          </label>
          <label>
            {t('分卷数', 'Volumes')}
            <select value={draft.volumes} onChange={(e) => set({ ...draft, volumes: +e.target.value })}>
              {[5, 6, 7, 8, 9, 10].map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </label>
        </div>
        <button className="primary" disabled={busy || (!draft.premise.trim() && !!draft.premise)}>
          <Sparkles />
          {t('生成三幕大纲', 'Generate three-act outline')}
        </button>
      </form>
      <h2>
        {t('三幕主线', 'Three-act arc')}
        <small>
          {p.volumes} {t('卷', 'volumes')} · {p.count} {t('章', 'chapters')}
        </small>
      </h2>
      <p className="muted mb-4">{p.premise || premise(t)}</p>
      {Array.from({ length: p.volumes }, (_, i) => i + 1).map((v) => {
        const nums = chapters(v, p),
          a = act(v, p)
        return (
          <div key={v}>
            {(v === 1 || act(v - 1, p) !== a) && (
              <div className="act">
                {pad(a + 1)} · {acts[a]} —{' '}
                {t(
                  ['古灯认主，踏上寻光路', '与守夜人争夺最后的记忆', '以记忆换回黎明'][a],
                  [
                    'The lantern chooses its bearer',
                    'The Watch fights for the last memory',
                    'A memory buys back the dawn',
                  ][a],
                )}
              </div>
            )}
            <button
              className="volume"
              aria-expanded={open.includes(v)}
              onClick={() => toggle(open.includes(v) ? open.filter((k) => k !== v) : [...open, v])}
            >
              <BookOpen />
              {volume(v, t)} · {volumeName(v, t)}
              <span className="ml-auto muted">
                {pad(nums[0])} – {pad(nums.at(-1)!)}
              </span>
              <ChevronDown size={16} />
            </button>
            {open.includes(v) &&
              nums.map((n) => (
                <button className="block text-left w-full item" key={n} onClick={() => go(n)}>
                  <b>
                    {chapter(n, t)}　{title(n, t, p)}
                  </b>
                  <p>{hook(n, t, p)}</p>
                  <small>
                    {t('张力', 'Tension')} {tension(n)} / 100　·　{t('目标', 'Target')} {goal(n)}{' '}
                    {t('字', 'words')}
                  </small>
                </button>
              ))}
          </div>
        )
      })}
    </section>
  )
}
const people = (t: T) =>
  [
    [t('沈砚', 'Shen'), t('主角', 'Lead'), t('凝气三阶', 'Qi III'), t('沉稳、执着', 'Calm, tenacious'), 1],
    [
      t('苏晚', 'Su Wan'),
      t('引路人', 'Guide'),
      t('筑基初境', 'Foundation I'),
      t('敏锐、多疑', 'Sharp, wary'),
      2,
    ],
    [
      t('陆衡', 'Lu Heng'),
      t('师父', 'Mentor'),
      t('元婴七阶', 'Soul VII'),
      t('寡言、护短', 'Quiet, protective'),
      3,
    ],
  ] as const
const clues = (t: T) => [
  t('断裂的玉简', 'Broken jade'),
  t('青铜灯上的刻痕', 'Lantern markings'),
  t('失踪的渡河人', 'The lost ferryman'),
]
export const planted = [3, 1, 4],
  payoff = [5, 12, 5]
export type BibleData = { status: number[]; resolved: boolean[] }
export const bibleSeed: BibleData = { status: [0, 1, 2], resolved: [false, false, true] }
export function scan(t: T, n: number, data: BibleData, texts: string[]) {
  const results: string[] = []
  data.resolved.forEach((yes, i) => {
    if (!yes && n > payoff[i])
      results.push(
        t(
          `「${clues(t)[i]}」已过第${payoff[i]}章回收期限。`,
          `“${clues(t)[i]}” is overdue since Ch. ${payoff[i]}.`,
        ),
      )
  })
  texts.forEach((s, k) => {
    people(t).forEach(([name, , , , first], i) => {
      if (
        k + 1 > first &&
        data.status[i] === 2 &&
        (s.includes(people((z) => z)[i][0]) || s.includes(people((_, e) => e)[i][0]))
      )
        results.push(
          t(
            `${chapter(k + 1, t)}：${name}已故，请检查再次出场。`,
            `${chapter(k + 1, t)}: ${name} is deceased. Check reappearance.`,
          ),
        )
    })
    if (/(?:沈砚|Shen).{0,20}(?:元婴|化神|Soul VII|Ascendant)/i.test(s))
      results.push(
        t(
          `${chapter(k + 1, t)}：沈砚境界跃升，人物卡仍为凝气三阶。`,
          `${chapter(k + 1, t)}: Shen’s level jumps beyond Qi III.`,
        ),
      )
  })
  return results
}
function Graph({ t }: { t: T }) {
  const [selected, set] = useState(0)
  const nodes = [...people(t).map((p) => p[0]), t('照夜司', 'Night Watch'), t('云隐宗', 'Cloud Sect')]
  const positions = [
    [250, 127],
    [410, 192],
    [90, 192],
    [410, 52],
    [90, 52],
  ]
  const edges: [number, number, string][] = [
    [0, 1, t('盟友', 'Allies')],
    [0, 2, t('师徒', 'Mentor')],
    [0, 4, t('弟子', 'Member')],
    [2, 4, t('长老', 'Elder')],
    [1, 3, t('密探', 'Spy')],
    [3, 4, t('敌对', 'Rivals')],
  ]
  return (
    <div className="graph">
      <svg viewBox="0 0 500 250" className="w-full">
        {edges.map(([a, b, rel]) => (
          <g key={rel}>
            <path
              stroke={[a, b].includes(selected) ? '#18afcc' : '#454956'}
              strokeWidth="2"
              strokeDasharray={a === 3 ? '5 4' : undefined}
              d={`M${positions[a]} L${positions[b]}`}
            />
          </g>
        ))}
        {nodes.map((name, i) => (
          <g
            key={i}
            className="cursor-pointer"
            tabIndex={0}
            role="button"
            aria-pressed={selected === i}
            aria-label={name}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                set(i)
              }
            }}
            onClick={() => set(i)}
            transform={`translate(${positions[i]})`}
          >
            <rect
              x="-60"
              y="-23"
              width="120"
              height="46"
              rx={i > 2 ? 5 : 23}
              stroke={selected === i ? '#22d3ee' : '#505361'}
              fill="#191e26"
            />
            <text y="6" fill="white" textAnchor="middle">
              {name}
            </text>
          </g>
        ))}
      </svg>
      <div className="p-4">
        {edges
          .filter(([a, b]) => a === selected || b === selected)
          .map(([a, b, rel]) => (
            <p key={rel}>
              {nodes[a]} — {rel} — {nodes[b]}
            </p>
          ))}
      </div>
    </div>
  )
}
export function Bible({
  t,
  n,
  data,
  set,
  run,
  report,
  busy,
}: {
  t: T
  n: number
  data: BibleData
  set: (data: BibleData) => void
  run: () => void
  report?: string[]
  busy: boolean
}) {
  const [tab, pick] = useState(0)
  return (
    <section className="panel work">
      <h1>{t('世界观圣经', 'Story bible')}</h1>
      <div className="flex items-center gap-3 flex-wrap">
        <button className="primary" disabled={busy} onClick={run}>
          <ScanLine />
          {t('一致性检核', 'Run consistency scan')}
        </button>
        <small>
          {t('检查至', 'Through')} {chapter(n, t)}
        </small>
      </div>
      {report && (
        <div className="notice">
          {report.length ? (
            report.map((s, i) => (
              <div className="flex gap-2 items-center" key={i}>
                <AlertTriangle size={16} />
                {s}
              </div>
            ))
          ) : (
            <span className="flex gap-2">
              <CircleCheck />
              {t('未发现冲突', 'No issues detected')}
            </span>
          )}
        </div>
      )}
      <div className="tabs">
        {[t('人物卡', 'Characters'), t('势力关系图', 'Factions'), t('伏笔回收', 'Foreshadowing')].map(
          (x, i) => {
            const Icon = [Users, Network, BookOpen][i]
            return (
              <button
                aria-pressed={tab === i}
                className={tab === i ? 'chosen' : ''}
                key={i}
                onClick={() => pick(i)}
              >
                <Icon size={16} />
                {x}
              </button>
            )
          },
        )}
      </div>
      {tab === 0 ? (
        people(t).map(([name, role, level, traits, first], i) => (
          <article className="storycard" key={name}>
            <div className="flex gap-3 items-center">
              <h3>{name}</h3>
              <span className="badge">{role}</span>
              <select
                className="ml-auto"
                aria-label={name}
                value={data.status[i]}
                onChange={(e) =>
                  set({ ...data, status: data.status.map((s, k) => (i === k ? +e.target.value : s)) })
                }
              >
                {[t('存活', 'Alive'), t('受伤', 'Injured'), t('已故', 'Deceased')].map((s, k) => (
                  <option key={s} value={k}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <p>
              {level}　·　{traits}
            </p>
            <small>
              {t('首次出场', 'First seen')}：{chapter(first, t)}
            </small>
          </article>
        ))
      ) : tab === 1 ? (
        <Graph t={t} />
      ) : (
        clues(t).map((clue, i) => (
          <article className="storycard" key={clue}>
            <h3>{clue}</h3>
            <p className="flex items-center gap-3">
              {chapter(planted[i], t)} <ArrowRight size={15} />
              {chapter(payoff[i], t)}
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={data.resolved[i]}
                onChange={() => set({ ...data, resolved: data.resolved.map((s, k) => (i === k ? !s : s)) })}
              />
              {data.resolved[i]
                ? t('已回收', 'Resolved')
                : n > payoff[i]
                  ? t('逾期预警', 'Overdue')
                  : t('未回收', 'Pending')}
            </label>
          </article>
        ))
      )}
    </section>
  )
}
