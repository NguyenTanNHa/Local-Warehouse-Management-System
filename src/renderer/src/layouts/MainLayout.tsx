import { Outlet, Link, useLocation } from 'react-router-dom'
import { Package, Home, ArrowDownToLine, ArrowUpFromLine, Layers, LogOut, User as UserIcon, ArrowLeftRight, ClipboardCheck, History, Users, SlidersHorizontal } from 'lucide-react'
import { useAuthStore, usePrintStore } from '../lib/store'
import { useRef, useEffect } from 'react'
import JsBarcode from 'jsbarcode'

interface BarcodeProps {
  value: string
  format?: string
  width?: number
  height?: number
  displayValue?: boolean
  fontSize?: number
}

function Barcode({ value, format = 'CODE128', width = 1.2, height = 35, displayValue = true, fontSize = 9 }: BarcodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      try {
        JsBarcode(canvasRef.current, value, {
          format,
          width,
          height,
          displayValue,
          fontSize,
          margin: 0
        })
      } catch (e) {
        console.error('Barcode render error:', e)
      }
    }
  }, [value, format, width, height, displayValue, fontSize])

  return <canvas ref={canvasRef} className="max-w-full" />
}

export default function MainLayout() {
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const { printType, printData } = usePrintStore()

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val)
  }

  const menuItems = [
    { name: 'Tổng quan', path: '/dashboard', icon: Home },
    { name: 'Sản phẩm', path: '/products', icon: Package },
    { name: 'Kho', path: '/warehouses', icon: Layers },
    { name: 'Nhập kho', path: '/receipts', icon: ArrowDownToLine },
    { name: 'Xuất kho', path: '/issues', icon: ArrowUpFromLine },
    { name: 'Điều chuyển', path: '/transfers', icon: ArrowLeftRight },
    { name: 'Kiểm kê', path: '/takes', icon: ClipboardCheck },
    { name: 'Nhật ký Kho', path: '/transactions', icon: History },
    { name: 'Đối tác', path: '/partners', icon: Users },
    { name: 'Thành viên', path: '/users', icon: UserIcon, isAdminOnly: true },
    { name: 'Thiết lập', path: '/settings', icon: SlidersHorizontal }
  ]

  const filteredMenuItems = menuItems.filter((item) => {
    if (item.isAdminOnly && !user?.roles.includes('Admin')) {
      return false
    }
    return true
  })

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b font-bold text-lg text-primary">
          WareGo
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname.startsWith(item.path)
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive 
                    ? 'bg-primary/10 text-primary font-medium' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t space-y-3">
          {user && (
            <div className="px-3 py-2 bg-muted/30 rounded-lg flex items-center gap-3">
              <div className="p-1.5 rounded-full bg-primary/10 text-primary">
                <UserIcon size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate leading-tight">{user.fullName}</p>
                <p className="text-xs text-muted-foreground truncate leading-none mt-1">
                  {user.roles.join(', ')}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-destructive hover:bg-destructive/10 transition-colors text-left"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b bg-card flex items-center px-8 shadow-sm z-10">
          <h2 className="text-xl font-semibold">
            {menuItems.find(m => location.pathname.startsWith(m.path))?.name || 'WareGo'}
          </h2>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-muted/10">
          <Outlet />
        </div>
      </main>

      {/* Hidden print section */}
      {printType && printData && (
        <div id="print-section" className="hidden print:block p-8 font-sans text-black bg-white">
          {printType === 'barcode' ? (
            <div className="grid grid-cols-3 gap-6">
              {Array.from({ length: printData.quantity }).map((_, idx) => (
                <div key={idx} className="border border-dashed border-gray-400 p-4 rounded flex flex-col items-center justify-between h-40 bg-white text-center w-full page-break-inside-avoid shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wide truncate w-full">{printData.product.name}</p>
                  <div className="my-1 flex items-center justify-center">
                    <Barcode value={printData.product.barcode || printData.product.code} height={35} width={1.2} fontSize={9} />
                  </div>
                  <div className="flex justify-between items-center w-full mt-1 border-t border-gray-200 pt-1 text-[10px]">
                    <span className="font-mono text-gray-500">{printData.product.code}</span>
                    <span className="font-bold text-black">{formatCurrency(printData.product.sellingPrice)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="flex justify-between items-start border-b pb-4 mb-6">
                <div>
                  <h1 className="text-xl font-bold uppercase">Hệ thống Quản lý Kho WareGo</h1>
                  <p className="text-xs text-gray-500">Hệ thống quản lý kho hàng nội bộ tối ưu</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold">Mã chứng từ: <span className="font-mono">{printData.receiptNo || printData.issueNo || printData.transferNo || printData.takeNo}</span></p>
                  <p className="text-xs text-gray-500">Ngày lập: {new Date(printData.createdAt).toLocaleString('vi-VN')}</p>
                </div>
              </div>

              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold uppercase tracking-wider">
                  {printType === 'receipt' && 'Phiếu Nhập Kho'}
                  {printType === 'issue' && 'Phiếu Xuất Kho'}
                  {printType === 'transfer' && 'Phiếu Điều Chuyển Kho'}
                  {printType === 'take' && 'Phiếu Kiểm Kê Kho'}
                </h2>
                <p className="text-xs italic text-gray-500 mt-1">Trạng thái: {printData.status}</p>
              </div>

              {/* Info blocks */}
              <div className="grid grid-cols-2 gap-6 text-sm mb-6 bg-gray-50 p-4 rounded border">
                {printType === 'receipt' && (
                  <>
                    <div>
                      <p className="font-semibold">Nhà kho nhận:</p>
                      <p>{printData.warehouse?.name} ({printData.warehouse?.code})</p>
                    </div>
                    <div>
                      <p className="font-semibold">Nhà cung cấp:</p>
                      <p>{printData.supplier?.name} ({printData.supplier?.code || 'N/A'})</p>
                    </div>
                  </>
                )}
                {printType === 'issue' && (
                  <>
                    <div>
                      <p className="font-semibold">Nhà kho xuất:</p>
                      <p>{printData.warehouse?.name} ({printData.warehouse?.code})</p>
                    </div>
                    <div>
                      <p className="font-semibold">Khách hàng:</p>
                      <p>{printData.customer?.name} ({printData.customer?.code || 'N/A'})</p>
                    </div>
                  </>
                )}
                {printType === 'transfer' && (
                  <>
                    <div>
                      <p className="font-semibold">Kho đi (Xuất):</p>
                      <p>{printData.fromWarehouse?.name} ({printData.fromWarehouse?.code})</p>
                    </div>
                    <div>
                      <p className="font-semibold">Kho đến (Nhận):</p>
                      <p>{printData.toWarehouse?.name} ({printData.toWarehouse?.code})</p>
                    </div>
                  </>
                )}
                {printType === 'take' && (
                  <>
                    <div>
                      <p className="font-semibold">Kho kiểm kê:</p>
                      <p>{printData.warehouse?.name} ({printData.warehouse?.code})</p>
                    </div>
                    <div>
                      <p className="font-semibold">Người kiểm kê:</p>
                      <p>{printData.user?.fullName}</p>
                    </div>
                  </>
                )}
                <div className="col-span-2 border-t pt-2 mt-2">
                  <p className="text-xs text-gray-500">Người tạo phiếu: {printData.user?.fullName || 'Hệ thống'}</p>
                  {printData.notes && <p className="text-xs text-gray-500 mt-1">Ghi chú: {printData.notes}</p>}
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-left text-xs border-collapse border border-gray-300 mb-8">
                <thead>
                  <tr className="bg-gray-100 text-gray-700 uppercase font-semibold">
                    <th className="border border-gray-300 p-2 text-center w-12">STT</th>
                    <th className="border border-gray-300 p-2">Sản phẩm / SKU</th>
                    <th className="border border-gray-300 p-2 text-center w-24">Số lô</th>
                    {printType === 'take' ? (
                      <>
                        <th className="border border-gray-300 p-2 text-center w-24">Tồn hệ thống</th>
                        <th className="border border-gray-300 p-2 text-center w-24">Thực tế</th>
                        <th className="border border-gray-300 p-2 text-center w-24">Chênh lệch</th>
                      </>
                    ) : (
                      <>
                        <th className="border border-gray-300 p-2 text-center w-24">Số lượng</th>
                        {(printType === 'receipt' || printType === 'issue') && (
                          <>
                            <th className="border border-gray-300 p-2 text-right w-28">Đơn giá</th>
                            <th className="border border-gray-300 p-2 text-right w-32">Thành tiền</th>
                          </>
                        )}
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {printData.items?.map((item: any, idx: number) => {
                    const totalVal = (printType === 'receipt' || printType === 'issue') ? (item.quantity * item.price) : 0
                    return (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-300 p-2 text-center">{idx + 1}</td>
                        <td className="border border-gray-300 p-2">
                          <p className="font-semibold">{item.product?.name}</p>
                          <p className="text-[10px] text-gray-500 font-mono">{item.product?.code}</p>
                        </td>
                        <td className="border border-gray-300 p-2 text-center font-mono">{item.lotNumber || '-'}</td>
                        {printType === 'take' ? (
                          <>
                            <td className="border border-gray-300 p-2 text-center">{item.systemQuantity} {item.product?.unit}</td>
                            <td className="border border-gray-300 p-2 text-center font-bold">{item.actualQuantity} {item.product?.unit}</td>
                            <td className="border border-gray-300 p-2 text-center font-semibold">
                              {item.difference > 0 ? `+${item.difference}` : item.difference}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="border border-gray-300 p-2 text-center">{item.quantity} {item.product?.unit}</td>
                            {(printType === 'receipt' || printType === 'issue') && (
                              <>
                                <td className="border border-gray-300 p-2 text-right">{formatCurrency(item.price)}</td>
                                <td className="border border-gray-300 p-2 text-right font-bold">{formatCurrency(totalVal)}</td>
                              </>
                            )}
                          </>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              {/* Grand total for Receipts/Issues */}
              {(printType === 'receipt' || printType === 'issue') && (
                <div className="text-right text-sm font-bold mb-8">
                  <p>Tổng giá trị thanh toán: <span className="text-base text-black">{formatCurrency(
                    printData.items?.reduce((sum: number, item: any) => sum + (item.quantity * item.price), 0) || 0
                  )}</span></p>
                </div>
              )}

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-4 text-center text-xs mt-12 pt-8 border-t border-dashed">
                <div>
                  <p className="font-bold">Người lập phiếu</p>
                  <p className="text-gray-400 mt-1">(Ký, ghi rõ họ tên)</p>
                  <p className="mt-12 font-semibold">{printData.user?.fullName || ''}</p>
                </div>
                <div>
                  <p className="font-bold">Thủ kho</p>
                  <p className="text-gray-400 mt-1">(Ký, ghi rõ họ tên)</p>
                  <p className="mt-12"></p>
                </div>
                <div>
                  <p className="font-bold">
                    {printType === 'receipt' && 'Người giao hàng'}
                    {printType === 'issue' && 'Người nhận hàng'}
                    {printType === 'transfer' && 'Người vận chuyển'}
                    {printType === 'take' && 'Trưởng ban kiểm kê'}
                  </p>
                  <p className="text-gray-400 mt-1">(Ký, ghi rõ họ tên)</p>
                  <p className="mt-12"></p>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
