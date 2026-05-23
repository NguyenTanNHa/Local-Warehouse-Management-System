import { useEffect, useState, useRef } from 'react'
import { Plus, Search, Edit2, Trash2, Filter, FolderPlus, FileSpreadsheet, Barcode as BarcodeIcon, Printer } from 'lucide-react'
import { exportToCSV } from '../lib/export'
import { usePrintStore } from '../lib/store'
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

interface Category {
  id: number
  name: string
}

interface StockBalance {
  id: number
  warehouseId: number
  quantity: number
}

interface Product {
  id: number
  code: string
  name: string
  barcode?: string
  categoryId?: number
  category?: Category
  unit: string
  purchasePrice: number
  sellingPrice: number
  minStock: number
  maxStock: number
  isActive: boolean
  stockBalances: StockBalance[]
}

export default function Products() {
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products')

  const handleExportExcel = () => {
    const headers = [
      'Mã SP (SKU)',
      'Tên sản phẩm',
      'Mã vạch (Barcode)',
      'Danh mục',
      'Đơn vị tính',
      'Giá nhập (VNĐ)',
      'Giá bán (VNĐ)',
      'Tồn kho',
      'Tồn tối thiểu',
      'Tồn tối đa',
      'Trạng thái'
    ]

    const data = filteredProducts.map((p) => [
      p.code,
      p.name,
      p.barcode || '',
      p.category?.name || 'Chưa phân loại',
      p.unit,
      p.purchasePrice,
      p.sellingPrice,
      getProductTotalStock(p),
      p.minStock,
      p.maxStock,
      p.isActive ? 'Đang kinh doanh' : 'Ngưng kinh doanh'
    ])

    exportToCSV('danh-muc-san-pham.csv', headers, data)
  }
  const { setPrint, clearPrint } = usePrintStore()
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false)
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null)
  const [labelQty, setLabelQty] = useState<number>(6)

  const handleOpenBarcodeModal = (product: Product) => {
    setBarcodeProduct(product)
    setLabelQty(6)
    setIsBarcodeModalOpen(true)
  }

  const handlePrintBarcodes = () => {
    if (!barcodeProduct) return
    setPrint('barcode', { product: barcodeProduct, quantity: labelQty })
    setTimeout(() => {
      window.print()
      clearPrint()
      setIsBarcodeModalOpen(false)
    }, 150)
  }

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState({
    code: '',
    name: '',
    barcode: '',
    categoryId: '',
    unit: 'Chiếc',
    purchasePrice: 0,
    sellingPrice: 0,
    minStock: 0,
    maxStock: 0,
    isActive: true
  })

  // Category State
  const [categoryName, setCategoryName] = useState('')

  const fetchData = async () => {
    setLoading(true)
    try {
      const [prodData, catData] = await Promise.all([
        window.api.getProducts(),
        window.api.getCategories()
      ])
      setProducts(prodData)
      setCategories(catData)
    } catch (err) {
      console.error('Error fetching products/categories:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleOpenAddProduct = () => {
    setEditingProduct(null)
    setProductForm({
      code: '',
      name: '',
      barcode: '',
      categoryId: categories[0]?.id.toString() || '',
      unit: 'Chiếc',
      purchasePrice: 0,
      sellingPrice: 0,
      minStock: 5,
      maxStock: 50,
      isActive: true
    })
    setIsProductModalOpen(true)
  }

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod)
    setProductForm({
      code: prod.code,
      name: prod.name,
      barcode: prod.barcode || '',
      categoryId: prod.categoryId?.toString() || '',
      unit: prod.unit,
      purchasePrice: prod.purchasePrice,
      sellingPrice: prod.sellingPrice,
      minStock: prod.minStock,
      maxStock: prod.maxStock,
      isActive: prod.isActive
    })
    setIsProductModalOpen(true)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const data = {
        ...productForm,
        categoryId: productForm.categoryId ? Number(productForm.categoryId) : null,
        purchasePrice: Number(productForm.purchasePrice),
        sellingPrice: Number(productForm.sellingPrice),
        minStock: Number(productForm.minStock),
        maxStock: Number(productForm.maxStock)
      }

      if (editingProduct) {
        await window.api.updateProduct({ id: editingProduct.id, ...data })
      } else {
        await window.api.createProduct(data)
      }
      setIsProductModalOpen(false)
      fetchData()
    } catch (err) {
      alert('Lỗi lưu sản phẩm: ' + (err as Error).message)
    }
  }

  const handleDeleteProduct = async (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này? Thao tác này không thể hoàn tác.')) {
      try {
        await window.api.deleteProduct(id)
        fetchData()
      } catch (err) {
        alert('Lỗi khi xóa sản phẩm: ' + (err as Error).message)
      }
    }
  }

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!categoryName.trim()) return
    try {
      await window.api.createCategory({ name: categoryName })
      setCategoryName('')
      fetchData()
    } catch (err) {
      alert('Lỗi lưu danh mục: ' + (err as Error).message)
    }
  }

  // Filter Products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchQuery))
    const matchesCategory =
      selectedCategory === 'all' || p.categoryId?.toString() === selectedCategory
    return matchesSearch && matchesCategory
  })

  const getProductTotalStock = (p: Product) => {
    return p.stockBalances.reduce((sum, sb) => sum + sb.quantity, 0)
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('products')}
          className={`px-6 py-3 font-semibold text-sm transition-all border-b-2 -mb-[2px] ${
            activeTab === 'products'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Danh sách sản phẩm
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-6 py-3 font-semibold text-sm transition-all border-b-2 -mb-[2px] ${
            activeTab === 'categories'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Danh mục sản phẩm
        </button>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Action header & Filters */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-xl border shadow-sm">
            <div className="flex flex-1 flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Tìm kiếm sản phẩm (Tên, mã, barcode)..."
                  className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="relative flex shrink-0 items-center gap-2">
                <Filter size={16} className="text-muted-foreground" />
                <select
                  className="px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">Tất cả danh mục</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              <button
                onClick={handleExportExcel}
                className="flex items-center justify-center gap-2 border border-green-600 text-green-600 px-4 py-2 rounded-lg hover:bg-green-500/10 text-sm font-semibold transition-all shadow-sm shrink-0"
              >
                <FileSpreadsheet size={16} />
                Xuất Excel
              </button>
              <button
                onClick={handleOpenAddProduct}
                className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm shrink-0"
              >
                <Plus size={16} />
                Thêm sản phẩm
              </button>
            </div>
          </div>

          {/* Products List Table */}
          <div className="bg-card rounded-xl border shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Đang tải danh sách sản phẩm...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-20 text-center text-muted-foreground text-sm">Không tìm thấy sản phẩm phù hợp.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b font-semibold text-muted-foreground">
                      <th className="p-4 w-28">Mã SP</th>
                      <th className="p-4">Tên sản phẩm</th>
                      <th className="p-4">Danh mục</th>
                      <th className="p-4">Đơn vị</th>
                      <th className="p-4 text-right">Giá nhập (VNĐ)</th>
                      <th className="p-4 text-right">Giá bán (VNĐ)</th>
                      <th className="p-4 text-center">Tồn kho</th>
                      <th className="p-4 text-center">Định mức (Min/Max)</th>
                      <th className="p-4 text-center w-24">Trạng thái</th>
                      <th className="p-4 text-center w-28">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredProducts.map((p) => {
                      const totalStock = getProductTotalStock(p)
                      const isLowStock = totalStock < p.minStock
                      return (
                        <tr key={p.id} className="hover:bg-muted/10 transition-colors">
                          <td className="p-4 font-mono text-xs font-semibold">{p.code}</td>
                          <td className="p-4">
                            <div>
                              <p className="font-semibold text-foreground">{p.name}</p>
                              {p.barcode && <p className="text-xs text-muted-foreground mt-0.5">Barcode: {p.barcode}</p>}
                            </div>
                          </td>
                          <td className="p-4 text-muted-foreground">{p.category?.name || 'Chưa phân loại'}</td>
                          <td className="p-4 text-muted-foreground">{p.unit}</td>
                          <td className="p-4 text-right font-medium">{p.purchasePrice.toLocaleString()}</td>
                          <td className="p-4 text-right font-medium">{p.sellingPrice.toLocaleString()}</td>
                          <td className="p-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                isLowStock
                                  ? 'bg-red-500/10 text-red-600 border border-red-500/20'
                                  : 'bg-green-500/10 text-green-600 border border-green-500/20'
                              }`}
                            >
                              {totalStock}
                            </span>
                          </td>
                          <td className="p-4 text-center text-xs text-muted-foreground font-medium">
                            {p.minStock} / {p.maxStock}
                          </td>
                          <td className="p-4 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                                p.isActive
                                  ? 'bg-green-500/10 text-green-700'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {p.isActive ? 'Bán' : 'Ngưng'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleOpenBarcodeModal(p)}
                                className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-green-600 transition-all"
                                title="In mã vạch"
                              >
                                <BarcodeIcon size={15} />
                              </button>
                              <button
                                onClick={() => handleOpenEditProduct(p)}
                                className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-all"
                                title="Chỉnh sửa"
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-1.5 hover:bg-red-500/10 rounded-md text-muted-foreground hover:text-red-600 transition-all"
                                title="Xóa"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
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
        /* Categories Management Panel */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-card p-6 rounded-xl border shadow-sm h-fit">
            <div className="flex items-center gap-2 mb-4">
              <FolderPlus size={18} className="text-primary" />
              <h3 className="font-bold text-base text-primary">Tạo danh mục mới</h3>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Tên danh mục</label>
                <input
                  type="text"
                  required
                  placeholder="Nhập tên danh mục (ví dụ: Linh kiện)"
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-primary-foreground py-2 rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
              >
                Lưu danh mục
              </button>
            </form>
          </div>

          <div className="bg-card p-6 rounded-xl border shadow-sm md:col-span-2">
            <h3 className="font-bold text-base text-primary mb-4">Danh sách danh mục ({categories.length})</h3>
            {loading ? (
              <p className="text-sm text-muted-foreground">Đang tải...</p>
            ) : categories.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">Chưa có danh mục nào được khởi tạo.</p>
            ) : (
              <div className="divide-y border rounded-lg overflow-hidden">
                {categories.map((c) => (
                  <div key={c.id} className="p-3.5 flex justify-between items-center hover:bg-muted/10 transition-all bg-background">
                    <span className="font-semibold text-sm">{c.name}</span>
                    <span className="text-xs font-mono text-muted-foreground">ID: {c.id}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product Form Modal (Custom Overlay) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-scaleUp">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-lg font-bold text-primary">
                {editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="text-muted-foreground hover:text-foreground font-semibold text-sm"
              >
                Đóng
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Mã sản phẩm (SKU) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Mã duy nhất (ví dụ: IP15P)"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.code}
                    onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Tên sản phẩm *</label>
                  <input
                    type="text"
                    required
                    placeholder="Tên đầy đủ của sản phẩm"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Mã vạch (Barcode)</label>
                  <input
                    type="text"
                    placeholder="Số mã vạch (nếu có)"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.barcode}
                    onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Danh mục sản phẩm</label>
                  <select
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                  >
                    <option value="">-- Chọn danh mục --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Đơn vị tính *</label>
                  <input
                    type="text"
                    required
                    placeholder="Chiếc, Thùng, Hộp..."
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Giá mua (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.purchasePrice || ''}
                    onChange={(e) => setProductForm({ ...productForm, purchasePrice: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Giá bán (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.sellingPrice || ''}
                    onChange={(e) => setProductForm({ ...productForm, sellingPrice: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Mức tồn tối thiểu</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="5"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.minStock || ''}
                    onChange={(e) => setProductForm({ ...productForm, minStock: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Mức tồn tối đa</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="100"
                    className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    value={productForm.maxStock || ''}
                    onChange={(e) => setProductForm({ ...productForm, maxStock: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  className="rounded border-gray-300 focus:ring-primary h-4 w-4"
                  checked={productForm.isActive}
                  onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })}
                />
                <label htmlFor="isActive" className="text-sm font-semibold text-foreground cursor-pointer">
                  Kích hoạt kinh doanh sản phẩm này
                </label>
              </div>

              <div className="p-4 border-t flex justify-end gap-3 pt-6 bg-card">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-muted text-sm font-semibold transition-all"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 text-sm font-semibold transition-all shadow-sm"
                >
                  Lưu sản phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal In nhãn mã vạch */}
      {isBarcodeModalOpen && barcodeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md border bg-card rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b bg-muted/20 flex items-center gap-2">
              <BarcodeIcon size={18} className="text-primary" />
              <h3 className="text-base font-bold text-foreground">In tem nhãn mã vạch</h3>
            </div>
            <div className="p-6 space-y-6">
              {/* Product Info Summary */}
              <div className="bg-muted/30 p-3 rounded-lg border text-sm">
                <p className="font-semibold text-foreground">{barcodeProduct.name}</p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">Mã SKU: {barcodeProduct.code}</p>
                <p className="text-xs text-muted-foreground mt-1">Barcode: {barcodeProduct.barcode || barcodeProduct.code}</p>
              </div>

              {/* Set Quantity */}
              <div>
                <label className="text-xs text-muted-foreground font-semibold block mb-2">Số lượng nhãn cần in</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="w-full px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary bg-background font-semibold"
                  value={labelQty}
                  onChange={(e) => setLabelQty(Math.max(1, Number(e.target.value)))}
                />
              </div>

              {/* Live Preview */}
              <div>
                <p className="text-xs text-muted-foreground font-semibold block mb-2">Bản xem trước nhãn (1 nhãn)</p>
                <div className="border border-dashed border-gray-400 p-4 rounded flex flex-col items-center justify-between h-40 bg-white text-center w-full shadow-sm max-w-[240px] mx-auto text-black">
                  <p className="text-[10px] font-bold uppercase tracking-wide truncate w-full">{barcodeProduct.name}</p>
                  <div className="my-1 flex items-center justify-center">
                    <Barcode value={barcodeProduct.barcode || barcodeProduct.code} height={35} width={1.2} fontSize={9} />
                  </div>
                  <div className="flex justify-between items-center w-full mt-1 border-t border-gray-200 pt-1 text-[10px]">
                    <span className="font-mono text-gray-500">{barcodeProduct.code}</span>
                    <span className="font-bold text-black">{barcodeProduct.sellingPrice.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBarcodeModalOpen(false)}
                  className="px-4 py-1.5 border rounded-lg text-sm hover:bg-muted font-semibold transition-all bg-card"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handlePrintBarcodes}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg text-sm font-semibold transition-all shadow-sm"
                >
                  <Printer size={15} />
                  Xác nhận In
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
