import { h, api, run, toast, confirmBox, field, textInput, toggle, colorField, reorder, clear, when, busy, countUp, flip, keyOf, draftForm, svgIcon } from './lib.js'
import { S, refresh } from './store.js'
import { imageField, pickImages } from './media.js'
import { MAX_VIDEO_LINKS, VIDEO_LINK_HELP, projectVideos, videoSource } from '../../backend/src/video.js'

const TYPES = {
  single: { name: 'Single content', desc: 'One image or one video link.' },
  group: { name: 'Content group', desc: 'A gallery of images and video links.' },
  compare: { name: 'Before / After', desc: 'Two images with a draggable comparison slider.' },
}
export const thumbOf = (p) => p.thumb || (p.type === 'compare' ? p.after?.src || p.before?.src : p.images.find((i) => i.src)?.src || projectVideos(p).find((video) => video.thumbnail)?.thumbnail) || ''
const catName = (id) => S.data.categories.find((c) => c.id === id)?.name

export const header = (title, sub, ...actions) =>
  h('div', { class: 'page-head' }, h('div', null, h('h1', null, title), sub ? h('p', null, sub) : null), h('div', { class: 'actions' }, actions))

/* ------------------------------------------------------------ dashboard */

export async function dashboard(view) {
  const d = S.data
  const media = await api('GET', '/media').catch(() => [])
  const unreadN = d.messages.filter((m) => !m.read).length
  const stat = (n, label, href) => h('a', { class: 'card stat', href, style: { textDecoration: 'none', color: 'inherit' } }, h('b', null, n), h('span', null, label))
  setTimeout(() => view.querySelectorAll('.stat b').forEach((b) => countUp(b)), 150)
  view.append(
    header('Dashboard', 'Overview of your portfolio content.', h('a', { class: 'btn', href: '/', target: '_blank', rel: 'noopener' }, 'View site ↗'), h('a', { class: 'btn primary', href: '#/projects/new' }, '+ New project')),
    h(
      'div',
      { class: 'grid g4 dashboard-stats' },
      stat(`${d.projects.filter((p) => p.published).length}/${d.projects.length}`, 'Projects published', '#/projects'),
      stat(d.categories.length, 'Categories', '#/categories'),
      stat(media.length, 'Media files', '#/media'),
      stat(unreadN, 'Unread messages', '#/messages'),
    ),
    h(
      'div',
      { class: 'grid g2', style: { marginTop: '16px' } },
      h(
        'div',
        { class: 'card' },
        h('h2', null, 'Recent projects'),
        h('div', { class: 'sub' }, 'Newest first, as shown by the order in your list.'),
        d.projects.length
          ? h('div', { class: 'stack' }, d.projects.slice(0, 5).map((p) => h('a', { class: 'row', href: `#/projects/${p.id}`, style: { textDecoration: 'none', color: 'inherit' } }, thumb(p), h('div', { class: 'grow name-cell' }, p.title, h('small', null, `${TYPES[p.type].name} · ${p.year}`)), h('span', { class: `chip ${p.published ? 'green' : 'gray'}` }, p.published ? 'Live' : 'Draft'))))
          : h('div', { class: 'empty' }, 'No projects yet.'),
      ),
      h(
        'div',
        { class: 'card' },
        h('h2', null, 'Latest messages'),
        h('div', { class: 'sub' }, 'From the contact form.'),
        d.messages.length
          ? h('div', { class: 'stack' }, d.messages.slice(0, 4).map((m) => h('a', { class: 'row', href: '#/messages', style: { textDecoration: 'none', color: 'inherit' } }, h('div', { class: 'grow name-cell' }, m.name, h('small', null, m.message.slice(0, 70))), m.read ? null : h('span', { class: 'chip' }, 'New'), h('span', { class: 'muted small' }, when(m.date)))))
          : h('div', { class: 'empty' }, 'No messages yet.'),
      ),
    ),
  )
}

function thumb(p) {
  const src = thumbOf(p)
  return src ? h('img', { class: 'thumb', src, alt: '' }) : h('div', { class: 'thumb ph', style: { background: p.color } }, '-')
}

/* ------------------------------------------------------------- projects */

export function projects(view) {
  const body = h('div', { class: 'projects-table' })
  const publishing = new Set()
  const showStatus = (button, published) => {
    button.setAttribute('aria-pressed', String(Boolean(published)))
    button.title = published ? 'Live. Set to draft' : 'Draft. Publish project'
    button.replaceChildren(published
      ? h('span', { class: 'chip green' }, svgIcon('M5 12l4 4L19 6', 20))
      : h('span', { class: 'chip red' }, svgIcon('M6 6l12 12M18 6L6 18', 20)))
  }
  const publicationButton = (project) => {
    const { id, title } = project
    const button = h('button', {
      type: 'button',
      class: 'project-status',
      'aria-label': `Published status for ${title}`,
      'aria-disabled': publishing.has(id) ? 'true' : null,
      onclick: async () => {
        if (publishing.has(id)) return
        publishing.add(id)
        button.setAttribute('aria-disabled', 'true')
        const published = button.getAttribute('aria-pressed') !== 'true'
        const saved = await run(() => api('PUT', `/projects/${encodeURIComponent(id)}/published`, { published }), published ? 'Published' : 'Set to draft')
        publishing.delete(id)

        const current = body.querySelector(`tr[data-key="${CSS.escape(id)}"] .project-status`)
        if (saved) {
          const stored = S.data?.projects.find((item) => item.id === id)
          if (stored) stored.published = saved.published
          if (current) showStatus(current, saved.published)
        }
        current?.removeAttribute('aria-disabled')
      },
    })
    showStatus(button, project.published)
    return button
  }
  const paint = (animate = true) => {
    clear(body)
    if (!S.data.projects.length) return body.append(h('div', { class: 'empty' }, 'No projects yet. Create your first one.'))
    const tbody = h('tbody')
    let dragFrom = null
    S.data.projects.forEach((p, i) => {
      const tr = h(
        'tr',
        { draggable: true, 'data-key': p.id },
        h('td', { style: { width: '28px' } }, h('span', { class: 'handle', title: 'Drag to reorder' }, '⋮⋮')),
        h('td', { style: { width: '70px' } }, thumb(p)),
        h('td', { class: 'name-cell' }, h('a', { href: `#/projects/${p.id}`, style: { color: 'inherit', textDecoration: 'none' } }, p.title), h('small', null, `${p.location || '-'} · ${p.year}`)),
        h('td', { class: 'hide-s' }, h('span', { class: 'chip gray' }, TYPES[p.type].name)),
        h('td', { class: 'hide-s' }, h('div', { class: 'row wrap', style: { gap: '4px' } }, p.categoryIds.map((id) => catName(id) && h('span', { class: 'chip' }, catName(id))))),
        h('td', { class: 'project-live-cell' }, publicationButton(p)),
        h(
          'td',
          { style: { textAlign: 'right', whiteSpace: 'nowrap' } },
          h('a', { class: 'btn sm', href: `#/projects/${p.id}` }, 'Edit'),
          ' ',
          h('button', { class: 'btn sm danger', onclick: async () => { if (await confirmBox(`Delete “${p.title}”? Its images stay in the media library.`, { danger: true, okText: 'Delete' })) { await run(() => api('DELETE', `/projects/${p.id}`), 'Project deleted'); await refresh(); paint() } } }, 'Delete'),
        ),
      )
      tr.addEventListener('dragstart', (e) => { dragFrom = i; tr.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move' })
      tr.addEventListener('dragend', () => { tr.classList.remove('dragging'); tbody.querySelectorAll('.dragover').forEach((x) => x.classList.remove('dragover')) })
      tr.addEventListener('dragover', (e) => { e.preventDefault(); tr.classList.add('dragover') })
      tr.addEventListener('dragleave', () => tr.classList.remove('dragover'))
      tr.addEventListener('drop', async (e) => {
        e.preventDefault()
        if (dragFrom === null || dragFrom === i) return
        const next = reorder(S.data.projects, dragFrom, i)
        flip(body, () => {
          S.data.projects = next
          paint(false)
        })
        await run(() => api('PUT', '/projects-order', { ids: next.map((x) => x.id) }), 'Order saved')
        await refresh()
      })
      tbody.append(tr)
    })
    body.append(h('table', { class: `table${animate ? '' : ' static'}` }, h('thead', null, h('tr', null, h('th'), h('th'), h('th', null, 'Project'), h('th', { class: 'hide-s' }, 'Type'), h('th', { class: 'hide-s' }, 'Categories'), h('th', { class: 'project-live-cell', scope: 'col' }, 'Live'), h('th'))), tbody))
  }
  paint()
  view.append(
    header('Projects', 'The order here is the order on your site. Drag rows to reorder.', h('a', { class: 'btn primary', href: '#/projects/new' }, '+ New project')),
    h('div', { class: 'card', style: { padding: '8px 12px' } }, body),
  )
}

/* -------------------------------------------------------- project editor */

const blank = () => ({
  title: '', slug: '', location: '', services: '', year: new Date().getFullYear(), color: '#D9DADC', categoryIds: [], type: 'single', thumb: '',
  images: [{ src: '', alt: '' }], videos: [], before: { src: '', alt: '' }, after: { src: '', alt: '' }, published: true,
})

export function projectEditor(view, id) {
  const isNew = id === 'new'
  const found = isNew ? blank() : S.data.projects.find((p) => p.id === id)
  if (!found) return view.append(header('Project not found', ''), h('a', { class: 'btn', href: '#/projects' }, '← Back'))
  const p = structuredClone(found)
  p.videos ||= []
  let singleKind = p.videos.some(Boolean) ? 'video' : 'image'
  const mediaBox = h('div', { class: 'stack' })

  const videoField = (index, required = false) => {
    const label = required ? 'Video link' : `Video link ${index + 1}`
    const input = textInput(p.videos[index], (value) => {
      p.videos[index] = value
      input.removeAttribute('aria-invalid')
      message.textContent = ''
    }, { type: 'url', max: 2048, placeholder: 'https://youtu.be/…' })
    input.required = required
    input.dataset.videoIndex = index
    const message = h('span', { class: 'hint field-error', id: `project-video-error-${index}`, role: 'status' })
    input.setAttribute('aria-describedby', message.id)
    return h('label', { class: 'field' }, label, input, message)
  }

  const videosEditor = () => {
    const list = h('div', { class: 'stack' })
    const add = h('button', { class: 'btn', type: 'button', onclick: () => {
      const index = p.videos.push('') - 1
      paintVideos()
      list.querySelector(`[data-video-index="${index}"]`).focus()
    } }, '+ Add video link')
    const paintVideos = () => {
      list.replaceChildren(...p.videos.map((_, index) => h('div', { class: 'project-video-row' },
        videoField(index),
        h('button', { class: 'btn sm danger', type: 'button', 'aria-label': `Remove video ${index + 1}`, onclick: () => {
          p.videos.splice(index, 1)
          paintVideos()
          const target = list.querySelector(`[data-video-index="${Math.min(index, p.videos.length - 1)}"]`) || add
          target.focus()
        } }, 'Remove'),
      )))
      add.disabled = p.videos.length >= MAX_VIDEO_LINKS
    }
    paintVideos()
    return h('div', { class: 'stack' }, h('h4', null, 'Video links'), h('p', { class: 'muted small' }, VIDEO_LINK_HELP), list, h('div', null, add))
  }
  const paintMedia = () => {
    clear(mediaBox)
    if (p.type === 'single') {
      const kind = h('select', { onchange: (e) => {
        singleKind = e.target.value
        paintMedia()
        mediaBox.querySelector('select').focus()
      } }, ['image', 'video'].map((key) => h('option', { value: key, selected: key === singleKind }, key === 'image' ? 'Image' : 'Video link')))
      mediaBox.append(field('Content', kind))
      if (singleKind === 'video') {
        mediaBox.append(videoField(0, true), h('p', { class: 'muted small' }, VIDEO_LINK_HELP))
      } else {
        mediaBox.append(
          h('div', { style: { maxWidth: '420px' } }, imageField({
            value: p.images[0]?.src, label: 'image',
            onChange: (src) => (p.images[0] = { ...p.images[0], src }),
          })),
          field('Alt text', textInput(p.images[0]?.alt, (alt) => (p.images[0] = { ...p.images[0], alt }), { max: 200 }), 'Describes the image for screen readers.'),
        )
      }
    } else if (p.type === 'group') {
      const grid = h('div', { class: 'img-grid' })
      const paintGrid = () => {
        clear(grid)
        p.images.forEach((im, i) => {
          grid.append(
            h('div', { class: 'img-tile', 'data-key': keyOf(im) },
              h('div', { class: `imgbox${im.src ? ' has' : ''}` }, h('span', { class: 'badge-n' }, i + 1), im.src ? h('img', { src: im.src, alt: '' }) : 'Empty'),
              h('input', { type: 'text', value: im.alt, placeholder: 'Alt text', maxlength: 200, oninput: (e) => (im.alt = e.target.value) }),
              h('div', { class: 'tools' },
                h('button', { class: 'btn sm icon', type: 'button', title: 'Move earlier', disabled: i === 0, onclick: () => flip(grid, () => ((p.images = reorder(p.images, i, i - 1)), paintGrid())) }, '←'),
                h('button', { class: 'btn sm icon', type: 'button', title: 'Replace', onclick: async () => { const r = await pickImages(); if (r?.[0]) ((im.src = r[0]), paintGrid()) } }, '⟳'),
                h('button', { class: 'btn sm icon danger', type: 'button', title: 'Remove', onclick: () => ((p.images.splice(i, 1)), paintGrid()) }, '✕'),
                h('button', { class: 'btn sm icon', type: 'button', title: 'Move later', disabled: i === p.images.length - 1, onclick: () => flip(grid, () => ((p.images = reorder(p.images, i, i + 1)), paintGrid())) }, '→'),
              ),
            ),
          )
        })
        if (!p.images.length) grid.append(h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, 'No images yet.'))
      }
      paintGrid()
      mediaBox.append(
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: async () => { const r = await pickImages({ multiple: true }); if (r?.length) { p.images = p.images.filter((x) => x.src).concat(r.map((src) => ({ src, alt: '' }))); paintGrid() } } }, '+ Add images'), h('span', { class: 'muted small' }, 'Visitors can browse these with arrows, keyboard or swipe.')),
        grid,
        videosEditor(),
      )
    } else {
      const cmp = h('div', { class: 'cmp' })
      const paintCmp = () => {
        clear(cmp)
        const layer = (cls, im, label) => h('div', { class: cls }, im.src ? h('img', { src: im.src, alt: '' }) : h('div', { class: 'ph-t', style: { position: 'absolute', inset: 0 } }, label))
        cmp.append(layer('a', p.after, 'After'), layer('b', p.before, 'Before'), h('div', { class: 'line' }), h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Preview slider', oninput: (e) => cmp.style.setProperty('--pos', `${e.target.value}%`) }))
      }
      paintCmp()
      mediaBox.append(
        h('div', { class: 'grid g2' },
          h('div', null, h('h4', { style: { marginBottom: '8px' } }, 'Before'), imageField({ value: p.before.src, label: 'before image', onChange: (v) => ((p.before = { ...p.before, src: v }), paintCmp()) })),
          h('div', null, h('h4', { style: { marginBottom: '8px' } }, 'After'), imageField({ value: p.after.src, label: 'after image', onChange: (v) => ((p.after = { ...p.after, src: v }), paintCmp()) })),
        ),
        h('div', null, h('h4', { style: { margin: '6px 0 8px' } }, 'Preview'), cmp),
      )
    }
  }

  const typeBtns = h('div', { class: 'types' })
  const paintTypes = () => {
    clear(typeBtns)
    for (const [k, t] of Object.entries(TYPES)) typeBtns.append(h('button', { type: 'button', class: `type${p.type === k ? ' on' : ''}`, 'aria-pressed': String(p.type === k), onclick: () => { p.type = k; paintTypes(); paintMedia(); typeBtns.querySelector('.on').focus() } }, h('b', null, t.name), h('span', null, t.desc)))
  }

  const catBox = h('div', { class: 'row wrap' })
  const paintCats = () => {
    clear(catBox)
    if (!S.data.categories.length) catBox.append(h('span', { class: 'muted' }, 'No categories yet - '), h('a', { href: '#/categories' }, 'create some'))
    S.data.categories.forEach((c) => {
      const on = p.categoryIds.includes(c.id)
      catBox.append(h('button', { type: 'button', class: `chip ${on ? '' : 'gray'}`, style: { border: 0, cursor: 'pointer', padding: '5px 13px', outline: on ? '2px solid var(--brand)' : 'none' }, 'aria-pressed': String(on), onclick: () => { p.categoryIds = on ? p.categoryIds.filter((x) => x !== c.id) : [...p.categoryIds, c.id]; paintCats() } }, (on ? '✓ ' : '') + c.name))
    })
  }

  const color = colorField(p.color, (v) => (p.color = v))
  const save = h('button', { type: 'button', class: 'btn primary' }, isNew ? 'Create project' : 'Save changes')
  save.addEventListener('click', async () => {
    if (!p.title.trim()) return toast('Title is required', 'err')
    const singleVideo = p.type === 'single' && singleKind === 'video'
    const links = p.type === 'group' ? p.videos : singleVideo ? [p.videos[0] || ''] : []
    const invalid = links.findIndex((url) => !videoSource(url) && (singleVideo || url.trim()))
    if (invalid >= 0) {
      const input = mediaBox.querySelector(`[data-video-index="${invalid}"]`)
      input.setAttribute('aria-invalid', 'true')
      input.parentElement.querySelector('.field-error').textContent = links[invalid].trim() ? VIDEO_LINK_HELP : 'Enter a video link.'
      input.focus()
      return
    }
    const draft = {
      ...p,
      images: p.type === 'single' ? (singleVideo ? [] : p.images.slice(0, 1)) : p.images,
      videos: links.filter((url) => url.trim()),
    }
    busy(save, true)
    const out = await run(() => (isNew ? api('POST', '/projects', draft) : api('PUT', `/projects/${p.id}`, draft)), isNew ? 'Project created' : 'Saved')
    busy(save, false)
    if (!out) return
    await refresh()
    if (isNew) location.hash = `#/projects/${out.id}`
  })

  paintTypes(); paintMedia(); paintCats()
  view.append(
    header(isNew ? 'New project' : p.title || 'Edit project', isNew ? 'Fill in the details and choose how to show your project.' : `/${p.slug}`, h('a', { class: 'btn', href: '#/projects' }, '← All projects')),
    h('div', { class: 'card' }, h('h2', null, 'Details'), h('div', { class: 'sub' }, 'Shown in the work list and in the viewer header.'),
      h('div', { class: 'grid g2' },
        field('Title', textInput(p.title, (v) => (p.title = v), { max: 120 })),
        field('Services', textInput(p.services, (v) => (p.services = v), { max: 120, placeholder: 'Design & Development' })),
        field('Location', textInput(p.location, (v) => (p.location = v), { max: 80 })),
        field('Year', textInput(p.year, (v) => (p.year = v), { type: 'number' })),
        field('Tile color', color, 'Used behind images while they load and as placeholder.'),
        field('Categories', catBox),
      ),
    ),
    h('div', { class: 'card' }, h('h2', null, 'Viewer type'), h('div', { class: 'sub' }, 'What visitors see when they click this project.'), typeBtns, h('div', { style: { marginTop: '18px' } }, mediaBox)),
    h('div', { class: 'card' }, h('h2', null, 'List thumbnail'), h('div', { class: 'sub' }, 'Optional. Uses the first image, comparison image or YouTube thumbnail when available.'), h('div', { style: { maxWidth: '320px' } }, imageField({ value: p.thumb, aspect: '4 / 3', label: 'thumbnail', onChange: (v) => (p.thumb = v) }))),
    h('div', { class: 'card' }, h('div', { class: 'row' }, toggle(p.published, (v) => (p.published = v), 'Published'), h('div', null, h('b', null, 'Published'), h('div', { class: 'muted small' }, 'Drafts are hidden from the public site.')))),
    h('div', { class: 'sticky-save' }, h('a', { class: 'btn', href: '#/projects' }, 'Cancel'), save),
  )
}

/* ----------------------------------------------------------- categories */

export function categories(view) {
  let saved = structuredClone(S.data.categories)
  let draft
  const head = header('Categories', 'Used by the filter buttons on the Work page.')
  const list = h('div', { class: 'stack' })
  const add = h('button', { type: 'button', class: 'btn', onclick: () => {
    draft.push({ name: '', slug: '' })
    paint()
    sync()
    list.lastElementChild.querySelector('input').focus()
  } }, '+ Add category')
  const fields = h('div', { class: 'card' },
    h('h2', null, 'Your categories'),
    h('p', { class: 'sub' }, 'The order here is the order of the filter buttons.'),
    h('div', { class: 'stack' }, list, h('div', null, add)),
  )

  const move = (from, to) => {
    flip(list, () => {
      draft = reorder(draft, from, to)
      paint()
    })
    sync()
  }
  const remove = async (category, used) => {
    if (category.id && !(await confirmBox(`Remove “${category.name}” when you save? It will be removed from ${used} project(s).`, { danger: true, okText: 'Remove' }))) return
    const index = draft.indexOf(category)
    if (index < 0 || fields.inert) return
    draft.splice(index, 1)
    paint()
    sync()
    const nextInput = list.children[index]?.querySelector('input')
    ;(nextInput || add).focus({ preventScroll: true })
  }
  const paint = () => {
    clear(list)
    if (!draft.length) list.append(h('div', { class: 'empty' }, 'No categories yet.'))
    draft.forEach((category, i) => {
      const used = S.data?.projects.filter((p) => p.categoryIds.includes(category.id)).length ?? 0
      const name = textInput(category.name, (v) => {
        category.name = v
        name.setCustomValidity(v && !v.trim() ? 'Enter a category name.' : '')
        sync()
      }, { max: 40, placeholder: 'e.g. Branding' })
      name.required = true
      name.setCustomValidity(category.name && !category.name.trim() ? 'Enter a category name.' : '')
      const slug = textInput(category.slug, (v) => { category.slug = v; sync() }, { max: 60, placeholder: 'Generated from name' })
      list.append(h('div', { class: 'row wrap', 'data-key': keyOf(category), style: { padding: '10px', border: '1px solid var(--line)', borderRadius: '10px', alignItems: 'end' } },
        h('div', { class: 'grow', style: { minWidth: 'min(100%, 160px)' } }, field('Name', name)),
        h('div', { class: 'grow', style: { minWidth: 'min(100%, 140px)' } }, field('Slug', slug)),
        h('div', { class: 'row wrap' },
          h('span', { class: 'chip gray' }, `${used} project${used === 1 ? '' : 's'}`),
          h('button', { type: 'button', class: 'btn sm icon', title: 'Move up', disabled: i === 0, 'aria-label': 'Move up', onclick: () => move(i, i - 1) }, '↑'),
          h('button', { type: 'button', class: 'btn sm icon', title: 'Move down', disabled: i === draft.length - 1, 'aria-label': 'Move down', onclick: () => move(i, i + 1) }, '↓'),
          h('button', { type: 'button', class: 'btn sm danger', onclick: () => remove(category, used) }, 'Remove'),
        ),
      ))
    })
  }
  const reset = () => {
    draft = structuredClone(saved)
    paint()
  }
  const { form, sync } = draftForm(fields, {
    heading: head.querySelector('h1'),
    label: 'Save categories',
    hasChanges: () => JSON.stringify(draft) !== JSON.stringify(saved),
    saveDraft: async () => {
      const categories = await api('PUT', '/categories', { previous: saved, categories: draft })
      if (S.data) {
        const remaining = new Set(categories.map((c) => c.id))
        const removed = new Set(saved.map((c) => c.id).filter((id) => !remaining.has(id)))
        S.data.categories = categories
        S.data.projects.forEach((p) => { p.categoryIds = p.categoryIds.filter((id) => !removed.has(id)) })
      }
      saved = categories
      reset()
    },
    resetDraft: reset,
    successMessage: 'Categories saved',
  })
  reset()
  view.append(head, form)
}
