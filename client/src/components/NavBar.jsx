import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function NavBar() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  
  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="w-full sticky top-0 z-50 bg-white/40 backdrop-blur-md shadow-md border-b border-gray-200" style={{ backgroundColor: 'rgba(143, 123, 123, 0.4)' , height:'30px', alignItems:'center' , justifyContent:'space-between'}}>
      <div className="max-w-7xl mx-auto p-10 flex items-center justify-evenly">
        
        {/* Logo / Brand */}
        <Link 
          to="/" 
          className="text-2xl font-bold text-gray-900 hover:text-indigo-600 transition-colors duration-300 " style={{ textDecoration:'none',color:'black'}}
        >
          Dynamic Tables
        </Link>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-4">
          {token ? (
            <>
              <span className="hidden md:inline text-sm text-gray-600">
                Welcome Back
              </span>
              <button 
                onClick={handleLogout}
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300 font-medium" style={{ fontSize:'17px', textDecoration:'none',color:'black' , padding:'5px' , border:'none', background:'none'}}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link 
                to="/login" 
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300 font-medium" style={{ textDecoration:'none',color:'black' , padding:'5px'}}
              >
                Login
              </Link>
              <Link 
                to="/signup" 
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300 font-medium" style={{ textDecoration:'none',color:'black' , padding:'5px'}}
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
