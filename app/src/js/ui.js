import gsap from 'gsap'
import { scroll } from './scroll.js'
import { cssVar } from './theme.js'

/* ------------------------------------------------------------ magnetic */

export function initMagnetic(root) {
  const fine = window.innerWidth > 540

  root.querySelectorAll('.magnetic').forEach((m) => {
    const text = m.querySelector('.btn-text')
    const fill = m.querySelector('.btn-fill')
    const change = m.querySelector('.btn-text-inner.change')

    if (fine) {
      m.addEventListener('mousemove', (e) => {
        const b = m.getBoundingClientRect()
        const nx = (e.clientX - b.left) / m.offsetWidth - 0.5
        const ny = (e.clientY - b.top) / m.offsetHeight - 0.5
        const s = parseFloat(m.dataset.strength) || 0
        const st = parseFloat(m.dataset.strengthText) || 0
        gsap.to(m, { x: nx * s, y: ny * s, rotate: '0.001deg', duration: 1.5, ease: 'power4.out' })
        if (text) gsap.to(text, { x: nx * st, y: ny * st, rotate: '0.001deg', duration: 1.5, ease: 'power4.out' })
      })
      m.addEventListener('mouseleave', () => {
        gsap.to(text ? [m, text] : m, { x: 0, y: 0, duration: 1.5, ease: 'elastic.out(1, 0.3)' })
      })
    }

    m.addEventListener('mouseenter', () => {
      if (fill) gsap.fromTo(fill, { y: '76%' }, { y: '0%', duration: 0.6, ease: 'power2.inOut', overwrite: true })
      if (change) gsap.fromTo(change, { color: cssVar('--color-dark') }, { color: cssVar('--color-white'), duration: 0.3, ease: 'power3.in', overwrite: true })
    })
    m.addEventListener('mouseleave', () => {
      if (fill) gsap.to(fill, { y: '-76%', duration: 0.6, ease: 'power2.inOut', overwrite: true })
      if (change) gsap.to(change, { color: cssVar('--color-dark'), duration: 0.3, delay: 0.3, ease: 'power3.out', overwrite: true })
    })
  })
}

/* ----------------------------------------------------------------- nav */

let navKeyHandler = null

export function initNav(root) {
  const main = root.closest ? root : document.querySelector('main')
  const triggers = main.querySelectorAll('.btn-hamburger, .btn-menu')
  const back = main.querySelector('.fixed-nav-back')

  const set = (open) => {
    triggers.forEach((t) => t.classList.toggle('active', open))
    main.classList.toggle('nav-active', open)
    open ? scroll.stop() : scroll.start()
  }

  triggers.forEach((t) =>
    t.addEventListener('click', () => {
      document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`)
      set(!main.classList.contains('nav-active'))
    }),
  )
  back && back.addEventListener('click', () => set(false))

  if (navKeyHandler) document.removeEventListener('keydown', navKeyHandler)
  navKeyHandler = (e) => {
    if (e.key === 'Escape' && main.classList.contains('nav-active')) set(false)
  }
  document.addEventListener('keydown', navKeyHandler)
}

export function closeNav(main) {
  if (!main) return
  main.classList.remove('nav-active')
  main.querySelectorAll('.btn-hamburger, .btn-menu').forEach((t) => t.classList.remove('active'))
}

/* --------------------------------------------------------- environment */

export function initEnvironment(root) {
  const setVh = () => document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`)
  setVh()
  const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
  root.classList.toggle('touch', touch)
  root.classList.toggle('no-touch', !touch)
}

/* ------------------------------------------------------------- scrolled */

let scrolledRoot = null
const applyScrolled = () => scrolledRoot && scrolledRoot.classList.toggle('scrolled', scroll.y > window.innerHeight * 0.3)
window.addEventListener('scroll', applyScrolled, { passive: true })

export function initScrolledFlag(root) {
  scrolledRoot = root
  scroll.on(applyScrolled)
  applyScrolled()
}

/* ------------------------------------------------------------- clock */

let clockTimer = null

export function initClock(root) {
  clearInterval(clockTimer)
  const el = root.querySelector('#timeSpan')
  if (!el) return
  const fmt = new Intl.DateTimeFormat([], {
    timeZone: el.dataset.tz || undefined,
    timeZoneName: 'short',
    hour: '2-digit',
    hour12: true,
    minute: 'numeric',
  })
  const tick = () => (el.textContent = fmt.format(new Date()))
  tick()
  clockTimer = setInterval(tick, 1000)
}

/* -------------------------------------------------------------- video */

export function initVideos(root) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const v = en.target
      en.isIntersecting ? v.play().catch(() => {}) : v.pause()
    })
  })
  root.querySelectorAll('.playpauze video').forEach((v) => io.observe(v))
}
