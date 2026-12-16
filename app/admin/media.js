import { h, api, toast, modal, bytes, clear, busy } from './lib.js'

export async function uploadFiles(fileList) {
  const fd = new FormData()
  ;[...fileList].forEach((f) => fd.append('files', f))
  try {
    const out = await api('POST', '/media', fd)
    if (out.rejected?.length) toast(`Skipped (not a valid image): ${out.rejected.join(', ')}`, 'err')
    return out.saved
  } catch (e) {
    if (e.data?.rejected?.length) toast(`Not a valid image: ${e.data.rejected.join(', ')}`, 'err')
    else toast(e.message, 'err')
    return []
  }
}

function dropzone(onFiles) {
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif,image/avif', multiple: true, hidden: true })
  const zone = h(
    'div',
    { class: 'drop' },
    'Drop images here or ',
    h('button', { class: 'btn sm', type: 'button', onclick: () => input.click() }, 'Browse files'),
    h('div', { class: 'small', style: { marginTop: '6px' } }, 'JPG, PNG, WebP, GIF or AVIF'),
    input,
  )
  input.addEventListener('change', () => input.files.length && onFiles(input.files))
  zone.addEventListener('dragover', (e) => (e.preventDefault(), zone.classList.add('over')))
  zone.addEventListener('dragleave', () => zone.classList.remove('over'))
  zone.addEventListener('drop', (e) => {
    e.preventDefault()
    zone.classList.remove('over')
    if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files)
  })
  return zone
}

/** Import into our media library so the public site can use a protected preview. */
async function imageFileFromUrl(value) {
  const limit = 15 * 1024 * 1024
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('Enter a valid HTTPS image URL.')
  }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Enter a valid HTTPS image URL.')

  const response = await fetch(url, {
    mode: 'cors',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null)
  if (!response?.ok || !response.body) throw new Error('Could not import from this address. Download the image and upload it here.')
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body.cancel()
    throw new Error('The image exceeds the 15 MB limit.')
  }
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  try {
    for (;;) {
      const { done, value: chunk } = await reader.read()
      if (done) break
      total += chunk.length
      if (total > limit) {
        await reader.cancel()
        throw new Error('The image exceeds the 15 MB limit.')
      }
      chunks.push(chunk)
    }
  } finally {
    reader.releaseLock()
  }

  return new File(chunks, url.pathname.split('/').pop() || 'image', {
    type: response.headers.get('content-type') || 'application/octet-stream',
  })
}

/** Media library modal. Resolves with an array of URLs (or null when dismissed). */
export function pickImages({ multiple = false } = {}) {
  return new Promise((resolve) => {
    let files = []
    const selected = new Set()
    let settled = false
    const finish = (v, close) => {
      settled = true
      close?.()
      resolve(v)
    }
    const grid = h('div', { class: 'media-grid' })
    const useBtn = h('button', { class: 'btn primary', disabled: true }, 'Use selected')
    let closeFn
    const m = modal({
      title: multiple ? 'Choose images' : 'Choose an image',
      wide: true,
      onClose: () => { if (!settled) { settled = true; resolve(null) } },
      body: h('div', { class: 'stack' }),
      actions: [
        (close) => ((closeFn = close), h('button', { class: 'btn', onclick: () => finish(null, close) }, 'Cancel')),
        () => useBtn,
      ],
    })
    const body = m.el.querySelector('.content > div')

    const paint = () => {
      useBtn.disabled = !selected.size
      useBtn.textContent = multiple ? `Add selected (${selected.size})` : 'Use selected'
      clear(grid)
      if (!files.length) grid.append(h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, 'No images yet - upload some above.'))
      files.forEach((f) => {
        const on = selected.has(f.url)
        grid.append(
          h(
            'div',
            { class: `media-item${on ? ' sel' : ''}` },
            h('button', {
              class: 'im',
              type: 'button',
              style: { backgroundImage: `url("${f.url}")` },
              'aria-label': `Select ${f.name}`,
              onclick: () => {
                if (!multiple) return finish([f.url], closeFn)
                on ? selected.delete(f.url) : selected.add(f.url)
                paint()
              },
            }),
            on ? h('span', { class: 'tick' }, '✓') : null,
            h('div', { class: 'info' }, h('b', { title: f.name }, f.name), h('span', { class: 'muted' }, bytes(f.size))),
          ),
        )
      })
    }

    const handle = async (list) => {
      const saved = await uploadFiles(list)
      if (!saved.length || settled) return
      if (!multiple) return finish([saved[0].url], closeFn)
      files = await api('GET', '/media')
      saved.forEach((s) => selected.add(s.url))
      paint()
    }

    const url = h('input', { type: 'url', 'aria-label': 'HTTPS image URL', placeholder: 'https://…/image.jpg' })
    const importBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
      busy(importBtn, true)
      try {
        const file = await imageFileFromUrl(url.value.trim())
        if (!settled) await handle([file])
      } catch (error) {
        if (!settled) toast(error.message, 'err')
      } finally {
        busy(importBtn, false)
      }
    } }, 'Import URL')
    body.append(
      dropzone(handle),
      h(
        'div',
        { class: 'row' },
        h('div', { class: 'grow' }, url),
        importBtn,
      ),
      grid,
    )
    useBtn.addEventListener('click', () => finish([...selected], closeFn))
    api('GET', '/media').then((f) => ((files = f), paint()))
    paint()
  })
}

/** Image slot: preview + choose/remove. `onChange(url)` is called with '' when removed. */
export function imageField({ value, onChange, aspect = '16 / 10', label = 'Image' }) {
  const box = h('div', { class: 'imgfield' })
  const paint = () => {
    clear(box)
    const view = h('div', { class: `imgbox${value ? ' has' : ''}`, style: { aspectRatio: aspect } }, value ? h('img', { src: value, alt: '' }) : 'No image')
    box.append(
      view,
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn sm',
            type: 'button',
            onclick: async () => {
              const r = await pickImages()
              if (r?.[0]) ((value = r[0]), onChange(value), paint())
            },
          },
          value ? `Replace ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`,
        ),
        value ? h('button', { class: 'btn sm danger', type: 'button', onclick: () => ((value = ''), onChange(''), paint()) }, 'Remove') : null,
      ),
    )
  }
  paint()
  return box
}
