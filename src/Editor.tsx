import { useLayoutEffect, useRef, useState } from 'react'
import {
  AlignLeft,
  Bold,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Italic,
  List,
  Maximize,
  Minimize,
  Quote,
  Redo2,
  Sparkles,
  Strikethrough,
  Underline,
  Undo2,
  WandSparkles,
} from 'lucide-react'
import {
  actions,
  chapter,
  title,
  volOf,
  volume,
  volumeName,
  words,
  type T,
  type Plan,
  type Action,
} from './story'

type Props = {
  t: T
  n: number
  plan: Plan
  html: string
  text: string
  save: (html: string) => void
  saved: boolean
  go: (n: number) => void
  focus: boolean
  toggleFocus: () => void
  generate: (a: Action) => void
  busy: boolean
}
export default function Editor({
  t,
  n,
  plan,
  html,
  text,
  save,
  saved,
  go,
  focus,
  toggleFocus,
  generate,
  busy,
}: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [block, setBlock] = useState('p')
  const v = volOf(n, plan)
  useLayoutEffect(() => {
    if (area.current && area.current.innerHTML !== html) area.current.innerHTML = html
  }, [html])
  const cmd = (name: string, value?: string) => {
    area.current?.focus()
    document.execCommand(name, false, value)
    if (area.current) save(area.current.innerHTML)
  }
  const tools = [
    [Bold, 'bold', t('加粗', 'Bold')],
    [Italic, 'italic', t('斜体', 'Italic')],
    [Underline, 'underline', t('下划线', 'Underline')],
    [Strikethrough, 'strikeThrough', t('删除线', 'Strikethrough')],
    [Quote, 'formatBlock', t('引用', 'Quote')],
    [List, 'insertUnorderedList', t('列表', 'List')],
    [AlignLeft, 'justifyLeft', t('左对齐', 'Align left')],
    [Undo2, 'undo', t('撤销', 'Undo')],
    [Redo2, 'redo', t('重做', 'Redo')],
  ] as const
  const name = title(n, t, plan)
  return (
    <section className="editor panel">
      <div className="hero">
        <div className="flex items-center gap-2 text-sm">
          <BookOpen size={16} />
          {volume(v, t)} · {volumeName(v, t)}
          <span className="mx-1 opacity-60">/</span>
          {chapter(n, t)}
        </div>
        <h1>{name}</h1>
        <div className="flex gap-4 items-center text-xs">
          <span>
            {words(text).toLocaleString('en-US')} {t('字', 'words')}
          </span>
          <span className="h-3 w-px bg-white/30" />
          <span className="flex items-center gap-1.5">
            {saved && <Check className="text-lime" size={14} />}
            {saved ? t('已自动保存', 'Autosaved') : t('未保存', 'Not saved')}
          </span>
        </div>
      </div>
      <div className="toolbar" role="group" aria-label={t('正文格式', 'Text formatting')}>
        <label className="relative flex items-center">
          <select
            aria-label={t('段落样式', 'Paragraph style')}
            value={block}
            onChange={(e) => {
              setBlock(e.target.value)
              cmd('formatBlock', e.target.value)
            }}
          >
            <option value="p">{t('正文', 'Body')}</option>
            <option value="h2">{t('标题', 'Heading')}</option>
            <option value="blockquote">{t('引用', 'Quote')}</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-0" size={14} />
        </label>
        {tools.map(([Icon, action, label], i) => (
          <div className={`tool ${i === 6 ? 'optional' : ''}`} key={action}>
            {[0, 4, 7].includes(i) && <i />}
            <button
              aria-label={label}
              title={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                cmd(
                  action,
                  action === 'formatBlock'
                    ? document.queryCommandValue('formatBlock') === 'blockquote'
                      ? 'p'
                      : 'blockquote'
                    : undefined,
                )
              }
            >
              <Icon />
            </button>
          </div>
        ))}
        <button
          aria-pressed={focus}
          aria-label={focus ? t('退出专注', 'Exit focus') : t('专注模式', 'Focus mode')}
          title={focus ? t('退出专注', 'Exit focus') : t('专注模式', 'Focus mode')}
          className="ml-auto"
          onClick={toggleFocus}
        >
          {focus ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <div
        ref={area}
        className="manuscript"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        spellCheck={false}
        aria-multiline
        aria-label={t('章节正文', 'Chapter text')}
        onInput={(e) => save(e.currentTarget.innerHTML)}
        onPaste={(e) => {
          e.preventDefault()
          cmd('insertText', e.clipboardData.getData('text/plain'))
        }}
        onDrop={(e) => e.preventDefault()}
      />
      <div className="actionbar">
        {(['continue', 'expand', 'polish'] as const).map((a, i) => {
          const Icon = [Sparkles, Expand, WandSparkles][i]
          return (
            <button
              key={a}
              className={i ? 'secondary' : 'primary'}
              disabled={busy || (i > 0 && !text)}
              onClick={() => generate(a)}
            >
              <Icon />
              {actions(t)[a]}
            </button>
          )
        })}
        <div className="ml-auto flex gap-2">
          <button
            className="step"
            aria-label={t('上一章', 'Previous chapter')}
            disabled={n <= 1}
            onClick={() => go(n - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="step"
            aria-label={t('下一章', 'Next chapter')}
            disabled={n >= plan.count}
            onClick={() => go(n + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  )
}
