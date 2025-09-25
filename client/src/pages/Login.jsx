import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import {
  TextField,
  Button,
  Card,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      const destination = location.state?.from?.pathname || '/'
      navigate(destination)
    } catch (err) {
      setError('Failed to log in. Please check your email and password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className=" min-h-screen flex items-center justify-center p-10 bg-gradient-to-br from-slate-50 to-indigo-100">
      <Card
        className="w-[600px] rounded-3xl m-12 p-12 bg-white/95 backdrop-blur-lg
                   shadow-2xl hover:shadow-2xl transition-shadow duration-300"
      >
        {/* Heading */}
        <Typography
          variant="h4"
          component="h2"
          className="text-center font-extrabold text-gray-900 mb-2 tracking-wide"
        >
          Welcome Back 👋
        </Typography>
        <Typography
          variant="body1"
          className="text-center text-gray-500 mb-10 font-light"
        >
          Please log in to your account
        </Typography>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <TextField
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            fullWidth
            required
            variant="outlined"
            margin="normal"
            className="!rounded-xl"
          />

          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            fullWidth
            required
            variant="outlined"
            margin="normal"
            className="!rounded-xl"
          />

          {error && (
            <Alert severity="error" className="rounded-lg">
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loading}
            className="!bg-indigo-600 !hover:bg-indigo-700 !py-3.5 !rounded-xl
                       !font-semibold !text-lg !shadow-md !hover:shadow-lg
                       !transition-shadow !duration-200"
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Log In'
            )}
          </Button>
        </form>

        {/* Footer */}
        <Typography
          variant="body2"
          className="text-center text-gray-500 mt-10"
        >
          Don’t have an account?{' '}
          <Link
            to="/signup"
            className="text-indigo-600 hover:text-indigo-700 font-semibold"
          >
            Sign up
          </Link>
        </Typography>
      </Card>
    </div>
  )
}