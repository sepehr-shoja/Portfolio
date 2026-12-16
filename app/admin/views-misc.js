import { h, api, run, toast, confirmBox, clear, bytes, when, modal } from './lib.js'
import { S, refresh } from './store.js'
import { uploadFiles } from './media.js'
import { header } from './views-content.js'

/* ---------------------------------------------------------------- media */

export function media(view) {
  const grid = h('div', { class: 'media-grid' })
  const status = h('span', { class: 'muted small' })
  const load = async () => {
    const files = await api('GET', '/media')
    status.textContent = `${files.length} file${files.length === 1 ? '' : 's'}`
    clear(grid)
    if (!files.length) grid.append(h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, 'No uploads yet.'))
    files.forEach((f) =>
      grid.append(
        h('div', { class: 'media-item' },
          h('button', { class: 'im', style: { backgroundImage: `url("${f.url}")` }, 'aria-label': `Open ${f.name}`, onclick: () => window.open(f.url, '_blank', 'noopener') }),
          h('div', { class: 'info' }, h('b', { title: f.name }, f.name), h('span', { class: 'muted' }, `${bytes(f.size)} · ${f.used ? 'in use' : 'unused'}`)),
          h('div', { class: 'tools' },
            h('button', { class: 'btn sm', onclick: async () => { try { await navigator.clipboard.writeText(location.origin + f.url); toast('URL copied', 'ok') } catch { toast(location.origin + f.url) } } }, 'Copy URL'),
            h('button', { class: 'btn sm danger', onclick: async () => {
              const ok = await confirmBox(f.used ? `“${f.name}” is used on the site. Deleting it will leave a broken image.` : `Delete “${f.name}”?`, { danger: true, okText: 'Delete' })
              if (!ok) return
              await run(() => api('DELETE', `/media/${encodeURIComponent(f.name)}${f.used ? '?force=1' : ''}`), 'File deleted')
              load()
            } }, 'Delete'),
          ),
        ),
      ),
    )
  }
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif', multiple: true, hidden: true })
  const handle = async (list) => { await uploadFiles(list); load() }
  input.addEventListener('change', () => input.files.length && handle(input.files))
  const zone = h('div', { class: 'drop' }, 'Drop images here or ', h('button', { class: 'btn sm', onclick: () => input.click() }, 'Browse files'), h('div', { class: 'small', style: { marginTop: '6px' } }, `JPG, PNG, WebP, GIF, AVIF · up to 15 MB each`), input)
  zone.addEventListener('dragover', (e) => (e.preventDefault(), zone.classList.add('over')))
  zone.addEventListener('dragleave', () => zone.classList.remove('over'))
  zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); e.dataTransfer.files.length && handle(e.dataTransfer.files) })
  view.append(header('Media library', 'Everything you upload lives here and can be reused anywhere.', status), zone, grid)
  load()
}

/* ------------------------------------------------------------- messages */

export function messages(view) {
  const list = h('div')
  const paint = () => {
    clear(list)
    const ms = S.data.messages
    if (!ms.length) return list.append(h('div', { class: 'empty' }, 'No messages yet. Contact form submissions will show up here.'))
    ms.forEach((m) => {
      const body = h('div', { hidden: true },
        h('div', { class: 'meta' }, h('span', { class: 'chip gray' }, m.email), m.company ? h('span', { class: 'chip gray' }, m.company) : null, m.service ? h('span', { class: 'chip gray' }, m.service) : null),
        h('div', { class: 'body' }, m.message),
        h('div', { class: 'row', style: { padding: '0 16px 16px 37px' } },
          h('a', { class: 'btn sm primary', href: `mailto:${m.email}?subject=${encodeURIComponent('Re: your message')}` }, 'Reply'),
          h('button', { class: 'btn sm', onclick: async () => { await run(() => api('PUT', `/messages/${m.id}`, { read: !m.read })); await refresh(); paint() } }, m.read ? 'Mark unread' : 'Mark read'),
          h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox('Delete this message?', { danger: true, okText: 'Delete' })) { await run(() => api('DELETE', `/messages/${m.id}`), 'Deleted'); await refresh(); paint() } } }, 'Delete'),
        ),
      )
      const head = h('button', { type: 'button', 'aria-expanded': 'false' }, h('span', { class: 'dot' }), h('div', { class: 'grow' }, h('div', { class: 'who' }, m.name), h('div', { class: 'muted small', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, m.message.slice(0, 110))), h('span', { class: 'muted small' }, when(m.date)))
      head.addEventListener('click', async () => {
        const open = body.hidden
        body.hidden = !open
        head.setAttribute('aria-expanded', String(open))
        if (open && !m.read) {
          m.read = true
          head.parentElement.classList.add('read')
          await api('PUT', `/messages/${m.id}`, { read: true }).catch(() => {})
          refresh()
        }
      })
      list.append(h('div', { class: `msg${m.read ? ' read' : ''}` }, head, body))
    })
  }
  paint()
  view.append(header('Messages', 'Submissions from your contact form.'), list)
}

/* --------------------------------------------------------------- backup */

export function backup(view) {
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true })
  file.addEventListener('change', async () => {
    const f = file.files[0]
    if (!f) return
    let data
    try { data = JSON.parse(await f.text()) } catch { return toast('That file is not valid JSON', 'err') }
    if (!(await confirmBox('Importing replaces your current projects, categories, texts, palette and settings. Messages are kept.', { okText: 'Import', danger: true }))) return
    await run(async () => { await api('POST', '/import', data); await refresh() }, 'Backup imported')
    file.value = ''
  })

  const reset = () => {
    const input = h('input', { type: 'text', placeholder: 'RESET' })
    modal({
      title: 'Reset to defaults',
      body: h('div', { class: 'stack' }, h('p', null, 'This restores the demo projects, texts, palette and settings. Uploaded files and messages are kept.'), h('label', { class: 'field' }, 'Type RESET to confirm', input)),
      actions: [
        (close) => h('button', { class: 'btn', onclick: close }, 'Cancel'),
        (close) => h('button', { class: 'btn solid-danger', onclick: async () => { if (input.value !== 'RESET') return toast('Type RESET to confirm', 'err'); await run(async () => { await api('POST', '/reset', { confirm: 'RESET' }); await refresh() }, 'Reset done'); close() } }, 'Reset everything'),
      ],
    })
  }

  view.append(
    header('Backup & reset', 'Move your content between installs, or start over.'),
    h('div', { class: 'grid g2' },
      h('div', { class: 'card backup-card' }, h('h2', null, 'Export'), h('div', { class: 'sub' }, 'Download all content as a JSON file. Uploaded images are not included - back up the data volume for those.'), h('a', { class: 'btn primary', href: '/api/admin/export', download: 'portfolio-backup.json' }, 'Download backup')),
      h('div', { class: 'card backup-card' }, h('h2', null, 'Import'), h('div', { class: 'sub' }, 'Restore from a previously exported file.'), h('button', { class: 'btn', onclick: () => file.click() }, 'Choose backup file…'), file),
      h('div', { class: 'card', style: { gridColumn: '1 / -1' } }, h('h2', null, 'Danger zone'), h('div', { class: 'sub' }, 'Reset all content to the factory demo data.'), h('button', { class: 'btn danger', onclick: reset }, 'Reset to defaults…')),
    ),
  )
}
