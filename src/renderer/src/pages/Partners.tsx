import { useEffect, useState } from 'react'
import { 
  Users, 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  FileSpreadsheet, 
  Mail, 
  Phone, 
  MapPin, 
  FileText,
  AlertCircle
} from 'lucide-react'
import { exportToCSV } from '../lib/export'

interface Partner {
  id: number
  code: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export default function Partners() {
  const [activeTab, setActiveTab] = useState<'suppliers' | 'customers'>('suppliers')
  const [suppliers, setSuppliers] = useState<Partner[]>([])
  const [customers, setCustomers] = useState<Partner[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Search & filter
  const [searchQuery, setSearchQuery] = useState('')

  // Modal form states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null)
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: ''
  })
  const [formError, setFormError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await window.api.getPartners()
      setSuppliers(data.suppliers)
      setCustomers(data.customers)
    } catch (err: any) {
      console.error(err)
      setError('Không thể tải thông tin đối tác.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleOpenCreate = () => {
    setEditingPartner(null)
    setFormData({
      code: activeTab === 'suppliers' 
        ? `NCC${String(suppliers.length + 1).padStart(3, '0')}`
        : `KH${String(customers.length + 1).padStart(3, '0')}`,
      name: '',
      phone: '',
      email: '',
      address: '',
      notes: ''
    })
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (partner: Partner) => {
    setEditingPartner(partner)
    setFormData({
      code: partner.code,
      name: partner.name,
      phone: partner.phone || '',
      email: partner.email || '',
      address: partner.address || '',
      notes: partner.notes || ''
    })
    setFormError(null)
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!formData.code.trim() || !formData.name.trim()) {
      setFormError('Mã và tên đối tác bắt buộc phải nhập.')
      return
    }

    try {
      if (editingPartner) {
        // Update
        if (activeTab === 'suppliers') {
          await window.api.updateSupplier({ id: editingPartner.id, ...formData })
        } else {
          await window.api.updateCustomer({ id: editingPartner.id, ...formData })
        }
      } else {
        // Create
        if (activeTab === 'suppliers') {
          await window.api.createSupplier(formData)
        } else {
          await window.api.createCustomer(formData)
        }
      }
      setIsModalOpen(false)
      fetchData()
    } catch (err: any) {
      console.error(err)
      setFormError(err.message || 'Lỗi khi lưu thông tin đối tác.')
    }
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đối tác này? Hành động này không thể hoàn tác.')) {
      return
    }
    try {
      if (activeTab === 'suppliers') {
        await window.api.deleteSupplier(id)
      } else {
        await window.api.deleteCustomer(id)
      }
      fetchData()
    } catch (err: any) {
      console.error(err)
      alert(err.message || 'Không thể xóa đối tác do đã có giao dịch liên kết.')
    }
  }

  const handleExportExcel = () => {
    const list = activeTab === 'suppliers' ? suppliers : customers
    const filename = activeTab === 'suppliers' ? 'danh-sach-nha-cung-cap.csv' : 'danh-sach-khach-hang.csv'

    const headers = [
      'Mã đối tác',
      'Tên đối tác',
      'Số điện thoại',
      'Email',
      'Địa chỉ',
      'Ghi chú',
      'Ngày tạo'
    ]

    const data = list.map((item) => [
      item.code,
      item.name,
      item.phone || '',
      item.email || '',
      item.address || '',
      item.notes || '',
      new Date(item.createdAt).toLocaleString('vi-VN')
    ])

    exportToCSV(filename, headers, data)
  }

  const activeList = activeTab === 'suppliers' ? suppliers : customers

  // Filter
  const filteredList = activeList.filter((item) => {
    if (searchQuery.trim() === '') return true
    const q = searchQuery.toLowerCase()
    return (
      item.code.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      (item.phone || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.address || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      {/* Tab select & actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Tabs switcher */}
        <div className="flex bg-muted/40 p-1 rounded-lg border w-fit">
          <button
            onClick={() => {
              setActiveTab('suppliers')
              setSearchQuery('')
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
              activeTab === 'suppliers'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Nhà cung cấp ({suppliers.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('customers')
              setSearchQuery('')
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
              activeTab === 'customers'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Khách hàng ({customers.length})
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 border border-green-600 text-green-600 hover:bg-green-500/10 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-sm bg-card"
          >
            <FileSpreadsheet size={15} />
            Xuất Excel
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-primary/95 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Plus size={15} />
            Thêm {activeTab === 'suppliers' ? 'NCC' : 'Khách hàng'}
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
            placeholder={`Tìm kiếm mã, tên, sđt, địa chỉ ${
              activeTab === 'suppliers' ? 'nhà cung cấp' : 'khách hàng'
            }...`}
            className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
          />
        </div>
      </div>

      {/* Table grid */}
      <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium">Đang tải danh sách đối tác...</p>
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
        ) : filteredList.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground space-y-2">
            <Users size={36} className="mx-auto text-muted-foreground/50" />
            <p className="font-medium text-sm">Chưa có đối tác nào được đăng ký.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground font-semibold uppercase border-b">
                  <th className="p-4 w-28">Mã đối tác</th>
                  <th className="p-4">Tên / Công ty</th>
                  <th className="p-4 w-40">Điện thoại</th>
                  <th className="p-4 w-48">Email</th>
                  <th className="p-4">Địa chỉ</th>
                  <th className="p-4 w-48">Ghi chú</th>
                  <th className="p-4 w-28 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/15 transition-colors">
                    <td className="p-4 font-mono font-semibold text-primary">{item.code}</td>
                    <td className="p-4 font-bold text-foreground">{item.name}</td>
                    <td className="p-4 text-muted-foreground">
                      {item.phone ? (
                        <div className="flex items-center gap-1">
                          <Phone size={12} />
                          <span>{item.phone}</span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {item.email ? (
                        <div className="flex items-center gap-1 truncate w-44">
                          <Mail size={12} />
                          <span className="truncate">{item.email}</span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground max-w-xs truncate">
                      {item.address ? (
                        <div className="flex items-center gap-1 truncate">
                          <MapPin size={12} className="shrink-0" />
                          <span className="truncate">{item.address}</span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground max-w-xs truncate">
                      {item.notes ? (
                        <div className="flex items-center gap-1 truncate">
                          <FileText size={12} className="shrink-0" />
                          <span className="truncate">{item.notes}</span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1 rounded text-blue-500 hover:bg-blue-500/10 transition-colors"
                          title="Chỉnh sửa"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1 rounded text-destructive hover:bg-destructive/10 transition-colors"
                          title="Xóa"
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

      {/* Modal create/edit partner */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md border bg-card rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b bg-muted/20">
              <h3 className="text-base font-bold">
                {editingPartner ? 'Cập nhật đối tác' : `Thêm ${activeTab === 'suppliers' ? 'Nhà cung cấp' : 'Khách hàng'}`}
              </h3>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 text-xs border border-destructive/20 bg-destructive/10 text-destructive p-3 rounded-lg">
                  <AlertCircle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground font-semibold block mb-1">Mã đối tác *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-mono font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-semibold block mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Tên / Tên công ty *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Địa chỉ</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-1">Ghi chú</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-1.5 border rounded-lg text-sm hover:bg-muted font-semibold transition-all bg-card"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg text-sm font-semibold transition-all shadow-sm"
                >
                  Lưu lại
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
