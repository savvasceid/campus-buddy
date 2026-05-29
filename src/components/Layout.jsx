import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthProvider'

export default function Layout() {
  const { session } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium ${
      isActive ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="h-screen flex flex-col">
      <header className="flex justify-between items-center px-6 py-3 bg-white shadow z-10">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-blue-600">Campus Buddy</h1>
          <nav className="flex gap-1">
            <NavLink to="/" end className={linkClass}>Χάρτης</NavLink>
            <NavLink to="/events" className={linkClass}>Events</NavLink>
            <NavLink to="/posts" className={linkClass}>Posts</NavLink>
            <NavLink to="/chat" className={linkClass}>Chat</NavLink>
            <NavLink to="/reminders" className={linkClass}>Μαθήματα</NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600 hidden sm:inline">{session?.user?.email}</span>
          <button onClick={handleLogout}
            className="bg-gray-200 hover:bg-gray-300 rounded-lg px-4 py-2 text-sm font-medium">
            Αποσύνδεση
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0">
        <Outlet />
      </main>
    </div>
  )
}