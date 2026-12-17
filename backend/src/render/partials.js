import { projectVideos } from '../video.js'

// Shared HTML pieces. Every function that needs content takes the render context `c`:
//   c = { s: settings, t: texts, theme, images, categories, projects (published only), head }

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const arrowSvg = `<svg width="14" height="14" viewBox="0 0 14 14" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="none" fill-rule="evenodd" style="stroke:var(--color-white)" stroke-width="1.5" transform="translate(7 7) rotate(90) translate(-6 -6)"><polyline points="2.76923077 0 12 0 12 9.23076923"/><line x1="12" y1="0" x2="0" y2="12"/></g></svg>`

export const slotSizes = {
  'home.portrait': '2400 × 1600',
  'footer.avatar': '400 × 400',
  'about.main': '1400 × 1900',
  'about.secondary': '1400 × 1750',
  'contact.avatar': '400 × 400',
}

export function contactLinks({ email, phone, showEmail, showPhone }) {
  const links = []
  const phoneNumber = phone?.replace(/[^\d+]/g, '')
  if (showEmail && email?.trim()) links.push({ href: `mailto:${email}`, label: email })
  if (showPhone && /\d/.test(phoneNumber || '')) links.push({ href: `tel:${phoneNumber}`, label: phone })
  return links
}
export const catClass = (p, c) =>
  p.categoryIds
    .map((id) => c.categories.find((x) => x.id === id))
    .filter(Boolean)
    .map((x) => `cat-${x.slug}`)
    .join(' ')

/** Thumbnail used in lists/tiles/cursor: explicit thumb, else first image of the project. */
export function thumbOf(p) {
  if (p.thumb) return p.thumb
  if (p.type === 'compare') return p.after?.src || p.before?.src || ''
  return p.images.find((i) => i.src)?.src || projectVideos(p).find((video) => video.thumbnail)?.thumbnail || ''
}

/* ---------------------------------------------------------------- images */

/** `.overlay` image; empty src renders a neutral placeholder showing `label`. */
export function img(src, { label = '', size = '', cls = '', bg = '', attrs = '', alt = '', loading = 'lazy' } = {}) {
  if (src) return `<img class="overlay overlay-image ${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="${loading}" ${attrs}/>`
  const style = bg ? ` style="background-color:${esc(bg)}"` : ''
  return `<div class="overlay overlay-image ph ${cls}"${style} ${attrs}><span class="ph-label"><b>${esc(label)}</b><i>${esc(size)}</i></span></div>`
}

export const slotImg = (c, slot, opts = {}) => img(c.images[slot], { label: slot, size: slotSizes[slot], ...opts })

export function avatar(c, slot, cls = '') {
  const src = c.images[slot]
  if (src) return `<div class="profile-picture ${cls}" style="background-image:url('${esc(src)}')"></div>`
  return `<div class="profile-picture ph-avatar ${cls}"></div>`
}

/* ---------------------------------------------------------------- pieces */

export function magneticLink(href, label, { strength = 20, text = 10, external = false, cls = '' } = {}) {
  return `<li class="btn btn-link ${external ? 'btn-link-external' : ''} ${cls}">
  <a href="${esc(href)}" ${external ? 'target="_blank" rel="noopener"' : ''} class="btn-click magnetic" data-strength="${strength}" data-strength-text="${text}">
    <span class="btn-text"><span class="btn-text-inner">${esc(label)}</span></span>
  </a>
</li>`
}

export const socials = (c, strength = 20) =>
  c.s.socials.map((x) => magneticLink(x.url, x.label, { strength, text: strength / 2, external: true })).join('\n')

export function pill(href, label, { count, strength = 25, text = 15, external = false } = {}) {
  return `<div class="btn btn-normal">
  <a href="${esc(href)}" ${external ? 'target="_blank" rel="noopener"' : ''} class="btn-click magnetic" data-strength="${strength}" data-strength-text="${text}">
    <div class="btn-fill"></div>
    <span class="btn-text"><span class="btn-text-inner change">${esc(label)}${count != null ? `<div class="count-nr">${count}</div>` : ''}</span></span>
  </a>
</div>`
}

export function roundBtn(href, label, { attrs = '', strength = 100, text = 50, cls = '' } = {}) {
  return `<div class="btn btn-round ${cls}" ${attrs}>
  <a href="${esc(href)}" class="btn-click magnetic" data-strength="${strength}" data-strength-text="${text}">
    <div class="btn-fill"></div>
    <span class="btn-text"><span class="btn-text-inner">${esc(label)}</span></span>
  </a>
</div>`
}

export const globe = `<div class="digital-ball">
  <div class="overlay"></div>
  <div class="globe"><div class="globe-wrap">
    <div class="circle"></div><div class="circle"></div><div class="circle"></div>
    <div class="circle-hor"></div><div class="circle-hor-middle"></div>
  </div></div>
</div>`

export const roundedDiv = () => `<div class="rounded-div-wrap"><div class="rounded-div"></div></div>`

/* ------------------------------------------------------------------ nav */

export function navBar(active) {
  const l = (href, label, key) =>
    `<li class="btn btn-link ${active === key ? 'active' : ''}"><a href="${href}" class="btn-click magnetic" data-strength="20" data-strength-text="10"><span class="btn-text"><span class="btn-text-inner">${label}</span></span></a></li>`
  // "Code by SepSep" is fixed, static text (never editable from the admin).
  return `<div class="nav-bar">
  <div class="credits-top">
    <div class="code-credit"><span class="credit-sign">©</span><span class="cbd"><span class="code-by">Code by</span><span class="code-name">SepSep</span></span></div>
  </div>
  <ul class="links-wrap">
    ${l('/work', 'Work', 'work')}
    ${l('/about', 'About', 'about')}
    ${l('/contact', 'Contact', 'contact')}
    <li class="btn btn-link btn-menu"><div class="btn-click magnetic" data-strength="20" data-strength-text="10"><div class="btn-text"><span class="btn-text-inner">Menu</span></div></div></li>
  </ul>
</div>`
}

export function fixedNav(c, active) {
  const l = (href, label, key) =>
    `<li class="btn btn-link ${active === key ? 'active' : ''}"><a href="${href}" class="btn-click magnetic" data-strength="24" data-strength-text="12"><span class="btn-text"><span class="btn-text-inner">${label}</span></span></a></li>`
  return `<div class="btn btn-hamburger">
  <div class="btn-click magnetic" data-strength="50" data-strength-text="25">
    <div class="btn-fill"></div>
    <div class="btn-text"><div class="btn-bars"></div><span class="btn-text-inner">Menu</span></div>
  </div>
</div>
<div class="overlay fixed-nav-back"></div>
<div class="fixed-nav theme-dark">
  <div class="fixed-nav-rounded-div">${roundedDiv()}</div>
  <div class="fixed-nav-inner">
    <div class="row nav-row">
      <h5>Navigation</h5>
      <div class="stripe"></div>
      <ul class="links-wrap">
        ${l('/', 'Home', 'home')}
        ${l('/work', 'Work', 'work')}
        ${l('/about', 'About', 'about')}
        ${l('/contact', 'Contact', 'contact')}
      </ul>
    </div>
    <div class="row social-row">
      <div class="stripe"></div>
      <div class="socials">
        <h5>Socials</h5>
        <ul>${socials(c)}</ul>
      </div>
    </div>
  </div>
</div>`
}

export function cursors(c, limit = Infinity) {
  const thumbs = c.projects
    .slice(0, limit)
    .map(
      (p) =>
        `<li class="mouse-pos-list-image-inner ${catClass(p, c)} visible">${img(thumbOf(p), { label: p.title, size: 'thumb', bg: p.color })}</li>`,
    )
    .join('')
  return `<div class="mouse-pos-list-image no-select">
  <div class="mouse-pos-list-image-bounce overlay"><div class="float-image-wrap">${thumbs}</div></div>
</div>
<div class="mouse-pos-list-btn no-select"></div>
<div class="mouse-pos-list-span no-select"><p>View</p></div>`
}

export function loader(words, activeTitle) {
  const hello = words
    .map((w, i) => {
      const cls = i === words.length - 1 ? 'home-active-last' : 'home-active'
      const pos = i === 0 ? ' home-active-first' : ''
      const jap = /[぀-ヿ一-鿿]/.test(w) ? ' jap' : ''
      return `<h2 class="${cls}${pos}${jap}">${esc(w)}<div class="dot"></div></h2>`
    })
    .join('\n')
  return `<div class="no-scroll-overlay"></div>
<div class="loading-container">
  <div class="loading-screen">
    <div class="rounded-div-wrap top"><div class="rounded-div"></div></div>
    <div class="loading-words">
      ${hello}
      <h2 class="active">${esc(activeTitle)}<div class="dot"></div></h2>
    </div>
    <div class="rounded-div-wrap bottom"><div class="rounded-div"></div></div>
  </div>
</div>`
}

/* --------------------------------------------------------------- footers */

function bottomFooter(c) {
  return `<div class="container no-padding">
  <div class="row bottom-footer">
    <div class="flex-col">
      <div class="credits"><h5>Version</h5><p>${esc(c.s.version)}</p></div>
      <div class="time"><h5>Local time</h5><p><span id="timeSpan" data-tz="${esc(c.s.timezone)}">00:00 AM</span></p></div>
    </div>
    <div class="flex-col">
      <div class="socials"><h5>Socials</h5><ul>${socials(c)}</ul><div class="stripe"></div></div>
    </div>
  </div>
</div>`
}

export function footerMain(c) {
  const f = c.t.footer
  const links = contactLinks(c.s)
  return `<div class="footer-rounded-div" data-scroll-section>${roundedDiv()}</div>
<div class="footer-wrap footer-footer-wrap theme-dark" data-scroll-section>
  <footer class="section footer" data-scroll data-scroll-speed="-4" data-scroll-position="bottom">
    <div class="container medium">
      <div class="row"><div class="flex-col">
        <div class="arrow">${arrowSvg}</div>
        <h2><span>${avatar(c, 'footer.avatar')} ${esc(f.ctaA)}</span><span>${esc(f.ctaB)}</span></h2>
      </div></div>
      <div class="row"><div class="flex-col">
        <div class="stripe"></div>
        <div class="btn-fixed">
          ${roundBtn('/contact', f.button, { attrs: 'data-scroll data-scroll-speed="-1" data-scroll-direction="horizontal" data-scroll-position="bottom" data-scroll-offset="-50%, 0"' })}
        </div>
      </div></div>
      ${links.length ? `<div class="row"><div class="flex-col">
        ${links.map(({ href, label }) => pill(href, label)).join('')}
      </div></div>` : ''}
    </div>
    ${bottomFooter(c)}
  </footer>
  <div class="overlay overlay-gradient"></div>
</div>`
}

/** Dark footer used by the contact + 404 pages (no big CTA). */
export const footerSimple = (c) =>
  `<footer class="section footer footer-contact theme-dark" data-scroll-section>${bottomFooter(c)}</footer>`

/* ---------------------------------------------------------------- layout */

/** Project data handed to the lightbox (public fields only). */
function lightboxData(c) {
  const data = c.projects.map((p) => ({
    id: p.id,
    title: p.title,
    location: p.location,
    services: p.services,
    year: p.year,
    color: p.color,
    type: p.type,
    images: p.type === 'group' || p.type === 'single' ? p.images : [],
    videos: p.type === 'group' || p.type === 'single' ? projectVideos(p) : [],
    before: p.before,
    after: p.after,
  }))
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')
}

const themeCss = (th) =>
  `html:root{--color-dark:${th.dark};--color-dark-dark:${th.darkDark};--color-blue:${th.blue};--color-blue-dark:${th.blueDark};--color-gray:${th.gray};--color-lightgray:${th.lightgray};--color-white:${th.white};--color-text:${th.text}}`

export function layout(c, { namespace, title, bodyClass = '', active, loaderWords, loaderTitle, content, cursorLimit }) {
  const fullTitle = title ? `${title} • ${c.s.heroName}` : c.s.siteTitle
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(c.s.description)}"/>
  <meta property="og:title" content="${esc(fullTitle)}"/>
  <meta property="og:description" content="${esc(c.s.description)}"/>
  <meta property="og:type" content="website"/>
  <meta name="twitter:card" content="summary_large_image"/>
  <meta name="google" content="notranslate"/>
  <meta name="theme-color" content="${esc(c.theme.dark)}"/>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
  <style id="theme-vars">${themeCss(c.theme)}</style>
  ${c.head}
</head>
<body data-barba="wrapper">
${loader(loaderWords, loaderTitle)}
<main class="main ${bodyClass}" id="${namespace}" data-barba="container" data-barba-namespace="${namespace}" data-active="${active || ''}">
${cursors(c, cursorLimit)}
${fixedNav(c, active)}
<div class="main-wrap" data-scroll-container>
${content}
</div>
<script type="application/json" id="projects-data">${lightboxData(c)}</script>
</main>
</body>
</html>`
}
