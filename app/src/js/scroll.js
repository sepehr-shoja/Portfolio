import LocomotiveScroll from 'locomotive-scroll'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

let loco = null
let releaseLayoutWatch = () => {}

/** Safe wrappers – other modules call these without caring if scroll exists yet. */
export const scroll = {
  get instance() {
    return loco
  },
  get y() {
    return loco ? loco.scroll.instance.scroll.y : window.scrollY
  },
  stop: () => loco && loco.stop(),
  start: () => loco && loco.start(),
  update: () => loco && loco.update(),
  to: (target, opts) => loco && loco.scrollTo(target, opts),
  on: (fn) => loco && loco.on('scroll', fn),
}

export function initScroll(container, { smooth = true } = {}) {
  const el = container.querySelector('[data-scroll-container]')
  const instance = new LocomotiveScroll({ el, smooth, resetNativeScroll: false, lerp: 0.085, multiplier: 1 })
  loco = instance

  loco.on('scroll', () => ScrollTrigger.update())

  // let ScrollTrigger read Locomotive's virtual scroll position
  ScrollTrigger.scrollerProxy(el, {
    scrollTop(value) {
      return arguments.length ? loco.scrollTo(value, { duration: 0, disableLerp: true }) : loco.scroll.instance.scroll.y
    },
    getBoundingClientRect() {
      return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }
    },
    // smooth mode transforms the container; native (touch) mode needs fixed pinning
    pinType: el.style.transform ? 'transform' : 'fixed',
  })
  ScrollTrigger.defaults({ scroller: el })

  // keep only one scrollbar when two pages briefly coexist
  const bars = document.querySelectorAll('.c-scrollbar')
  if (bars.length > 1) bars[0].remove()

  // Late fonts and media can move sections after Locomotive measures their bounds.
  const update = () => instance.update()
  let frame = 0
  const refreshLayout = () => {
    if (frame || loco !== instance) return
    frame = requestAnimationFrame(() => {
      frame = 0
      update()
      ScrollTrigger.refresh()
    })
  }
  const observer = new ResizeObserver(refreshLayout)
  observer.observe(el)
  document.fonts?.ready.then(refreshLayout)
  window.addEventListener('resize', refreshLayout)
  ScrollTrigger.addEventListener('refresh', update)
  releaseLayoutWatch = () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('resize', refreshLayout)
    ScrollTrigger.removeEventListener('refresh', update)
  }
  ScrollTrigger.refresh()
  return instance
}

export function destroyScroll() {
  releaseLayoutWatch()
  ScrollTrigger.getAll().forEach((t) => t.kill())
  ScrollTrigger.clearScrollMemory?.()
  if (loco) {
    loco.destroy()
    loco = null
  }
}
