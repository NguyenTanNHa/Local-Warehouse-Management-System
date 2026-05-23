import { useEffect, useState } from 'react'
import { Plus, Search, Calendar, User, Eye, Trash2, ArrowLeft, Loader2, FileText, CheckCircle, AlertCircle, Printer } from 'lucide-react'
import { useAuthStore, usePrintStore } from '../lib/store'

interface Customer {
  id: number
  code: string
  name: string
}

interface Warehouse {
  id: number
  code: string
  name: string
}

interface StockBalance {
  id: number
  productId: number
  lotNumber?: string
  quantity: number
  product: {
    code: string
    name: string
    unit: string
    sellingPrice: number
  }
}

interface IssueItem {
  id?: number
  productId: number
  quantity: number
  price: number
  lotNumber?: string
  product?: {
    code: string
    name: string
    unit: string
  }
}

interface Issue {
  id: number
  issueNo: string
  warehouseId: number
  customerId?: number
  status: string // DRAFT, COMPLETED, CANCELLED
  notes?: string
  createdAt: string
  warehouse: Warehouse
  customer?: Customer
  user: {
    fullName: string
  }
  items: IssueItem[]
}

export default function Issues() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')
  const { setPrint, clearPrint } = usePrintStore()

  const handlePrint = () => {
    if (!selectedIssue) return
    setPrint('issue', selectedIssue)
    setTimeout(() => {
      window.print()
      clearPrint()
    }, 150)
  }
  const [issues, setIssues] = useState<Issue[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)

  // Logged-in user
  const currentUser = useAuthStore((state) => state.user)

  // Details Modal State
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)

  // Issue Form State
  const [formIssueNo, setFormIssueNo] = useState('')
  const [formWarehouseId, setFormWarehouseId] = useState('')
  const [formCustomerId, setFormCustomerId] = useState('')
  const [formNotes, setFormNotes] = useState('')
  
  // Available stock in selected warehouse
  const [availableStock, setAvailableStock] = useState<StockBalance[]>([])
  const [loadingStock, setLoadingStock] = useState(false)
  
  // Items in current draft issue
  const [formItems, setFormItems] = useState<
    Array<{
      productId: number
      quantity: number
      price: number
      lotNumber: string
      maxQuantity: number // max limit based on stock
    }>
  >([])

  // Search products inside the selected warehouse stock
  const [stockSearchQuery, setStockSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [issueData, whData, partnerData] = await Promise.all([
        window.api.getIssues(),
        window.api.getWarehouses(),
        window.api.getPartners()
      ])
      setIssues(issueData)
      setWarehouses(whData.filter((w: Warehouse & { isActive?: boolean }) => w.isActive !== false))
      setCustomers(partnerData.customers)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Whenever selected warehouse changes in the creation form, load its available stock
  useEffect(() => {
    if (viewMode === 'create' && formWarehouseId) {
      setLoadingStock(true)
      window.api.getWarehouseStock(Number(formWarehouseId))
        .then((stock: StockBalance[]) => {
          setAvailableStock(stock.filter((s) => s.quantity > 0))
          // Clear current items since warehouse changed
          setFormItems([])
        })
        .catch(console.error)
        .finally(() => setLoadingStock(false))
    }
  }, [formWarehouseId, viewMode])

  const handleOpenCreate = () => {
    const now = new Date()
    const yyyymmdd = now.toISOString().split('T')[0].replace(/-/g, '')
    const random = Math.floor(100 + Math.random() * 900)
    setFormIssueNo(`GI-${yyyymmdd}-${random}`)
    setFormWarehouseId(warehouses[0]?.id.toString() || '')
    setFormCustomerId(customers[0]?.id.toString() || '')
    setFormNotes('')
    setFormItems([])
    setViewMode('create')
  }

  const handleAddItem = (stockItem: StockBalance) => {
    // Check if product + lot combination already added
    const exists = formItems.some(
      (item) => item.productId === stockItem.productId && item.lotNumber === (stockItem.lotNumber || '')
    )
    if (exists) {
      alert('Sản phẩm với số lô này đã có trong danh sách xuất kho.')
      return
    }

    setFormItems([
      ...formItems,
      {
        productId: stockItem.productId,
        quantity: 1,
        price: stockItem.product.sellingPrice,
        lotNumber: stockItem.lotNumber || '',
        maxQuantity: stockItem.quantity
      }
    ])
    setStockSearchQuery('')
  }

  const handleRemoveItem = (index: number) => {
    setFormItems(formItems.filter((_, i) => i !== index))
  }

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...formItems]
    
    if (field === 'quantity') {
      const num = Number(value)
      const max = updated[index].maxQuantity
      if (num > max) {
        alert(`Số lượng xuất không được vượt quá tồn kho khả dụng (${max}).`)
        updated[index].quantity = max
      } else if (num < 1) {
        updated[index].quantity = 1
      } else {
        updated[index].quantity = num
      }
    } else {
      updated[index][field] = value
    }
    
    setFormItems(updated)
  }

  const handleSaveIssue = async (status: 'DRAFT' | 'COMPLETED') => {
    if (!formWarehouseId) {
      alert('Vui lòng chọn nhà kho xuất hàng.')
      return
    }
    if (formItems.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm cần xuất.')
      return
    }

    // Verify quantities before submitting
    for (const item of formItems) {
      if (item.quantity > item.maxQuantity && status === 'COMPLETED') {
        alert('Có sản phẩm vượt quá số lượng khả dụng trong kho. Vui lòng kiểm tra lại.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload = {
        issueNo: formIssueNo,
        warehouseId: Number(formWarehouseId),
        customerId: formCustomerId ? Number(formCustomerId) : null,
        notes: formNotes,
        createdBy: currentUser?.id || 1,
        status,
        items: formItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          lotNumber: item.lotNumber || null
        }))
      }

      await window.api.createIssue(payload)
      setViewMode('list')
      fetchData()
    } catch (err) {
      alert('Lỗi lưu phiếu xuất: ' + (err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filter available warehouse stock based on search input
  const filteredStock = stockSearchQuery.trim()
    ? availableStock.filter(
        (s) =>
          s.product.name.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
          s.product.code.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
          (s.lotNumber && s.lotNumber.toLowerCase().includes(stockSearchQuery.toLowerCase()))
      )
    : []

  const getTotalPrice = () => {
    return formItems.reduce((sum, item) => sum + item.quantity * item.price, 0)
  }

  return (
    <div className="space-y-6">
      {viewMode === 'list' ? (
        <>
          {/* List Header */}
          <div className="flex justify-between items-center bg-card p-4 rounded-xl border shadow-sm">
            <h3 className="font-bold text-base text-primary flex items-center gap-2">
              <FileText size={18} />
              Quản lý Phiếu Xuất Kho
            </h3>
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
            >
              <Plus size={16} />
              Tạo phiếu xuất
            </button>
          </div>

          {/* Issues List */}
          <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Đang tải lịch sử xuất kho...</div>
            ) : issues.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Chưa có phiếu xuất kho nào được tạo.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                      <th className="p-4 w-36">Mã phiếu</th>
                      <th className="p-4">Ngày xuất</th>
                      <th className="p-4">Nhà kho xuất</th>
                      <th className="p-4">Khách hàng</th>
                      <th className="p-4 text-right">Tổng mặt hàng</th>
                      <th className="p-4 text-right">Tổng giá trị (VNĐ)</th>
                      <th className="p-4">Người tạo</th>
                      <th className="p-4 text-center w-28">Trạng thái</th>
                      <th className="p-4 text-center w-24">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {issues.map((i) => {
                      const totalQty = i.items.reduce((sum, item) => sum + item.quantity, 0)
                      const totalVal = i.items.reduce((sum, item) => sum + item.quantity * item.price, 0)
                      return (
                        <tr key={i.id} className="hover:bg-muted/10 transition-colors">
                          <td className="p-4 font-mono text-xs font-semibold text-primary">{i.issueNo}</td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar size={13} />
                              {new Date(i.createdAt).toLocaleString('vi-VN', {
                                dateStyle: 'short',
                                timeStyle: 'short'
                              })}
                            </span>
                          </td>
                          <td className="p-4 font-semibold">{i.warehouse.name}</td>
                          <td className="p-4 text-muted-foreground">{i.customer?.name || 'Mua lẻ / Khác'}</td>
                          <td className="p-4 text-right font-medium">{totalQty}</td>
                          <td className="p-4 text-right font-semibold text-foreground">{totalVal.toLocaleString()}</td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User size={13} />
                              {i.user.fullName}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                i.status === 'COMPLETED'
                                  ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                  : i.status === 'DRAFT'
                                    ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/20'
                                    : 'bg-red-500/10 text-red-600 border border-red-500/20'
                              }`}
                            >
                              {i.status === 'COMPLETED' ? 'Hoàn thành' : i.status === 'DRAFT' ? 'Lưu nháp' : 'Đã hủy'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => setSelectedIssue(i)}
                              className="p-1.5 hover:bg-muted rounded-md text-primary transition-all flex items-center gap-1 text-xs mx-auto font-semibold border"
                            >
                              <Eye size={13} />
                              Xem
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Issue Creation Form View */
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-card p-4 rounded-xl border shadow-sm">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-muted rounded-lg border text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={16} />
            </button>
            <h3 className="font-bold text-base text-primary">Tạo phiếu xuất kho mới</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left metadata form */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-foreground border-b pb-2 mb-3">Thông tin phiếu xuất</h4>
              
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Số phiếu xuất (Hệ thống tự tạo)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 border rounded-lg bg-muted text-sm font-mono text-muted-foreground"
                  value={formIssueNo}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Nhà kho xuất hàng *</label>
                <select
                  required
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={formWarehouseId}
                  onChange={(e) => setFormWarehouseId(e.target.value)}
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Khách hàng nhận hàng</label>
                <select
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={formCustomerId}
                  onChange={(e) => setFormCustomerId(e.target.value)}
                >
                  <option value="">-- Mua lẻ / Khách vãng lai --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Ghi chú phiếu xuất</label>
                <textarea
                  rows={3}
                  placeholder="Nhập ghi chú hoặc lý do xuất kho..."
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>

              <div className="pt-4 border-t space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveIssue('COMPLETED')}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl hover:bg-primary/90 font-semibold text-sm transition-all shadow flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                  Hoàn thành & Xuất kho
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveIssue('DRAFT')}
                  className="w-full border py-2 rounded-xl hover:bg-muted font-semibold text-sm text-muted-foreground hover:text-foreground transition-all flex items-center justify-center gap-2"
                >
                  Lưu bản nháp
                </button>
              </div>
            </div>

            {/* Right product items selector & table */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4 relative z-20">
                <div className="flex justify-between items-center border-b pb-2 mb-3">
                  <h4 className="font-bold text-sm text-foreground">Chọn hàng hóa từ kho</h4>
                  {loadingStock && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 className="animate-spin" size={12} />
                      Đang tải tồn kho...
                    </span>
                  )}
                </div>
                
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Tìm theo sản phẩm hoặc số lô có sẵn..."
                    className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={stockSearchQuery}
                    onChange={(e) => setStockSearchQuery(e.target.value)}
                  />
                  
                  {/* Dropdown stock results */}
                  {filteredStock.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 border bg-card shadow-xl rounded-lg max-h-48 overflow-y-auto divide-y z-30">
                      {filteredStock.map((s) => (
                        <div
                          key={s.id}
                          onClick={() => handleAddItem(s)}
                          className="p-3 hover:bg-primary/5 cursor-pointer flex justify-between items-center text-sm transition-all"
                        >
                          <div>
                            <p className="font-semibold text-foreground">{s.product.name}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              Mã: {s.product.code} {s.lotNumber ? `| Lô: ${s.lotNumber}` : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                              Sẵn có: {s.quantity} {s.product.unit}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h4 className="font-bold text-sm text-foreground">Danh sách sản phẩm xuất</h4>
                </div>
                {formItems.length === 0 ? (
                  <div className="py-16 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                    <AlertCircle size={24} className="text-muted-foreground/60" />
                    <span>Chưa có sản phẩm nào được chọn để xuất.</span>
                  </div>
                ) : (
                  <div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="bg-muted/30 border-b font-semibold text-muted-foreground">
                            <th className="p-3">Tên sản phẩm</th>
                            <th className="p-3 w-28">Số lô</th>
                            <th className="p-3 w-24 text-center">Số lượng</th>
                            <th className="p-3 w-32 text-right">Đơn giá bán</th>
                            <th className="p-3 text-right w-36">Thành tiền (VNĐ)</th>
                            <th className="p-3 text-center w-14"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {formItems.map((item, idx) => {
                            const prodInfo = availableStock.find((s) => s.productId === item.productId && (s.lotNumber || '') === item.lotNumber)
                            const prodName = prodInfo ? prodInfo.product.name : 'Sản phẩm ' + item.productId
                            const prodCode = prodInfo ? prodInfo.product.code : ''
                            const prodUnit = prodInfo ? prodInfo.product.unit : 'Chiếc'
                            
                            return (
                              <tr key={idx} className="hover:bg-muted/5 transition-colors">
                                <td className="p-3">
                                  <p className="font-semibold">{prodName}</p>
                                  <p className="text-xs text-muted-foreground font-mono mt-0.5">{prodCode}</p>
                                </td>
                                <td className="p-3">
                                  <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                    {item.lotNumber || 'N/A'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="space-y-1">
                                    <input
                                      type="number"
                                      min="1"
                                      max={item.maxQuantity}
                                      required
                                      className="w-full px-2 py-1 border rounded text-sm text-center font-bold focus:outline-none"
                                      value={item.quantity}
                                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                    />
                                    <p className="text-[10px] text-muted-foreground text-center">Max: {item.maxQuantity} {prodUnit}</p>
                                  </div>
                                </td>
                                <td className="p-3 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    required
                                    className="w-full px-2 py-1 border rounded text-sm text-right font-medium focus:outline-none"
                                    value={item.price || ''}
                                    onChange={(e) => handleItemChange(idx, 'price', Number(e.target.value))}
                                  />
                                </td>
                                <td className="p-3 text-right font-bold">
                                  {(item.quantity * item.price).toLocaleString()}
                                </td>
                                <td className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(idx)}
                                    className="p-1 hover:bg-red-500/10 text-muted-foreground hover:text-red-600 rounded transition-all"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Summary row */}
                    <div className="p-4 bg-muted/20 border-t flex justify-between items-center text-sm font-semibold">
                      <span>Tổng giá trị hàng xuất:</span>
                      <span className="text-lg font-bold text-primary">{getTotalPrice().toLocaleString()} VNĐ</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Goods Issue Details Modal */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center bg-muted/20">
              <div>
                <span className="font-mono text-xs font-bold text-muted-foreground bg-background px-2 py-0.5 rounded border">
                  {selectedIssue.issueNo}
                </span>
                <h3 className="text-lg font-bold text-foreground mt-2">Chi tiết phiếu xuất kho</h3>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 border border-primary text-primary hover:bg-primary/5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-sm bg-card"
                >
                  <Printer size={15} />
                  In phiếu
                </button>
                <button
                  onClick={() => setSelectedIssue(null)}
                  className="text-muted-foreground hover:text-foreground text-sm font-semibold border px-3 py-1.5 rounded-lg hover:bg-muted"
                >
                  Đóng
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 text-sm border-b pb-4">
                <div>
                  <p className="text-xs text-muted-foreground">Kho xuất hàng</p>
                  <p className="font-semibold mt-0.5">{selectedIssue.warehouse.name} ({selectedIssue.warehouse.code})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Khách hàng nhận</p>
                  <p className="font-semibold mt-0.5">{selectedIssue.customer?.name || 'Khách vãng lai / Mua lẻ'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Thời gian xuất</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(selectedIssue.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Người thực hiện</p>
                  <p className="font-semibold mt-0.5">{selectedIssue.user.fullName}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-foreground">Danh mục hàng xuất chi tiết</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3 text-center">Số lượng</th>
                        <th className="p-3 text-right">Đơn giá (VNĐ)</th>
                        <th className="p-3 text-center">Số lô</th>
                        <th className="p-3 text-right">Thành tiền (VNĐ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedIssue.items.map((item, index) => (
                        <tr key={index} className="hover:bg-muted/5">
                          <td className="p-3">
                            <p className="font-semibold">{item.product?.name}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">{item.product?.code}</p>
                          </td>
                          <td className="p-3 text-center font-semibold">{item.quantity} {item.product?.unit}</td>
                          <td className="p-3 text-right font-medium">{item.price.toLocaleString()}</td>
                          <td className="p-3 text-center">
                            {item.lotNumber ? (
                              <span className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{item.lotNumber}</span>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="p-3 text-right font-bold">{(item.quantity * item.price).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="p-4 bg-muted/20 border-t flex justify-between items-center font-bold">
                    <span>Tổng cộng:</span>
                    <span className="text-lg text-primary">
                      {selectedIssue.items.reduce((sum, item) => sum + item.quantity * item.price, 0).toLocaleString()} VNĐ
                    </span>
                  </div>
                </div>
              </div>

              {selectedIssue.notes && (
                <div className="p-4 border rounded-lg bg-muted/10 text-sm text-muted-foreground">
                  <p className="font-bold text-xs text-foreground mb-1">Ghi chú phiếu xuất:</p>
                  <p>{selectedIssue.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
