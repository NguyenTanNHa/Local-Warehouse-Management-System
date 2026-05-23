import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/store'
import { Lock, User, AlertCircle, Loader2 } from 'lucide-react'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const user = await window.api.login({ username, password })
      if (user) {
        login(user)
        navigate('/dashboard')
      } else {
        setError('Tài khoản hoặc mật khẩu không chính xác.')
      }
    } catch (err: any) {
      console.error(err)
      setError('Đã xảy ra lỗi hệ thống khi đăng nhập.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-muted/50 p-4">
      <div className="w-full max-w-md p-8 bg-card rounded-2xl border shadow-xl relative overflow-hidden transition-all hover:shadow-2xl">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-blue-500 to-indigo-600" />
        
        <div className="text-center mb-8 mt-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary">WareGo</h1>
          <p className="text-sm text-muted-foreground mt-2">Hệ thống Quản lý Kho hàng Nội bộ</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-3 animate-shake">
            <AlertCircle className="shrink-0" size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User size={16} className="text-muted-foreground" />
              Tài khoản
            </label>
            <input
              type="text"
              required
              disabled={loading}
              className="w-full px-4 py-2.5 border rounded-xl bg-background transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
              placeholder="Nhập tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Lock size={16} className="text-muted-foreground" />
              Mật khẩu
            </label>
            <input
              type="password"
              required
              disabled={loading}
              className="w-full px-4 py-2.5 border rounded-xl bg-background transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-8 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Đang đăng nhập...
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
