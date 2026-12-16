import '@fontsource-variable/inter-tight'
import 'locomotive-scroll/dist/locomotive-scroll.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'

import barba from '@barba/core'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { initScroll, destroyScroll, scroll } from './js/scroll.js'
import { introHome, introPage, curtainIn, contentOut, swapLoaderWord } from './js/transitions.js'
import { initMagnetic, initNav, closeNav, initEnvironment, initScrolledFlag, initClock, initVideos } from './js/ui.js'
import { initCursor } from './js/cursor.js'
import { initMarquee, teardownMarquee } from './js/marquee.js'
import { initFilters } from './js/filters.js'
import { initScrollAnimations } from './js/animations.js'
import { initContactForm } from './js/form.js'
import { initLightbox } from './js/lightbox.js'
import { initThemePreview } from './js/theme.js'

gsap.registerPlugin(ScrollTrigger)

initLightbox()
initThemePreview()

// Keep native clicking and gallery gestures; suppress only image menu and drag actions.
const protectedPreview = 'img[src^="/media-preview/"], .profile-picture[style*="/media-preview/"]'
for (const type of ['contextmenu', 'dragstart']) {
  document.addEventListener(type, (event) => {
    if (event.target.closest?.(protectedPreview)) event.preventDefault()
  })
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Wire up everything that lives inside one barba container (one page). */
function setupPage(container, options) {
  initEnvironment(container)
  initScroll(container, options)
  initNav(container)
  initMagnetic(container)
  initCursor(container)
  initFilters(container)
  initMarquee(container)
  initScrolledFlag(container)
  initClock(container)
  initVideos(container)
  initContactForm(container)
  initScrollAnimations(container)
}

function teardownPage() {
  teardownMarquee()
  destroyScroll()
}

barba.init({
  sync: true,
  timeout: 7000,
  preventRunning: true,
  prevent: ({ el }) => el.hasAttribute('data-project') || /^(mailto:|tel:|#)/.test(el.getAttribute('href') || ''),
  requestError: (trigger, action, url) => {
    window.location.href = url // hard navigation (e.g. 404 page)
    return false
  },
  transitions: [
    {
      name: 'default',
      once({ next }) {
        const alreadyScrolling = window.scrollY > 0
        setupPage(next.container, { smooth: !alreadyScrolling })
        if (alreadyScrolling) return
        scroll.stop()
        next.namespace === 'home' ? introHome(next.container) : introPage(next.container)
      },
      async leave({ current }) {
        closeNav(current.container)
        curtainIn()
        await wait(495)
        current.container.remove()
      },
      async enter({ next }) {
        swapLoaderWord(next.html)
        await contentOut(next.container)
      },
      async beforeEnter({ next }) {
        teardownPage()
        window.scrollTo(0, 0)
        setupPage(next.container)
        scroll.stop()
      },
    },
  ],
})

barba.hooks.before(() => document.documentElement.classList.add('is-transitioning'))
barba.hooks.after(() => document.documentElement.classList.remove('is-transitioning'))
