import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Layers3,
  Menu,
  PenLine,
  ScanLine,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import Editor from './Editor'
import { Insights, Queue, type Job } from './Insights'
import { Bible, bibleSeed, Outline, scan, type BibleData } from './Workbench'
import { Exporter } from './Exporter'
import { cancelBridgeJob, createBridgeJob, subscribeBridgeJob, type BridgeEvent, type BridgeJobType } from './api/bridge'
import {
  actions,
  book,
  chapter,
  chapters,
  genres,
  initial,
  pad,
  paragraphs,
  plain,
  prose,
  revision,
  title,
  volOf,
  volume,
  volumeName,
  type Action,
  type Plan,
  type T,
} from './story'

type View = 'outline' | 'bible' | 'write' | 'export'
type Dialog = 'settings' | 'queue' | 'result' | null
type Project = { plan: Plan; drafts: Record<number, string>; bible: BibleData; n: number }
type Suggestion = { action: Action; n: number; source: (tr: T) => string; output: (tr: T) => string }
const emptySettings = { base: '', key: '', local: '' }
const storage = 'serialnovel.workspace.1'
function load(): Project {
  try {
    const stored = localStorage.getItem(storage)
    if (stored) return JSON.parse(stored)
  } catch {
    /* Memory-only mode */
  }
  return { plan: initial, drafts: {}, bible: bibleSeed, n: 6 }
}
function Modal({
  children,
  close,
  t,
  label,
}: {
  children: ReactNode
  close: () => void
  t: T
  label: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const trigger = document.activeElement
    if (el.showModal) el.showModal()
    else el.setAttribute('open', '')
    return () => {
      el.close?.()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-modal="true"
      onCancel={close}
      onMouseDown={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <button className="close" aria-label={t('关闭', 'Close')} onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function SettingsForm({
  t,
  value,
  save,
  close,
  live,
}: {
  t: T
  value: typeof emptySettings
  save: (v: typeof emptySettings) => void
  close: () => void
  live: boolean
}) {
  const [draft, set] = useState(value)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save(draft)
      }}
      autoComplete="off"
    >
      <h2>
        <Settings />
        {t('设置', 'Settings')}
      </h2>
      <p className="muted">
        {live
          ? t(
              '实时模式需要桥接服务。此版本仅支持离线演示，未连接上游。',
              'Live requires the bridge. This build supports offline demo jobs only.',
            )
          : t(
              '仅本次会话有效。演示模式不会发送任何请求。',
              'Session only. Demo mode sends no external requests.',
            )}
      </p>
      {(['base', 'key', 'local'] as const).map((k, i) => (
        <label key={k}>
          {
            [
              t('兼容接口基础地址', 'Compatible Base URL'),
              t('接口密钥', 'API Key'),
              t('本地上游地址', 'Local Upstream URL'),
            ][i]
          }
          <input
            type={k === 'key' ? 'password' : 'url'}
            placeholder={
              [
                t('输入兼容接口地址', 'Enter compatible endpoint'),
                t('输入密钥', 'Enter API key'),
                t('输入本地上游地址', 'Enter local endpoint'),
              ][i]
            }
            autoComplete="off"
            value={draft[k]}
            onChange={(e) => set({ ...draft, [k]: e.target.value })}
          />
        </label>
      ))}
      <div className="flex justify-end gap-3">
        <button className="secondary" type="button" onClick={close}>
          {t('取消', 'Cancel')}
        </button>
        <button className="primary">{t('保存设置', 'Save settings')}</button>
      </div>
    </form>
  )
}
const stamp = (minutes = 0) => new Date(Date.now() - minutes * 60000).toTimeString().slice(0, 5)
export default function App() {
  const [english, setEnglish] = useState(false),
    [live, setLive] = useState(false)
  const t: T = (zh, en) => (english ? en : zh)
  const [project, setProject] = useState(load),
    [saved, setSaved] = useState(true)
  const { n, plan, drafts, bible } = project
  const [view, setView] = useState<View>('write'),
    [modal, show] = useState<Dialog>(null),
    [focus, setFocus] = useState(false),
    [drawer, setDrawer] = useState(false)
  const [settings, setSettings] = useState(emptySettings),
    [query, search] = useState<string | null>(null)
  const [expanded, expand] = useState([volOf(n, plan)])
  const [result, preview] = useState<Suggestion>(),
    [scanned, setScanned] = useState(false)
  const [notice, notify] = useState(false)
  const active = useRef<HTMLButtonElement>(null)
  const nav = [
    ['outline', Layers3, t('分卷大纲', 'Volume outline')],
    ['bible', BookMarked, t('世界观圣经', 'Story bible')],
    ['write', PenLine, t('章节写作', 'Chapter studio')],
    ['export', Download, t('作品导出', 'Export')],
  ] as const
  const html = drafts[n] ?? paragraphs(prose(n, t, plan)),
    text = plain(html)
  const read = (num: number) =>
    drafts[num] === undefined ? prose(num, t, plan).join('\n') : plain(drafts[num])
  const go = (num: number, p = plan) => {
    setProject((old) => ({ ...old, n: num }))
    expand([volOf(num, p)])
    navigate('write')
    search(null)
  }
  function navigate(next: View) {
    setView(next)
    setDrawer(false)
    setFocus(false)
    show(null)
  }
  const auditLabel = (tr: T) => tr('一致性检核', 'Consistency scan')
  const outlineLabel = (tr: T) => tr('分卷大纲生成', 'Volume outline')
  const inspect = () => {
    setScanned(true)
    navigate('bible')
  }
  const [jobs, setJobs] = useState<Job[]>(() => [
    {
      id: 3,
      name: auditLabel,
      progress: 32,
      time: stamp(),
      open: inspect,
      duration: 26000,
      finish: () => setScanned(true),
    },
    {
      id: 2,
      name: (tr) => `${chapter(5, tr)} · ${tr('文笔润色', 'Polish')}`,
      progress: 100,
      time: stamp(3),
      open: () => go(5),
      duration: 0,
    },
    {
      id: 1,
      name: outlineLabel,
      progress: 100,
      time: stamp(8),
      open: () => navigate('outline'),
      duration: 0,
    },
  ])
  const current = jobs.find((j) => !j.cancelled && j.progress < 100)
  const busy = !!current && current.id !== 3
  const jobsRef = useRef(jobs)
  jobsRef.current = jobs
  useEffect(() => {
    if (!current || current.remote) return
    const start = Date.now(),
      id = current.id
    const timer = setInterval(() => {
      const job = jobsRef.current.find((j) => j.id === id)
      if (!job || job.cancelled) return
      const progress = Math.min(
        100,
        Math.floor(current.progress + ((Date.now() - start) * 100) / current.duration),
      )
      if (progress === 100) {
        clearInterval(timer)
        current.finish?.()
      }
      setJobs((list) => list.map((j) => (j.id === id ? { ...j, progress, time: stamp() } : j)))
    }, 120)
    return () => clearInterval(timer)
  }, [current?.id])
  function run(
    name: Job['name'],
    finish: () => void,
    open: () => void,
    remote?: { type: BridgeJobType; input?: Record<string, unknown>; output?: (text: string) => void },
  ) {
    if (busy) return
    if (live && remote) {
      void createBridgeJob(remote.type, remote.input).then((created) => {
        setJobs((list) => [{ id: created.id, name, progress: created.progress, time: stamp(), open, finish, duration: 0, remote: true }, ...list])
        const unsubscribe = subscribeBridgeJob(created.id, (event: BridgeEvent) => {
          if (event.type === 'progress') {
            setJobs((list) => list.map((job) => job.id === created.id ? { ...job, progress: event.progress, time: stamp() } : job))
          } else if (event.type === 'complete') {
            remote.output?.(event.job.result?.output ?? '')
            setJobs((list) => list.map((job) => job.id === created.id ? { ...job, progress: 100, time: stamp() } : job))
            unsubscribe()
            if (event.job.status === 'completed') finish()
          } else if (event.type === 'error') {
            setJobs((list) => list.map((job) => job.id === created.id ? { ...job, cancelled: true, time: stamp() } : job))
            unsubscribe()
          }
        })
      }).catch(() => {
        setLive(false)
        setJobs((list) => [{ id: Date.now(), name, progress: 0, time: stamp(), open, finish, duration: 2100 }, ...list.filter((j) => j.id !== 3 || j.progress === 100)])
      })
      return
    }
    if (live) {
      show('settings')
      return
    }
    setJobs((list) => [
      { id: Date.now(), name, progress: 0, time: stamp(), open, finish, duration: 2100 },
      ...list.filter((j) => j.id !== 3 || j.progress === 100),
    ])
  }
  const cancel = (id: string | number) => {
    const job = jobsRef.current.find((item) => item.id === id)
    if (job?.remote && typeof id === 'string') void cancelBridgeJob(id).catch(() => undefined)
    setJobs((list) => list.map((j) => (j.id === id ? { ...j, cancelled: true } : j)))
  }
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(project))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [project])
  useEffect(() => {
    document.documentElement.lang = english ? 'en' : 'zh-CN'
    document.title = t('SuperAI 长篇小说连载工坊', 'SuperAI SerialNovel Studio')
  }, [english])
  useEffect(() => {
    active.current?.scrollIntoView?.({ block: 'nearest' })
  }, [n, view, drawer])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modal) {
          e.preventDefault()
          show(null)
        } else {
          setDrawer(false)
          setFocus(false)
          search(null)
        }
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [modal])
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => notify(false), 2200)
      return () => clearTimeout(timer)
    }
  }, [notice])
  const generate = (action: Action) => {
    const source = (tr: T) => drafts[n] ?? paragraphs(prose(n, tr, plan))
    const proposal = { action, n, source, output: (tr: T) => revision(action, plain(source(tr)), tr) }
    const open = () => {
      preview(proposal)
      show('result')
    }
    const remoteType: BridgeJobType = action === 'continue' ? 'chapter_continue' : action === 'polish' ? 'chapter_polish' : 'chapter_continue'
    run((tr) => `${chapter(n, tr)} · ${actions(tr)[action]}`, open, open, {
      type: remoteType,
      input: { chapter: n, text: plain(source(t)), action },
      output: (output) => { proposal.output = () => output },
    })
  }
  const save = (value: string) => setProject((old) => ({ ...old, drafts: { ...old.drafts, [n]: value } }))
  const accept = () => {
    if (!result) return
    const addition = paragraphs(result.output(t).split('\n'))
    const next = result.action === 'continue' ? (drafts[result.n] ?? result.source(t)) + addition : addition
    setProject((old) => ({ ...old, drafts: { ...old.drafts, [result.n]: next } }))
    go(result.n)
  }
  const report =
    view === 'bible' && scanned
      ? scan(
          t,
          n,
          bible,
          Array.from({ length: n }, (_, i) => read(i + 1)),
        )
      : undefined
  const groups = Array.from({ length: plan.volumes }, (_, i) => i + 1)
    .map((v) => ({
      v,
      nums: chapters(v, plan).filter(
        (i) => !query || `${chapter(i, t)} ${title(i, t, plan)}`.toLowerCase().includes(query.toLowerCase()),
      ),
    }))
    .filter((g) => g.nums.length)
  return (
    <div className={`studio ${focus ? 'focus' : ''}`}>
      <header>
        <button
          className="mobile-menu"
          aria-controls="workflow"
          aria-expanded={drawer}
          aria-label={t('打开导航', 'Open workflow')}
          onClick={() => setDrawer(true)}
        >
          <Menu />
        </button>
        <div className="brand">
          <svg viewBox="0 0 36 36" width="36" height="36" fill="currentColor" aria-hidden>
            <path d="M34 3H15C9 3 5 7 3 13l-1 4h19l4-6H11c1-2 2-2 5-2h14zM2 33h19c6 0 10-4 12-10l1-4H15l-4 6h14c-1 2-2 2-5 2H6z" />
          </svg>
          <strong>SuperAI</strong> <span>{t('长篇小说连载工坊', 'SerialNovel Studio')}</span>
        </div>
        <div className="modes ml-auto">
          <button className={!live ? 'selected' : ''} aria-pressed={!live} onClick={() => setLive(false)}>
            <i />
            {t('演示', 'Demo')}
          </button>
          <button
            aria-pressed={live}
            className={live ? 'selected' : ''}
            onClick={() => {
              setLive(true)
              show('settings')
            }}
          >
            <i />
            {t('实时', 'Live')}
          </button>
        </div>
        <button className="lang" aria-label="中文 / EN" onClick={() => setEnglish(!english)}>
          <span className={!english ? 'text-white' : ''}>中文</span>
          <span>/</span>
          <span className={english ? 'text-white' : ''}>EN</span>
        </button>
        <button className="settings" onClick={() => show('settings')} aria-label={t('设置', 'Settings')}>
          <Settings size={19} />
          <span>{t('设置', 'Settings')}</span>
        </button>
      </header>
      <div className="shell">
        {drawer && (
          <button
            className="shade"
            aria-label={t('关闭导航', 'Close navigation')}
            onClick={() => setDrawer(false)}
          />
        )}
        <aside id="workflow" className={drawer ? 'opened' : ''}>
          <button className="project" onClick={() => navigate('outline')}>
            <div className="cover" />
            <div className="text-left min-w-0">
              <h2 className="truncate">{book(t)}</h2>
              <small>
                {genres(t)[plan.genre]} · {plan.count} {t('章', 'chapters')}
              </small>
            </div>
            <ChevronDown size={16} className="ml-auto muted" />
          </button>
          <nav aria-label={t('创作流程', 'Workflow')}>
            {nav.map(([id, Icon, name]) => (
              <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}>
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="catalog">
            <span>{t('章节目录', 'Chapters')}</span>
            <button
              aria-label={t('搜索章节', 'Find chapter')}
              onClick={() => search(query === null ? '' : null)}
            >
              {query === null ? <Search /> : <X />}
            </button>
          </div>
          {query !== null && (
            <input
              className="search"
              aria-label={t('搜索章节', 'Find chapter')}
              autoFocus
              value={query}
              placeholder={t('输入标题或章节号', 'Title or number')}
              onChange={(e) => search(e.target.value)}
            />
          )}
          <div className="tree">
            {!groups.length && <small>{t('无匹配章节', 'No matches')}</small>}
            {groups.map(({ v, nums }) => {
              const open = expanded.includes(v) || !!query
              return (
                <div key={v}>
                  <button
                    className="folder"
                    aria-expanded={open}
                    onClick={() => expand(open ? expanded.filter((i) => i !== v) : [...expanded, v])}
                  >
                    {open ? <ChevronDown /> : <ChevronRight />}
                    <FolderOpen />
                    {volume(v, t)} · {volumeName(v, t)}
                  </button>
                  {open &&
                    nums.map((i) => (
                      <button
                        ref={n === i ? active : null}
                        aria-current={n === i ? 'step' : undefined}
                        key={i}
                        className={`leaf ${n === i ? 'active' : ''}`}
                        onClick={() => go(i)}
                      >
                        <FileText />
                        <span>{pad(i)}</span>
                        <span className="truncate">{title(i, t, plan)}</span>
                        {i === n && <PenLine className="ml-auto" />}
                      </button>
                    ))}
                </div>
              )
            })}
          </div>
          <footer>
            <BookOpen size={14} /> SuperAI Original (MIT)
          </footer>
        </aside>
        <main>
          <div className="workspace">
            {view === 'write' ? (
              <Editor
                key={`${n}-${english}`}
                {...{ t, n, plan, html, text, save, saved, go, focus, generate, busy }}
                toggleFocus={() => setFocus(!focus)}
              />
            ) : view === 'outline' ? (
              <Outline
                p={plan}
                {...{ t, busy, go }}
                run={(draft) =>
                  run(
                    outlineLabel,
                    () => {
                      setProject((old) => ({ ...old, plan: draft, n: Math.min(old.n, draft.count) }))
                      expand([1])
                      navigate('outline')
                    },
                    () => navigate('outline'),
                    { type: 'outline_200', input: { plan: draft } },
                  )
                }
              />
            ) : view === 'bible' ? (
              <Bible
                {...{ n, t, report, busy }}
                data={bible}
                set={(value) => setProject({ ...project, bible: value })}
                run={() => run(auditLabel, inspect, inspect, { type: 'consistency_audit', input: { chapter: n } })}
              />
            ) : (
              <Exporter
                {...{ t, read, busy }}
                p={plan}
                run={(download) =>
                  run(
                    (tr) => tr('作品导出', 'Export'),
                    download,
                    () => navigate('export'),
                    { type: 'export_bundle', input: { format: 'bundle' } },
                  )
                }
              />
            )}
          </div>
          <div className="side">
            <Insights {...{ t, n, text, go }} count={plan.count} />
            <Queue {...{ jobs, t, cancel }} openAll={() => show('queue')} />
          </div>
        </main>
      </div>
      {busy && (
        <button className="progress-toast" onClick={() => show('queue')}>
          <ScanLine size={16} />
          {current.name(t)} · {current.progress}%
        </button>
      )}
      {notice && (
        <div role="status" className="toast">
          {t('设置已保存', 'Settings saved')}
        </div>
      )}
      {modal && (
        <Modal
          t={t}
          close={() => show(null)}
          label={
            modal === 'settings'
              ? t('设置', 'Settings')
              : modal === 'queue'
                ? t('任务队列', 'Task queue')
                : t('生成结果', 'Generated result')
          }
        >
          {modal === 'settings' ? (
            <SettingsForm
              t={t}
              live={live}
              value={settings}
              save={(v) => {
                setSettings(v)
                show(null)
                notify(true)
              }}
              close={() => show(null)}
            />
          ) : modal === 'queue' ? (
            <Queue {...{ jobs, t, cancel }} />
          ) : (
            result && (
              <>
                <h2>
                  <Sparkles className="text-lime" />
                  {chapter(result.n, t)} · {actions(t)[result.action]}
                </h2>
                <pre>{result.output(t)}</pre>
                {result.n > plan.count ||
                (result.action !== 'continue' &&
                  drafts[result.n] !== undefined &&
                  drafts[result.n] !== result.source(t)) ? (
                  <p>{t('章节已更改，请重新生成。', 'Chapter changed. Please regenerate.')}</p>
                ) : (
                  <div className="flex justify-end gap-3">
                    <button className="secondary" onClick={() => show(null)}>
                      {t('关闭', 'Close')}
                    </button>
                    <button className="primary" onClick={accept}>
                      {result.action === 'continue'
                        ? t('追加到正文', 'Append to draft')
                        : t('替换正文', 'Replace draft')}
                    </button>
                  </div>
                )}
              </>
            )
          )}
        </Modal>
      )}
    </div>
  )
}
