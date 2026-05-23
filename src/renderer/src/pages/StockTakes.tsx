import { useEffect, useState } from 'react'
import { Plus, Search, Calendar, User, Eye, ArrowLeft, Loader2, ClipboardCheck, CheckCircle, AlertCircle, ArrowUp, ArrowDown, Printer } from 'lucide-react'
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

interface TakeItem {
  id?: number
  productId: number
  lotNumber?: string
  systemQuantity: number
  actualQuantity: number
  difference: number
  notes?: string
  product?: {
    code: string
    name: string
    unit: string
  }
}

interface StockTake {
  id: number
  takeNo: string
  warehouseId: number
  status: string // DRAFT, COMPLETED, CANCELLED
  notes?: string
  createdAt: string
  warehouse: Warehouse
  user: {
    fullName: string
  }
  items: TakeItem[]
}

export default function StockTakes() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')
  const { setPrint, clearPrint } = usePrintStore()

  const handlePrint = () => {
    if (!selectedTake) return
    setPrint('take', selectedTake)
    setTimeout(() => {
      window.print()
      clearPrint()
    }, 150)
  }
  const [takes, setTakes] = useState<StockTake[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)

  // Logged-in user
  const currentUser = useAuthStore((state) => state.user)

  // Details Modal State
  const [selectedTake, setSelectedTake] = useState<StockTake | null>(null)

  // Take Form State
  const [formTakeNo, setFormTakeNo] = useState('')
  const [formWarehouseId, setFormWarehouseId] = useState('')
  const [formNotes, setFormNotes] = useState('')

  // Selected warehouse's stock list
  const [loadingStock, setLoadingStock] = useState(false)

  // Audit items (one row per product + lot number combination)
  const [formItems, setFormItems] = useState<
    Array<{
      productId: number
      lotNumber: string
      productName: string
      productCode: string
      productUnit: string
      systemQuantity: number
      actualQuantity: number
      difference: number
      notes: string
    }>
  >([])

  // Search inside audit checklist
  const [filterQuery, setFilterQuery] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [takeData, whData] = await Promise.all([
        window.api.getTakes(),
        window.api.getWarehouses()
      ])
      setTakes(takeData)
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

  // Whenever selected warehouse changes in creation form, pull its current stock to populate the audit list
  useEffect(() => {
    if (viewMode === 'create' && formWarehouseId) {
      setLoadingStock(true)
      window.api.getWarehouseStock(Number(formWarehouseId))
        .then((stock: StockBalance[]) => {
          // Populate the audit list with current stock levels.
          // By default actualQuantity = systemQuantity, difference = 0.
          const initialItems = stock.map((s) => ({
            productId: s.productId,
            lotNumber: s.lotNumber || '',
            productName: s.product.name,
            productCode: s.product.code,
            productUnit: s.product.unit,
            systemQuantity: s.quantity,
            actualQuantity: s.quantity,
            difference: 0,
            notes: ''
          }))
          setFormItems(initialItems)
        })
        .catch(console.error)
        .finally(() => setLoadingStock(false))
    }
  }, [formWarehouseId, viewMode])

  const handleOpenCreate = () => {
    const now = new Date()
    const yyyymmdd = now.toISOString().split('T')[0].replace(/-/g, '')
    const random = Math.floor(100 + Math.random() * 900)
    setFormTakeNo(`TK-${yyyymmdd}-${random}`)
    setFormWarehouseId(warehouses[0]?.id.toString() || '')
    setFormNotes('')
    setFormItems([])
    setViewMode('create')
  }

  const handleActualQtyChange = (index: number, val: string) => {
    const updated = [...formItems]
    const actual = val === '' ? 0 : Number(val)
    
    updated[index].actualQuantity = actual < 0 ? 0 : actual
    updated[index].difference = updated[index].actualQuantity - updated[index].systemQuantity
    setFormItems(updated)
  }

  const handleItemNotesChange = (index: number, val: string) => {
    const updated = [...formItems]
    updated[index].notes = val
    setFormItems(updated)
  }

  const handleSaveTake = async (status: 'DRAFT' | 'COMPLETED') => {
    if (!formWarehouseId) {
      alert('Vui lòng chọn nhà kho cần kiểm kê.')
      return
    }

    if (status === 'COMPLETED' && !confirm('Bạn có chắc chắn muốn HOÀN THÀNH phiếu kiểm kê? Số lượng tồn kho hệ thống sẽ bị điều chỉnh trực tiếp về đúng với thực tế đã điền.')) {
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        takeNo: formTakeNo,
        warehouseId: Number(formWarehouseId),
        notes: formNotes,
        createdBy: currentUser?.id || 1,
        status,
        items: formItems.map((item) => ({
          productId: item.productId,
          lotNumber: item.lotNumber || null,
          systemQuantity: item.systemQuantity,
          actualQuantity: item.actualQuantity,
          difference: item.difference,
          notes: item.notes || null
        }))
      }

      await window.api.createTake(payload)
      setViewMode('list')
      fetchData()
    } catch (err) {
      alert('Lỗi lưu phiếu kiểm kê: ' + (err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filter list rows based on search filter input
  const filteredItems = formItems.filter(
    (item) =>
      item.productName.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.productCode.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.lotNumber.toLowerCase().includes(filterQuery.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {viewMode === 'list' ? (
        <>
          {/* List Header */}
          <div className="flex justify-between items-center bg-card p-4 rounded-xl border shadow-sm">
            <h3 className="font-bold text-base text-primary flex items-center gap-2">
              <ClipboardCheck size={18} />
              Quản lý Kiểm Kê Kho
            </h3>
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
            >
              <Plus size={16} />
              Tạo phiếu kiểm kê
            </button>
          </div>

          {/* Takes List */}
          <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Đang tải lịch sử kiểm kê...</div>
            ) : takes.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Chưa có phiếu kiểm kê nào được tạo.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                      <th className="p-4 w-36">Mã phiếu</th>
                      <th className="p-4">Ngày kiểm kê</th>
                      <th className="p-4">Nhà kho kiểm kê</th>
                      <th className="p-4 text-center w-28">Tổng mặt hàng</th>
                      <th className="p-4 text-center w-36">Tổng chênh lệch</th>
                      <th className="p-4">Người lập phiếu</th>
                      <th className="p-4 text-center w-28">Trạng thái</th>
                      <th className="p-4 text-center w-24">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {takes.map((t) => {
                      const totalDiff = t.items.reduce((sum, item) => sum + item.difference, 0)
                      return (
                        <tr key={t.id} className="hover:bg-muted/10 transition-colors">
                          <td className="p-4 font-mono text-xs font-semibold text-primary">{t.takeNo}</td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar size={13} />
                              {new Date(t.createdAt).toLocaleString('vi-VN', {
                                dateStyle: 'short',
                                timeStyle: 'short'
                              })}
                            </span>
                          </td>
                          <td className="p-4 font-semibold">{t.warehouse.name}</td>
                          <td className="p-4 text-center font-semibold">{t.items.length}</td>
                          <td className="p-4 text-center">
                            {totalDiff > 0 ? (
                              <span className="text-green-600 font-bold flex items-center justify-center gap-0.5 text-xs bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full w-fit mx-auto">
                                <ArrowUp size={11} />+{totalDiff}
                              </span>
                            ) : totalDiff < 0 ? (
                              <span className="text-red-600 font-bold flex items-center justify-center gap-0.5 text-xs bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full w-fit mx-auto">
                                <ArrowDown size={11} />{totalDiff}
                              </span>
                            ) : (
                              <span className="text-muted-foreground font-bold text-xs bg-muted border px-2 py-0.5 rounded-full w-fit mx-auto">
                                Khớp tồn
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User size={13} />
                              {t.user.fullName}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                t.status === 'COMPLETED'
                                  ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                  : t.status === 'DRAFT'
                                    ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/20'
                                    : 'bg-red-500/10 text-red-600 border border-red-500/20'
                              }`}
                            >
                              {t.status === 'COMPLETED' ? 'Đã cân kho' : t.status === 'DRAFT' ? 'Lưu nháp' : 'Đã hủy'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => setSelectedTake(t)}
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
        /* Take Creation Form View */
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-card p-4 rounded-xl border shadow-sm">
            <button
              onClick={() => setViewMode('list')}
              className="p-2 hover:bg-muted rounded-lg border text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={16} />
            </button>
            <h3 className="font-bold text-base text-primary">Tạo phiếu kiểm kê kho</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left metadata form */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h4 className="font-bold text-sm text-foreground border-b pb-2 mb-3">Thông tin phiếu kiểm kê</h4>
              
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Số phiếu (Hệ thống tự tạo)</label>
                <input
                  type="text"
                  disabled
                  className="w-full px-3 py-2 border rounded-lg bg-muted text-sm font-mono text-muted-foreground"
                  value={formTakeNo}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Chọn nhà kho kiểm kê *</label>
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
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Ghi chú kiểm kê</label>
                <textarea
                  rows={3}
                  placeholder="Nhập lý do kiểm kho hoặc mô tả tổng quát..."
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>

              <div className="pt-4 border-t space-y-2">
                <button
                  type="button"
                  disabled={isSubmitting || formItems.length === 0}
                  onClick={() => handleSaveTake('COMPLETED')}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl hover:bg-primary/90 font-semibold text-sm transition-all shadow flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
                  Hoàn thành & Cân kho
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || formItems.length === 0}
                  onClick={() => handleSaveTake('DRAFT')}
                  className="w-full border py-2 rounded-xl hover:bg-muted font-semibold text-sm text-muted-foreground hover:text-foreground transition-all flex items-center justify-center gap-2"
                >
                  Lưu bản nháp
                </button>
              </div>
            </div>

            {/* Right product items audit table */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b pb-2 mb-3 gap-2">
                  <h4 className="font-bold text-sm text-foreground">Bảng kiểm kê chi tiết</h4>
                  <div className="relative max-w-xs w-full shrink-0">
                    <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Lọc nhanh danh sách kiểm..."
                      className="w-full pl-8 pr-3 py-1.5 border rounded-lg bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                      value={filterQuery}
                      onChange={(e) => setFilterQuery(e.target.value)}
                    />
                  </div>
                </div>

                {loadingStock ? (
                  <div className="py-20 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                    <Loader2 className="animate-spin" size={16} />
                    <span>Đang nạp dữ liệu tồn kho hiện tại...</span>
                  </div>
                ) : formItems.length === 0 ? (
                  <div className="py-20 text-center text-muted-foreground text-sm flex flex-col items-center justify-center gap-2">
                    <AlertCircle size={24} className="text-muted-foreground/60" />
                    <span>Không tìm thấy sản phẩm nào trong kho được chọn.</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="bg-muted/40 border-b font-semibold text-muted-foreground text-xs">
                          <th className="p-3">Sản phẩm / Mã</th>
                          <th className="p-3 w-24">Số lô</th>
                          <th className="p-3 w-28 text-center bg-blue-500/5">Tồn hệ thống</th>
                          <th className="p-3 w-28 text-center bg-yellow-500/5">Tồn thực tế</th>
                          <th className="p-3 w-24 text-center">Chênh lệch</th>
                          <th className="p-3">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredItems.map((item, idx) => {
                          const globalIdx = formItems.findIndex((x) => x.productId === item.productId && x.lotNumber === item.lotNumber)
                          return (
                            <tr key={idx} className="hover:bg-muted/5 transition-colors">
                              <td className="p-3">
                                <p className="font-semibold text-xs">{item.productName}</p>
                                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{item.productCode}</p>
                              </td>
                              <td className="p-3 text-xs font-mono text-muted-foreground">
                                {item.lotNumber ? (
                                  <span className="bg-muted px-1 py-0.5 rounded text-[10px]">{item.lotNumber}</span>
                                ) : (
                                  <span className="italic text-[10px] text-muted-foreground/50">Mặc định</span>
                                )}
                              </td>
                              <td className="p-3 text-center font-bold text-blue-600 bg-blue-500/5">
                                {item.systemQuantity} {item.productUnit}
                              </td>
                              <td className="p-3 text-center bg-yellow-500/5">
                                <input
                                  type="number"
                                  min="0"
                                  className="w-20 px-2 py-1 border rounded text-xs text-center font-bold focus:outline-none"
                                  value={item.actualQuantity}
                                  onChange={(e) => handleActualQtyChange(globalIdx, e.target.value)}
                                />
                              </td>
                              <td className="p-3 text-center">
                                {item.difference > 0 ? (
                                  <span className="text-green-600 font-bold text-xs bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">
                                    +{item.difference}
                                  </span>
                                ) : item.difference < 0 ? (
                                  <span className="text-red-600 font-bold text-xs bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                                    {item.difference}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground font-medium text-[11px] bg-muted px-2 py-0.5 rounded-full">
                                    0
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                <input
                                  type="text"
                                  placeholder="Ghi chú chênh lệch..."
                                  className="w-full px-2 py-1 border rounded text-xs focus:outline-none"
                                  value={item.notes}
                                  onChange={(e) => handleItemNotesChange(globalIdx, e.target.value)}
                                />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stock Take Details Modal */}
      {selectedTake && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center bg-muted/20">
              <div>
                <span className="font-mono text-xs font-bold text-muted-foreground bg-background px-2 py-0.5 rounded border">
                  {selectedTake.takeNo}
                </span>
                <h3 className="text-lg font-bold text-foreground mt-2">Chi tiết phiếu kiểm kê kho</h3>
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
                  onClick={() => setSelectedTake(null)}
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
                  <p className="text-xs text-muted-foreground">Kho kiểm kê</p>
                  <p className="font-semibold mt-0.5">{selectedTake.warehouse.name} ({selectedTake.warehouse.code})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Thời gian kiểm kê</p>
                  <p className="font-semibold mt-0.5">
                    {new Date(selectedTake.createdAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Người kiểm kê</p>
                  <p className="font-semibold mt-0.5">{selectedTake.user.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Trạng thái</p>
                  <p className="font-bold text-green-600 mt-0.5">
                    {selectedTake.status === 'COMPLETED' ? 'Đã hoàn thành cân kho' : 'Bản nháp'}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-foreground">Danh sách chênh lệch kiểm kê chi tiết</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3 text-center">Số lô</th>
                        <th className="p-3 text-center w-24">Tồn hệ thống</th>
                        <th className="p-3 text-center w-24">Tồn thực tế</th>
                        <th className="p-3 text-center w-28">Chênh lệch</th>
                        <th className="p-3">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {selectedTake.items.map((item, index) => (
                        <tr key={index} className="hover:bg-muted/5 text-xs">
                          <td className="p-3">
                            <p className="font-semibold">{item.product?.name}</p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{item.product?.code}</p>
                          </td>
                          <td className="p-3 text-center">
                            {item.lotNumber ? (
                              <span className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-mono">{item.lotNumber}</span>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="p-3 text-center">{item.systemQuantity} {item.product?.unit}</td>
                          <td className="p-3 text-center font-bold">{item.actualQuantity} {item.product?.unit}</td>
                          <td className="p-3 text-center">
                            {item.difference > 0 ? (
                              <span className="text-green-600 font-bold bg-green-500/10 px-2 py-0.5 rounded-full">
                                +{item.difference}
                              </span>
                            ) : item.difference < 0 ? (
                              <span className="text-red-600 font-bold bg-red-500/10 px-2 py-0.5 rounded-full">
                                {item.difference}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">0</span>
                            )}
                          </td>
                          <td className="p-3 text-muted-foreground">{item.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedTake.notes && (
                <div className="p-4 border rounded-lg bg-muted/10 text-sm text-muted-foreground">
                  <p className="font-bold text-xs text-foreground mb-1">Ghi chú chung:</p>
                  <p>{selectedTake.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
