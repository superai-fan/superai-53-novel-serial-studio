import { useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { strToU8, zipSync } from 'fflate'
import {
  book,
  chapter,
  chapters,
  escapeHtml,
  paragraphs,
  title,
  volume,
  volumeName,
  type T,
  type Plan,
} from './story'

const formats = ['txt', 'md', 'doc', 'epub'] as const
type Format = (typeof formats)[number]
export function bundle(t: T, p: Plan, selected: number[], format: Format, read: (n: number) => string) {
  const lang = t('zh', 'en'),
    name = book(t),
    xml = '<?xml version="1.0" encoding="utf-8"?>'
  const parts = selected.flatMap((v) => [
    { depth: 2, label: `${volume(v, t)} · ${volumeName(v, t)}`, text: '' },
    ...chapters(v, p).map((n) => ({ depth: 3, label: `${chapter(n, t)} ${title(n, t, p)}`, text: read(n) })),
  ])
  const html =
    `<h1>${name}</h1>` +
    parts
      .map(({ depth: d, label, text }) => `<h${d}>${label}</h${d}>${paragraphs(text.split('\n'))}`)
      .join('\n')
  const page = `<html xmlns="http://www.w3.org/1999/xhtml" lang="${lang}"><head><meta charset="utf-8"/><title>${name}</title></head><body>${html}</body></html>`
  const md = format === 'md'
  const preview =
    format === 'doc' || format === 'epub'
      ? page
      : [
          (md ? '# ' : '') + name,
          ...parts.map((a) => (md ? '#'.repeat(a.depth) + ' ' : '') + a.label + '\n\n' + a.text),
        ].join('\n\n')
  function download() {
    let blob: Blob
    if (format === 'epub') {
      const opf = `${xml}<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${name}</dc:title><dc:identifier id="id">urn:serialnovel:${lang}:${selected.join('-')}</dc:identifier><dc:language>${lang}</dc:language><meta property="dcterms:modified">${new Date().toISOString().split('.')[0]}Z</meta></metadata><manifest><item id="body" href="book.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="body"/></spine></package>`
      const bytes = zipSync({
        mimetype: [strToU8('application/epub+zip'), { level: 0 }],
        'META-INF/container.xml': strToU8(
          `${xml}<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
        ),
        'book.opf': strToU8(opf),
        'book.xhtml': strToU8(xml + page),
        'nav.xhtml': strToU8(
          `${xml}<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>${name}</title></head><body><nav epub:type="toc"><ol><li><a href="book.xhtml">${escapeHtml(name)}</a></li></ol></nav></body></html>`,
        ),
      })
      blob = new Blob([new Uint8Array(bytes)], { type: 'application/epub+zip' })
    } else
      blob = new Blob(['\ufeff', preview], {
        type: format === 'doc' ? 'application/msword' : 'text/plain;charset=utf-8',
      })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${name}.${format}`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  return { preview, download }
}
export function Exporter({
  p,
  t,
  read,
  run,
  busy,
}: {
  p: Plan
  t: T
  read: (n: number) => string
  run: (download: () => void) => void
  busy: boolean
}) {
  const [format, set] = useState<Format>('txt')
  const volumes = Array.from({ length: p.volumes }, (_, i) => i + 1)
  const [selected, pick] = useState(volumes)
  const { preview, download } = bundle(t, p, selected, format, read)
  return (
    <section className="work panel">
      <h1>{t('作品导出', 'Export manuscript')}</h1>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={selected.length === volumes.length}
          onChange={(e) => pick(e.target.checked ? volumes : [])}
        />
        {t('全书', 'Full manuscript')}
      </label>
      <div className="grid grid-cols-2 gap-3 mt-4">
        {volumes.map((v) => (
          <label key={v} className="flex gap-2">
            <input
              type="checkbox"
              checked={selected.includes(v)}
              onChange={(e) =>
                pick(
                  e.target.checked ? [...selected, v].sort((a, b) => a - b) : selected.filter((i) => i !== v),
                )
              }
            />
            {volume(v, t)} · {volumeName(v, t)}
          </label>
        ))}
      </div>
      <div className="tabs">
        {formats.map((f) => (
          <button
            aria-pressed={f === format}
            className={f === format ? 'chosen' : ''}
            onClick={() => set(f)}
            key={f}
          >
            .{f}
          </button>
        ))}
      </div>
      <button className="primary" disabled={!selected.length || busy} onClick={() => run(download)}>
        <Download />
        {t('导出并下载', 'Export & download')}
      </button>
      <h2>
        <FileText />
        {t('文件预览', 'File preview')} {format === 'epub' && '· XHTML / OPF'}
      </h2>
      <pre>{selected.length ? preview : t('请选择分卷', 'Select volumes')}</pre>
    </section>
  )
}
