import { useEffect, useState } from 'react'
import { Plus, Search, Calendar, User, Eye, Trash2, ArrowLeft, Loader2, ArrowLeftRight, CheckCircle, AlertCircle, Printer } from 'lucide-react'
import { useAuthStore, usePrintStore } from '../lib/store'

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
  }
}

interface TransferItem {
  id?: number
  productId: number
  quantity: number
  lotNumber?: string
  product?: {
    code: string
    name: string
    unit: string
  }
}

interface Transfer {
  id: number
  transferNo: string
  fromWarehouseId: number
  toWarehouseId: number
  status: string // DRAFT, RECEIVED, CANCELLED
  notes?: string
  createdAt: string
  fromWarehouse: Warehouse
  toWarehouse: Warehouse
  user: {
    fullName: string
  }
  items: TransferItem[]
}

export default function Transfers() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')
  const { setPrint, clearPrint } = usePrintStore()

  const handlePrint = () => {
    if (!selectedTransfer) return
    setPrint('transfer', selectedTransfer)
    setTimeout(() => {
      window.print()
      clearPrint()
    }, 150)
  }
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)

  // Logged-in user
  const currentUser = useAuthStore((state) => state.user)

  // Details Modal State
  const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(null)

  // Transfer Form State
  const [formTransferNo, setFormTransferNo] = useState('')
  const [formFromWarehouseId, setFormFromWarehouseId] = useState('')
  const [formToWarehouseId, setFormToWarehouseId] = useState('')
  const [formNotes, setFormNotes] = useState('')

  // Available stock in fromWarehouse
  const [availableStock, setAvailableStock] = useState<StockBalance[]>([])
  const [loadingStock, setLoadingStock] = useState(false)

  // Items in current draft transfer
  const [formItems, setFormItems] = useState<
    Array<{
      productId: number
      quantity: number
      lotNumber: string
      maxQuantity: number // max limit based on stock of fromWarehouse
    }>
  >([])

  // Search products inside the fromWarehouse stock
  const [stockSearchQuery, setStockSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [transferData, whData] = await Promise.all([
        window.api.getTransfers(),
        window.api.getWarehouses()
      ])
      setTransfers(transferData)
      setWarehouses(whData.filter((w: Warehouse & { isActive?: boolean }) => w.isActive !== false))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Whenever fromWarehouse changes in the creation form, load its available stock
  useEffect(() => {
    if (viewMode === 'create' && formFromWarehouseId) {
      setLoadingStock(true)
      window.api.getWarehouseStock(Number(formFromWarehouseId))
        .then((stock: StockBalance[]) => {
          setAvailableStock(stock.filter((s) => s.quantity > 0))
          // Clear current items since source warehouse changed
          setFormItems([])
        })
        .catch(console.error)
        .finally(() => setLoadingStock(false))
    }
  }, [formFromWarehouseId, viewMode])

  const handleOpenCreate = () => {
    const now = new Date()
    const yyyymmdd = now.toISOString().split('T')[0].replace(/-/g, '')
    const random = Math.floor(100 + Math.random() * 900)
    setFormTransferNo(`TR-${yyyymmdd}-${random}`)
    setFormFromWarehouseId(warehouses[0]?.id.toString() || '')
    setFormToWarehouseId(warehouses[1]?.id.toString() || '')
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
      alert('Sản phẩm với số lô này đã có trong danh sách điều chuyển.')
      return
    }

    setFormItems([
      ...formItems,
      {
        productId: stockItem.productId,
        quantity: 1,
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
        alert(`Số lượng chuyển không được vượt quá tồn kho khả dụng tại kho đi (${max}).`)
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

  const handleSaveTransfer = async (status: 'DRAFT' | 'RECEIVED') => {
    if (!formFromWarehouseId || !formToWarehouseId) {
      alert('Vui lòng chọn đầy đủ kho đi và kho đến.')
      return
    }
    if (formFromWarehouseId === formToWarehouseId) {
      alert('Kho đi và kho đến phải khác nhau.')
      return
    }
    if (formItems.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm cần điều chuyển.')
      return
    }

    // Verify quantities before submitting
    for (const item of formItems) {
      if (item.quantity > item.maxQuantity && status === 'RECEIVED') {
        alert('Có sản phẩm vượt quá số lượng tồn tại kho đi. Vui lòng kiểm tra lại.')
        return
      }
    }

    setIsSubmitting(true)
    try {
      const payload = {
        transferNo: formTransferNo,
        fromWarehouseId: Number(formFromWarehouseId),
        toWarehouseId: Number(formToWarehouseId),
        notes: formNotes,
        createdBy: currentUser?.id || 1,
        status,
        items: formItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          lotNumber: item.lotNumber || null
        }))
      }

      await window.api.createTransfer(payload)
      setViewMode('list')
      fetchData()
    } catch (err) {
      alert('Lỗi lưu phiếu điều chuyển: ' + (err as Error).message)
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

  return (
    <div className="space-y-6">
      {viewMode === 'list' ? (
        <>
          {/* List Header */}
          <div className="flex justify-between items-center bg-card p-4 rounded-xl border shadow-sm">
            <h3 className="font-bold text-base text-primary flex items-center gap-2">
              <ArrowLeftRight size={18} />
              Quản lý Điều Chuyển Kho
            </h3>
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
            >
              <Plus size={16} />
              Tạo phiếu điều chuyển
            </button>
          </div>

          {/* Transfers List */}
          <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Đang tải lịch sử điều chuyển kho...</div>
            ) : transfers.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Chưa có phiếu điều chuyển kho nào được tạo.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                      <th className="p-4 w-36">Mã phiếu</th>
                      <th className="p-4">Ngày chuyển</th>
                      <th className="p-4">Kho đi</th>
                      <th className="p-4">Kho đến</th>
                      <th className="p-4 text-right">Tổng mặt hàng</th>
                      <th className="p-4">Người tạo</th>
                      <th className="p-4 text-center w-28">Trạng thái</th>
                      <th className="p-4 text-center w-24">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {transfers.map((t) => {
                      const totalQty = t.items.reduce((sum, item) => sum + item.quantity, 0)
                      return (
                        <tr key={t.id} className="hover:bg-muted/10 transition-colors">
                          <td className="p-4 font-mono text-xs font-semibold text-primary">{t.transferNo}</td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar size={13} />
                              {new Date(t.createdAt).toLocaleString('vi-VN', {
                                dateStyle: 'short',
                                timeStyle: 'short'
                              })}
                            </span>
                          </td>
                          <td className="p-4 font-semibold">{t.fromWarehouse.name}</td>
                          <td className="p-4 font-semibold text-primary">{t.toWarehouse.name}</td>
                          <td className="p-4 text-right font-semibold text-foreground">{totalQty}</td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User size={13} />
                              {t.user.fullName}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                t.status === 'RECEIVED'
                                  ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                  : t.status === 'DRAFT'
                                    ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/20'
                                    : 'bg-red-500/10 text-red-600 border border-red-500/20'
                              }`}
                            >
                              {t.status === 'RECEIVED' ? 'Đã nhận hàng' : t.status === 'DRAFT' ? 'Lưu nháp' : 'Đã hủy'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => setSelectedTransfer(t)}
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
        /* Transfer Creation Form View */
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-card p-4 rounded-xl border shadow-sm">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-muted rounded-lg border text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={16} />
            </button>
            <h3 className="font-bold text-base text-primary">Tạo phiếu điều chuyển kho mới</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left metadata form */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-foreground border-b pb-2 mb-3">Thông tin phiếu chuyển</h4>
              
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Số phiếu (Hệ thống tự tạo)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 border rounded-lg bg-muted text-sm font-mono text-muted-foreground"
                  value={formTransferNo}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Từ kho xuất (Kho đi) *</label>
                <select
                  required
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={formFromWarehouseId}
                  onChange={(e) => setFormFromWarehouseId(e.target.value)}
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Đến kho nhận (Kho đến) *</label>
                <select
                  required
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={formToWarehouseId}
                  onChange={(e) => setFormToWarehouseId(e.target.value)}
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Ghi chú phiếu chuyển</label>
                <textarea
                  rows={3}
                  placeholder="Nhập ghi chú hoặc lý do chuyển kho..."
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>

              <div className="pt-4 border-t space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveTransfer('RECEIVED')}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl hover:bg-primary/90 font-semibold text-sm transition-all shadow flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                  Hoàn thành & Điều chuyển
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveTransfer('DRAFT')}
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
                  <h4 className="font-bold text-sm text-foreground">Chọn hàng hóa từ kho xuất</h4>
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
                    placeholder="Tìm theo sản phẩm hoặc số lô có sẵn tại kho xuất..."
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
                  <h4 className="font-bold text-sm text-foreground">Danh sách hàng điều chuyển</h4>
                </div>
                {formItems.length === 0 ? (
                  <div className="py-16 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                    <AlertCircle size={24} className="text-muted-foreground/60" />
                    <span>Chưa chọn sản phẩm nào để chuyển.</span>
                  </div>
                ) : (
                  <div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="bg-muted/30 border-b font-semibold text-muted-foreground">
                            <th className="p-3">Tên sản phẩm</th>
                            <th className="p-3 w-28">Số lô</th>
                            <th className="p-3 w-32 text-center">Số lượng chuyển</th>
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
                                  <div className="space-y-1 max-w-[120px] mx-auto">
                                    <input
                                      type="number"
                                      min="1"
                                      max={item.maxQuantity}
                                      required
                                      className="w-full px-2 py-1 border rounded text-sm text-center font-bold focus:outline-none"
                                      value={item.quantity}
                                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                    />
                                    <p className="text-[10px] text-muted-foreground text-center">Tồn kho: {item.maxQuantity} {prodUnit}</p>
                                  </div>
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
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stock Transfer Details Modal */}
      {selectedTransfer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center bg-muted/20">
              <div>
                <span className="font-mono text-xs font-bold text-muted-foreground bg-background px-2 py-0.5 rounded border">
                  {selectedTransfer.transferNo}
                </span>
                <h3 className="text-lg font-bold text-foreground mt-2">Chi tiết phiếu điều chuyển kho</h3>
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
                  onClick={() => setSelectedTransfer(null)}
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
                  <p className="text-xs text-muted-foreground">Kho đi (Xuất)</p>
                  <p className="font-semibold mt-0.5">{selectedTransfer.fromWarehouse.name} ({selectedTransfer.fromWarehouse.code})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Kho đến (Nhận)</p>
                  <p className="font-semibold mt-0.5 text-primary">{selectedTransfer.toWarehouse.name} ({selectedTransfer.toWarehouse.code})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Thời gian chuyển</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(selectedTransfer.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Người thực hiện</p>
                  <p className="font-semibold mt-0.5">{selectedTransfer.user.fullName}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-foreground">Danh mục hàng điều chuyển chi tiết</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3 text-center">Số lượng chuyển</th>
                        <th className="p-3 text-center">Số lô</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedTransfer.items.map((item, index) => (
                        <tr key={index} className="hover:bg-muted/5">
                          <td className="p-3">
                            <p className="font-semibold">{item.product?.name}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">{item.product?.code}</p>
                          </td>
                          <td className="p-3 text-center font-bold text-primary">{item.quantity} {item.product?.unit}</td>
                          <td className="p-3 text-center">
                            {item.lotNumber ? (
                              <span className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{item.lotNumber}</span>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedTransfer.notes && (
                <div className="p-4 border rounded-lg bg-muted/10 text-sm text-muted-foreground">
                  <p className="font-bold text-xs text-foreground mb-1">Ghi chú điều chuyển:</p>
                  <p>{selectedTransfer.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
