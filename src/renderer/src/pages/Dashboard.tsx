import { useEffect, useState } from 'react'
import { Package, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, RefreshCw, Activity, Calendar } from 'lucide-react'

interface RecentTransaction {
  id: number
  productId: number
  type: string // IN, OUT, ADJUST
  quantity: number
  referenceType: string // RECEIPT, ISSUE, TRANSFER, TAKE
  createdAt: string
  product: {
    name: string
    code: string
    unit: string
  }
}

interface LowStockProduct {
  id: number
  code: string
  name: string
  minStock: number
  currentStock: number
}

interface DashboardStats {
  totalProducts: number
  receiptsToday: number
  issuesToday: number
  lowStockCount: number
  recentTransactions: RecentTransaction[]
  lowStockList: LowStockProduct[]
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [expiringStock, setExpiringStock] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const [data, expiringData] = await Promise.all([
        window.api.getDashboardStats(),
        window.api.getExpiringStock()
      ])
      setStats(data)
      setExpiringStock(expiringData.filter(item => {
        const daysLeft = Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
        return daysLeft <= 90
      }))
    } catch (err: any) {
      console.error(err)
      setError('Không thể kết xuất dữ liệu thống kê từ hệ thống.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const statCards = stats
    ? [
        {
          title: 'Tổng sản phẩm',
          value: stats.totalProducts,
          icon: Package,
          color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
          desc: 'Các mặt hàng đang kinh doanh'
        },
        {
          title: 'Phiếu nhập hôm nay',
          value: stats.receiptsToday,
          icon: ArrowDownToLine,
          color: 'text-green-500 bg-green-500/10 border-green-500/20',
          desc: 'Số phiếu nhập kho hoàn thành'
        },
        {
          title: 'Phiếu xuất hôm nay',
          value: stats.issuesToday,
          icon: ArrowUpFromLine,
          color: 'text-orange-500 bg-orange-500/10 border-orange-500/20',
          desc: 'Số phiếu xuất kho hoàn thành'
        },
        {
          title: 'Cần bổ sung gấp',
          value: stats.lowStockCount,
          icon: AlertTriangle,
          color: stats.lowStockCount > 0 
            ? 'text-red-500 bg-red-500/10 border-red-500/20 animate-pulse' 
            : 'text-muted-foreground bg-muted border-transparent',
          desc: 'Mặt hàng có tồn kho < tối thiểu'
        }
      ]
    : []

  return (
    <div className="space-y-8">
      {/* Header action */}
      <div className="flex justify-between items-center">
        <div>
          <p className="text-muted-foreground text-sm">Chào mừng quay trở lại, đây là trạng thái kho hàng hiện tại.</p>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 border rounded-xl hover:bg-card active:bg-muted text-sm font-semibold transition-all disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Làm mới
        </button>
      </div>

      {loading && !stats ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw size={40} className="animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive text-center">
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchStats}
            className="mt-4 px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 text-sm font-medium transition-all"
          >
            Thử lại
          </button>
        </div>
      ) : stats ? (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((card, i) => {
              const Icon = card.icon
              return (
                <div
                  key={i}
                  className="bg-card p-6 rounded-2xl border shadow-sm flex flex-col justify-between relative overflow-hidden transition-all hover:shadow-md"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                      <h3 className="text-3xl font-extrabold tracking-tight mt-2">{card.value}</h3>
                    </div>
                    <div className={`p-3 rounded-xl border ${card.color}`}>
                      <Icon size={22} />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-4 border-t pt-3">{card.desc}</p>
                </div>
              )
            })}
          </div>

          {/* Details Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Transactions */}
            <div className="bg-card p-6 rounded-2xl border shadow-sm lg:col-span-2 flex flex-col">
              <div className="flex items-center gap-2 mb-6">
                <Activity size={20} className="text-primary" />
                <h3 className="font-bold text-lg text-primary">Lịch sử hoạt động gần đây</h3>
              </div>
              
              <div className="flex-1 overflow-auto max-h-96">
                {stats.recentTransactions.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-16">Chưa có giao dịch phát sinh</p>
                ) : (
                  <div className="divide-y divide-border">
                    {stats.recentTransactions.map((tx) => (
                      <div key={tx.id} className="py-4 flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm truncate">{tx.product.name}</p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                            <span>Mã: {tx.product.code}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {new Date(tx.createdAt).toLocaleString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                day: '2-digit',
                                month: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              tx.type === 'IN'
                                ? 'bg-green-500/10 text-green-600 border border-green-500/20'
                                : 'bg-orange-500/10 text-orange-600 border border-orange-500/20'
                            }`}
                          >
                            {tx.type === 'IN' ? 'Nhập kho' : 'Xuất kho'}
                          </span>
                          <span className="font-bold text-sm">
                            {tx.type === 'IN' ? '+' : '-'} {tx.quantity} {tx.product.unit}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Low Stock Alerts */}
            <div className="bg-card p-6 rounded-2xl border shadow-sm flex flex-col">
              <div className="flex items-center gap-2 mb-6">
                <AlertTriangle size={20} className="text-primary" />
                <h3 className="font-bold text-lg text-primary">Cảnh báo tồn kho</h3>
              </div>

              <div className="flex-1 overflow-auto max-h-96">
                {stats.lowStockList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="p-3 rounded-full bg-green-500/10 text-green-500 mb-3 border border-green-500/20">
                      <Package size={24} />
                    </div>
                    <p className="text-sm font-semibold text-green-600">Mọi thứ đều ổn!</p>
                    <p className="text-xs text-muted-foreground mt-1">Tất cả sản phẩm đều đủ số lượng.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {stats.lowStockList.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 rounded-xl border border-red-500/10 bg-red-500/5 hover:bg-red-500/10 transition-all"
                      >
                        <p className="font-semibold text-sm text-foreground">{p.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Mã: {p.code}</p>
                        <div className="flex justify-between items-center mt-3 text-xs">
                          <span className="text-muted-foreground">Tồn hiện tại:</span>
                          <span className="font-bold text-red-600">
                            {p.currentStock} (Min: {p.minStock})
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 mt-2 overflow-hidden">
                          <div
                            className="bg-red-500 h-1.5 rounded-full"
                            style={{
                              width: `${Math.min((p.currentStock / (p.minStock || 1)) * 100, 100)}%`
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Expiry Alerts Section */}
          <div className="bg-card p-6 rounded-2xl border shadow-sm flex flex-col mt-8">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <AlertTriangle size={20} className="text-red-500" />
                <h3 className="font-bold text-lg text-primary">Cảnh báo hạn sử dụng lô hàng (dưới 90 ngày)</h3>
              </div>
              <span className="text-xs text-muted-foreground">Sắp xếp theo hạn sử dụng tăng dần</span>
            </div>

            {expiringStock.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-12">Không có lô hàng nào sắp hết hạn hoặc quá hạn</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-muted/40 text-muted-foreground font-semibold uppercase border-b">
                      <th className="p-3">Sản phẩm</th>
                      <th className="p-3">Kho</th>
                      <th className="p-3">Số lô</th>
                      <th className="p-3 text-right">Tồn kho</th>
                      <th className="p-3">Hạn sử dụng</th>
                      <th className="p-3 w-40 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {expiringStock.map((item) => {
                      const daysLeft = Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                      let statusBadge: React.ReactNode = null
                      if (daysLeft < 0) {
                        statusBadge = <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-600 border border-red-500/20">Đã quá hạn ({Math.abs(daysLeft)} ngày)</span>
                      } else if (daysLeft <= 30) {
                        statusBadge = <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-600 border border-orange-500/20">Hết hạn trong {daysLeft} ngày</span>
                      } else {
                        statusBadge = <span className="inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 font-semibold">Hết hạn trong {daysLeft} ngày</span>
                      }

                      return (
                        <tr key={item.id} className="hover:bg-muted/15 transition-colors">
                          <td className="p-3">
                            <p className="font-semibold text-foreground">{item.productName}</p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{item.productCode}</p>
                          </td>
                          <td className="p-3 text-muted-foreground">
                            <p className="font-semibold leading-none">{item.warehouseName}</p>
                            <p className="text-[10px] font-mono mt-1">{item.warehouseCode}</p>
                          </td>
                          <td className="p-3 font-mono font-semibold text-muted-foreground">{item.lotNumber}</td>
                          <td className="p-3 text-right font-bold text-foreground">{item.quantity} {item.unit}</td>
                          <td className="p-3 font-semibold text-muted-foreground">{new Date(item.expiryDate).toLocaleDateString('vi-VN')}</td>
                          <td className="p-3 text-center">{statusBadge}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}
