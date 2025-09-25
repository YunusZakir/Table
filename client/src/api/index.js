const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
let TOKEN = ''

export function setToken(t) { TOKEN = t }

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (!res.ok) {
    let err = 'Request failed'
    try { const d = await res.json(); err = d.error || err } catch {}
    throw new Error(err)
  }
  return res.json()
}

export const signup = (email, password) => request('/auth/signup', { method: 'POST', body: { email, password }, auth: false })
export const login = (email, password) => request('/auth/login', { method: 'POST', body: { email, password }, auth: false })
export const me = () => request('/auth/me', { method: 'GET' })

export const getTables = () => request('/tables')
export const createTable = (data) => request('/tables', { method: 'POST', body: data })
export const getTable = (id) => request(`/tables/${id}`)
export const updateTable = (id, data) => request(`/tables/${id}`, { method: 'PUT', body: data })
export const deleteTable = (id) => request(`/tables/${id}`, { method: 'DELETE' })
