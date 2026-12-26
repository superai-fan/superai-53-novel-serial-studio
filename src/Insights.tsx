import { useState } from 'react'
import {
  Activity,
  ChartNoAxesCombined,
  ChevronDown,
  CircleCheck,
  ListTodo,
  LoaderCircle,
  Table2,
  X,
  Zap,
} from 'lucide-react'
import { chapter, pad, tension, type T, words } from './story'

export type Job = {
  id: string | number
  name: (t: T) => string
  progress: number
  open: () => void
  finish?: () => void
  duration: number
  time: string
  cancelled?: boolean
  remote?: boolean
}
export function Queue({
  jobs,
  t,
  openAll,
  cancel,
}: {
  jobs: Job[]
  t: T
  openAll?: () => void
  cancel: (id: string | number) => void
}) {
  const running = jobs.filter((j) => !j.cancelled && j.progress < 100).length
  return (
    <section className="queue sidecard">
      <h2>
        <ListTodo />
        {t('任务队列', 'Task queue')}
        <small className="count">{running}</small>
        {openAll && (
          <button className="ml-auto text-xs muted" onClick={openAll}>
            {t('查看全部', 'View all')}
          </button>
        )}
      </h2>
      <div>
        {jobs.slice(0, openAll ? 3 : undefined).map((j) => {
          const done = j.progress >= 100
          const stage = [
            t('准备素材', 'Preparing'),
            t('分析上下文', 'Analyzing'),
            t('生成结果', 'Generating'),
            t('校验结果', 'Validating'),
          ][Math.floor(j.progress / 25)]
          return (
            <div className="job" key={j.id}>
              {j.cancelled ? (
                <X />
              ) : done ? (
                <CircleCheck className="text-lime" />
              ) : (
                <LoaderCircle className="animate-spin text-cyan" />
              )}
              <div className="flex-1 min-w-0 text-left">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate">{j.name(t)}</span>
                  {!j.cancelled && !done && <b className="text-cyan tabular-nums">{j.progress}%</b>}
                </span>
                {j.cancelled || done ? (
                  <small>
                    {j.cancelled ? t('已取消', 'Cancelled') : t('已完成', 'Completed')} · {j.time}
                  </small>
                ) : (
                  <>
                    <div
                      className="track"
                      role="progressbar"
                      aria-label={j.name(t)}
                      aria-valuenow={j.progress}
                      aria-valuetext={`${stage} · ${j.progress}%`}
                    >
                      <div style={{ width: `${j.progress}%` }} />
                    </div>
                    <small aria-live="polite">{stage}</small>
                  </>
                )}
              </div>
              {!done && !j.cancelled && !openAll && (
                <button aria-label={t('取消任务', 'Cancel task')} onClick={() => cancel(j.id)}>
                  <X />
                </button>
              )}
              {done && !j.cancelled && (
                <button
                  className="muted text-xs"
                  aria-label={`${t('查看', 'View')} ${j.name(t)}`}
                  onClick={j.open}
                >
                  {t('查看', 'View')}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
function Curve({ t, n, count, go }: { t: T; n: number; count: number; go: (n: number) => void }) {
  const [range, setRange] = useState(10),
    [table, setTable] = useState(false),
    [hover, setHover] = useState<number>()
  const size = Math.min(count, range),
    start = Math.max(1, Math.min(count - size + 1, n - Math.floor(size / 2)))
  const points = Array.from({ length: size }, (_, i) => ({
    num: i + start,
    x: 12 + (238 * i) / (size - 1),
    y: 108 - tension(i + start) * 0.98,
  }))
  const d = points
    .map(({ x, y }, i) => {
      if (!i) return `M${x},${y}`
      const mid = (points[i - 1].x + x) / 2
      return `C${mid},${points[i - 1].y} ${mid},${y} ${x},${y}`
    })
    .join(' ')
  const point = hover !== undefined ? points[hover] : undefined
  return (
    <div className="curve">
      <div className="flex items-center gap-2">
        {t('情绪曲线', 'Tension curve')}
        <button
          className="muted"
          aria-pressed={table}
          aria-label={t('切换表格', 'Toggle table')}
          onClick={() => setTable(!table)}
        >
          {table ? <ChartNoAxesCombined size={15} /> : <Table2 size={15} />}
        </button>
        <label className="ml-auto flex items-center relative muted text-xs">
          <select
            aria-label={t('章节范围', 'Chapter range')}
            value={range}
            onChange={(e) => setRange(+e.target.value)}
          >
            {[5, 10, 20].map((i) => (
              <option key={i} value={i}>
                {t(`${i} 章`, `${i} chapters`)}
              </option>
            ))}
          </select>
          <ChevronDown size={13} className="absolute right-0 pointer-events-none" />
        </label>
      </div>
      {table ? (
        <div className="h-36 overflow-auto">
          <table className="w-full text-xs mt-2">
            <thead>
              <tr>
                <th>{t('章节', 'Chapter')}</th>
                <th>{t('张力', 'Tension')}</th>
              </tr>
            </thead>
            <tbody>
              {points.map(({ num }) => (
                <tr key={num}>
                  <td>
                    <button onClick={() => go(num)}>{chapter(num, t)}</button>
                  </td>
                  <td>{tension(num)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <svg
          viewBox="0 0 262 139"
          className="w-full mt-2"
          aria-label={t('按章节查看张力', 'Tension by chapter')}
          onMouseLeave={() => setHover(undefined)}
        >
          <defs>
            <linearGradient id="wash" x2="0" y2="1">
              <stop stopColor="#22d3ee" stopOpacity=".34" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[12, 44, 76, 108].map((y) => (
            <path key={y} d={`M7,${y}H256`} stroke="#363941" strokeDasharray="3 4" />
          ))}
          <path d={d + ' V108 H12 Z'} fill="url(#wash)" />
          <path d={d} stroke="#18afcc" strokeWidth="2.2" fill="none" />
          {points.map(({ num, x, y }, i) => (
            <g
              key={num}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`${chapter(num, t)}: ${tension(num)}`}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(undefined)}
              onMouseEnter={() => setHover(i)}
              onClick={() => go(num)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  go(num)
                }
              }}
            >
              {(point ? hover === i : n === num) && (
                <path d={`M${x},${y}V109`} stroke="#22d3ee" strokeDasharray="3 3" />
              )}
              {size <= 10 || num === n || i === hover ? (
                <circle
                  cx={x}
                  cy={y}
                  r={num === n || hover === i ? 5 : 3.4}
                  stroke={num === n ? '#d8fbff' : '#12141a'}
                  strokeWidth="2"
                  fill="#22d3ee"
                />
              ) : null}
              {(size <= 10 || i % 2 === 0) && (
                <text textAnchor="middle" fill={num === n ? 'white' : '#9399a7'} x={x} y={132} fontSize="11">
                  {pad(num)}
                </text>
              )}
              <rect x={x - 119 / (size - 1)} y={0} width={238 / (size - 1)} height="139" fill="transparent" />
            </g>
          ))}
          {point && (
            <g
              transform={`translate(${Math.max(0, Math.min(164, point.x - 49))} ${point.y < 36 ? point.y + 10 : point.y - 35})`}
              pointerEvents="none"
            >
              <rect width="98" height="25" rx="5" fill="#303846" />
              <text x="49" y="17" fontSize="12" fill="white" textAnchor="middle">
                {chapter(point.num, t)} · {tension(point.num)}/100
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  )
}
export function Insights({
  t,
  text,
  ...props
}: {
  t: T
  text: string
  n: number
  count: number
  go: (n: number) => void
}) {
  const hits =
    text.match(
      /忽然|消失|猛地|终于|竟|只有|却|！|？|根本|第二|突然|突然间|原来|万丈|suddenly|vanished|at last|only|second|yet|spun|never|[!?]/gi,
    )?.length || 0
  const score = Math.min(10, (hits * 360) / Math.max(100, words(text)))
  return (
    <section className="sidecard insights">
      <h2>
        <Activity className="text-cyan" />
        {t('写作洞察', 'Writing insights')}
      </h2>
      <div
        className="meter"
        title={t('根据转折、悬念词与标点估算', 'Estimated from turns, suspense cues and punctuation')}
      >
        <div className="flex items-center gap-2">
          <Zap className="text-lime" size={16} />
          {t('爽点密度', 'Hook density')}
          <span className="ml-auto badge">
            {score >= 7 ? t('优秀', 'High') : score >= 4 ? t('适中', 'Medium') : t('偏低', 'Low')}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <strong>{score.toFixed(1)}</strong>
          <span className="muted">/ 10</span>
        </div>
        <div
          className="ticks"
          role="meter"
          aria-label={t('爽点密度', 'Hook density')}
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={+score.toFixed(1)}
        >
          {Array.from({ length: 32 }, (_, i) => (
            <i key={i} className={i < Math.round(score * 3.2) ? 'lit' : ''} />
          ))}
        </div>
      </div>
      <Curve {...props} t={t} />
    </section>
  )
}
