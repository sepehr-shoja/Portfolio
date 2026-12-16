import gsap from 'gsap'
import { scroll } from './scroll.js'

const isDesktop = () => window.innerWidth > 540
const html = () => document.documentElement
const resumeScroll = () => {
  scroll.update()
  scroll.start()
}

/** Intro on the very first visit of the home page: greetings flash by. */
export function introHome(container) {
  const tl = gsap.timeline()
  tl.set('.loading-screen', { top: 0 })
    .set(container.querySelectorAll('.once-in'), { y: isDesktop() ? '50vh' : '10vh' })
    .set('.loading-words', { opacity: 0, y: -50 })
    .set('.loading-words .active', { display: 'none' })
    .set('.loading-words .home-active, .loading-words .home-active-last', { display: 'block', opacity: 0 })
    .set('.loading-words .home-active-first', { opacity: 1 })
    .set('.loading-screen .rounded-div-wrap.bottom', { height: isDesktop() ? '10vh' : '5vh' })
    .set(html(), { cursor: 'wait' })

  tl.to('.loading-words', { duration: 0.8, opacity: 1, y: -50, ease: 'power4.out', delay: 0.5 })

  // each greeting switches on, then off 0.15s later → one word at a time
  tl.to(
    '.loading-words .home-active',
    {
      duration: 0.01,
      opacity: 1,
      stagger: 0.15,
      ease: 'none',
      onStart: () =>
        gsap.to('.loading-words .home-active', { duration: 0.01, opacity: 0, stagger: 0.15, ease: 'none', delay: 0.15 }),
    },
    '-=0.4',
  )
  tl.to('.loading-words .home-active-last', { duration: 0.01, opacity: 1, delay: 0.15 })

  slideAwayAndReveal(tl, container, 1.5, 0.07, 0.2)
  tl.call(resumeScroll)
  return tl
}

/** Intro on first visit of any other page: page title, then reveal. */
export function introPage(container) {
  const tl = gsap.timeline()
  tl.set('.loading-screen', { top: 0 })
    .set(container.querySelectorAll('.once-in'), { y: isDesktop() ? '50vh' : '10vh' })
    .set('.loading-words', { opacity: 1, y: -50 })
    .set('.loading-screen .rounded-div-wrap.bottom', { height: isDesktop() ? '10vh' : '5vh' })
    .set(html(), { cursor: 'wait' })
  slideAwayAndReveal(tl, container, 1, 0.05, 0.5)
  tl.call(resumeScroll)
  return tl
}

function slideAwayAndReveal(tl, container, revealDuration, stagger, delay) {
  tl.to('.loading-screen', { duration: 0.8, top: '-100%', ease: 'power4.inOut', delay })
  tl.to('.loading-screen .rounded-div-wrap.bottom', { duration: 1, height: '0vh', ease: 'power4.inOut' }, '-=0.8')
  tl.to('.loading-words', { duration: 0.3, opacity: 0, ease: 'linear' }, '-=0.8')
  tl.set('.loading-screen', { top: '-100%' })
  tl.set('.loading-screen .rounded-div-wrap.bottom', { height: '0vh' })
  tl.to(
    container.querySelectorAll('.once-in'),
    { duration: revealDuration, y: '0vh', stagger, ease: 'expo.out', clearProps: 'transform' },
    '-=0.8',
  )
  tl.set(html(), { cursor: 'auto' }, '-=1')
}

/** Curtain slides up over the old page (barba leave). */
export function curtainIn() {
  const tl = gsap.timeline()
  tl.call(() => scroll.stop())
    .set('.loading-screen', { top: '100%' })
    .set('.loading-words', { opacity: 0, y: 0 })
    .set('.loading-screen .rounded-div-wrap.bottom', { height: isDesktop() ? '10vh' : '5vh' })
    .set('.loading-screen .rounded-div-wrap.top', { height: 0 })

  tl.to('.loading-screen', { duration: 0.5, top: '0%', ease: 'power4.in' })
  tl.to('.loading-screen .rounded-div-wrap.top', { duration: 0.4, height: '10vh', ease: 'power4.in' }, '-=0.5')
  tl.to('.loading-words', { duration: 0.8, opacity: 1, y: -50, ease: 'power4.out', delay: 0.05 })
  tl.set('.loading-screen .rounded-div-wrap.top', { height: '0vh' })
  tl.to('.loading-screen', { duration: 0.8, top: '-100%', ease: 'power3.inOut' }, '-=0.2')
  tl.to('.loading-words', { duration: 0.6, opacity: 0, ease: 'linear' }, '-=0.8')
  tl.to('.loading-screen .rounded-div-wrap.bottom', { duration: 0.85, height: 0, ease: 'power3.inOut' }, '-=0.6')
  tl.set('.loading-screen', { top: '100%' })
  tl.set('.loading-screen .rounded-div-wrap.bottom', { height: isDesktop() ? '10vh' : '5vh' })
  tl.set('.loading-words', { opacity: 0 })
  return tl
}

/** New page content rises into place once the curtain has opened. */
export function contentOut(container) {
  const items = container.querySelectorAll('.once-in')
  const tl = gsap.timeline()
  tl.set(items, { y: isDesktop() ? '50vh' : '20vh' })
  tl.to(items, { duration: 1, y: '0vh', stagger: 0.05, ease: 'expo.out', delay: 0.8, clearProps: 'transform' })
  tl.call(resumeScroll)
  return tl
}

/** Barba keeps the old curtain text; swap it for the next page's. */
export function swapLoaderWord(nextHtml) {
  const doc = new DOMParser().parseFromString(nextHtml, 'text/html')
  const words = doc.querySelector('.loading-words')
  const target = document.querySelector('.loading-words')
  if (words && target) target.innerHTML = words.innerHTML
}
