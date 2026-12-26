import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { chapters, initial } from './story'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
})

describe('SerialNovel Studio', () => {
  it('toggles 中文 / EN for navigation, prose and insights', () => {
    render(<App />)
    click('中文 / EN')
    expect(screen.getByText('Chapter studio')).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Chapter text' }).textContent).toContain('The mist rose')
    expect(screen.getByText('Tension curve')).toBeTruthy()
    click('中文 / EN')
    expect(screen.getByText('雾海孤灯', { selector: 'h1' })).toBeTruthy()
  })
  it('switches between all four views and explores chapter and faction details', () => {
    render(<App />)
    click('分卷大纲')
    expect(screen.getByText('三幕主线')).toBeTruthy()
    click('世界观圣经')
    click('势力关系图')
    fireEvent.click(screen.getByText('照夜司'))
    expect(screen.getByText(/照夜司 — 敌对/)).toBeTruthy()
    click('作品导出')
    click('.epub')
    expect(screen.getByText(/XHTML \/ OPF/)).toBeTruthy()
    click('章节写作')
    click('下一章')
    expect(screen.getByRole('heading', { name: '不速之客' })).toBeTruthy()
  })
  it('runs a demo job, advances stages, then appends the reviewed text', () => {
    vi.useFakeTimers()
    render(<App />)
    click('AI 续写')
    expect(screen.getByText('准备素材')).toBeTruthy()
    act(() => vi.advanceTimersByTime(1300))
    expect(screen.getByText('生成结果')).toBeTruthy()
    act(() => vi.advanceTimersByTime(1100))
    expect(within(screen.getByRole('dialog')).getByText(/换我送你出去/)).toBeTruthy()
    click('追加到正文')
    expect(screen.getByRole('textbox').textContent).toContain('换我送你出去')
  })
  it('saves empty Settings defaults and supports Escape', () => {
    render(<App />)
    click('设置')
    const check = () =>
      expect([...screen.getByRole('dialog').querySelectorAll('input')].map((el) => el.value)).toEqual([
        '',
        '',
        '',
      ])
    check()
    click('保存设置')
    expect(screen.queryByRole('dialog')).toBeNull()
    click('设置')
    check()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('cancels an active job and never presents a late result after Escape', () => {
    vi.useFakeTimers()
    render(<App />)
    click('中文 / EN')
    click('AI Continue')
    act(() => vi.advanceTimersByTime(660))
    expect(
      Number(screen.getByRole('progressbar', { name: /AI Continue/ }).getAttribute('aria-valuenow')),
    ).toBeGreaterThan(0)
    click('View all')
    click('Cancel task')
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => vi.advanceTimersByTime(3000))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('localizes results after switching languages mid-job and dismisses them without editing', () => {
    vi.useFakeTimers()
    render(<App />)
    click('AI 续写')
    click('中文 / EN')
    act(() => vi.advanceTimersByTime(2400))
    expect(screen.getByRole('dialog', { name: 'Generated result' }).textContent).not.toMatch(
      /\p{Script=Han}/u,
    )
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('partitions all 200 chapters once, including uneven volume splits', () => {
    const p = { ...initial, volumes: 7 }
    expect(Array.from({ length: p.volumes }, (_, i) => chapters(i + 1, p)).flat()).toEqual(
      Array.from({ length: 200 }, (_, i) => i + 1),
    )
  })
})
