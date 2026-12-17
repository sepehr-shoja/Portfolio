import {
  esc,
  arrowSvg,
  img,
  slotImg,
  avatar,
  navBar,
  pill,
  roundBtn,
  globe,
  footerMain,
  footerSimple,
  layout,
  magneticLink,
  socials,
  catClass,
  thumbOf,
  contactLinks,
} from './partials.js'

const hangerSvg = `<svg width="300" height="121" viewBox="0 0 300 121" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path style="fill:var(--color-dark)" fill-rule="evenodd" d="M240 0a60.5 60.5 0 0 1 0 121H0V0h240Zm0 19.2a41.3 41.3 0 1 0 0 82.6 41.3 41.3 0 0 0 0-82.6Z"/></svg>`

const contactFields = [
  { name: 'name', label: 'What’s your name?', placeholder: 'John Doe *', type: 'text', required: true },
  { name: 'email', label: 'What’s your email?', placeholder: 'john@doe.com *', type: 'email', required: true },
  { name: 'company', label: 'What’s the name of your organization?', placeholder: 'John & Doe ®', type: 'text' },
  { name: 'service', label: 'What services are you looking for?', placeholder: 'Web Design, Web Development ...', type: 'text' },
  { name: 'message', label: 'Your message', placeholder: 'Hello, can you help me with ... *', type: 'textarea', required: true },
]

/** Clickable project link: opens the lightbox (barba ignores it, see data-barba-prevent). */
const projectLink = (p, cls, inner, label = '') =>
  `<a href="/work#${esc(p.slug)}" class="${cls}" data-project="${esc(p.id)}" data-barba-prevent${label ? ` aria-label="${esc(label)}"` : ''}>${inner}</a>`

const rowItem = (c, p, cols) => `<li class="${catClass(p, c)} visible">
  <div class="stripe animate"></div>
  ${projectLink(
    p,
    'row',
    `<div class="flex-col"><h4><span>${esc(p.title)}</span></h4></div>${cols
      .map((k) => `<div class="flex-col animate"><p>${esc(p[k])}</p></div>`)
      .join('')}`,
  )}
</li>`

const tileItem = (c, p, showText = true) => `<li class="${catClass(p, c)} visible">
  <div class="single-tile-wrap">
    ${projectLink(
      p,
      'row',
      `<div class="flex-col"><div class="tile-image">${img(thumbOf(p), { label: p.title, size: 'thumb', bg: p.color })}</div></div>${showText ? `
      <div class="flex-col"><h4><span>${esc(p.title)}</span></h4><div class="stripe"></div></div>
      <div class="flex-col"><p>${esc(p.services)}</p></div>
      <div class="flex-col"><p>${esc(p.year)}</p></div>` : ''}`,
      showText ? '' : p.title,
    )}
  </div>
</li>`

const words = (c) => (c.t.greetings.length ? c.t.greetings : ['Hello'])

/* ------------------------------------------------------------------ HOME */

export function home(c) {
  const P = c.projects
  const top = P.slice(0, 4)
  const h = c.t.home
  const [first, ...rest] = c.s.heroName.split(' ')
  // optional "Located in …" badge (admin: Site settings)
  const located =
    c.s.showLocated && c.s.location
      ? `<div class="overlay get-height once-in once-in-secondary">
    <div class="hanger">
      <p><span>Located </span><span>in the </span><span>${esc(c.s.location.replace(/^The /, ''))}</span></p>
      ${hangerSvg}
      ${globe}
    </div>
  </div>`
      : ''

  const content = `<header class="section home-header theme-dark" data-scroll-section>
  <div class="overlay personal-image no-select" data-scroll data-scroll-speed="-3" data-scroll-position="top">
    ${slotImg(c, 'home.portrait', { bg: 'var(--color-gray)', cls: 'once-in', loading: 'eager', attrs: 'fetchpriority="high"' })}
  </div>
  ${located}
  ${navBar('home')}
  <div class="container once-in once-in-secondary">
    <div class="row"><div class="flex-col">
      <div class="header-above-h4" data-scroll data-scroll-speed="1"><div class="arrow big">${arrowSvg}</div></div>
      <h4><span>${esc(h.roleLead)}</span> ${esc(h.roleRest)}</h4>
    </div></div>
  </div>
  <div class="big-name">
    <div class="name-h1" data-scroll data-scroll-direction="horizontal" data-scroll-speed="4" data-scroll-position="top">
      <div class="name-wrap"><h1 class="no-select once-in once-in-secondary">${esc(first)} ${esc(rest.join(' '))}<span class="spacer">-</span></h1></div>
    </div>
  </div>
</header>
<section class="section home-intro" data-scroll-section>
  <div class="container medium">
    <div class="row">
      <div class="flex-col"><h4 class="span-lines animate">${esc(h.intro)}</h4></div>
      <div class="flex-col">
        <div class="text-wrap fade-in animate"><p>${esc(h.introSmall)}</p></div>
        ${roundBtn('/about', h.aboutBtn, { attrs: 'data-scroll data-scroll-speed="2"' })}
      </div>
    </div>
  </div>
</section>
<section class="section work-grid large-work-grid" data-scroll-section>
  <div class="container">
    <div class="grid-sub-title"><div class="flex-col"><h5>${esc(h.recentWork)}</h5></div></div>
    <ul class="work-items mouse-pos-list-image-wrap">
      ${top.map((p) => rowItem(c, p, ['services'])).join('\n')}
      <div class="stripe last animate"></div>
    </ul>
  </div>
</section>
<section class="section work-tiles work-tiles-home" data-scroll-section>
  <div class="container"><ul>${top.map((p) => tileItem(c, p)).join('\n')}</ul></div>
</section>
<section class="section center-grid-btn center-grid-btn-home" data-scroll-section style="padding-bottom: calc(var(--section-padding) - 2.5vw);">
  <div class="container"><div class="grid-after-btn">${pill('/work', h.moreWork, { count: P.length })}</div></div>
</section>
${footerMain(c)}`

  return layout(c, { namespace: 'home', title: '', active: 'home', loaderWords: words(c), loaderTitle: 'Home', cursorLimit: 4, content })
}

/* ------------------------------------------------------------------ WORK */

export function work(c) {
  const P = c.projects
  const w = c.t.work
  const grid = c.s.defaultView !== 'list' // default layout: tiles (grid) or rows (list)
  const showGridText = c.s.workGridShowText === true
  const count = (cat) => P.filter((p) => p.categoryIds.includes(cat.id)).length

  const filterBtn = (slug, label, n, active) => `<div class="btn btn-normal filter-btn ${active ? 'active' : ''}" data-filter="${esc(slug)}">
  <div class="btn-click magnetic" data-strength="25" data-strength-text="15">
    <div class="btn-fill"></div>
    <span class="btn-text"><span class="btn-text-inner change">${esc(label)}${n != null ? `<div class="count-nr">${n}</div>` : ''}</span></span>
  </div>
</div>`

  const iconRows = `<svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><g fill="currentColor"><rect y="0" width="18" height="2"/><rect y="6" width="18" height="2"/><rect y="12" width="18" height="2"/></g></svg>`
  const iconCols = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><g fill="currentColor"><rect width="6" height="6"/><rect x="8" width="6" height="6"/><rect y="8" width="6" height="6"/><rect x="8" y="8" width="6" height="6"/></g></svg>`
  const iconBtn = (cls, svg, active) => `<div class="btn btn-normal btn-icon ${cls} ${active ? 'active' : ''}">
  <div class="btn-click magnetic" data-strength="25" data-strength-text="15">
    <div class="btn-fill"></div>
    <span class="btn-text"><span class="btn-text-inner change">${svg}</span></span>
  </div>
</div>`

  const content = `<header class="section default-header work-header" data-scroll-section>
  ${navBar('work')}
  <div class="container medium">
    <div class="row"><div class="flex-col once-in"><h1><span>${esc(w.h1a)}</span><span>${esc(w.h1b)}</span></h1></div></div>
  </div>
</header>
<section class="section work-filters" data-scroll-section>
  <div class="container once-in">
    <div class="filter-row">
      <div class="toggle-row">
        ${filterBtn('', w.allLabel, null, true)}
        ${c.categories.map((cat) => filterBtn(cat.slug, cat.name, count(cat), false)).join('\n')}
      </div>
      <div class="grid-row">${iconBtn('rows-btn', iconRows, !grid)}${iconBtn('columns-btn', iconCols, grid)}</div>
    </div>
  </div>
</section>
<section class="section-wrap section-wrap-work" data-scroll-section${c.s.workAutoAdvance === true ? ' data-auto-advance' : ''}>
  <section class="section work-grid small-work-grid grid-fade grid-rows-part${grid ? '' : ' visible'}">
    <div class="container once-in">
      <div class="grid-sub-title">
        <div class="flex-col"><h5>Client</h5></div>
        <div class="flex-col"><h5>Location</h5></div>
        <div class="flex-col"><h5>Services</h5></div>
        <div class="flex-col"><h5>Year</h5></div>
      </div>
      <ul class="work-items mouse-pos-list-image-wrap all-active">
        ${P.map((p) => rowItem(c, p, ['location', 'services', 'year'])).join('\n')}
        <div class="stripe last animate"></div>
      </ul>
    </div>
  </section>
  <section class="section work-tiles grid-fade grid-columns-part${grid ? ' visible' : ''}${showGridText ? '' : ' image-only'}">
    <div class="container once-in"><ul>${P.map((p) => tileItem(c, p, showGridText)).join('\n')}</ul></div>
  </section>
</section>
${footerMain(c)}`

  return layout(c, { namespace: 'work', title: 'Work', active: 'work', loaderWords: [], loaderTitle: 'Work', content })
}

/* ----------------------------------------------------------------- ABOUT */

export function about(c) {
  const a = c.t.about
  const dots = `<span class="animate-dot">.</span><span class="animate-dot">.</span><span class="animate-dot">.</span>`
  const sparkIcon = `<span><svg viewBox="0 0 20 20" width="1em" aria-hidden="true"><path d="M10 0l2.4 7.6L20 10l-7.6 2.4L10 20l-2.4-7.6L0 10l7.6-2.4L10 0Z"/></svg></span>`
  const services = a.services
    .map(
      (s, i) => `<div class="flex-col">
  <h5>0${i + 1}</h5>
  <div class="stripe"></div>
  <h4>${i === a.services.length - 1 && a.services.length > 1 ? sparkIcon : ''}${esc(s.title)}</h4>
  <p>${esc(s.text)}</p>
</div>`,
    )
    .join('\n')

  const badge = `<div class="awwwards-badge">
  <svg viewBox="0 0 100 100" aria-hidden="true"><g><path d="M50 0l6.3 14.4 15.6-3.3-1.6 15.9 15.1 5.3-10 12.3 10 12.3-15.1 5.3 1.6 15.9-15.6-3.3L50 100l-6.3-14.4-15.6 3.3 1.6-15.9-15.1-5.3 10-12.3-10-12.3 15.1-5.3-1.6-15.9 15.6 3.3L50 0Z"/></g></svg>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.8-6.3 3.8 1.7-7L2 9.2l7.1-.6L12 2Z"/></svg>
</div>`

  const content = `<header class="section default-header about-header" data-scroll-section>
  ${navBar('about')}
  <div class="container medium once-in">
    <div class="row"><div class="flex-col"><h1><span>${esc(a.h1a)}</span><span>${esc(a.h1b)}</span></h1></div></div>
  </div>
</header>
<section class="section no-padding line-globe" data-scroll-section>
  <div class="container medium once-in"><div class="row"><div class="flex-col"><div class="stripe"></div>${globe}</div></div></div>
</section>
<section class="section about-image" data-scroll-section>
  <div class="bottom-lightgray"></div>
  <div class="container once-in"><div class="row">
    <div class="flex-col">
      <div class="arrow">${arrowSvg}</div>
      <p data-scroll data-scroll-speed="-1" data-scroll-position="top" data-scroll-offset="0%, -50%">${esc(a.text)}</p>
      <p data-scroll data-scroll-speed="-1" data-scroll-position="top" data-scroll-offset="0%, -50%"><span style="opacity:.5;display:block;padding-top:.5em;">${esc(a.explore)}${dots}</span></p>
    </div>
    <div class="flex-col">
      <div class="single-about-image">
        ${slotImg(c, 'about.main', { attrs: 'data-scroll data-scroll-speed="-2" data-scroll-position="top"' })}
        <div class="overlay"></div>
      </div>
    </div>
  </div></div>
</section>
<section class="section about-services" data-scroll-section>
  <div class="container">
    <div class="row"><div class="flex-col"><h2>${esc(a.servicesTitle)}${dots}</h2></div></div>
    <div class="row">${services}</div>
  </div>
</section>
<section class="section about-awwwards" data-scroll-section>
  <div class="container medium"><div class="row">
    <div class="flex-col">
      <div class="single-image">${slotImg(c, 'about.secondary', { attrs: 'data-scroll data-scroll-speed="-1"' })}<div class="overlay"></div></div>
    </div>
    <div class="flex-col">
      ${badge}
      <h2>${esc(a.badgeA)}<br>${esc(a.badgeB)}</h2>
      <p>${esc(a.badgeText)}</p>
    </div>
  </div></div>
</section>
${footerMain(c)}`

  return layout(c, { namespace: 'about', title: 'About', active: 'about', loaderWords: [], loaderTitle: 'About', content })
}

/* --------------------------------------------------------------- CONTACT */

export function contact(c) {
  const ct = c.t.contact
  const links = contactLinks(c.s)
  const fields = contactFields
    .map((f, i) => {
      const input =
        f.type === 'textarea'
          ? `<textarea class="field" id="form-${f.name}" name="${f.name}" rows="8" ${f.required ? 'required' : ''} placeholder="${esc(f.placeholder)}"></textarea>`
          : `<input class="field" type="${f.type}" id="form-${f.name}" name="${f.name}" ${f.required ? 'required' : ''} placeholder="${esc(f.placeholder)}"/>`
      return `<div class="form-col" data-field="${f.name}">
  <h5>0${i + 1}</h5>
  <label class="label" for="form-${f.name}">${esc(f.label)}</label>
  ${input}
</div>`
    })
    .join('\n')

  const content = `<header class="section default-header contact-header theme-dark" data-scroll-section>
  ${navBar('contact')}
  <div class="container medium">
    <div class="row once-in">
      <div class="flex-col"><h1><span>${avatar(c, 'contact.avatar')} ${esc(ct.h1a)}</span><span>${esc(ct.h1b)}</span></h1></div>
      <div class="flex-col"><div class="arrow">${arrowSvg}</div></div>
    </div>
    <div class="row once-in">
      <div class="flex-col">
        <form class="form" id="contact-form" novalidate data-endpoint="/api/contact">
          <div class="website-field"><label class="label" for="form-tel">Phone Number</label><input class="field" type="text" id="form-tel" name="tel" tabindex="-1" autocomplete="off"/></div>
          ${fields}
          <div class="form-status" aria-live="polite"></div>
          <div class="btn-contact-send">
            <div class="btn btn-round" data-scroll data-scroll-speed="2" data-scroll-offset="-50%, 0%">
              <div class="btn-click magnetic" data-strength="100" data-strength-text="50">
                <div class="btn-fill"></div>
                <span class="btn-text"><span class="btn-text-inner">${esc(ct.sendLabel)}</span></span>
                <button type="submit" class="form-btn" aria-label="Send"></button>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div class="flex-col">
        ${links.length ? `<h5>Contact Details</h5>
        <ul class="links-wrap">
          ${links.map(({ href, label }) => magneticLink(href, label, { external: true })).join('')}
        </ul>` : ''}
        <h5>Socials</h5>
        <ul class="links-wrap">${socials(c)}</ul>
      </div>
    </div>
  </div>
</header>
${footerSimple(c)}`

  return layout(c, { namespace: 'contact', title: 'Contact', active: 'contact', loaderWords: [], loaderTitle: 'Contact', content })
}

/* ------------------------------------------------------------------- 404 */

export function notFound(c) {
  const n = c.t.notFound
  const content = `<header class="section default-header error-header theme-dark full-height" data-scroll-section>
  ${navBar('')}
  <div class="container medium">
    <div class="row once-in"><div class="flex-col"><h1><span>${esc(n.h1a)}</span><span>${esc(n.h1b)}</span></h1></div></div>
    <div class="row once-in"><div class="flex-col"><p class="error-text">${esc(n.text)}</p><div class="stripe"></div>
      <div class="btn-row">${roundBtn('/', n.button, { attrs: 'data-scroll data-scroll-speed="2"' })}</div>
    </div></div>
  </div>
</header>
${footerSimple(c)}`
  return layout(c, { namespace: 'error', title: 'Not found', active: '', loaderWords: [], loaderTitle: 'Error', content })
}
