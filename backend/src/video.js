// Resolve supported video links into the exact player and fallback URLs we render.
export const MAX_VIDEO_LINKS = 20
export const VIDEO_LINK_HELP = 'Use a YouTube or Vimeo video link, or a direct HTTPS link to an MP4 or WebM file.'

const youtube = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])
const vimeo = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

export function videoSource(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || text.length > 2048 || !/^https:\/\//i.test(text) || /[\s\\\u0000-\u001f\u007f]/.test(text)) return null
  let url
  try {
    url = new URL(text)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null

  const host = url.hostname
  if (host === 'youtu.be' || youtube.has(host)) {
    const id = host === 'youtu.be'
      ? /^\/([\w-]{11})\/?$/.exec(url.pathname)?.[1]
      : url.pathname === '/watch'
        ? url.searchParams.get('v')
        : /^\/(?:embed|shorts|live)\/([\w-]{11})\/?$/.exec(url.pathname)?.[1]
    if (!id || !/^[\w-]{11}$/.test(id)) return null
    return {
      provider: 'YouTube',
      url: `https://www.youtube.com/watch?v=${id}`,
      embed: `https://www.youtube-nocookie.com/embed/${id}?playsinline=1`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    }
  }
  if (vimeo.has(host)) {
    const parts = (host === 'player.vimeo.com'
      ? /^\/video\/(\d{1,14})\/?$/
      : /^\/(\d{1,14})(?:\/([a-z0-9]{6,64}))?\/?$/i).exec(url.pathname)
    if (!parts) return null
    const [, id, pathHash] = parts
    const hash = pathHash || url.searchParams.get('h') || ''
    if (hash && !/^[a-z0-9]{6,64}$/i.test(hash)) return null
    return {
      provider: 'Vimeo',
      url: `https://vimeo.com/${id}${hash ? '/' + hash : ''}`,
      embed: `https://player.vimeo.com/video/${id}${hash ? '?h=' + hash : ''}`,
    }
  }
  return /\.(mp4|webm)$/i.test(url.pathname) ? { url: url.href } : null
}

export const projectVideos = (p) => (Array.isArray(p.videos) ? p.videos : []).map(videoSource).filter(Boolean)
