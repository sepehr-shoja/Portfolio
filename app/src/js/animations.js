import gsap from 'gsap'
import { cssVar } from './theme.js'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Wrap each word of `.span-lines` in a masked line so it can slide up. */
export function splitSpanLines(root) {
  root.querySelectorAll('.span-lines').forEach((el) => {
    if (el.dataset.split) return
    el.dataset.split = '1'
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment()
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return
        if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(' '))
        const line = document.createElement('span')
        line.className = 'span-line'
        const inner = document.createElement('span')
        inner.className = 'span-line-inner'
        inner.textContent = part
        line.appendChild(inner)
        frag.appendChild(line)
      })
      node.replaceWith(frag)
    })
  })
}

export function initScrollAnimations(root) {
  const q = (s) => root.querySelector(s)
  const qa = (s) => root.querySelectorAll(s)

  splitSpanLines(root)

  /* hamburger loses its outline over the dark footer */
  qa('.footer-wrap').forEach((trigger) => {
    const btn = q('.btn-hamburger .btn-click')
    if (!btn) return
    gsap
      .timeline({ scrollTrigger: { trigger, start: '50% 100%', end: '100% 120%', scrub: 0 } })
      .from(btn, { boxShadow: 'inset 0px 0px 0px 0px rgba(255,255,255,0)', ease: 'none' })
  })

  /* intro headline: words slide up from their masks */
  qa('.span-lines.animate').forEach((trigger) => {
    const words = trigger.querySelectorAll('.span-line-inner')
    gsap
      .timeline({ scrollTrigger: { trigger, toggleActions: 'play none none reset', start: '0% 100%', end: '100% 0%' } })
      .from(words, { y: '100%', stagger: 0.01, ease: 'power3.out', duration: 1 })
  })

  /* paragraph fade-in */
  qa('.fade-in.animate').forEach((trigger) => {
    gsap
      .timeline({ scrollTrigger: { trigger, toggleActions: 'play none none reset', start: '0% 110%', end: '100% 0%' } })
      .from(trigger, { y: '2em', opacity: 0, ease: 'expo.out', duration: 1.75 })
  })

  /* awwwards badge spins with scroll */
  qa('.awwwards-badge').forEach((trigger) => {
    const spinner = trigger.querySelector('svg:nth-child(1)')
    gsap
      .timeline({ scrollTrigger: { trigger, start: '0% 100%', end: '100% 0%', scrub: 0 } })
      .to(spinner, { rotate: -90, ease: 'none' })
  })

  // the globe always turns a quarter while the first screen scrolls away
  const globe = q('.digital-ball .globe')
  if (globe) {
    gsap.to(globe, {
      rotate: 90,
      ease: 'none',
      scrollTrigger: { start: 0, end: () => window.innerHeight, scrub: 0 },
    })
  }

  ScrollTrigger.matchMedia({
    '(min-width: 721px)': () => {
      const header = q('.home-header')
      const headerArrow = q('.home-header .arrow')
      if (header && headerArrow) {
        gsap.to(headerArrow, {
          rotate: 90,
          ease: 'none',
          scrollTrigger: { trigger: header, start: '100% 100%', end: '100% 0%', scrub: 0 },
        })
      }

      const footerWrap = q('.footer-footer-wrap')
      if (footerWrap) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: footerWrap, start: '0% 100%', end: '100% 100%', scrub: 0 } })
        tl.to(qa('.footer-rounded-div .rounded-div-wrap'), { height: 0, ease: 'none' }, 0)
        const arrow = q('footer .arrow')
        arrow && tl.from(arrow, { rotate: 15, ease: 'none' }, 0)
      }

      const aboutImg = q('.about-image .single-about-image')
      const aboutArrow = q('.about-image .arrow')
      if (aboutImg && aboutArrow) {
        gsap.to(aboutArrow, {
          rotate: 60,
          ease: 'none',
          scrollTrigger: { trigger: aboutImg, start: '15% 100%', end: '100% 0%', scrub: 0 },
        })
      }

      const services = q('.about-services')
      if (services) {
        const targets = qa('.about-header, .line-globe, .about-image, .about-services')
        gsap.set(targets, { backgroundColor: cssVar('--color-white') })
        gsap.to(targets, {
          backgroundColor: cssVar('--color-lightgray'),
          ease: 'none',
          scrollTrigger: { trigger: services, start: '-25% 100%', end: '100% 100%', scrub: 0 },
        })
      }
    },

    '(max-width: 720px)': () => {
      const footerWrap = q('.footer-wrap')
      if (footerWrap) {
        gsap.to(qa('.footer-rounded-div .rounded-div-wrap'), {
          height: 0,
          ease: 'none',
          scrollTrigger: { trigger: footerWrap, start: '0% 100%', end: '100% 100%', scrub: 0 },
        })
      }
    },
  })
}
