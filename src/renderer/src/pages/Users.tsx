import { useEffect, useState } from 'react'
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Shield, 
  UserCheck, 
  UserX, 
  AlertCircle, 
  Lock,
  Calendar,
  User as UserIcon
} from 'lucide-react'
import { useAuthStore } from '../lib/store'

interface UserItem {
  id: number
  username: string
  fullName: string
  isActive: boolean
  createdAt: string
  roles: string[]
}

interface RoleItem {
  id: number
  name: string
  description: string | null
}

export default function UsersPage() {
  const currentUser = useAuthStore((state) => state.user)
  const [users, setUsers] = useState<UserItem[]>([])
  const [rolesList, setRolesList] = useState<RoleItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('')

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    password: '',
    isActive: true,
    roles: [] as string[]
  })
  const [formError, setFormError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [fetchedUsers, fetchedRoles] = await Promise.all([
        window.api.getUsers(),
        window.api.getRoles()
      ])
      setUsers(fetchedUsers)
      setRolesList(fetchedRoles)
    } catch (err: any) {
      console.error(err)
      setError('Không thể tải danh sách người dùng và vai trò.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleOpenCreate = () => {
    setEditingUser(null)
    setFormData({
      username: '',
      fullName: '',
      password: '',
      isActive: true,
      roles: ['Staff'] // Default role
    })
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (user: UserItem) => {
    setEditingUser(user)
    setFormData({
      username: user.username,
      fullName: user.fullName,
      password: '', // Blank by default, if blank we don't update password
      isActive: user.isActive,
      roles: [...user.roles]
    })
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleToggleRole = (roleName: string) => {
    setFormData((prev) => {
      const isSelected = prev.roles.includes(roleName)
      const newRoles = isSelected 
        ? prev.roles.filter(r => r !== roleName) 
        : [...prev.roles, roleName]
      return { ...prev, roles: newRoles }
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!formData.username.trim() || !formData.fullName.trim()) {
      setFormError('Vui lòng nhập đầy đủ tên tài khoản và họ tên.')
      return
    }

    if (!editingUser && !formData.password.trim()) {
      setFormError('Mật khẩu bắt buộc phải nhập khi tạo tài khoản mới.')
      return
    }

    // Role validation
    if (formData.roles.length === 0) {
      setFormError('Tài khoản phải có ít nhất một vai trò.')
      return
    }

    // Self-deactivation guard
    if (editingUser && editingUser.id === currentUser?.id && !formData.isActive) {
      setFormError('Bạn không thể tự vô hiệu hóa tài khoản của chính mình.')
      return
    }

    try {
      if (editingUser) {
        // Update user
        await window.api.updateUser({
          id: editingUser.id,
          username: formData.username,
          fullName: formData.fullName,
          password: formData.password || undefined,
          isActive: formData.isActive,
          roles: formData.roles
        })
      } else {
        // Create user
        await window.api.createUser(formData)
      }
      setIsModalOpen(false)
      fetchData()
    } catch (err: any) {
      console.error(err)
      setFormError(err.message || 'Lỗi xảy ra khi lưu thông tin tài khoản.')
    }
  }

  const handleDelete = async (id: number, username: string) => {
    if (id === currentUser?.id) {
      alert('Bạn không thể xóa tài khoản của chính mình đang đăng nhập!')
      return
    }

    if (!window.confirm(`Bạn có chắc chắn muốn xóa tài khoản "${username}"? Hành động này không thể hoàn tác.`)) {
      return
    }

    try {
      await window.api.deleteUser(id)
      fetchData()
    } catch (err: any) {
      console.error(err)
      alert(err.message || 'Không thể xóa tài khoản này do đã có dữ liệu giao dịch liên kết.')
    }
  }

  // Filter
  const filteredUsers = users.filter((u) => {
    if (searchQuery.trim() === '') return true
    const q = searchQuery.toLowerCase()
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.roles.some(r => r.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Quản lý và cấp quyền truy cập tài khoản cho các nhân viên trong kho hàng.</p>
        </div>
        <div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-primary/95 px-3 py-2 rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Plus size={16} />
            Thêm tài khoản
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="border bg-card p-4 rounded-xl shadow-sm flex items-center gap-4">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm theo tên đăng nhập, họ tên hoặc vai trò..."
            className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
          />
        </div>
      </div>

      {/* User Table Card */}
      <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium">Đang tải danh sách tài khoản...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-destructive flex flex-col items-center justify-center gap-2">
            <AlertCircle size={32} />
            <p className="font-semibold">{error}</p>
            <button
              onClick={fetchData}
              className="mt-2 text-xs border border-destructive text-destructive px-3 py-1 rounded-md hover:bg-destructive/10 transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground space-y-2">
            <Users size={36} className="mx-auto text-muted-foreground/50" />
            <p className="font-medium text-sm">Không tìm thấy tài khoản nào phù hợp.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground font-semibold uppercase border-b">
                  <th className="p-4 w-12 text-center">#</th>
                  <th className="p-4 w-44">Tên tài khoản (Username)</th>
                  <th className="p-4">Họ và tên</th>
                  <th className="p-4 w-48">Vai trò (Roles)</th>
                  <th className="p-4 w-36 text-center">Trạng thái</th>
                  <th className="p-4 w-44">Ngày khởi tạo</th>
                  <th className="p-4 w-28 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredUsers.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-muted/15 transition-colors">
                    <td className="p-4 text-center text-muted-foreground font-mono">{idx + 1}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded bg-primary/10 text-primary">
                          <UserIcon size={14} />
                        </div>
                        <span className="font-semibold text-foreground font-mono">{item.username}</span>
                        {item.id === currentUser?.id && (
                          <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                            Tôi
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 font-bold text-foreground">{item.fullName}</td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {item.roles.map((r, i) => (
                          <span 
                            key={i} 
                            className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded ${
                              r === 'Admin' 
                                ? 'bg-red-500/10 text-red-500 border border-red-500/20' 
                                : r === 'Warehouse Manager' 
                                  ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                                  : 'bg-green-500/10 text-green-500 border border-green-500/20'
                            }`}
                          >
                            <Shield size={10} />
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        item.isActive 
                          ? 'bg-green-500/15 text-green-600' 
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {item.isActive ? (
                          <>
                            <UserCheck size={10} />
                            Đang hoạt động
                          </>
                        ) : (
                          <>
                            <UserX size={10} />
                            Vô hiệu
                          </>
                        )}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground font-mono">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded text-blue-500 hover:bg-blue-500/10 transition-colors"
                          title="Chỉnh sửa tài khoản"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.username)}
                          disabled={item.id === currentUser?.id}
                          className={`p-1.5 rounded transition-colors ${
                            item.id === currentUser?.id 
                              ? 'text-muted-foreground/45 cursor-not-allowed' 
                              : 'text-destructive hover:bg-destructive/10'
                          }`}
                          title={item.id === currentUser?.id ? 'Không thể xóa chính bạn' : 'Xóa tài khoản'}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add / Edit User */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md border bg-card rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b bg-muted/20 flex justify-between items-center">
              <h3 className="text-base font-bold">
                {editingUser ? 'Cập nhật tài khoản' : 'Thêm tài khoản mới'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 text-xs border border-destructive/20 bg-destructive/10 text-destructive p-3 rounded-lg">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Username */}
              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Tên tài khoản (Username) *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  disabled={!!editingUser}
                  placeholder="Ví dụ: thu.kho, admin..."
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-mono font-semibold ${
                    editingUser ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                  required
                />
              </div>

              {/* Full Name */}
              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Họ và tên *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-bold"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-muted-foreground font-semibold block">
                    Mật khẩu {editingUser ? '' : '*'}
                  </label>
                  {editingUser && (
                    <span className="text-[10px] text-muted-foreground italic">
                      (Bỏ trống nếu không muốn đổi mật khẩu)
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    <Lock size={14} />
                  </span>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingUser ? '••••••••' : 'Nhập mật khẩu truy cập'}
                    className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-mono"
                    required={!editingUser}
                  />
                </div>
              </div>

              {/* Roles Selector */}
              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1.5">Vai trò quyền hạn *</label>
                <div className="space-y-2 border bg-muted/20 p-3 rounded-lg">
                  {rolesList.map((role) => {
                    const isChecked = formData.roles.includes(role.name)
                    return (
                      <label key={role.id} className="flex items-start gap-2.5 cursor-pointer text-sm py-0.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleRole(role.name)}
                          className="mt-0.5 rounded text-primary focus:ring-primary accent-primary"
                        />
                        <div>
                          <span className="font-bold text-foreground text-xs">{role.name}</span>
                          {role.description && (
                            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{role.description}</p>
                          )}
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* IsActive Status */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveCheckbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  disabled={editingUser?.id === currentUser?.id}
                  className="rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <label 
                  htmlFor="isActiveCheckbox" 
                  className={`text-xs font-semibold cursor-pointer select-none ${
                    editingUser?.id === currentUser?.id ? 'text-muted-foreground/60 cursor-not-allowed' : 'text-foreground'
                  }`}
                >
                  Kích hoạt trạng thái hoạt động tài khoản
                </label>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm hover:bg-muted font-semibold transition-all bg-card"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg text-sm font-semibold transition-all shadow-sm"
                >
                  {editingUser ? 'Cập nhật' : 'Lưu lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
