import { useState } from 'react'
import { 
  Database, 
  Download, 
  Upload, 
  AlertTriangle, 
  CheckCircle2, 
  Settings as SettingsIcon,
  Info,
  ShieldCheck,
  Server
} from 'lucide-react'

export default function Settings() {
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [restoreStatus, setRestoreStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [loading, setLoading] = useState(false)

  const handleBackup = async () => {
    setBackupStatus(null)
    setLoading(true)
    try {
      const res = await window.api.backupDatabase()
      if (res.success) {
        setBackupStatus({
          type: 'success',
          message: `Sao lưu cơ sở dữ liệu thành công! Bản sao lưu được lưu tại: ${res.filePath}`
        })
      } else if (!res.cancelled) {
        setBackupStatus({
          type: 'error',
          message: `Lỗi sao lưu: ${res.error || 'Không xác định'}`
        })
      }
    } catch (err: any) {
      console.error(err)
      setBackupStatus({
        type: 'error',
        message: `Lỗi kết nối IPC: ${err.message || err}`
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRestore = async () => {
    setRestoreStatus(null)
    
    const doubleCheck = window.confirm(
      'CẢNH BÁO NGUY HIỂM:\n\nKhôi phục dữ liệu sẽ GHI ĐÈ HOÀN TOÀN cơ sở dữ liệu hiện tại của hệ thống. Dữ liệu hiện có sẽ bị xóa và thay thế.\n\nBạn có chắc chắn muốn tiếp tục khôi phục?'
    )
    if (!doubleCheck) return

    setLoading(true)
    try {
      const res = await window.api.restoreDatabase()
      if (res.success) {
        setRestoreStatus({
          type: 'success',
          message: 'Khôi phục cơ sở dữ liệu thành công! Hệ thống sẽ tự động tải lại dữ liệu trong 2 giây...'
        })
        // Reload application to reset Prisma client state and render fresh DB records
        setTimeout(() => {
          window.location.reload()
        }, 2000)
      } else if (!res.cancelled) {
        setRestoreStatus({
          type: 'error',
          message: `Lỗi khôi phục: ${res.error || 'Không xác định'}`
        })
      }
    } catch (err: any) {
      console.error(err)
      setRestoreStatus({
        type: 'error',
        message: `Lỗi kết nối IPC: ${err.message || err}`
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Title block */}
      <div>
        <p className="text-sm text-muted-foreground">Cấu hình các tham số hệ thống, sao lưu cơ sở dữ liệu cục bộ và kiểm tra thông tin phiên bản.</p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column: Backup / Restore */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Database management section */}
          <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b bg-muted/20 flex items-center gap-2">
              <Database className="text-primary" size={18} />
              <h3 className="font-bold text-sm">Quản lý Cơ sở dữ liệu & Sao lưu</h3>
            </div>
            
            <div className="p-6 space-y-6">
              <p className="text-xs text-muted-foreground leading-relaxed">
                WMS Local sử dụng cơ sở dữ liệu SQLite được lưu trữ trực tiếp trên thiết bị của bạn. Bạn nên thường xuyên tạo các bản sao lưu (backup) để đề phòng sự cố phần cứng hoặc lỗi hệ điều hành.
              </p>

              {/* Status messages */}
              {backupStatus && (
                <div className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-xs ${
                  backupStatus.type === 'success' 
                    ? 'bg-green-500/10 border-green-500/20 text-green-600' 
                    : 'bg-destructive/10 border-destructive/20 text-destructive'
                }`}>
                  {backupStatus.type === 'success' ? (
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  )}
                  <span className="font-medium break-all">{backupStatus.message}</span>
                </div>
              )}

              {restoreStatus && (
                <div className={`flex items-start gap-2.5 p-3.5 rounded-lg border text-xs ${
                  restoreStatus.type === 'success' 
                    ? 'bg-green-500/10 border-green-500/20 text-green-600 animate-pulse' 
                    : 'bg-destructive/10 border-destructive/20 text-destructive'
                }`}>
                  {restoreStatus.type === 'success' ? (
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  )}
                  <span className="font-medium break-all">{restoreStatus.message}</span>
                </div>
              )}

              {/* Action buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={handleBackup}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/95 disabled:opacity-50 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
                >
                  <Download size={16} />
                  {loading ? 'Đang xử lý...' : 'Sao lưu Cơ sở dữ liệu'}
                </button>

                <button
                  onClick={handleRestore}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 border border-destructive text-destructive hover:bg-destructive/10 disabled:opacity-50 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm bg-card"
                >
                  <Upload size={16} />
                  {loading ? 'Đang xử lý...' : 'Khôi phục từ File'}
                </button>
              </div>

              {/* WARNING BOX */}
              <div className="flex gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-600 text-xs">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Cảnh báo quan trọng khi khôi phục:</p>
                  <ul className="list-disc pl-4 space-y-1 text-muted-foreground leading-normal">
                    <li>Hệ thống sẽ ghi đè tệp tin cơ sở dữ liệu hiện tại ngay lập tức.</li>
                    <li>Mọi dữ liệu chưa được sao lưu sẽ bị biến mất vĩnh viễn.</li>
                    <li>Sau khi khôi phục, hệ thống sẽ tự động tải lại (Reload) giao diện để làm mới dữ liệu.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* System Settings Cards */}
          <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b bg-muted/20 flex items-center gap-2">
              <SettingsIcon className="text-primary" size={18} />
              <h3 className="font-bold text-sm">Cài đặt Hiển thị & Định dạng</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground font-semibold block mb-1">Đơn vị tiền tệ</label>
                  <select 
                    disabled 
                    className="w-full px-3 py-1.5 border rounded-lg text-sm bg-muted/50 cursor-not-allowed text-muted-foreground font-semibold"
                  >
                    <option>Việt Nam Đồng (VND)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-semibold block mb-1">Múi giờ hệ thống</label>
                  <select 
                    disabled 
                    className="w-full px-3 py-1.5 border rounded-lg text-sm bg-muted/50 cursor-not-allowed text-muted-foreground font-semibold"
                  >
                    <option>Asia/Ho_Chi_Minh (GMT+7)</option>
                  </select>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground italic">
                * Các cài đặt hiển thị này được cấu hình tự động dựa trên môi trường hệ thống.
              </p>
            </div>
          </div>

        </div>

        {/* Right column: System info */}
        <div className="space-y-6">
          
          {/* Information Card */}
          <div className="border bg-card rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b bg-muted/20 flex items-center gap-2">
              <Info className="text-primary" size={18} />
              <h3 className="font-bold text-sm">Thông tin phần mềm</h3>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs py-1 border-b">
                  <span className="text-muted-foreground font-medium">Tên ứng dụng:</span>
                  <span className="font-bold text-foreground">WareGo</span>
                </div>
                <div className="flex justify-between items-center text-xs py-1 border-b">
                  <span className="text-muted-foreground font-medium">Phiên bản:</span>
                  <span className="font-bold font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">v1.1.0-stable</span>
                </div>
                <div className="flex justify-between items-center text-xs py-1 border-b">
                  <span className="text-muted-foreground font-medium">Loại ứng dụng:</span>
                  <span className="font-semibold text-foreground">Electron Desktop</span>
                </div>
                <div className="flex justify-between items-center text-xs py-1 border-b">
                  <span className="text-muted-foreground font-medium">Hệ cơ sở dữ liệu:</span>
                  <span className="font-semibold text-foreground flex items-center gap-1">
                    <Server size={12} className="text-blue-500" /> SQLite 3
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs py-1">
                  <span className="text-muted-foreground font-medium">ORM Engine:</span>
                  <span className="font-semibold text-foreground">Prisma Client</span>
                </div>
              </div>

              <div className="bg-muted/30 p-3 rounded-lg border flex gap-2.5">
                <ShieldCheck size={20} className="text-green-500 shrink-0" />
                <div className="text-[11px] leading-relaxed text-muted-foreground">
                  <span className="font-semibold text-foreground">Bản quyền Nội bộ.</span> Hệ thống quản lý kho hàng được triển khai chạy cục bộ an toàn, cam kết bảo mật 100% dữ liệu doanh nghiệp của bạn.
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
