import { useEffect, useState } from 'react'
import { Plus, Search, User, Eye, Trash2, ArrowLeft, Loader2, CheckCircle, AlertCircle, Printer } from 'lucide-react'
import { useAuthStore, usePrintStore } from '../lib/store'

interface Supplier {
  id: number
  code: string
  name: string
}

interface Warehouse {
  id: number
  code: string
  name: string
}

interface Product {
  id: number
  code: string
  name: string
  purchasePrice: number
  unit: string
  minStock: number
  maxStock: number
  stockBalances: { quantity: number }[]
}

interface ReceiptItem {
  id?: number
  productId: number
  quantity: number
  price: number
  lotNumber?: string
  expiryDate?: string
  product?: {
    code: string
    name: string
    unit: string
  }
}

interface Receipt {
  id: number
  receiptNo: string
  warehouseId: number
  supplierId?: number
  status: string // DRAFT, COMPLETED, CANCELLED
  notes?: string
  createdAt: string
  warehouse: Warehouse
  supplier?: Supplier
  user: {
    fullName: string
  }
  items: ReceiptItem[]
}

export default function Receipts() {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'suggestions'>('list')
  const { setPrint, clearPrint } = usePrintStore()

  const handlePrint = () => {
    if (!selectedReceipt) return
    setPrint('receipt', selectedReceipt)
    setTimeout(() => {
      window.print()
      clearPrint()
    }, 150)
  }

  const handleCreateFromSuggestions = (suggestedItems: Array<{ product: Product; quantity: number }>) => {
    const now = new Date()
    const yyyymmdd = now.toISOString().split('T')[0].replace(/-/g, '')
    const random = Math.floor(100 + Math.random() * 900)
    setFormReceiptNo(`GR-${yyyymmdd}-${random}`)
    setFormWarehouseId(warehouses[0]?.id.toString() || '')
    setFormSupplierId(suppliers[0]?.id.toString() || '')
    setFormNotes('Nhập hàng tự động từ đề xuất định mức tồn kho tối thiểu.')

    const items = suggestedItems.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      price: item.product.purchasePrice,
      lotNumber: `LOT-${now.toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(10 + Math.random() * 90)}`,
      expiryDate: ''
    }))

    setFormItems(items)
    setViewMode('create')
  }

  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  // Logged-in user
  const currentUser = useAuthStore((state) => state.user)

  // Details Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null)

  // Receipt Form State
  const [formReceiptNo, setFormReceiptNo] = useState('')
  const [formWarehouseId, setFormWarehouseId] = useState('')
  const [formSupplierId, setFormSupplierId] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formItems, setFormItems] = useState<
    Array<{
      productId: number
      quantity: number
      price: number
      lotNumber: string
      expiryDate: string
    }>
  >([])

  // Search in creation form
  const [productSearchQuery, setProductSearchQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [receiptData, whData, partnerData, prodData] = await Promise.all([
        window.api.getReceipts(),
        window.api.getWarehouses(),
        window.api.getPartners(),
        window.api.getProducts()
      ])
      setReceipts(receiptData)
      setWarehouses(whData.filter((w: Warehouse & { isActive?: boolean }) => w.isActive !== false))
      setSuppliers(partnerData.suppliers)
      setProducts(prodData.filter((p: Product & { isActive?: boolean }) => p.isActive !== false))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Auto-generate receipt number on create mode
  const handleOpenCreate = () => {
    const now = new Date()
    const yyyymmdd = now.toISOString().split('T')[0].replace(/-/g, '')
    const random = Math.floor(100 + Math.random() * 900) // 3-digit random
    setFormReceiptNo(`GR-${yyyymmdd}-${random}`)
    setFormWarehouseId(warehouses[0]?.id.toString() || '')
    setFormSupplierId(suppliers[0]?.id.toString() || '')
    setFormNotes('')
    setFormItems([])
    setViewMode('create')
  }

  const handleAddItem = (prod: Product) => {
    // Check if product already exists in list
    const exists = formItems.some((item) => item.productId === prod.id)
    if (exists) {
      alert('Sản phẩm này đã có trong danh sách nhập kho.')
      return
    }

    setFormItems([
      ...formItems,
      {
        productId: prod.id,
        quantity: 1,
        price: prod.purchasePrice,
        lotNumber: `LOT-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(10 + Math.random() * 90)}`,
        expiryDate: ''
      }
    ])
    setProductSearchQuery('')
  }

  const handleRemoveItem = (index: number) => {
    setFormItems(formItems.filter((_, i) => i !== index))
  }

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...formItems]
    updated[index][field] = value
    setFormItems(updated)
  }

  const getTotalPrice = () => {
    return formItems.reduce((sum, item) => sum + item.quantity * item.price, 0)
  }

  const handleSaveReceipt = async (status: 'DRAFT' | 'COMPLETED') => {
    if (!formWarehouseId) {
      alert('Vui lòng chọn nhà kho nhận hàng.')
      return
    }
    if (formItems.length === 0) {
      alert('Vui lòng thêm ít nhất một sản phẩm cần nhập.')
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        receiptNo: formReceiptNo,
        warehouseId: Number(formWarehouseId),
        supplierId: formSupplierId ? Number(formSupplierId) : null,
        notes: formNotes,
        createdBy: currentUser?.id || 1,
        status,
        items: formItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          lotNumber: item.lotNumber || null,
          expiryDate: item.expiryDate || null
        }))
      }

      await window.api.createReceipt(payload)
      setViewMode('list')
      fetchData()
    } catch (err) {
      alert('Lỗi lưu phiếu nhập: ' + (err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Search filtered products
  const filteredProducts = productSearchQuery.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
          p.code.toLowerCase().includes(productSearchQuery.toLowerCase())
      )
    : []

  const getProductTotalStock = (p: Product) => {
    return p.stockBalances.reduce((sum, sb) => sum + sb.quantity, 0)
  }

  const suggestedItems = products
    .map((p) => {
      const currentStock = getProductTotalStock(p)
      const isBelowMin = currentStock < p.minStock
      const suggestedQty = p.maxStock > p.minStock ? p.maxStock - currentStock : p.minStock - currentStock
      return {
        product: p,
        currentStock,
        isBelowMin,
        suggestedQty
      }
    })
    .filter((item) => item.isBelowMin && item.suggestedQty > 0)

  return (
    <div className="space-y-6">
      {viewMode !== 'create' ? (
        <>
          {/* Header & Tabs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-4 rounded-xl border shadow-sm">
            <div className="flex bg-muted/40 p-1 rounded-lg border w-fit">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
                  viewMode === 'list'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Lịch sử nhập kho
              </button>
              <button
                type="button"
                onClick={() => setViewMode('suggestions')}
                className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
                  viewMode === 'suggestions'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Đề xuất nhập hàng ({suggestedItems.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm shrink-0"
            >
              <Plus size={16} />
              Tạo phiếu nhập
            </button>
          </div>

          {viewMode === 'list' ? (
            /* Receipts List */
            <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
              {loading ? (
                <div className="py-20 text-center text-muted-foreground text-sm">Đang tải lịch sử nhập kho...</div>
              ) : receipts.length === 0 ? (
                <div className="py-20 text-center text-muted-foreground text-sm">Chưa có giao dịch nhập kho nào.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                        <th className="p-4 w-40">Mã phiếu</th>
                        <th className="p-4">Nhà kho nhận</th>
                        <th className="p-4">Nhà cung cấp</th>
                        <th className="p-4">Ngày tạo</th>
                        <th className="p-4">Người tạo</th>
                        <th className="p-4 text-center w-32">Trạng thái</th>
                        <th className="p-4 text-center w-28">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {receipts.map((r) => {
                        return (
                          <tr key={r.id} className="hover:bg-muted/10 transition-colors">
                            <td className="p-4 font-mono text-xs font-semibold text-primary">{r.receiptNo}</td>
                            <td className="p-4">
                              <p className="font-semibold text-foreground">{r.warehouse.name}</p>
                              <p className="text-xs text-muted-foreground mt-0.5 font-mono">{r.warehouse.code}</p>
                            </td>
                            <td className="p-4 text-muted-foreground">
                              {r.supplier ? (
                                <>
                                  <p className="font-semibold text-foreground">{r.supplier.name}</p>
                                  <p className="text-xs mt-0.5 font-mono">{r.supplier.code}</p>
                                </>
                              ) : (
                                'N/A'
                              )}
                            </td>
                            <td className="p-4 text-muted-foreground">
                              {new Date(r.createdAt).toLocaleString('vi-VN')}
                            </td>
                            <td className="p-4 text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <User size={13} />
                                {r.user.fullName}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                  r.status === 'COMPLETED'
                                    ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                    : r.status === 'DRAFT'
                                      ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/20'
                                      : 'bg-red-500/10 text-red-600 border border-red-500/20'
                                }`}
                              >
                                {r.status === 'COMPLETED' ? 'Hoàn thành' : r.status === 'DRAFT' ? 'Lưu nháp' : 'Đã hủy'}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <button
                                type="button"
                                onClick={() => setSelectedReceipt(r)}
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
          ) : (
            /* Suggestions tab */
            <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center bg-muted/20">
                <div>
                  <h4 className="font-bold text-sm text-foreground">Sản phẩm dưới định mức tồn kho tối thiểu</h4>
                  <p className="text-xs text-muted-foreground mt-1">Đề xuất mua hàng tự động dựa trên số liệu tối đa thiết lập</p>
                </div>
                {suggestedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCreateFromSuggestions(
                        suggestedItems.map((item) => ({ product: item.product, quantity: item.suggestedQty }))
                      )
                    }
                    className="flex items-center gap-1.5 bg-green-600 text-white hover:bg-green-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm"
                  >
                    <Plus size={13} />
                    Nhập tất cả đề xuất ({suggestedItems.length} sản phẩm)
                  </button>
                )}
              </div>

              {suggestedItems.length === 0 ? (
                <div className="py-20 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                  <AlertCircle size={28} className="text-green-500" />
                  <span className="font-semibold text-green-600">Đầy đủ tồn kho an toàn!</span>
                  <span className="text-xs">Không có sản phẩm nào ở dưới mức tối thiểu.</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-muted/40 text-muted-foreground font-semibold uppercase border-b">
                        <th className="p-4">Sản phẩm / SKU</th>
                        <th className="p-4 text-center">Tồn tối thiểu (Min)</th>
                        <th className="p-4 text-center">Tồn tối đa (Max)</th>
                        <th className="p-4 text-center">Tồn kho hiện tại</th>
                        <th className="p-4 text-right">Đề xuất nhập</th>
                        <th className="p-4 text-center w-36">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {suggestedItems.map(({ product, currentStock, suggestedQty }) => (
                        <tr key={product.id} className="hover:bg-muted/15 transition-colors">
                          <td className="p-4">
                            <p className="font-semibold text-foreground">{product.name}</p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{product.code}</p>
                          </td>
                          <td className="p-4 text-center text-muted-foreground font-medium">
                            {product.minStock} {product.unit}
                          </td>
                          <td className="p-4 text-center text-muted-foreground font-medium">
                            {product.maxStock} {product.unit}
                          </td>
                          <td className="p-4 text-center">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold bg-red-500/10 text-red-600 border border-red-500/20">
                              {currentStock} {product.unit}
                            </span>
                          </td>
                          <td className="p-4 text-right font-extrabold text-green-600">
                            +{suggestedQty} {product.unit}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleCreateFromSuggestions([{ product, quantity: suggestedQty }])}
                              className="text-xs text-primary hover:underline font-semibold"
                            >
                              Tạo phiếu nhập
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* Receipt Creation Form View */
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-card p-4 rounded-xl border shadow-sm">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-muted rounded-lg border text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={16} />
            </button>
            <h3 className="font-bold text-base text-primary">Tạo phiếu nhập kho mới</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left metadata form */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-foreground border-b pb-2 mb-3">Thông tin phiếu nhập</h4>
              
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Số phiếu nhập (Hệ thống tự tạo)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 border rounded-lg bg-muted text-sm font-mono text-muted-foreground"
                  value={formReceiptNo}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Nhà kho nhận hàng *</label>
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
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Nhà cung cấp</label>
                <select
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={formSupplierId}
                  onChange={(e) => setFormSupplierId(e.target.value)}
                >
                  <option value="">-- Không chọn / Mua lẻ --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Ghi chú phiếu nhập</label>
                <textarea
                  rows={3}
                  placeholder="Nhập ghi chú hoặc lý do nhập kho..."
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>

              <div className="pt-4 border-t space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReceipt('COMPLETED')}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl hover:bg-primary/90 font-semibold text-sm transition-all shadow flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                  Hoàn thành & Nhập kho
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSaveReceipt('DRAFT')}
                  className="w-full border py-2 rounded-xl hover:bg-muted font-semibold text-sm text-muted-foreground hover:text-foreground transition-all flex items-center justify-center gap-2"
                >
                  Lưu bản nháp
                </button>
              </div>
            </div>

            {/* Right product items selector & table */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4 relative z-20">
                <h4 className="font-bold text-sm text-foreground border-b pb-2 mb-3">Tìm & thêm hàng hóa</h4>
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
                    className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                  />
                  
                  {/* Dropdown search results */}
                  {filteredProducts.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 border bg-card shadow-xl rounded-lg max-h-48 overflow-y-auto divide-y z-30">
                      {filteredProducts.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => handleAddItem(p)}
                          className="p-3 hover:bg-primary/5 cursor-pointer flex justify-between items-center text-sm transition-all"
                        >
                          <div>
                            <p className="font-semibold text-foreground">{p.name}</p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">{p.code}</p>
                          </div>
                          <span className="text-xs text-muted-foreground font-semibold bg-muted px-2 py-0.5 rounded">
                            {p.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h4 className="font-bold text-sm text-foreground">Danh sách sản phẩm nhập</h4>
                </div>
                {formItems.length === 0 ? (
                  <div className="py-16 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                    <AlertCircle size={24} className="text-muted-foreground/60" />
                    <span>Chưa có sản phẩm nào được chọn.</span>
                  </div>
                ) : (
                  <div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="bg-muted/30 border-b font-semibold text-muted-foreground">
                            <th className="p-3">Tên sản phẩm</th>
                            <th className="p-3 w-24">Số lượng</th>
                            <th className="p-3 w-32 text-right">Đơn giá nhập</th>
                            <th className="p-3 w-28">Số lô</th>
                            <th className="p-3 w-32">Hạn sử dụng</th>
                            <th className="p-3 text-center w-14"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {formItems.map((item, idx) => {
                            const prodInfo = products.find((p) => p.id === item.productId)
                            return (
                              <tr key={idx} className="hover:bg-muted/5 transition-colors">
                                <td className="p-3">
                                  <p className="font-semibold">{prodInfo?.name}</p>
                                  <p className="text-xs text-muted-foreground font-mono mt-0.5">{prodInfo?.code}</p>
                                </td>
                                <td className="p-3">
                                  <input
                                    type="number"
                                    min="1"
                                    required
                                    className="w-full px-2 py-1 border rounded text-sm text-center font-bold focus:outline-none"
                                    value={item.quantity}
                                    onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
                                  />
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
                                <td className="p-3">
                                  <input
                                    type="text"
                                    placeholder="Lô"
                                    className="w-full px-2 py-1 border rounded text-xs font-mono focus:outline-none"
                                    value={item.lotNumber}
                                    onChange={(e) => handleItemChange(idx, 'lotNumber', e.target.value)}
                                  />
                                </td>
                                <td className="p-3">
                                  <input
                                    type="date"
                                    className="w-full px-2 py-1 border rounded text-xs focus:outline-none"
                                    value={item.expiryDate}
                                    onChange={(e) => handleItemChange(idx, 'expiryDate', e.target.value)}
                                  />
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
                      <span>Tổng tiền hàng nhập:</span>
                      <span className="text-lg font-bold text-primary">{getTotalPrice().toLocaleString()} VNĐ</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Goods Receipt Details Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center bg-muted/20">
              <div>
                <span className="font-mono text-xs font-bold text-muted-foreground bg-background px-2 py-0.5 rounded border">
                  {selectedReceipt.receiptNo}
                </span>
                <h3 className="text-lg font-bold text-foreground mt-2">Chi tiết phiếu nhập kho</h3>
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
                  onClick={() => setSelectedReceipt(null)}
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
                  <p className="text-xs text-muted-foreground">Kho nhận hàng</p>
                  <p className="font-semibold mt-0.5">{selectedReceipt.warehouse.name} ({selectedReceipt.warehouse.code})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Nhà cung cấp</p>
                  <p className="font-semibold mt-0.5">{selectedReceipt.supplier?.name || 'Không có / Mua lẻ'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Thời gian nhập</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(selectedReceipt.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Người thực hiện</p>
                  <p className="font-semibold mt-0.5">{selectedReceipt.user.fullName}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-foreground">Danh mục hàng nhập chi tiết</h4>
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
                      {selectedReceipt.items.map((item, index) => (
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
                      {selectedReceipt.items.reduce((sum, item) => sum + item.quantity * item.price, 0).toLocaleString()} VNĐ
                    </span>
                  </div>
                </div>
              </div>

              {selectedReceipt.notes && (
                <div className="p-4 border rounded-lg bg-muted/10 text-sm text-muted-foreground">
                  <p className="font-bold text-xs text-foreground mb-1">Ghi chú phiếu nhập:</p>
                  <p>{selectedReceipt.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
