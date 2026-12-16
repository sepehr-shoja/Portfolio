// Palette helpers: JS animations read colors from the CSS variables the admin edits.
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const MAP = {
  dark: '--color-dark',
  darkDark: '--color-dark-dark',
  blue: '--color-blue',
  blueDark: '--color-blue-dark',
  gray: '--color-gray',
  lightgray: '--color-lightgray',
  white: '--color-white',
  text: '--color-text',
}

/** Live preview from the admin panel (same-origin iframe only). */
export function initThemePreview() {
  if (window.parent === window) return
  document.documentElement.classList.add('is-preview') // admin iframe: skip the loader curtain
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'theme-preview') return
    for (const [k, v] of Object.entries(e.data.theme || {})) {
      if (MAP[k] && /^#[0-9a-f]{6}$/i.test(v)) document.documentElement.style.setProperty(MAP[k], v)
    }
  })
}
