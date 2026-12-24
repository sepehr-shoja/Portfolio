import { h, api, run, toast, field, textInput, toggle, colorField, clear, isHex, reorder, busy, dropdown, flip, keyOf, draftForm } from './lib.js'
import { S, refresh } from './store.js'
import { imageField } from './media.js'
import { header } from './views-content.js'

/* ----------------------------------------------------------- appearance */

const ROLES = [
  ['dark', 'Dark', 'Menu panel, footer, contact & 404 pages, buttons, borders on light areas'],
  ['darkDark', 'Dark - deep', 'Loader curtain and the base layer behind the footer'],
  ['blue', 'Accent', 'Round buttons, cursor disc, selection, links'],
  ['blueDark', 'Accent - hover', 'Hover/pressed state of accent buttons on dark areas'],
  ['gray', 'Neutral', 'Hero background, avatar placeholders, badge icons'],
  ['lightgray', 'Light surface', 'About page sections and image backgrounds'],
  ['white', 'Light', 'Page background and text on dark sections'],
  ['text', 'Body text', 'Text on light sections'],
]

const PRESETS = {
  Default: { dark: '#1C1D20', darkDark: '#141517', blue: '#455CE9', blueDark: '#334BD3', gray: '#999D9E', lightgray: '#E9EAEB', white: '#FFFFFF', text: '#1C1D20' },
  Midnight: { dark: '#0F172A', darkDark: '#0A1020', blue: '#38BDF8', blueDark: '#0EA5E9', gray: '#94A3B8', lightgray: '#E2E8F0', white: '#FFFFFF', text: '#0F172A' },
  Forest: { dark: '#14231C', darkDark: '#0D1812', blue: '#2F9E6B', blueDark: '#238055', gray: '#9CA89F', lightgray: '#E6EBE5', white: '#FFFFFF', text: '#14231C' },
  Sunset: { dark: '#2A1B1B', darkDark: '#1E1212', blue: '#F2583E', blueDark: '#D6432B', gray: '#A89B97', lightgray: '#F3E9E4', white: '#FFFFFF', text: '#2A1B1B' },
  Rose: { dark: '#2B1B26', darkDark: '#1F121B', blue: '#D6417B', blueDark: '#B52F63', gray: '#A99AA3', lightgray: '#F4E8EE', white: '#FFFFFF', text: '#2B1B26' },
  'Warm paper': { dark: '#26221D', darkDark: '#1B1814', blue: '#B8742F', blueDark: '#975D22', gray: '#A39C90', lightgray: '#EFE9DD', white: '#FBF8F2', text: '#26221D' },
}

export function appearance(view) {
  const draft = { ...S.data.theme }
  const pickers = {}
  let frame
  const send = () => frame?.contentWindow?.postMessage({ type: 'theme-preview', theme: draft }, location.origin)

  const list = h('div', { class: 'roles' })
  ROLES.forEach(([key, name, hint]) => {
    const cf = colorField(draft[key], (v) => ((draft[key] = v), send()))
    pickers[key] = cf
    list.append(h('div', { class: 'role' }, cf.pick, h('div', null, h('b', null, name), h('small', null, hint)), h('div', { class: 'hexcol' }, cf.code)))
  })
  // the colorField wrapper itself isn't mounted: pick/code are re-parented above
  const applyAll = (t) => {
    Object.assign(draft, t)
    for (const k of Object.keys(pickers)) pickers[k].set(draft[k])
    send()
  }

  const presets = h('div', { class: 'presets' })
  for (const [name, t] of Object.entries(PRESETS))
    presets.append(h('button', { class: 'preset', type: 'button', onclick: () => applyAll(t) }, h('div', { class: 'sw' }, [t.dark, t.blue, t.lightgray, t.gray, t.white].map((c) => h('i', { style: { background: c } }))), h('span', { class: 'small' }, name)))

  frame = h('iframe', { src: '/', title: 'Site preview' })
  frame.addEventListener('load', send)
  const page = dropdown({ label: 'Preview page', value: '/', options: [{ value: '/', label: 'Home' }, { value: '/work', label: 'Work' }, { value: '/about', label: 'About' }, { value: '/contact', label: 'Contact' }], onChange: (v) => (frame.src = v) })
  const frameWrap = h('div', { class: 'frame' }, frame)
  const device = (w) => (frameWrap.style.width = w)

  const save = h('button', { class: 'btn primary' }, 'Save palette')
  save.addEventListener('click', async () => {
    const bad = Object.entries(draft).find(([, v]) => !isHex(v))
    if (bad) return toast(`Invalid color for “${bad[0]}”`, 'err')
    busy(save, true)
    await run(async () => { await api('PUT', '/theme', draft); await refresh() }, 'Palette saved - live on the site')
    busy(save, false)
  })

  view.append(
    header('Appearance', 'Pick any color with the palette or type a hex code. Changes preview live on the right.', h('button', { class: 'btn', onclick: () => applyAll(PRESETS.Default) }, 'Reset to default'), save),
    h('div', { class: 'split' },
      h('div', null,
        h('div', { class: 'card' }, h('h2', null, 'Presets'), h('div', { class: 'sub' }, 'Start from a ready-made palette, then fine-tune below.'), presets),
        h('div', { class: 'card' }, h('h2', null, 'Colors'), h('div', { class: 'sub' }, 'Click a swatch to open the color palette, or enter a code like #455CE9.'), list),
      ),
      h('div', { class: 'preview' },
        h('div', { class: 'row', style: { marginBottom: '10px' } }, h('div', { style: { width: '160px' } }, page), h('div', { class: 'grow' }), h('button', { class: 'btn sm', onclick: () => device('100%') }, 'Desktop'), h('button', { class: 'btn sm', onclick: () => device('390px') }, 'Mobile')),
        frameWrap,
        h('p', { class: 'muted small', style: { marginTop: '8px' } }, 'The preview shows the saved site with your unsaved colors applied. The intro animation may play first.'),
      ),
    ),
  )
}

/* -------------------------------------------------------------- content */

const GROUPS = [
  ['home', 'Home'],
  ['work', 'Work'],
  ['about', 'About'],
  ['contact', 'Contact'],
  ['footer', 'Footer CTA'],
  ['notFound', '404'],
  ['greetings', 'Loader words'],
  ['images', 'Site images'],
]
const LABELS = {
  roleLead: 'Role - highlighted word', roleRest: 'Role - rest', intro: 'Intro headline', introSmall: 'Intro paragraph', recentWork: 'Recent work title',
  aboutBtn: '“About me” button', moreWork: '“More work” button', h1a: 'Heading - first part', h1b: 'Heading - second part', allLabel: '“All” filter label',
  text: 'Text', explore: 'Sub line (with animated dots)', servicesTitle: 'Services title', badgeA: 'Badge - line 1', badgeB: 'Badge - line 2', badgeText: 'Badge paragraph',
  sendLabel: 'Send button label', ctaA: 'Headline - first part', ctaB: 'Headline - second part', button: 'Button label',
}
const IMAGE_SLOTS = [
  ['home.portrait', 'Home - hero portrait', '2400 × 1600', '16 / 10'],
  ['footer.avatar', 'Footer - round avatar', '400 × 400', '1 / 1'],
  ['about.main', 'About - main photo', '1400 × 1900', '3 / 4'],
  ['about.secondary', 'About - second photo', '1400 × 1750', '4 / 5'],
  ['contact.avatar', 'Contact - round avatar', '400 × 400', '1 / 1'],
]
const human = (k) => LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())

export function content(view, tab = 'home') {
  if (!GROUPS.some(([k]) => k === tab)) tab = 'home'
  const resource = tab === 'images' ? 'images' : 'texts'
  let saved = S.data[resource]
  let draft
  const head = header('Content', 'Edit every text and image on the public pages.')
  const body = h('div')

  const update = (obj, key, value) => {
    obj[key] = value
    sync()
  }
  const tree = (obj, key) => {
    const v = obj[key]
    if (typeof v !== 'string') return null
    const long = v.length > 70 || /text|intro/i.test(key)
    return field(human(key), textInput(v, (x) => update(obj, key, x), { multiline: long, rows: long ? 3 : 1, max: 2000 }))
  }
  const stringList = (arr, label) => {
    const box = h('div', { class: 'stack' })
    let n = 0
    const ids = arr.map(() => `g${++n}`)
    const paintList = () => {
      clear(box)
      arr.forEach((w, i) =>
        box.append(
          h('div', { class: 'row', 'data-key': ids[i] },
            h('div', { class: 'grow' }, textInput(w, (x) => update(arr, i, x), { max: 60 })),
            h('button', { type: 'button', class: 'btn sm icon', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: () => move(i, i - 1) }, '↑'),
            h('button', { type: 'button', class: 'btn sm icon', title: 'Move down', 'aria-label': 'Move down', disabled: i === arr.length - 1, onclick: () => move(i, i + 1) }, '↓'),
            h('button', { type: 'button', class: 'btn sm icon danger', title: 'Remove', 'aria-label': 'Remove', disabled: arr.length <= 1, onclick: () => {
              arr.splice(i, 1)
              ids.splice(i, 1)
              paintList()
              sync()
            } }, '✕'),
          ),
        ),
      )
      box.append(h('div', null, h('button', { type: 'button', class: 'btn sm', onclick: () => {
        arr.push('')
        ids.push(`g${++n}`)
        paintList()
        sync()
        box.children[arr.length - 1].querySelector('input').focus()
      } }, '+ Add')))
    }
    const move = (from, to) =>
      flip(box, () => {
        const a = reorder(arr, from, to)
        const k = reorder(ids, from, to)
        arr.splice(0, arr.length, ...a)
        ids.splice(0, ids.length, ...k)
        paintList()
        sync()
      })
    paintList()
    return h('div', { class: 'stack' }, h('b', null, label), box)
  }

  const paint = () => {
    clear(body)
    if (tab === 'greetings') {
      body.append(h('div', { class: 'card' }, h('h2', null, 'Loader greetings'), h('div', { class: 'sub' }, 'Words that flash on the home page intro, in order. The last one is followed by “Home”.'), stringList(draft.greetings, 'Words')))
    } else if (tab === 'images') {
      body.append(h('div', { class: 'card' }, h('h2', null, 'Site images'), h('div', { class: 'sub' }, 'Photos used across the pages. Empty slots show a placeholder.'),
        h('div', { class: 'grid g3' }, IMAGE_SLOTS.map(([slot, name, size, ar]) => h('div', { class: 'stack' }, h('div', null, h('b', null, name), h('div', { class: 'muted small' }, size)), imageField({ value: draft[slot], aspect: ar, label: 'image', onChange: (v) => update(draft, slot, v) }))))))
    } else {
      const g = draft[tab]
      const fields = Object.keys(g).map((k) => tree(g, k))
      body.append(h('div', { class: 'card' }, h('h2', null, GROUPS.find(([k]) => k === tab)[1]), h('div', { class: 'sub' }, 'Edit the copy shown on this page.'), h('div', { class: 'stack' }, fields)))
      if (tab === 'about') {
        const reps = h('div', { class: 'grid g3' }, g.services.map((s, i) => h('div', { class: 'stack', style: { padding: '12px', border: '1px solid var(--line)', borderRadius: '10px' } },
          h('b', null, `Service 0${i + 1}`),
          field('Title', textInput(s.title, (x) => update(s, 'title', x), { max: 80 })),
          field('Text', textInput(s.text, (x) => update(s, 'text', x), { multiline: true, rows: 4, max: 600 })),
          g.services.length > 1 ? h('button', { type: 'button', class: 'btn sm danger', onclick: () => {
            g.services.splice(i, 1)
            paint()
            sync()
          } }, 'Remove') : null,
        )))
        const add = g.services.length < 6 ? h('div', { style: { marginTop: '12px' } }, h('button', { type: 'button', class: 'btn sm', onclick: () => {
          g.services.push({ title: 'New service', text: '' })
          paint()
          sync()
        } }, '+ Add service')) : null
        body.append(h('div', { class: 'card' }, h('h2', null, 'Services'), h('div', { class: 'sub' }, 'Up to 6 service blocks.'), reps, add))
      }
    }
  }
  const reset = () => {
    draft = structuredClone(saved)
    paint()
  }
  const { form, sync } = draftForm(body, {
    heading: head.querySelector('h1'),
    label: 'Save changes',
    hasChanges: () => JSON.stringify(draft) !== JSON.stringify(saved),
    saveDraft: async () => {
      saved = await api('PUT', `/${resource}`, draft)
      if (S.data) S.data[resource] = saved
      reset()
    },
    resetDraft: reset,
    successMessage: 'Content saved',
  })
  reset()
  view.append(
    head,
    h('div', { class: 'tabs', role: 'tablist' }, GROUPS.map(([k, name]) => h('a', { class: `tab${k === tab ? ' on' : ''}`, href: `#/content/${k}`, style: { textDecoration: 'none' } }, name))),
    form,
  )
}

/* ------------------------------------------------------------- settings */

const dropField = (label, el, hint) => h('div', { class: 'field' }, label, el, hint ? h('span', { class: 'hint' }, hint) : null)

export function settings(view) {
  let saved = structuredClone(S.data.settings)
  let draft
  const head = header('Site settings', 'Identity, display options and contact details.')
  const fields = h('div')

  const update = (key, value) => {
    draft[key] = value
    sync()
  }
  const simple = (key, label, opts = {}, hint) => field(label, textInput(draft[key], (v) => update(key, v), opts), hint)

  const paint = () => {
    const socials = h('div', { class: 'stack' })
    const paintSocials = () => {
      clear(socials)
      const move = (from, to) => flip(socials, () => {
        update('socials', reorder(draft.socials, from, to))
        paintSocials()
      })
      draft.socials.forEach((link, i) => {
        const label = textInput(link.label, (v) => { link.label = v; sync() }, { placeholder: 'Label', max: 40 })
        const url = textInput(link.url, (v) => { link.url = v; sync() }, { placeholder: 'https://…' })
        label.setAttribute('aria-label', `Link ${i + 1} label`)
        url.setAttribute('aria-label', `Link ${i + 1} URL`)
        socials.append(h('div', { class: 'row wrap', 'data-key': keyOf(link) },
          h('div', { class: 'grow', style: { minWidth: '100px', maxWidth: '170px' } }, label),
          h('div', { class: 'grow', style: { minWidth: '120px' } }, url),
          h('button', { type: 'button', class: 'btn sm icon', disabled: i === 0, 'aria-label': 'Move up', onclick: () => move(i, i - 1) }, '↑'),
          h('button', { type: 'button', class: 'btn sm icon', disabled: i === draft.socials.length - 1, 'aria-label': 'Move down', onclick: () => move(i, i + 1) }, '↓'),
          h('button', { type: 'button', class: 'btn sm icon danger', 'aria-label': `Remove link ${i + 1}`, onclick: () => {
            draft.socials.splice(i, 1)
            paintSocials()
            sync()
          } }, '✕'),
        ))
      })
      socials.append(h('div', null, h('button', { type: 'button', class: 'btn sm', onclick: () => {
        draft.socials.push({ label: '', url: '' })
        paintSocials()
        sync()
        socials.lastElementChild.previousElementSibling.querySelector('input').focus()
      } }, '+ Add link')))
    }
    paintSocials()

    const contactField = (key, visibility, label, options) => h('div', { class: 'stack' },
      simple(key, label, options),
      h('label', { class: 'row' }, toggle(draft[visibility], (v) => update(visibility, v), `Show ${label.toLowerCase()} publicly`), `Show ${label.toLowerCase()} publicly`),
    )
    const displayToggle = (key, label, hint) => h('label', { class: 'row' },
      toggle(draft[key], (v) => update(key, v), label),
      h('span', null, h('b', null, label), h('span', { class: 'muted small', style: { display: 'block' } }, hint)),
    )
    fields.replaceChildren(
      h('div', { class: 'card' }, h('h2', null, 'Identity & SEO'),
        h('div', { class: 'stack', style: { marginTop: '12px' } },
          h('div', { class: 'grid g2' }, simple('heroName', 'Name (big hero title)', { max: 60 }, 'Split at the first space: first word + rest.'), simple('siteTitle', 'Home page <title>', { max: 120 })),
          simple('description', 'Meta description', { max: 300 }),
          h('div', { class: 'grid g3' }, simple('location', 'Location', { max: 80 }, 'e.g. The Netherlands'), simple('timezone', 'Timezone (IANA)', { max: 60 }, 'Footer local time, e.g. Europe/Amsterdam'), simple('version', 'Version / edition label', { max: 60 })),
        ),
      ),
      h('div', { class: 'card' }, h('h2', null, 'Display options'), h('div', { class: 'sub' }, 'Layout defaults for visitors.'),
        h('div', { class: 'stack' },
          h('div', { class: 'row' }, toggle(draft.showLocated, (v) => update('showLocated', v), 'Show location badge'), h('div', null, h('b', null, '“Located in …” badge on the home hero'), h('div', { class: 'muted small' }, 'Uses the Location field above. When off, the badge and globe are not rendered.'))),
          dropField('Default Work page layout', dropdown({ label: 'Default Work page layout', value: draft.defaultView, options: [{ value: 'grid', label: 'Grid (tiles)' }, { value: 'list', label: 'List (rows)' }], onChange: (v) => update('defaultView', v) }), 'Visitors can still switch; their own choice is remembered in their browser.'),
        ),
      ),
      h('div', { class: 'card' }, h('h2', null, 'Work & project viewer'),
        h('div', { class: 'stack', style: { marginTop: '12px' } },
          displayToggle('workGridShowText', 'Show project text in Grid', 'Turn off for an image-only grid. Project details are always visible in the viewer.'),
          h('a', { href: '#/projects', class: 'small' }, 'Edit project titles and details'),
          displayToggle('workAutoAdvance', 'Auto-advance projects', 'Go to the next project after 8 seconds on an image. Visitors can pause or navigate manually.'),
        ),
      ),
      h('div', { class: 'card' }, h('h2', null, 'Contact'),
        h('div', { class: 'sub' }, 'Choose which details appear in the footer and on the Contact page.'),
        h('div', { class: 'grid g2' },
          contactField('email', 'showEmail', 'Email', { type: 'email', max: 120 }),
          contactField('phone', 'showPhone', 'Phone', { type: 'tel', max: 40 }),
        ),
      ),
      h('div', { class: 'card' }, h('h2', null, 'Social links'), h('div', { class: 'sub' }, 'Shown in the menu panel, footer and contact page.'), socials),
    )
  }
  const reset = () => {
    draft = structuredClone(saved)
    paint()
  }
  const { form, sync } = draftForm(fields, {
    heading: head.querySelector('h1'),
    label: 'Save settings',
    hasChanges: () => JSON.stringify(draft) !== JSON.stringify(saved),
    saveDraft: async () => {
      const settings = await api('PUT', '/settings', draft)
      if (S.data) S.data.settings = settings
      saved = structuredClone(settings)
      reset()
    },
    resetDraft: reset,
    successMessage: 'Settings saved',
  })
  reset()
  form.noValidate = true
  view.append(head, form)
}
