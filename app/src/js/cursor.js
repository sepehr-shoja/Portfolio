import gsap from 'gsap'

/**
 * Three eased followers:
 *  - image preview (work list hover, slowest)
 *  - blue disc
 *  - "View" label (disc content)
 * Each chases the mouse with its own lerp so they trail one another.
 */

const mouse = { x: -200, y: -200, moved: false }
const state = {
  image: { x: 0, y: 0, k: 12 },
  btn: { x: 0, y: 0, k: 7 },
  span: { x: 0, y: 0, k: 6 },
}
let els = { image: null, btn: null, span: null }
let tickerOn = false

function tick(_, deltaMs) {
  if (!mouse.moved) return
  const frames = deltaMs / (1000 / 120) // original loop ran at ~120fps
  for (const key of ['image', 'btn', 'span']) {
    const el = els[key]
    if (!el) continue
    const s = state[key]
    const f = 1 - Math.pow(1 - 1 / s.k, frames)
    s.x += (mouse.x - s.x) * f
    s.y += (mouse.y - s.y) * f
    el.style.left = `${s.x}px`
    el.style.top = `${s.y}px`
  }
}

if (typeof window !== 'undefined') {
  document.addEventListener(
    'mousemove',
    (e) => {
      if (!mouse.moved) {
        for (const k of Object.keys(state)) {
          state[k].x = e.clientX
          state[k].y = e.clientY
        }
        mouse.moved = true
      }
      mouse.x = e.clientX
      mouse.y = e.clientY
    },
    { passive: true },
  )
}

export function initCursor(main) {
  els = {
    image: main.querySelector('.mouse-pos-list-image'),
    btn: main.querySelector('.mouse-pos-list-btn'),
    span: main.querySelector('.mouse-pos-list-span'),
  }
  if (!tickerOn) {
    gsap.ticker.add(tick)
    tickerOn = true
  }

  const all = [els.image, els.btn, els.span].filter(Boolean)
  const addAll = (cls) => all.forEach((e) => e.classList.add(cls))
  const removeAll = (cls) => all.forEach((e) => e.classList.remove(cls))
  const discs = [els.btn, els.span].filter(Boolean)

  // work list: image preview + disc/label
  main.querySelectorAll('.mouse-pos-list-image-wrap a').forEach((a) => {
    a.addEventListener('mouseenter', () => addAll('active'))
    a.addEventListener('mouseleave', () => removeAll('active'))
  })

  // tiles: big "View" disc
  main.querySelectorAll('.single-tile-wrap a').forEach((a) => {
    a.addEventListener('mouseenter', () => discs.forEach((d) => d.classList.add('active-big')))
    a.addEventListener('mouseleave', () => discs.forEach((d) => d.classList.remove('active-big')))
  })

  main.addEventListener('mousedown', () => discs.forEach((d) => d.classList.add('pressed')))
  main.addEventListener('mouseup', () => discs.forEach((d) => d.classList.remove('pressed')))

  // slide the image strip to the hovered row's thumbnail
  const floatWrap = main.querySelector('.float-image-wrap')
  const rowSelector = '.mouse-pos-list-image-wrap li'
  main.querySelectorAll(rowSelector).forEach((li) => {
    li.addEventListener('mouseenter', () => {
      if (!li.classList.contains('visible') || !floatWrap) return
      const list = li.closest('.mouse-pos-list-image-wrap')
      const visible = [...list.querySelectorAll('li.visible')]
      const index = visible.indexOf(li)
      const count = main.querySelectorAll('.mouse-pos-list-image li.visible').length || 1
      gsap.to(floatWrap, { y: `${(index * 100) / -count}%`, duration: 0.6, ease: 'power2.inOut' })
    })
  })

  // tiles on the work page: small pulse of the disc when the row set changes
  main.querySelectorAll('.archive-work-grid li').forEach((li) => {
    li.addEventListener('mouseenter', () => {
      els.btn && els.btn.classList.add('hover')
      setTimeout(() => els.btn && els.btn.classList.remove('hover'), 100)
    })
  })
}
