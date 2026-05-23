import { useEffect, useState } from 'react'
import { Plus, MapPin, Layers, Info, Layers2, FileSpreadsheet } from 'lucide-react'
import { exportToCSV } from '../lib/export'

interface Warehouse {
  id: number
  code: string
  name: string
  address?: string
  notes?: string
  isActive: boolean
}

interface StockBalance {
  id: number
  warehouseId: number
  productId: number
  lotNumber?: string
  quantity: number
  product: {
    code: string
    name: string
    unit: string
    category?: {
      name: string
    }
  }
}

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])

  const handleExportExcel = () => {
    if (!selectedWarehouse || stockBalances.length === 0) return
    const headers = [
      'Mã sản phẩm (SKU)',
      'Tên sản phẩm',
      'Danh mục',
      'Số lô (Lot Number)',
      'Đơn vị tính',
      'Số lượng tồn kho'
    ]

    const data = stockBalances.map((sb) => [
      sb.product.code,
      sb.product.name,
      sb.product.category?.name || 'Chưa phân loại',
      sb.lotNumber || 'Mặc định',
      sb.product.unit,
      sb.quantity
    ])

    exportToCSV(`ton-kho-${selectedWarehouse.code.toLowerCase()}.csv`, headers, data)
  }
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null)
  const [stockBalances, setStockBalances] = useState<StockBalance[]>([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingStock, setLoadingStock] = useState(false)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [warehouseForm, setWarehouseForm] = useState({
    code: '',
    name: '',
    address: '',
    notes: '',
    isActive: true
  })

  const fetchWarehouses = async () => {
    setLoadingWarehouses(true)
    try {
      const data = await window.api.getWarehouses()
      setWarehouses(data)
      if (data.length > 0 && !selectedWarehouse) {
        setSelectedWarehouse(data[0])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingWarehouses(false)
    }
  }

  const fetchWarehouseStock = async (whId: number) => {
    setLoadingStock(true)
    try {
      const stock = await window.api.getWarehouseStock(whId)
      setStockBalances(stock)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingStock(false)
    }
  }

  useEffect(() => {
    fetchWarehouses()
  }, [])

  useEffect(() => {
    if (selectedWarehouse) {
      fetchWarehouseStock(selectedWarehouse.id)
    } else {
      setStockBalances([])
    }
  }, [selectedWarehouse])

  const handleOpenAddWarehouse = () => {
    setWarehouseForm({
      code: '',
      name: '',
      address: '',
      notes: '',
      isActive: true
    })
    setIsModalOpen(true)
  }

  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await window.api.createWarehouse(warehouseForm)
      setIsModalOpen(false)
      fetchWarehouses()
    } catch (err) {
      alert('Lỗi tạo kho hàng: ' + (err as Error).message)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Warehouses master list */}
      <div className="space-y-6">
        <div className="flex justify-between items-center bg-card p-4 rounded-xl border shadow-sm">
          <h3 className="font-bold text-base text-primary flex items-center gap-2">
            <Layers size={18} />
            Hệ thống nhà kho ({warehouses.length})
          </h3>
          <button
            onClick={handleOpenAddWarehouse}
            className="p-2 hover:bg-muted text-primary hover:text-primary/80 rounded-lg border transition-all"
            title="Thêm kho hàng mới"
          >
            <Plus size={16} />
          </button>
        </div>

        {loadingWarehouses ? (
          <p className="text-sm text-muted-foreground">Đang tải danh sách kho...</p>
        ) : warehouses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10">Chưa có kho hàng nào.</p>
        ) : (
          <div className="space-y-3">
            {warehouses.map((wh) => (
              <div
                key={wh.id}
                onClick={() => setSelectedWarehouse(wh)}
                className={`p-4 rounded-xl border shadow-sm cursor-pointer transition-all ${
                  selectedWarehouse?.id === wh.id
                    ? 'border-primary bg-primary/5 shadow-md'
                    : 'border-border bg-card hover:bg-muted/10'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-mono text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded">
                      {wh.code}
                    </span>
                    <h4 className="font-bold text-sm text-foreground mt-2">{wh.name}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      wh.isActive ? 'bg-green-500/10 text-green-700' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {wh.isActive ? 'Hoạt động' : 'Tạm ngưng'}
                  </span>
                </div>
                {wh.address && (
                  <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                    <MapPin size={12} className="shrink-0" />
                    <span className="truncate">{wh.address}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stock detail viewer inside selected warehouse */}
      <div className="lg:col-span-2 space-y-6">
        {selectedWarehouse ? (
          <div className="bg-card rounded-xl border shadow-sm overflow-hidden flex flex-col min-h-[400px]">
            {/* Header info */}
            <div className="p-6 border-b bg-muted/20 flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <h3 className="text-lg font-bold text-foreground">{selectedWarehouse.name}</h3>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                  <MapPin size={12} /> {selectedWarehouse.address || 'Không ghi nhận địa chỉ'}
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-3">
                {stockBalances.length > 0 && (
                  <button
                    onClick={handleExportExcel}
                    className="flex items-center gap-1.5 border border-green-600 text-green-600 hover:bg-green-500/10 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm bg-card"
                  >
                    <FileSpreadsheet size={14} />
                    Xuất Excel
                  </button>
                )}
                <div className="bg-background px-3 py-1.5 border rounded-lg text-xs text-center">
                  <p className="text-muted-foreground leading-none">Tổng số loại SP</p>
                  <p className="font-bold text-lg text-primary mt-1">
                    {new Set(stockBalances.map((sb) => sb.productId)).size}
                  </p>
                </div>
                <div className="bg-background px-3 py-1.5 border rounded-lg text-xs text-center">
                  <p className="text-muted-foreground leading-none">Tổng tồn kho</p>
                  <p className="font-bold text-lg text-primary mt-1">
                    {stockBalances.reduce((sum, sb) => sum + sb.quantity, 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Inventory table */}
            <div className="flex-1 overflow-auto">
              {loadingStock ? (
                <div className="py-24 text-center text-muted-foreground text-sm">Đang kiểm kê số lượng tồn kho...</div>
              ) : stockBalances.length === 0 ? (
                <div className="py-24 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
                  <Layers2 size={36} className="text-muted-foreground/60" />
                  <p className="text-sm">Nhà kho này hiện tại trống rỗng.</p>
                  <p className="text-xs text-muted-foreground/80 max-w-xs">
                    Hãy tạo phiếu nhập kho để bổ sung hàng hóa vào nhà kho này.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b font-semibold text-muted-foreground">
                      <th className="p-4 w-32">Mã sản phẩm</th>
                      <th className="p-4">Tên sản phẩm</th>
                      <th className="p-4">Danh mục</th>
                      <th className="p-4 w-32">Số lô (Lot No.)</th>
                      <th className="p-4 text-center w-24">Đơn vị</th>
                      <th className="p-4 text-right w-28">Số lượng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {stockBalances.map((sb) => (
                      <tr key={sb.id} className="hover:bg-muted/5 transition-colors">
                        <td className="p-4 font-mono text-xs font-semibold">{sb.product.code}</td>
                        <td className="p-4 font-semibold text-foreground">{sb.product.name}</td>
                        <td className="p-4 text-muted-foreground">{sb.product.category?.name || 'N/A'}</td>
                        <td className="p-4 font-mono text-xs text-muted-foreground">
                          {sb.lotNumber ? (
                            <span className="bg-muted px-1.5 py-0.5 rounded">{sb.lotNumber}</span>
                          ) : (
                            <span className="text-muted-foreground/40 italic">Mặc định</span>
                          )}
                        </td>
                        <td className="p-4 text-center text-muted-foreground">{sb.product.unit}</td>
                        <td className="p-4 text-right font-bold text-primary">{sb.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {selectedWarehouse.notes && (
              <div className="p-4 border-t bg-muted/10 text-xs text-muted-foreground flex gap-1.5">
                <Info size={14} className="shrink-0 text-muted-foreground/60" />
                <span>Ghi chú: {selectedWarehouse.notes}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-card rounded-xl border shadow-sm min-h-[400px] flex flex-col justify-center items-center text-muted-foreground">
            <Layers size={40} className="text-muted-foreground/40 mb-3" />
            <p className="text-sm">Vui lòng chọn hoặc thêm mới một kho hàng ở danh sách bên trái.</p>
          </div>
        )}
      </div>

      {/* Add warehouse modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-md w-full animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-lg font-bold text-primary">Tạo kho hàng mới</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-semibold"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleSaveWarehouse} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Mã kho *</label>
                <input
                  type="text"
                  required
                  placeholder="ví dụ: KHO-C"
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={warehouseForm.code}
                  onChange={(e) => setWarehouseForm({ ...warehouseForm, code: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Tên kho *</label>
                <input
                  type="text"
                  required
                  placeholder="ví dụ: Kho trung chuyển Long An"
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={warehouseForm.name}
                  onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Địa chỉ</label>
                <input
                  type="text"
                  placeholder="Địa chỉ chi tiết của nhà kho"
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={warehouseForm.address}
                  onChange={(e) => setWarehouseForm({ ...warehouseForm, address: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Ghi chú</label>
                <textarea
                  rows={3}
                  placeholder="Thông tin thêm về kho chứa"
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  value={warehouseForm.notes}
                  onChange={(e) => setWarehouseForm({ ...warehouseForm, notes: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isWarehouseActive"
                  className="rounded border-gray-300 focus:ring-primary h-4 w-4"
                  checked={warehouseForm.isActive}
                  onChange={(e) => setWarehouseForm({ ...warehouseForm, isActive: e.target.checked })}
                />
                <label htmlFor="isWarehouseActive" className="text-sm font-semibold text-foreground cursor-pointer">
                  Kích hoạt hoạt động kho hàng này
                </label>
              </div>

              <div className="p-4 border-t flex justify-end gap-3 pt-6 bg-card -mx-6 -mb-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-muted text-sm font-semibold transition-all"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
                >
                  Lưu nhà kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
