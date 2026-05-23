// LocalStorage Fallback Database Engine for Web (Vercel, GitHub Pages) and Android APK deployments.
// Simulates all Prisma SQLite IPC handlers locally on the client-side.

// SHA-256 Mock Hashing for local browser simulation
const hashPassword = (password: string) => {
  // Simple deterministic hashing for client-side storage simulation
  let hash = 0
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32bit integer
  }
  return 'mock_sha256_' + Math.abs(hash).toString(16)
}

const SEED_ROLES = [
  { id: 1, name: 'Admin', description: 'Toàn quyền quản trị hệ thống' },
  { id: 2, name: 'Warehouse Manager', description: 'Quản lý xuất nhập kho và điều chuyển' },
  { id: 3, name: 'Staff', description: 'Nhân viên kiểm kho và lập phiếu' }
]

const SEED_USERS = [
  {
    id: 1,
    username: 'admin',
    password: hashPassword('123456'),
    fullName: 'Quản trị viên WareGo',
    isActive: true,
    createdAt: new Date().toISOString(),
    roles: ['Admin']
  },
  {
    id: 2,
    username: 'manager',
    password: hashPassword('123456'),
    fullName: 'Quản lý kho',
    isActive: true,
    createdAt: new Date().toISOString(),
    roles: ['Warehouse Manager']
  }
]

const SEED_WAREHOUSES = [
  { id: 1, code: 'K01', name: 'Kho trung tâm', address: 'Hà Nội', notes: 'Kho tổng phân phối chính', isActive: true },
  { id: 2, code: 'K02', name: 'Kho chi nhánh Nam', address: 'TP. Hồ Chí Minh', notes: 'Kho bán lẻ khu vực phía Nam', isActive: true }
]

const SEED_CATEGORIES = [
  { id: 1, name: 'Thiết bị điện tử', parentId: null },
  { id: 2, name: 'Đồ gia dụng', parentId: null }
]

const SEED_PRODUCTS = [
  {
    id: 1,
    code: 'SP001',
    name: 'iPhone 15 Pro Max 256GB',
    barcode: '8930000000018',
    categoryId: 1,
    unit: 'Cái',
    purchasePrice: 28000000,
    sellingPrice: 32000000,
    minStock: 20,
    maxStock: 80,
    isActive: true
  },
  {
    id: 2,
    code: 'SP002',
    name: 'Samsung Galaxy S24 Ultra',
    barcode: '8930000000025',
    categoryId: 1,
    unit: 'Cái',
    purchasePrice: 24000000,
    sellingPrice: 29000000,
    minStock: 15,
    maxStock: 50,
    isActive: true
  },
  {
    id: 3,
    code: 'SP003',
    name: 'Nồi cơm điện Cuckoo 1.8L',
    barcode: '8930000000032',
    categoryId: 2,
    unit: 'Cái',
    purchasePrice: 1500000,
    sellingPrice: 2100000,
    minStock: 10,
    maxStock: 40,
    isActive: true
  }
]

const SEED_PARTNERS = {
  suppliers: [
    { id: 1, code: 'NCC001', name: 'Công ty Cổ phần Bán lẻ Apple', phone: '0243123456', email: 'contact@apple-dist.vn', address: 'Hà Nội', notes: 'Nhà phân phối ủy quyền', createdAt: new Date().toISOString() },
    { id: 2, code: 'NCC002', name: 'Tổng kho Gia dụng Minh Long', phone: '0283765432', email: 'sales@minhlong-app.vn', address: 'TP. HCM', notes: 'Cung ứng hàng gia dụng', createdAt: new Date().toISOString() }
  ],
  customers: [
    { id: 1, code: 'KH001', name: 'Đại lý Bán lẻ Hoàng Hà', phone: '0988777666', email: 'hoangha@retail.vn', address: 'Hải Phòng', notes: 'Khách hàng sỉ công nghệ', createdAt: new Date().toISOString() },
    { id: 2, code: 'KH002', name: 'Siêu thị Điện máy Chợ Lớn', phone: '0911222333', email: 'cholon@supermarket.vn', address: 'Đà Nẵng', notes: 'Hợp đồng chuỗi siêu thị', createdAt: new Date().toISOString() }
  ]
}

const SEED_STOCK_BALANCES = [
  { id: 1, warehouseId: 1, productId: 1, lotNumber: 'LOT260501', quantity: 25 },
  { id: 2, warehouseId: 1, productId: 2, lotNumber: 'LOT260502', quantity: 18 },
  { id: 3, warehouseId: 2, productId: 3, lotNumber: 'LOT260503', quantity: 8 } // below minStock 10
]

const SEED_RECEIPTS = [
  {
    id: 1,
    receiptNo: 'GR-20260523-001',
    warehouseId: 1,
    supplierId: 1,
    status: 'COMPLETED',
    notes: 'Nhập hàng lô khởi tạo hệ thống',
    createdBy: 1,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    warehouse: SEED_WAREHOUSES[0],
    supplier: SEED_PARTNERS.suppliers[0],
    user: { fullName: 'Quản trị viên WareGo' },
    items: [
      { id: 1, productId: 1, quantity: 25, price: 28000000, lotNumber: 'LOT260501', expiryDate: new Date(Date.now() + 3600000 * 24 * 60).toISOString(), product: SEED_PRODUCTS[0] },
      { id: 2, productId: 2, quantity: 18, price: 24000000, lotNumber: 'LOT260502', expiryDate: new Date(Date.now() + 3600000 * 24 * 120).toISOString(), product: SEED_PRODUCTS[1] }
    ]
  }
]

const SEED_TRANSACTIONS = [
  { id: 1, warehouseId: 1, productId: 1, lotNumber: 'LOT260501', type: 'IN', quantity: 25, referenceType: 'RECEIPT', referenceId: 1, createdAt: new Date(Date.now() - 3600000 * 2).toISOString(), warehouseName: 'Kho trung tâm', warehouseCode: 'K01', docNo: 'GR-20260523-001', userFullName: 'Quản trị viên WareGo', details: 'Nhập kho', product: SEED_PRODUCTS[0] },
  { id: 2, warehouseId: 1, productId: 2, lotNumber: 'LOT260502', type: 'IN', quantity: 18, referenceType: 'RECEIPT', referenceId: 1, createdAt: new Date(Date.now() - 3600000 * 2).toISOString(), warehouseName: 'Kho trung tâm', warehouseCode: 'K01', docNo: 'GR-20260523-001', userFullName: 'Quản trị viên WareGo', details: 'Nhập kho', product: SEED_PRODUCTS[1] }
]

// Initialization Helper
function initLocalStorage() {
  const getOrSet = (key: string, seed: any) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(seed))
    }
  }

  getOrSet('wms_roles', SEED_ROLES)
  getOrSet('wms_users', SEED_USERS)
  getOrSet('wms_warehouses', SEED_WAREHOUSES)
  getOrSet('wms_categories', SEED_CATEGORIES)
  getOrSet('wms_products', SEED_PRODUCTS)
  getOrSet('wms_suppliers', SEED_PARTNERS.suppliers)
  getOrSet('wms_customers', SEED_PARTNERS.customers)
  getOrSet('wms_stock_balances', SEED_STOCK_BALANCES)
  getOrSet('wms_receipts', SEED_RECEIPTS)
  getOrSet('wms_issues', [])
  getOrSet('wms_transfers', [])
  getOrSet('wms_takes', [])
  getOrSet('wms_transactions', SEED_TRANSACTIONS)
}

export function createLocalStorageFallbackApi() {
  // Seed the browser's database
  initLocalStorage()

  const read = (key: string) => JSON.parse(localStorage.getItem(key) || '[]')
  const write = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data))

  return {
    login: async ({ username, password }) => {
      const users = read('wms_users')
      const hashed = hashPassword(password)
      const user = users.find((u: any) => u.username === username && u.password === hashed && u.isActive)
      if (!user) return null
      return {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        roles: user.roles
      }
    },

    getDashboardStats: async () => {
      const products = read('wms_products')
      const receipts = read('wms_receipts')
      const issues = read('wms_issues')
      const stockBalances = read('wms_stock_balances')
      const transactions = read('wms_transactions')

      const today = new Date().toDateString()
      const receiptsToday = receipts.filter((r: any) => r.status === 'COMPLETED' && new Date(r.createdAt).toDateString() === today).length
      const issuesToday = issues.filter((i: any) => i.status === 'COMPLETED' && new Date(i.createdAt).toDateString() === today).length

      // Calculate stock sums
      const lowStockList = products.filter((p: any) => {
        const totalQty = stockBalances
          .filter((sb: any) => sb.productId === p.id)
          .reduce((sum: number, sb: any) => sum + sb.quantity, 0)
        return totalQty < p.minStock
      }).map((p: any) => {
        const totalQty = stockBalances
          .filter((sb: any) => sb.productId === p.id)
          .reduce((sum: number, sb: any) => sum + sb.quantity, 0)
        return {
          id: p.id,
          code: p.code,
          name: p.name,
          minStock: p.minStock,
          currentStock: totalQty
        }
      })

      // Format transactions
      const recentTransactions = transactions.slice(0, 5)

      return {
        totalProducts: products.length,
        receiptsToday,
        issuesToday,
        lowStockCount: lowStockList.length,
        recentTransactions,
        lowStockList
      }
    },

    getProducts: async () => {
      const products = read('wms_products')
      const categories = read('wms_categories')
      const stockBalances = read('wms_stock_balances')

      return products.map((p: any) => ({
        ...p,
        category: categories.find((c: any) => c.id === p.categoryId) || null,
        stockBalances: stockBalances.filter((sb: any) => sb.productId === p.id)
      }))
    },

    createProduct: async (data: any) => {
      const products = read('wms_products')
      const newProduct = {
        id: Date.now(),
        code: data.code,
        name: data.name,
        barcode: data.barcode || null,
        categoryId: data.categoryId ? Number(data.categoryId) : null,
        unit: data.unit,
        purchasePrice: Number(data.purchasePrice) || 0,
        sellingPrice: Number(data.sellingPrice) || 0,
        minStock: Number(data.minStock) || 0,
        maxStock: Number(data.maxStock) || 0,
        isActive: data.isActive !== undefined ? data.isActive : true
      }
      products.push(newProduct)
      write('wms_products', products)
      return newProduct
    },

    updateProduct: async ({ id, ...data }: any) => {
      const products = read('wms_products')
      const idx = products.findIndex((p: any) => p.id === Number(id))
      if (idx !== -1) {
        products[idx] = {
          ...products[idx],
          code: data.code,
          name: data.name,
          barcode: data.barcode || null,
          categoryId: data.categoryId ? Number(data.categoryId) : null,
          unit: data.unit,
          purchasePrice: Number(data.purchasePrice) || 0,
          sellingPrice: Number(data.sellingPrice) || 0,
          minStock: Number(data.minStock) || 0,
          maxStock: Number(data.maxStock) || 0,
          isActive: data.isActive
        }
        write('wms_products', products)
        return products[idx]
      }
      throw new Error('Product not found')
    },

    deleteProduct: async (id: number) => {
      const products = read('wms_products')
      const filtered = products.filter((p: any) => p.id !== Number(id))
      write('wms_products', filtered)
      return { success: true }
    },

    getCategories: async () => read('wms_categories'),

    createCategory: async (data: any) => {
      const categories = read('wms_categories')
      const newCat = {
        id: Date.now(),
        name: data.name,
        parentId: data.parentId ? Number(data.parentId) : null
      }
      categories.push(newCat)
      write('wms_categories', categories)
      return newCat
    },

    getWarehouses: async () => read('wms_warehouses'),

    createWarehouse: async (data: any) => {
      const warehouses = read('wms_warehouses')
      const newWh = {
        id: Date.now(),
        code: data.code,
        name: data.name,
        address: data.address || null,
        notes: data.notes || null,
        isActive: data.isActive !== undefined ? data.isActive : true
      }
      warehouses.push(newWh)
      write('wms_warehouses', warehouses)
      return newWh
    },

    getWarehouseStock: async (warehouseId: number) => {
      const stockBalances = read('wms_stock_balances')
      const products = read('wms_products')
      const categories = read('wms_categories')

      const whStock = stockBalances.filter((sb: any) => sb.warehouseId === Number(warehouseId))
      return whStock.map((sb: any) => {
        const prod = products.find((p: any) => p.id === sb.productId)
        return {
          ...sb,
          product: prod ? {
            ...prod,
            category: categories.find((c: any) => c.id === prod.categoryId) || null
          } : null
        }
      })
    },

    getPartners: async () => {
      return {
        suppliers: read('wms_suppliers'),
        customers: read('wms_customers')
      }
    },

    createSupplier: async (data: any) => {
      const suppliers = read('wms_suppliers')
      const newSup = { id: Date.now(), ...data, createdAt: new Date().toISOString() }
      suppliers.push(newSup)
      write('wms_suppliers', suppliers)
      return newSup
    },

    updateSupplier: async ({ id, ...data }: any) => {
      const suppliers = read('wms_suppliers')
      const idx = suppliers.findIndex((s: any) => s.id === Number(id))
      if (idx !== -1) {
        suppliers[idx] = { ...suppliers[idx], ...data }
        write('wms_suppliers', suppliers)
        return suppliers[idx]
      }
      throw new Error('Supplier not found')
    },

    deleteSupplier: async (id: number) => {
      const suppliers = read('wms_suppliers')
      write('wms_suppliers', suppliers.filter((s: any) => s.id !== Number(id)))
      return { success: true }
    },

    createCustomer: async (data: any) => {
      const customers = read('wms_customers')
      const newCust = { id: Date.now(), ...data, createdAt: new Date().toISOString() }
      customers.push(newCust)
      write('wms_customers', customers)
      return newCust
    },

    updateCustomer: async ({ id, ...data }: any) => {
      const customers = read('wms_customers')
      const idx = customers.findIndex((c: any) => c.id === Number(id))
      if (idx !== -1) {
        customers[idx] = { ...customers[idx], ...data }
        write('wms_customers', customers)
        return customers[idx]
      }
      throw new Error('Customer not found')
    },

    deleteCustomer: async (id: number) => {
      const customers = read('wms_customers')
      write('wms_customers', customers.filter((c: any) => c.id !== Number(id)))
      return { success: true }
    },

    getReceipts: async () => {
      const receipts = read('wms_receipts')
      const warehouses = read('wms_warehouses')
      const suppliers = read('wms_suppliers')
      const products = read('wms_products')

      return receipts.map((r: any) => ({
        ...r,
        warehouse: warehouses.find((w: any) => w.id === r.warehouseId),
        supplier: suppliers.find((s: any) => s.id === r.supplierId),
        items: r.items.map((item: any) => ({
          ...item,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }))
    },

    createReceipt: async (data: any) => {
      const receipts = read('wms_receipts')
      const warehouses = read('wms_warehouses')
      const suppliers = read('wms_suppliers')
      const products = read('wms_products')
      const stockBalances = read('wms_stock_balances')
      const transactions = read('wms_transactions')

      const wh = warehouses.find((w: any) => w.id === data.warehouseId)
      const sup = suppliers.find((s: any) => s.id === data.supplierId)

      const newReceipt = {
        id: Date.now(),
        receiptNo: data.receiptNo,
        warehouseId: data.warehouseId,
        supplierId: data.supplierId,
        status: data.status,
        notes: data.notes || '',
        createdBy: data.createdBy,
        createdAt: new Date().toISOString(),
        warehouse: wh,
        supplier: sup,
        user: { fullName: 'Quản trị viên WareGo' },
        items: data.items.map((item: any, idx: number) => ({
          id: Date.now() + idx,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          lotNumber: item.lotNumber || null,
          expiryDate: item.expiryDate || null,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }

      receipts.unshift(newReceipt)
      write('wms_receipts', receipts)

      if (data.status === 'COMPLETED') {
        for (const item of newReceipt.items) {
          // Update Stock Balances
          const balIdx = stockBalances.findIndex(
            (sb: any) =>
              sb.warehouseId === data.warehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )

          if (balIdx !== -1) {
            stockBalances[balIdx].quantity += item.quantity
          } else {
            stockBalances.push({
              id: Date.now() + Math.random(),
              warehouseId: data.warehouseId,
              productId: item.productId,
              lotNumber: item.lotNumber,
              quantity: item.quantity
            })
          }

          // Create Transaction
          transactions.unshift({
            id: Date.now() + Math.random(),
            warehouseId: data.warehouseId,
            productId: item.productId,
            lotNumber: item.lotNumber,
            type: 'IN',
            quantity: item.quantity,
            referenceType: 'RECEIPT',
            referenceId: newReceipt.id,
            createdAt: new Date().toISOString(),
            warehouseName: wh?.name || '',
            warehouseCode: wh?.code || '',
            docNo: newReceipt.receiptNo,
            userFullName: 'Quản trị viên WareGo',
            details: 'Nhập kho',
            product: item.product
          })
        }
        write('wms_stock_balances', stockBalances)
        write('wms_transactions', transactions)
      }

      return newReceipt
    },

    getIssues: async () => {
      const issues = read('wms_issues')
      const warehouses = read('wms_warehouses')
      const customers = read('wms_customers')
      const products = read('wms_products')

      return issues.map((i: any) => ({
        ...i,
        warehouse: warehouses.find((w: any) => w.id === i.warehouseId),
        customer: customers.find((c: any) => c.id === i.customerId),
        items: i.items.map((item: any) => ({
          ...item,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }))
    },

    createIssue: async (data: any) => {
      const issues = read('wms_issues')
      const warehouses = read('wms_warehouses')
      const customers = read('wms_customers')
      const products = read('wms_products')
      const stockBalances = read('wms_stock_balances')
      const transactions = read('wms_transactions')

      const wh = warehouses.find((w: any) => w.id === data.warehouseId)
      const cust = customers.find((c: any) => c.id === data.customerId)

      if (data.status === 'COMPLETED') {
        for (const item of data.items) {
          const bal = stockBalances.find(
            (sb: any) =>
              sb.warehouseId === data.warehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (!bal || bal.quantity < item.quantity) {
            const p = products.find((prod: any) => prod.id === item.productId)
            throw new Error(`Sản phẩm ${p?.name || ''} không đủ tồn kho khả dụng để xuất.`)
          }
        }
      }

      const newIssue = {
        id: Date.now(),
        issueNo: data.issueNo,
        warehouseId: data.warehouseId,
        customerId: data.customerId,
        status: data.status,
        notes: data.notes || '',
        createdBy: data.createdBy,
        createdAt: new Date().toISOString(),
        warehouse: wh,
        customer: cust,
        user: { fullName: 'Quản trị viên WareGo' },
        items: data.items.map((item: any, idx: number) => ({
          id: Date.now() + idx,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          lotNumber: item.lotNumber || null,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }

      issues.unshift(newIssue)
      write('wms_issues', issues)

      if (data.status === 'COMPLETED') {
        for (const item of newIssue.items) {
          const balIdx = stockBalances.findIndex(
            (sb: any) =>
              sb.warehouseId === data.warehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (balIdx !== -1) {
            stockBalances[balIdx].quantity -= item.quantity
          }

          transactions.unshift({
            id: Date.now() + Math.random(),
            warehouseId: data.warehouseId,
            productId: item.productId,
            lotNumber: item.lotNumber,
            type: 'OUT',
            quantity: item.quantity,
            referenceType: 'ISSUE',
            referenceId: newIssue.id,
            createdAt: new Date().toISOString(),
            warehouseName: wh?.name || '',
            warehouseCode: wh?.code || '',
            docNo: newIssue.issueNo,
            userFullName: 'Quản trị viên WareGo',
            details: 'Xuất kho',
            product: item.product
          })
        }
        write('wms_stock_balances', stockBalances)
        write('wms_transactions', transactions)
      }

      return newIssue
    },

    getTransfers: async () => {
      const transfers = read('wms_transfers')
      const warehouses = read('wms_warehouses')
      const products = read('wms_products')

      return transfers.map((t: any) => ({
        ...t,
        fromWarehouse: warehouses.find((w: any) => w.id === t.fromWarehouseId),
        toWarehouse: warehouses.find((w: any) => w.id === t.toWarehouseId),
        items: t.items.map((item: any) => ({
          ...item,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }))
    },

    createTransfer: async (data: any) => {
      const transfers = read('wms_transfers')
      const warehouses = read('wms_warehouses')
      const products = read('wms_products')
      const stockBalances = read('wms_stock_balances')
      const transactions = read('wms_transactions')

      const fromWh = warehouses.find((w: any) => w.id === data.fromWarehouseId)
      const toWh = warehouses.find((w: any) => w.id === data.toWarehouseId)

      if (data.status === 'RECEIVED') {
        for (const item of data.items) {
          const bal = stockBalances.find(
            (sb: any) =>
              sb.warehouseId === data.fromWarehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (!bal || bal.quantity < item.quantity) {
            const p = products.find((prod: any) => prod.id === item.productId)
            throw new Error(`Sản phẩm ${p?.name || ''} không đủ tồn để chuyển.`)
          }
        }
      }

      const newTransfer = {
        id: Date.now(),
        transferNo: data.transferNo,
        fromWarehouseId: data.fromWarehouseId,
        toWarehouseId: data.toWarehouseId,
        status: data.status,
        notes: data.notes || '',
        createdBy: data.createdBy,
        createdAt: new Date().toISOString(),
        fromWarehouse: fromWh,
        toWarehouse: toWh,
        user: { fullName: 'Quản trị viên WareGo' },
        items: data.items.map((item: any, idx: number) => ({
          id: Date.now() + idx,
          productId: item.productId,
          quantity: item.quantity,
          lotNumber: item.lotNumber || null,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }

      transfers.unshift(newTransfer)
      write('wms_transfers', transfers)

      if (data.status === 'RECEIVED') {
        for (const item of newTransfer.items) {
          // Deduct from
          const fromBalIdx = stockBalances.findIndex(
            (sb: any) =>
              sb.warehouseId === data.fromWarehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (fromBalIdx !== -1) {
            stockBalances[fromBalIdx].quantity -= item.quantity
          }

          // Add to
          const toBalIdx = stockBalances.findIndex(
            (sb: any) =>
              sb.warehouseId === data.toWarehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (toBalIdx !== -1) {
            stockBalances[toBalIdx].quantity += item.quantity
          } else {
            stockBalances.push({
              id: Date.now() + Math.random(),
              warehouseId: data.toWarehouseId,
              productId: item.productId,
              lotNumber: item.lotNumber,
              quantity: item.quantity
            })
          }

          // Write Transactions
          transactions.unshift({
            id: Date.now() + Math.random(),
            warehouseId: data.fromWarehouseId,
            productId: item.productId,
            lotNumber: item.lotNumber,
            type: 'OUT',
            quantity: item.quantity,
            referenceType: 'TRANSFER',
            referenceId: newTransfer.id,
            createdAt: new Date().toISOString(),
            warehouseName: fromWh?.name || '',
            warehouseCode: fromWh?.code || '',
            docNo: newTransfer.transferNo,
            userFullName: 'Quản trị viên WareGo',
            details: 'Điều chuyển kho',
            product: item.product
          })

          transactions.unshift({
            id: Date.now() + Math.random(),
            warehouseId: data.toWarehouseId,
            productId: item.productId,
            lotNumber: item.lotNumber,
            type: 'IN',
            quantity: item.quantity,
            referenceType: 'TRANSFER',
            referenceId: newTransfer.id,
            createdAt: new Date().toISOString(),
            warehouseName: toWh?.name || '',
            warehouseCode: toWh?.code || '',
            docNo: newTransfer.transferNo,
            userFullName: 'Quản trị viên WareGo',
            details: 'Điều chuyển kho',
            product: item.product
          })
        }

        write('wms_stock_balances', stockBalances)
        write('wms_transactions', transactions)
      }

      return newTransfer
    },

    getTakes: async () => {
      const takes = read('wms_takes')
      const warehouses = read('wms_warehouses')
      const products = read('wms_products')

      return takes.map((t: any) => ({
        ...t,
        warehouse: warehouses.find((w: any) => w.id === t.warehouseId),
        items: t.items.map((item: any) => ({
          ...item,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }))
    },

    createTake: async (data: any) => {
      const takes = read('wms_takes')
      const warehouses = read('wms_warehouses')
      const products = read('wms_products')
      const stockBalances = read('wms_stock_balances')
      const transactions = read('wms_transactions')

      const wh = warehouses.find((w: any) => w.id === data.warehouseId)

      const newTake = {
        id: Date.now(),
        takeNo: data.takeNo,
        warehouseId: data.warehouseId,
        status: data.status,
        notes: data.notes || '',
        createdBy: data.createdBy,
        createdAt: new Date().toISOString(),
        warehouse: wh,
        user: { fullName: 'Quản trị viên WareGo' },
        items: data.items.map((item: any, idx: number) => ({
          id: Date.now() + idx,
          productId: item.productId,
          lotNumber: item.lotNumber || null,
          systemQuantity: item.systemQuantity,
          actualQuantity: item.actualQuantity,
          difference: item.difference,
          product: products.find((p: any) => p.id === item.productId)
        }))
      }

      takes.unshift(newTake)
      write('wms_takes', takes)

      if (data.status === 'COMPLETED') {
        for (const item of newTake.items) {
          const balIdx = stockBalances.findIndex(
            (sb: any) =>
              sb.warehouseId === data.warehouseId &&
              sb.productId === item.productId &&
              sb.lotNumber === item.lotNumber
          )
          if (balIdx !== -1) {
            stockBalances[balIdx].quantity = item.actualQuantity
          } else {
            stockBalances.push({
              id: Date.now() + Math.random(),
              warehouseId: data.warehouseId,
              productId: item.productId,
              lotNumber: item.lotNumber,
              quantity: item.actualQuantity
            })
          }

          if (item.difference !== 0) {
            transactions.unshift({
              id: Date.now() + Math.random(),
              warehouseId: data.warehouseId,
              productId: item.productId,
              lotNumber: item.lotNumber,
              type: 'ADJUST',
              quantity: item.difference,
              referenceType: 'TAKE',
              referenceId: newTake.id,
              createdAt: new Date().toISOString(),
              warehouseName: wh?.name || '',
              warehouseCode: wh?.code || '',
              docNo: newTake.takeNo,
              userFullName: 'Quản trị viên WareGo',
              details: 'Kiểm kê kho',
              product: item.product
            })
          }
        }
        write('wms_stock_balances', stockBalances)
        write('wms_transactions', transactions)
      }

      return newTake
    },

    getTransactions: async () => {
      const transactions = read('wms_transactions')
      const products = read('wms_products')

      return transactions.map((t: any) => ({
        ...t,
        product: products.find((p: any) => p.id === t.productId)
      }))
    },

    getExpiringStock: async () => {
      const stockBalances = read('wms_stock_balances')
      const products = read('wms_products')
      const warehouses = read('wms_warehouses')
      const receipts = read('wms_receipts')

      const formatted: any[] = []
      for (const bal of stockBalances) {
        if (bal.quantity <= 0 || !bal.lotNumber) continue
        const prod = products.find((p: any) => p.id === bal.productId)
        const wh = warehouses.find((w: any) => w.id === bal.warehouseId)

        // Find matching receipt item for expiry date
        let expDate = null
        for (const r of receipts) {
          const item = r.items.find((i: any) => i.productId === bal.productId && i.lotNumber === bal.lotNumber)
          if (item && item.expiryDate) {
            expDate = item.expiryDate
            break
          }
        }

        if (expDate && prod && wh) {
          formatted.push({
            id: bal.id,
            warehouseName: wh.name,
            warehouseCode: wh.code,
            productCode: prod.code,
            productName: prod.name,
            unit: prod.unit,
            lotNumber: bal.lotNumber,
            quantity: bal.quantity,
            expiryDate: expDate
          })
        }
      }

      return formatted.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
    },

    backupDatabase: async () => {
      try {
        const keys = [
          'wms_roles', 'wms_users', 'wms_warehouses', 'wms_categories',
          'wms_products', 'wms_suppliers', 'wms_customers',
          'wms_stock_balances', 'wms_receipts', 'wms_issues',
          'wms_transfers', 'wms_takes', 'wms_transactions'
        ]
        const data: any = {}
        for (const k of keys) {
          data[k] = localStorage.getItem(k)
        }

        // Programmatic browser file download download stream trigger
        const json = JSON.stringify(data, null, 2)
        const blob = new Blob([json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `warego-web-backup-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        return { success: true, filePath: 'Trình duyệt Tải xuống (Downloads)' }
      } catch (err: any) {
        return { success: false, error: err.message }
      }
    },

    restoreDatabase: async () => {
      // In web browser we simulate upload via a hidden file input triggered programmatically
      return new Promise((resolve) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = '.json'
        input.onchange = (e: any) => {
          const file = e.target.files[0]
          if (!file) {
            resolve({ success: false, cancelled: true })
            return
          }
          const reader = new FileReader()
          reader.onload = (event: any) => {
            try {
              const data = JSON.parse(event.target.result)
              for (const k in data) {
                if (k.startsWith('wms_')) {
                  localStorage.setItem(k, data[k])
                }
              }
              resolve({ success: true })
            } catch (err: any) {
              resolve({ success: false, error: 'File sao lưu không hợp lệ: ' + err.message })
            }
          }
          reader.readAsText(file)
        }
        input.click()
      })
    },

    getUsers: async () => {
      return read('wms_users')
    },

    createUser: async (data: any) => {
      const users = read('wms_users')
      const newUser = {
        id: Date.now(),
        username: data.username,
        password: hashPassword(data.password),
        fullName: data.fullName,
        isActive: data.isActive !== undefined ? data.isActive : true,
        createdAt: new Date().toISOString(),
        roles: data.roles || []
      }
      users.push(newUser)
      write('wms_users', users)
      return newUser
    },

    updateUser: async ({ id, ...data }: any) => {
      const users = read('wms_users')
      const idx = users.findIndex((u: any) => u.id === Number(id))
      if (idx !== -1) {
        const updateData: any = {
          ...users[idx],
          username: data.username,
          fullName: data.fullName,
          isActive: data.isActive,
          roles: data.roles || []
        }
        if (data.password) {
          updateData.password = hashPassword(data.password)
        }
        users[idx] = updateData
        write('wms_users', users)
        return users[idx]
      }
      throw new Error('User not found')
    },

    deleteUser: async (id: number) => {
      const users = read('wms_users')
      write('wms_users', users.filter((u: any) => u.id !== Number(id)))
      return { success: true }
    },

    getRoles: async () => read('wms_roles')
  }
}
