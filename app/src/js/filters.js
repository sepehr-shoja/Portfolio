import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scroll } from './scroll.js'

const STORE = 'portfolio:view'

export function initFilters(root) {
  const toggleRow = root.querySelector('.toggle-row')
  if (!toggleRow) return

  const lists = () => root.querySelectorAll('.work-tiles li, .work-items li')
  const preview = () => root.querySelectorAll('.mouse-pos-list-image li, .mouse-pos-list-image-wrap li, .work-tiles li')

  /* category filter (buttons carry data-filter=<category slug>, '' = all) --- */
  toggleRow.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return
      const slug = btn.dataset.filter

      toggleRow.querySelectorAll('.filter-btn').forEach((b) => {
        b.classList.remove('active')
        b.classList.add('not-active')
      })
      btn.classList.add('active')
      btn.classList.remove('not-active')

      lists().forEach((li) => li.classList.add('tile-fade-out'))
      scroll.stop()

      setTimeout(() => {
        // swap which items are visible while everything is faded out
        preview().forEach((li) => li.classList.toggle('visible', !slug || li.classList.contains(`cat-${slug}`)))
        lists().forEach((li) => {
          li.classList.remove('tile-fade-out')
          li.classList.add('tile-fade-in')
        })
        scroll.to('top', { offset: 0, duration: 700, easing: [0.7, 0, 0.35, 1], disableLerp: true })
      }, 300)

      setTimeout(() => {
        lists().forEach((li) => li.classList.remove('tile-fade-in'))
        scroll.update()
        ScrollTrigger.refresh()
        scroll.start()
      }, 700)
      setTimeout(() => scroll.update(), 1000)
    })
  })

  /* rows / columns ------------------------------------------------------- */
  const gridRow = root.querySelector('.grid-row')
  if (!gridRow) return
  const rowsPart = root.querySelector('.grid-rows-part')
  const colsPart = root.querySelector('.grid-columns-part')
  const rowsBtn = gridRow.querySelector('.rows-btn')
  const colsBtn = gridRow.querySelector('.columns-btn')

  const apply = (view) => {
    const cols = view === 'columns'
    rowsBtn.classList.toggle('active', !cols)
    rowsBtn.classList.toggle('not-active', cols)
    colsBtn.classList.toggle('active', cols)
    colsBtn.classList.toggle('not-active', !cols)
    rowsPart.classList.toggle('visible', !cols)
    colsPart.classList.toggle('visible', cols)
  }

  try {
    // a visitor's own choice wins over the admin default rendered by the server
    const saved = localStorage.getItem(STORE)
    if (saved === 'columns' || saved === 'rows') {
      apply(saved)
      scroll.update()
      ScrollTrigger.refresh()
    }
  } catch {}

  gridRow.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return
      const view = btn.classList.contains('columns-btn') ? 'columns' : 'rows'
      const fades = root.querySelectorAll('.grid-fade')

      fades.forEach((f) => f.classList.add('grid-fade-out'))
      scroll.stop()
      scroll.to('top', { offset: 0, duration: 700, easing: [0.7, 0, 0.35, 1], disableLerp: true })

      setTimeout(() => {
        apply(view)
        try {
          localStorage.setItem(STORE, view)
        } catch {}
        fades.forEach((f) => {
          f.classList.remove('grid-fade-out')
          f.classList.add('grid-fade-in')
        })
      }, 300)
      setTimeout(() => {
        fades.forEach((f) => f.classList.remove('grid-fade-in'))
        scroll.update()
        ScrollTrigger.refresh()
        scroll.start()
      }, 700)
    })
  })
}
