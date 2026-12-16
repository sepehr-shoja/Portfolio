import { api } from './lib.js'

export const S = { data: null }

export async function refresh() {
  S.data = await api('GET', '/state')
  window.dispatchEvent(new Event('admin:data'))
  return S.data
}

export const unread = () => (S.data?.messages || []).filter((m) => !m.read).length
