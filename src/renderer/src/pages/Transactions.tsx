import { useEffect, useState } from 'react'
import { 
  History, 
  Search, 
  Calendar, 
  ArrowDownRight, 
  ArrowUpRight, 
  SlidersHorizontal, 
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react'
import { exportToCSV } from '../lib/export'

interface TransactionProduct {
  id: number
  code: string
  name: string
  unit: string
}

interface StockTransaction {
  id: number
  warehouseId: number
  productId: number
  lotNumber: string | null
  type: 'IN' | 'OUT' | 'ADJUST'
  quantity: number
  referenceType: 'RECEIPT' | 'ISSUE' | 'TRANSFER' | 'TAKE'
  referenceId: number
  createdAt: string
  product: TransactionProduct
  warehouseName: string
  warehouseCode: string
  docNo: string
  userFullName: string
  details: string
}

interface Warehouse {
  id: number
  code: string
  name: string
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<StockTransaction[]>([])
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters State
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [selectedRefType, setSelectedRefType] = useState<string>('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [txData, whData] = await Promise.all([
        window.api.getTransactions(),
        window.api.getWarehouses()
      ])
      setTransactions(txData)
      setWarehouses(whData)
    } catch (err: any) {
      console.error(err)
      setError('Không thể tải nhật ký giao dịch kho.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Filter transactions logic
  const filteredTransactions = transactions.filter((t) => {
    // 1. Search Query (SKU, Product Name, DocNo)
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase()
      const matchProduct = t.product.name.toLowerCase().includes(q)
      const matchCode = t.product.code.toLowerCase().includes(q)
      const matchDoc = t.docNo.toLowerCase().includes(q)
      const matchLot = (t.lotNumber || '').toLowerCase().includes(q)
      if (!matchProduct && !matchCode && !matchDoc && !matchLot) {
        return false
      }
    }

    // 2. Warehouse Filter
    if (selectedWarehouseId !== 'all' && t.warehouseId !== Number(selectedWarehouseId)) {
      return false
    }

    // 3. Transaction Type (IN, OUT, ADJUST)
    if (selectedType !== 'all' && t.type !== selectedType) {
      return false
    }

    // 4. Reference Type (RECEIPT, ISSUE, TRANSFER, TAKE)
    if (selectedRefType !== 'all' && t.referenceType !== selectedRefType) {
      return false
    }

    // 5. Date filters
    if (startDate !== '') {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      if (new Date(t.createdAt) < start) return false
    }
    if (endDate !== '') {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      if (new Date(t.createdAt) > end) return false
    }

    return true
  })

  // Statistics today (from all transactions loaded)
  const getTodayStats = () => {
    const todayStr = new Date().toDateString()
    const todayTransactions = transactions.filter(
      (t) => new Date(t.createdAt).toDateString() === todayStr
    )

    const totalCount = todayTransactions.length
    const totalIn = todayTransactions
      .filter((t) => t.type === 'IN')
      .reduce((sum, t) => sum + Math.abs(t.quantity), 0)
    const totalOut = todayTransactions
      .filter((t) => t.type === 'OUT')
      .reduce((sum, t) => sum + Math.abs(t.quantity), 0)

    return { totalCount, totalIn, totalOut }
  }

  const todayStats = getTodayStats()

  // Export filtered list to Excel (CSV BOM UTF-8)
  const handleExportExcel = () => {
    if (filteredTransactions.length === 0) return

    const headers = [
      'Ngày giờ',
      'Loại biến động',
      'Mã kho',
      'Tên kho',
      'Mã sản phẩm (SKU)',
      'Tên sản phẩm',
      'Số lô (Lot Number)',
      'Số lượng',
      'Đơn vị tính',
      'Chứng từ liên kết',
      'Người thực hiện',
      'Mô tả chi tiết'
    ]

    const data = filteredTransactions.map((t) => [
      new Date(t.createdAt).toLocaleString('vi-VN'),
      t.type === 'IN' ? 'Nhập kho' : t.type === 'OUT' ? 'Xuất kho' : 'Cân kho/Kiểm kê',
      t.warehouseCode,
      t.warehouseName,
      t.product.code,
      t.product.name,
      t.lotNumber || '-',
      t.type === 'OUT' && t.quantity > 0 ? -t.quantity : t.quantity, // Format properly
      t.product.unit,
      t.docNo || 'N/A',
      t.userFullName,
      t.details
    ])

    exportToCSV('nhat-ky-kho.csv', headers, data)
  }

  // Clear all filters
  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedWarehouseId('all')
    setSelectedType('all')
    setSelectedRefType('all')
    setStartDate('')
    setEndDate('')
  }

  return (
    <div className="space-y-6">
      {/* Header action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-sm">
            Xem nhật ký biến động tồn kho chi tiết theo thời gian thực.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 border px-3 py-1.5 rounded-lg text-sm hover:bg-muted font-semibold transition-all bg-card"
          >
            <History size={15} />
            Tải lại
          </button>
          <button
            onClick={handleExportExcel}
            disabled={filteredTransactions.length === 0}
            className="flex items-center gap-1.5 border border-green-600 text-green-600 hover:bg-green-500/10 disabled:opacity-50 disabled:hover:bg-transparent px-3 py-1.5 rounded-lg text-sm font-semibold transition-all shadow-sm bg-card"
          >
            <FileSpreadsheet size={15} />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* Cards Statistics Today */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border bg-card p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-lg bg-blue-500/10 text-blue-500">
            <History size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Phát sinh hôm nay</p>
            <h3 className="text-2xl font-bold">{todayStats.totalCount} giao dịch</h3>
          </div>
        </div>
        <div className="border bg-card p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-lg bg-green-500/10 text-green-500">
            <ArrowDownRight size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Tổng nhập hôm nay</p>
            <h3 className="text-2xl font-bold text-green-600">+{todayStats.totalIn} sản phẩm</h3>
          </div>
        </div>
        <div className="border bg-card p-4 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-lg bg-orange-500/10 text-orange-500">
            <ArrowUpRight size={20} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Tổng xuất hôm nay</p>
            <h3 className="text-2xl font-bold text-orange-600">-{todayStats.totalOut} sản phẩm</h3>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div className="border bg-card p-5 rounded-xl shadow-sm space-y-4">
        <div className="flex items-center gap-2 font-semibold text-sm border-b pb-2">
          <SlidersHorizontal size={16} className="text-primary" />
          <span>Bộ lọc tìm kiếm nhật ký</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Search box */}
          <div className="col-span-1 sm:col-span-2 relative">
            <label className="text-xs text-muted-foreground font-medium block mb-1">Tìm kiếm nhanh</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SKU, tên SP, số lô, mã phiếu..."
                className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
              />
            </div>
          </div>

          {/* Warehouse */}
          <div>
            <label className="text-xs text-muted-foreground font-medium block mb-1">Kho hàng</label>
            <select
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
            >
              <option value="all">Tất cả kho</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code})
                </option>
              ))}
            </select>
          </div>

          {/* Type IN/OUT/ADJUST */}
          <div>
            <label className="text-xs text-muted-foreground font-medium block mb-1">Biến động</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
            >
              <option value="all">Tất cả loại</option>
              <option value="IN">Nhập kho (+)</option>
              <option value="OUT">Xuất kho (-)</option>
              <option value="ADJUST">Cân kho / Kiểm kê</option>
            </select>
          </div>

          {/* Ref Type */}
          <div>
            <label className="text-xs text-muted-foreground font-medium block mb-1">Chứng từ gốc</label>
            <select
              value={selectedRefType}
              onChange={(e) => setSelectedRefType(e.target.value)}
              className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background"
            >
              <option value="all">Tất cả chứng từ</option>
              <option value="RECEIPT">Phiếu nhập kho</option>
              <option value="ISSUE">Phiếu xuất kho</option>
              <option value="TRANSFER">Phiếu điều chuyển</option>
              <option value="TAKE">Phiếu kiểm kê</option>
            </select>
          </div>

          {/* Dates */}
          <div>
            <label className="text-xs text-muted-foreground font-medium block mb-1">Từ ngày</label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                <Calendar size={13} />
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-primary bg-background"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground font-medium block mb-1">Đến ngày</label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                <Calendar size={13} />
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full pl-8 pr-2 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-primary bg-background"
              />
            </div>
          </div>
        </div>

        {(searchQuery || selectedWarehouseId !== 'all' || selectedType !== 'all' || selectedRefType !== 'all' || startDate || endDate) && (
          <div className="flex justify-end pt-1">
            <button
              onClick={handleClearFilters}
              className="text-xs text-destructive hover:underline font-semibold"
            >
              Xóa bộ lọc lựa chọn
            </button>
          </div>
        )}
      </div>

      {/* Main Table */}
      <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium">Đang tải nhật ký giao dịch kho...</p>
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
        ) : filteredTransactions.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground space-y-2">
            <History size={36} className="mx-auto text-muted-foreground/50" />
            <p className="font-medium text-sm">Không tìm thấy giao dịch kho nào phù hợp với bộ lọc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground font-semibold uppercase border-b">
                  <th className="p-4 w-40">Ngày giờ</th>
                  <th className="p-4 w-28">Biến động</th>
                  <th className="p-4">Kho hàng</th>
                  <th className="p-4">Sản phẩm / SKU</th>
                  <th className="p-4 w-24 text-center">Số lô</th>
                  <th className="p-4 w-28 text-right">Số lượng</th>
                  <th className="p-4 w-36">Chứng từ</th>
                  <th className="p-4 w-32">Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredTransactions.map((t) => {
                  const qtyValue = t.type === 'OUT' && t.quantity > 0 ? -t.quantity : t.quantity
                  return (
                    <tr key={t.id} className="hover:bg-muted/15 transition-colors">
                      <td className="p-4 text-muted-foreground whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="p-4">
                        {t.type === 'IN' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-green-500/10 text-green-600 border border-green-500/20">
                            Nhập kho
                          </span>
                        )}
                        {t.type === 'OUT' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-orange-500/10 text-orange-600 border border-orange-500/20">
                            Xuất kho
                          </span>
                        )}
                        {t.type === 'ADJUST' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                            Cân kho
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <p className="font-semibold leading-none text-foreground">{t.warehouseName}</p>
                        <p className="text-[10px] text-muted-foreground mt-1 font-mono">{t.warehouseCode}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold leading-tight text-foreground">{t.product.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-1 font-mono">{t.product.code}</p>
                      </td>
                      <td className="p-4 text-center font-mono text-muted-foreground whitespace-nowrap">
                        {t.lotNumber || '-'}
                      </td>
                      <td className="p-4 text-right">
                        <span className={`font-bold ${
                          qtyValue > 0 
                            ? 'text-green-600' 
                            : qtyValue < 0 
                              ? 'text-orange-600' 
                              : 'text-muted-foreground'
                        }`}>
                          {qtyValue > 0 ? `+${qtyValue}` : qtyValue}
                        </span>{' '}
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {t.product.unit}
                        </span>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold font-mono leading-none text-foreground">{t.docNo || 'N/A'}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {t.referenceType === 'RECEIPT' && 'Phiếu Nhập'}
                          {t.referenceType === 'ISSUE' && 'Phiếu Xuất'}
                          {t.referenceType === 'TRANSFER' && 'Điều Chuyển'}
                          {t.referenceType === 'TAKE' && 'Kiểm Kê'}
                        </p>
                      </td>
                      <td className="p-4 whitespace-nowrap text-muted-foreground">
                        {t.userFullName}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && filteredTransactions.length > 0 && (
          <div className="bg-muted/10 p-3 border-t flex justify-between items-center text-xs text-muted-foreground">
            <span>Hiển thị {filteredTransactions.length} trên tổng số {transactions.length} giao dịch</span>
          </div>
        )}
      </div>
    </div>
  )
}
