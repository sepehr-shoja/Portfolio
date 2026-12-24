import gsap from 'gsap'
import { scroll } from './scroll.js'

/**
 * Project viewer. Opens from any `a[data-project="<id>"]`; project data is read from
 * the page's <script id="projects-data"> JSON.
 *   single  -> one image or video
 *   group   -> media carousel (arrows, keys, swipe, thumbnails)
 *   compare -> before / after slider
 */

const ICON = {
  close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grip: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
}

let root, els
let project = null
let media = []
let index = 0
let opener = null
let isOpen = false
let sequence = []
let projectIndex = -1
let advancing = false
let advanceTimer
const ADVANCE_DELAY = 8000
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function readProjects(node) {
  try {
    return node ? JSON.parse(node.textContent) : []
  } catch {
    return []
  }
}

function selectedProjects(list, page, available) {
  if (!list) return []
  const filter = page.querySelector('.filter-btn.active')?.dataset.filter
  const ids = new Set([...list.querySelectorAll('a[data-project]')]
    .filter((link) => !filter || link.closest('li')?.classList.contains('cat-' + filter))
    .map((link) => link.dataset.project))
  return available.filter((entry) => ids.has(entry.id))
}

function build() {
  root = document.createElement('div')
  root.className = 'lb'
  root.hidden = true
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', 'Project viewer')
  root.innerHTML = `
    <div class="lb-backdrop"></div>
    <header class="lb-bar">
      <div class="lb-meta"><h3 class="lb-title"></h3><p class="lb-sub"></p></div>
      <div class="lb-count" aria-live="polite"></div>
      <button type="button" class="lb-close" aria-label="Close">${ICON.close}</button>
    </header>
    <div class="lb-project-nav" role="group" aria-label="Project navigation" hidden>
      <button type="button" class="lb-project-prev">Previous project</button>
      <button type="button" class="lb-project-play"></button>
      <button type="button" class="lb-project-next">Next project</button>
    </div>
    <div class="lb-stage">
      <button type="button" class="lb-nav lb-prev" aria-label="Previous item">${ICON.prev}</button>
      <div class="lb-slide"></div>
      <button type="button" class="lb-nav lb-next" aria-label="Next item">${ICON.next}</button>
    </div>
    <div class="lb-thumbs"></div>`
  document.body.appendChild(root)
  els = {
    backdrop: root.querySelector('.lb-backdrop'),
    title: root.querySelector('.lb-title'),
    sub: root.querySelector('.lb-sub'),
    count: root.querySelector('.lb-count'),
    close: root.querySelector('.lb-close'),
    stage: root.querySelector('.lb-stage'),
    projectNav: root.querySelector('.lb-project-nav'),
    projectPrev: root.querySelector('.lb-project-prev'),
    projectPlay: root.querySelector('.lb-project-play'),
    projectNext: root.querySelector('.lb-project-next'),
    slide: root.querySelector('.lb-slide'),
    prev: root.querySelector('.lb-prev'),
    next: root.querySelector('.lb-next'),
    thumbs: root.querySelector('.lb-thumbs'),
  }

  els.close.addEventListener('click', close)
  els.backdrop.addEventListener('click', close)
  els.stage.addEventListener('click', (e) => e.target === els.stage && close())
  els.prev.addEventListener('click', () => go(-1))
  els.next.addEventListener('click', () => go(1))
  els.projectPrev.addEventListener('click', () => goProject(-1, false))
  els.projectNext.addEventListener('click', () => goProject(1, false))
  els.projectPlay.addEventListener('click', () => setAdvancing(!advancing))
  els.slide.addEventListener('pointerdown', () => setAdvancing(false))
  els.slide.addEventListener('focusin', () => setAdvancing(false))
  els.slide.addEventListener('load', scheduleAdvance, true)
  els.slide.addEventListener('error', scheduleAdvance, true)
  document.addEventListener('visibilitychange', scheduleAdvance)
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) setAdvancing(false)
  })
  document.addEventListener('keydown', onKey)

  // swipe (group mode)
  let sx = null
  els.slide.addEventListener('pointerdown', (e) => {
    if (project?.type === 'group' && !e.target.closest('.lb-video')) sx = e.clientX
  })
  window.addEventListener('pointerup', (e) => {
    if (sx === null) return
    const dx = e.clientX - sx
    sx = null
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
  })
  window.addEventListener('pointercancel', () => { sx = null })
}

/* ------------------------------------------------------------- rendering */

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function picture(item, label, color) {
  if (item?.src) return `<img class="lb-img" src="${esc(item.src)}" alt="${esc(item.alt || label)}" draggable="false"/>`
  return `<div class="lb-img lb-ph" style="background-color:${esc(color)}"><span>${esc(label)}</span></div>`
}

function renderCompare() {
  const p = project
  els.slide.innerHTML = `<div class="lb-compare" style="--pos:50%">
    <div class="lb-layer lb-after">${picture(p.after, `${p.title} - after`, p.color)}</div>
    <div class="lb-layer lb-before">${picture(p.before, `${p.title} - before`, p.color)}</div>
    <span class="lb-tag lb-tag-before">Before</span><span class="lb-tag lb-tag-after">After</span>
    <div class="lb-handle" role="slider" tabindex="0" aria-label="Before and after" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span class="lb-grip">${ICON.grip}</span></div>
  </div>`
  const box = els.slide.querySelector('.lb-compare')
  const handle = els.slide.querySelector('.lb-handle')
  const set = (pct) => {
    const v = Math.min(100, Math.max(0, pct))
    box.style.setProperty('--pos', `${v}%`)
    handle.setAttribute('aria-valuenow', String(Math.round(v)))
  }
  const fromEvent = (e) => {
    const r = box.getBoundingClientRect()
    set(((e.clientX - r.left) / r.width) * 100)
  }
  let dragging = false
  box.addEventListener('pointerdown', (e) => {
    dragging = true
    box.setPointerCapture(e.pointerId)
    box.classList.add('dragging')
    fromEvent(e)
    handle.focus({ preventScroll: true })
  })
  box.addEventListener('pointermove', (e) => dragging && fromEvent(e))
  const end = () => {
    dragging = false
    box.classList.remove('dragging')
  }
  box.addEventListener('pointerup', end)
  box.addEventListener('pointercancel', end)
  handle.addEventListener('keydown', (e) => {
    const cur = Number(handle.getAttribute('aria-valuenow'))
    const step = e.shiftKey ? 20 : 5
    if (e.key === 'ArrowLeft') set(cur - step)
    else if (e.key === 'ArrowRight') set(cur + step)
    else if (e.key === 'Home') set(0)
    else if (e.key === 'End') set(100)
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  // intro: nudge the divider so the interaction is discoverable
  if (!reducedMotion.matches) gsap.fromTo(box, { '--pos': '15%' }, { '--pos': '50%', duration: 1.1, ease: 'power3.out', delay: 0.15 })
}

function renderMedia(dir = 0) {
  const item = media[index]
  const label = `${project.title} - ${index + 1}`
  if (item?.video) {
    const { embed, url, provider } = item.video
    const title = `${project.title} - video ${index + 1}`
    const player = embed
      ? `<iframe class="lb-player" src="${esc(embed)}" title="${esc(title)}" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : `<video class="lb-player" src="${esc(url)}" aria-label="${esc(title)}" controls playsinline preload="metadata"></video>`
    els.slide.innerHTML = `<figure class="lb-video">${player}
      <figcaption><a href="${esc(url)}" target="_blank" rel="noopener">${provider ? `Watch on ${esc(provider)}` : 'Open video'}</a></figcaption>
    </figure>`
  } else {
    els.slide.innerHTML = `<figure class="lb-figure">${picture(item, label, project.color)}</figure>`
  }
  const fig = els.slide.firstElementChild
  if (!reducedMotion.matches) gsap.fromTo(fig, { opacity: 0, x: dir * 40, scale: 0.985 }, { opacity: 1, x: 0, scale: 1, duration: 0.45, ease: 'power3.out' })
}

function syncChrome() {
  const p = project
  const many = p.type === 'group' && media.length > 1
  els.title.textContent = p.title
  els.sub.textContent = [p.location, p.services, p.year].filter(Boolean).join('  ·  ')
  els.count.textContent = many ? `${index + 1} / ${media.length}` : p.type === 'compare' ? 'Before / After' : ''
  els.prev.hidden = els.next.hidden = !many
  els.thumbs.hidden = !many
  root.dataset.mode = p.type
  root.dataset.media = media[index]?.video ? 'video' : 'image'
  if (root.dataset.media === 'video' || !hasNextProject()) advancing = false
  syncProjectNav()
  if (many) {
    const restoreFocus = els.thumbs.contains(document.activeElement)
    els.thumbs.innerHTML = media.map((item, i) => {
      const thumb = item.video
        ? `<span class="lb-video-thumb" style="background-color:${esc(p.color)}">${ICON.play}</span>`
        : item.src ? `<img src="${esc(item.src)}" alt="" draggable="false"/>` : `<span style="background-color:${esc(p.color)}">${i + 1}</span>`
      return `<button type="button" class="lb-thumb${i === index ? ' active' : ''}" data-i="${i}" aria-label="${item.video ? 'Video' : 'Image'} ${i + 1}" aria-current="${i === index}">${thumb}</button>`
    }).join('')
    const active = els.thumbs.querySelector('.active')
    if (restoreFocus) active.focus({ preventScroll: true })
    active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' })
  } else {
    els.thumbs.replaceChildren()
  }
}

function go(step) {
  if (!isOpen || project.type !== 'group' || media.length < 2) return
  setAdvancing(false)
  index = (index + step + media.length) % media.length
  syncChrome()
  renderMedia(step)
}

/* ---------------------------------------------------------- project order */

const hasNextProject = () => projectIndex >= 0 && projectIndex + 1 < sequence.length

function syncProjectNav() {
  els.projectNav.hidden = sequence.length < 2
  const focused = document.activeElement
  els.projectPrev.disabled = projectIndex < 1
  els.projectNext.disabled = !hasNextProject()
  els.projectPlay.disabled = !hasNextProject() || root.dataset.media === 'video'
  const action = advancing ? 'Pause' : 'Play'
  els.projectPlay.textContent = action
  els.projectPlay.setAttribute('aria-label', action + ' auto-advance')
  if (els.projectNav.contains(focused) && focused.disabled) {
    const available = els.projectPrev.disabled ? els.projectNext : els.projectPrev
    available.focus({ preventScroll: true })
  }
}

function scheduleAdvance() {
  clearTimeout(advanceTimer)
  if (!isOpen || !advancing || !hasNextProject() || document.hidden) return
  if ([...els.slide.querySelectorAll('img')].some((image) => !image.complete)) return
  advanceTimer = setTimeout(() => goProject(1, true), ADVANCE_DELAY)
}

function setAdvancing(value) {
  if (!isOpen || sequence.length < 2) return
  advancing = value
  syncProjectNav()
  scheduleAdvance()
}

function goProject(step, automatic) {
  const next = sequence[projectIndex + step]
  if (!isOpen || !next) return
  projectIndex += step
  if (!automatic) advancing = false
  showProject(next, step)
}

function showProject(p, direction = 0) {
  project = p
  const images = p.images || []
  const videos = (p.videos || []).map((video) => ({ video }))
  media = p.type === 'single'
    ? (videos.length ? videos.slice(0, 1) : images.slice(0, 1))
    : [...(videos.length ? images.filter((item) => item.src) : images), ...videos]
  index = 0
  syncChrome()
  p.type === 'compare' ? renderCompare() : renderMedia(direction)
  scheduleAdvance()
}

/* ------------------------------------------------------------ open/close */

function open(id, from) {
  const page = from.closest('[data-barba="container"]')
  const node = page?.querySelector('#projects-data')
  const available = readProjects(node)
  const p = available.find((entry) => entry.id === id)
  if (!p) return
  if (!root) build()
  const projectList = from.closest('[data-auto-advance]') && from.closest('.grid-fade')
  sequence = selectedProjects(projectList, page, available)
  projectIndex = sequence.indexOf(p)
  advancing = !reducedMotion.matches && hasNextProject()
  opener = from
  isOpen = true

  root.hidden = false
  document.documentElement.classList.add('lb-open')
  scroll.stop()
  showProject(p)

  gsap.killTweensOf([root, els.backdrop, els.stage])
  if (reducedMotion.matches) {
    gsap.set(root, { opacity: 1 })
    gsap.set(els.stage, { scale: 1, y: 0 })
  } else {
    gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' })
    gsap.fromTo(els.stage, { scale: 0.96, y: 20 }, { scale: 1, y: 0, duration: 0.55, ease: 'power3.out' })
  }
  els.close.focus({ preventScroll: true })
}

export function close() {
  if (!isOpen) return
  isOpen = false
  clearTimeout(advanceTimer)
  sequence = []
  if (root.dataset.media === 'video') els.slide.replaceChildren()
  gsap.killTweensOf(root)
  gsap.to(root, {
    opacity: 0,
    duration: reducedMotion.matches ? 0 : 0.25,
    ease: 'power2.in',
    onComplete: () => {
      root.hidden = true
      els.slide.innerHTML = ''
    },
  })
  document.documentElement.classList.remove('lb-open')
  // unless the nav overlay is open, give scrolling back
  if (!document.querySelector('main.nav-active')) scroll.start()
  opener?.focus?.({ preventScroll: true })
}

function onKey(e) {
  if (!isOpen) return
  if (e.key === 'Escape') return close()
  if (e.key === 'Tab') {
    setAdvancing(false)
    const f = [...root.querySelectorAll('button:not([disabled]), [tabindex="0"], iframe, video[controls], a[href]')].filter((n) => !n.closest('[hidden]'))
    if (!f.length) return
    const first = f[0]
    const last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
    else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
    return
  }
  if (e.target.closest?.('video') || project.type !== 'group' || media.length < 2) return
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  go(e.key === 'ArrowRight' ? 1 : -1)
}

let wired = false
export function initLightbox() {
  if (wired) return
  wired = true
  document.addEventListener('click', (e) => {
    const t = e.target.closest?.('[data-project]')
    if (t) {
      e.preventDefault()
      open(t.dataset.project, t)
      return
    }
    const th = e.target.closest?.('.lb-thumb')
    if (th && isOpen) {
      const i = Number(th.dataset.i)
      const dir = i > index ? 1 : -1
      setAdvancing(false)
      if (i !== index) {
        index = i
        syncChrome()
        renderMedia(dir)
      }
    }
  })
}
