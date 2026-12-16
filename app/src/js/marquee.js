import gsap from 'gsap'
import { scroll } from './scroll.js'

/**
 * Hero name that endlessly scrolls to the left and reverses when the
 * visitor scrolls back up. Works for any name length: the item is cloned
 * until the strip is at least two viewports wide.
 */

let tickFn = null
let resizeFn = null
let lastY = 0
let dir = 1
let speed = 1

export function initMarquee(root) {
  teardownMarquee()
  const wrap = root.querySelector('.big-name .name-wrap')
  if (!wrap) return

  const original = wrap.firstElementChild
  const clones = []
  let itemW = 0
  let x = 0

  const build = () => {
    clones.splice(0).forEach((c) => c.remove())
    itemW = original.getBoundingClientRect().width
    if (!itemW) return
    const copies = Math.ceil((window.innerWidth * 2) / itemW) + 1
    for (let i = 0; i < copies; i++) {
      const c = original.cloneNode(true)
      c.setAttribute('aria-hidden', 'true')
      wrap.appendChild(c)
      clones.push(c)
    }
  }
  build()

  const pxPerSecond = () => itemW / 18 // one name every 18s, same as the original

  tickFn = (_, dt) => {
    if (!itemW) return
    speed += (dir - speed) * Math.min(1, dt / 220) // ease the direction flip
    x -= (pxPerSecond() * speed * dt) / 1000
    x = gsap.utils.wrap(-itemW, 0, x)
    gsap.set(wrap, { x })
  }
  gsap.ticker.add(tickFn)

  lastY = scroll.y
  scroll.on(() => {
    const y = scroll.y
    if (Math.abs(y - lastY) > 0.5) dir = y > lastY ? 1 : -1
    lastY = y
  })

  resizeFn = () => build()
  window.addEventListener('resize', resizeFn)
}

export function teardownMarquee() {
  if (tickFn) gsap.ticker.remove(tickFn)
  if (resizeFn) window.removeEventListener('resize', resizeFn)
  tickFn = resizeFn = null
  dir = 1
  speed = 1
}
