import React, { createContext, useContext, useEffect, useState } from 'react'
import * as api from '../api/index.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!token)

  useEffect(() => {
    if (!token) return
    api.setToken(token)
    api.me().then((res) => { setUser(res.user) }).catch(() => {
      setToken('')
      localStorage.removeItem('token')
    }).finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const res = await api.login(email, password)
    setToken(res.token)
    localStorage.setItem('token', res.token)
    api.setToken(res.token)
    setUser(res.user)
  }

  const signup = async (email, password) => {
    const res = await api.signup(email, password)
    setToken(res.token)
    localStorage.setItem('token', res.token)
    api.setToken(res.token)
    setUser(res.user)
  }

  const logout = () => {
    setToken('')
    setUser(null)
    localStorage.removeItem('token')
    api.setToken('')
  }

  const value = { token, user, login, signup, logout, loading }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
