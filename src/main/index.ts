import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'
import fs from 'fs'

const isDev = is.dev && process.env['ELECTRON_RENDERER_URL']
const dbPath = isDev
  ? join(app.getAppPath(), 'prisma/dev.db')
  : join(app.getPath('userData'), 'database.db')

if (!isDev) {
  try {
    const dbDir = join(app.getPath('userData'))
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true })
    }
    if (!fs.existsSync(dbPath)) {
      const templateDbPath = join(app.getAppPath(), 'prisma/dev.db')
      if (fs.existsSync(templateDbPath)) {
        fs.copyFileSync(templateDbPath, dbPath)
      } else {
        console.error('Template database not found at:', templateDbPath)
      }
    }
  } catch (err) {
    console.error('Failed to initialize production database:', err)
  }
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${dbPath}`
    }
  }
})

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // Database IPC Handlers
  // 1. Authentication
  ipcMain.handle('auth-login', async (_, { username, password }) => {
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex')
    const user = await prisma.user.findFirst({
      where: { username, password: hashedPassword, isActive: true },
      include: {
        roles: {
          include: {
            role: true
          }
        }
      }
    })
    if (!user) return null
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      roles: user.roles.map(ur => ur.role.name)
    }
  })

  // 2. Dashboard Statistics
  ipcMain.handle('dashboard-get-stats', async () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [totalProducts, receiptsToday, issuesToday, lowStockProducts] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.goodsReceipt.count({ where: { status: 'COMPLETED', createdAt: { gte: today } } }),
      prisma.goodsIssue.count({ where: { status: 'COMPLETED', createdAt: { gte: today } } }),
      prisma.product.findMany({
        where: { isActive: true },
        include: { stockBalances: true }
      })
    ])

    // Calculate low stock items (sum of quantity in all warehouses < minStock)
    const lowStockList = lowStockProducts.filter((p) => {
      const totalQty = p.stockBalances.reduce((sum, sb) => sum + sb.quantity, 0)
      return totalQty < p.minStock
    })

    // Get 5 recent transactions
    const recentTransactions = await prisma.stockTransaction.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        product: true
      }
    })

    return {
      totalProducts,
      receiptsToday,
      issuesToday,
      lowStockCount: lowStockList.length,
      recentTransactions,
      lowStockList: lowStockList.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        minStock: p.minStock,
        currentStock: p.stockBalances.reduce((sum, sb) => sum + sb.quantity, 0)
      }))
    }
  })

  // 3. Products CRUD
  ipcMain.handle('products-get-all', async () => {
    return await prisma.product.findMany({
      include: {
        category: true,
        stockBalances: true
      },
      orderBy: { code: 'asc' }
    })
  })

  ipcMain.handle('products-create', async (_, data) => {
    return await prisma.product.create({
      data: {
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
    })
  })

  ipcMain.handle('products-update', async (_, { id, ...data }) => {
    return await prisma.product.update({
      where: { id: Number(id) },
      data: {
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
    })
  })

  ipcMain.handle('products-delete', async (_, id) => {
    return await prisma.product.delete({
      where: { id: Number(id) }
    })
  })

  // Categories CRUD
  ipcMain.handle('categories-get-all', async () => {
    return await prisma.productCategory.findMany({
      orderBy: { name: 'asc' }
    })
  })

  ipcMain.handle('categories-create', async (_, data) => {
    return await prisma.productCategory.create({
      data: {
        name: data.name,
        parentId: data.parentId ? Number(data.parentId) : null
      }
    })
  })

  // 4. Warehouses
  ipcMain.handle('warehouses-get-all', async () => {
    return await prisma.warehouse.findMany({
      orderBy: { code: 'asc' }
    })
  })

  ipcMain.handle('warehouses-create', async (_, data) => {
    return await prisma.warehouse.create({
      data: {
        code: data.code,
        name: data.name,
        address: data.address || null,
        notes: data.notes || null,
        isActive: data.isActive !== undefined ? data.isActive : true
      }
    })
  })

  ipcMain.handle('warehouses-get-stock', async (_, warehouseId) => {
    return await prisma.stockBalance.findMany({
      where: { warehouseId: Number(warehouseId) },
      include: {
        product: {
          include: {
            category: true
          }
        }
      },
      orderBy: { product: { code: 'asc' } }
    })
  })

  // 5. Partners (Suppliers & Customers)
  ipcMain.handle('partners-get-all', async () => {
    const [suppliers, customers] = await Promise.all([
      prisma.supplier.findMany({ orderBy: { code: 'asc' } }),
      prisma.customer.findMany({ orderBy: { code: 'asc' } })
    ])
    return { suppliers, customers }
  })

  ipcMain.handle('partners-create-supplier', async (_, data) => {
    return await prisma.supplier.create({
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        notes: data.notes || null
      }
    })
  })

  ipcMain.handle('partners-update-supplier', async (_, { id, ...data }) => {
    return await prisma.supplier.update({
      where: { id: Number(id) },
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        notes: data.notes || null
      }
    })
  })

  ipcMain.handle('partners-delete-supplier', async (_, id) => {
    return await prisma.supplier.delete({
      where: { id: Number(id) }
    })
  })

  ipcMain.handle('partners-create-customer', async (_, data) => {
    return await prisma.customer.create({
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        notes: data.notes || null
      }
    })
  })

  ipcMain.handle('partners-update-customer', async (_, { id, ...data }) => {
    return await prisma.customer.update({
      where: { id: Number(id) },
      data: {
        code: data.code,
        name: data.name,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        notes: data.notes || null
      }
    })
  })

  ipcMain.handle('partners-delete-customer', async (_, id) => {
    return await prisma.customer.delete({
      where: { id: Number(id) }
    })
  })

  // 6. Goods Receipts (Nhập kho)
  ipcMain.handle('receipts-get-all', async () => {
    return await prisma.goodsReceipt.findMany({
      include: {
        warehouse: true,
        supplier: true,
        user: {
          select: { fullName: true }
        },
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('receipts-create', async (_, data) => {
    const { receiptNo, warehouseId, supplierId, notes, createdBy, status, items } = data

    return await prisma.$transaction(async (tx) => {
      // Create Goods Receipt
      const receipt = await tx.goodsReceipt.create({
        data: {
          receiptNo,
          warehouseId: Number(warehouseId),
          supplierId: supplierId ? Number(supplierId) : null,
          status,
          notes,
          createdBy: Number(createdBy),
          items: {
            create: items.map((item: any) => ({
              productId: Number(item.productId),
              quantity: Number(item.quantity),
              price: Number(item.price),
              lotNumber: item.lotNumber || null,
              expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
              notes: item.notes || null
            }))
          }
        },
        include: {
          items: true
        }
      })

      // If completed, update stock and log transactions
      if (status === 'COMPLETED') {
        for (const item of receipt.items) {
          // Update StockBalance
          const existingBalance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(warehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber
            }
          })

          if (existingBalance) {
            await tx.stockBalance.update({
              where: { id: existingBalance.id },
              data: { quantity: existingBalance.quantity + item.quantity }
            })
          } else {
            await tx.stockBalance.create({
              data: {
                warehouseId: Number(warehouseId),
                productId: item.productId,
                lotNumber: item.lotNumber,
                quantity: item.quantity
              }
            })
          }

          // Create StockTransaction
          await tx.stockTransaction.create({
            data: {
              warehouseId: Number(warehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber,
              type: 'IN',
              quantity: item.quantity,
              referenceType: 'RECEIPT',
              referenceId: receipt.id
            }
          })
        }
      }

      return receipt
    })
  })

  // 7. Goods Issues (Xuất kho)
  ipcMain.handle('issues-get-all', async () => {
    return await prisma.goodsIssue.findMany({
      include: {
        warehouse: true,
        customer: true,
        user: {
          select: { fullName: true }
        },
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('issues-create', async (_, data) => {
    const { issueNo, warehouseId, customerId, notes, createdBy, status, items } = data

    return await prisma.$transaction(async (tx) => {
      // If completed, verify stock availability first
      if (status === 'COMPLETED') {
        for (const item of items) {
          const balance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(warehouseId),
              productId: Number(item.productId),
              lotNumber: item.lotNumber || null
            }
          })

          if (!balance || balance.quantity < Number(item.quantity)) {
            const product = await tx.product.findUnique({ where: { id: Number(item.productId) } })
            throw new Error(
              `Sản phẩm ${product?.name || 'không xác định'} (Lô: ${item.lotNumber || 'N/A'}) không đủ số lượng tồn kho khả dụng (Yêu cầu: ${item.quantity}, Có sẵn: ${balance?.quantity || 0}).`
            )
          }
        }
      }

      // Create Goods Issue
      const issue = await tx.goodsIssue.create({
        data: {
          issueNo,
          warehouseId: Number(warehouseId),
          customerId: customerId ? Number(customerId) : null,
          status,
          notes,
          createdBy: Number(createdBy),
          items: {
            create: items.map((item: any) => ({
              productId: Number(item.productId),
              quantity: Number(item.quantity),
              price: Number(item.price),
              lotNumber: item.lotNumber || null,
              notes: item.notes || null
            }))
          }
        },
        include: {
          items: true
        }
      })

      // If completed, deduct stock and log transactions
      if (status === 'COMPLETED') {
        for (const item of issue.items) {
          const existingBalance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(warehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber
            }
          })

          if (!existingBalance) {
            throw new Error(`Không tìm thấy tồn kho cho sản phẩm ID ${item.productId}`)
          }

          // Deduct quantity
          await tx.stockBalance.update({
            where: { id: existingBalance.id },
            data: { quantity: existingBalance.quantity - item.quantity }
          })

          // Create StockTransaction
          await tx.stockTransaction.create({
            data: {
              warehouseId: Number(warehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber,
              type: 'OUT',
              quantity: item.quantity,
              referenceType: 'ISSUE',
              referenceId: issue.id
            }
          })
        }
      }

      return issue
    })
  })

  // 8. Stock Transfers (Điều chuyển kho)
  ipcMain.handle('transfers-get-all', async () => {
    return await prisma.stockTransfer.findMany({
      include: {
        fromWarehouse: true,
        toWarehouse: true,
        user: {
          select: { fullName: true }
        },
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('transfers-create', async (_, data) => {
    const { transferNo, fromWarehouseId, toWarehouseId, notes, createdBy, status, items } = data

    return await prisma.$transaction(async (tx) => {
      // 1. If completed (status === 'RECEIVED'), verify stock availability at fromWarehouse first
      if (status === 'RECEIVED') {
        for (const item of items) {
          const balance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(fromWarehouseId),
              productId: Number(item.productId),
              lotNumber: item.lotNumber || null
            }
          })

          if (!balance || balance.quantity < Number(item.quantity)) {
            const product = await tx.product.findUnique({ where: { id: Number(item.productId) } })
            throw new Error(
              `Sản phẩm ${product?.name || 'không xác định'} (Lô: ${item.lotNumber || 'N/A'}) không đủ tồn kho khả dụng tại kho đi (Yêu cầu: ${item.quantity}, Có sẵn: ${balance?.quantity || 0}).`
            )
          }
        }
      }

      // 2. Create StockTransfer
      const transfer = await tx.stockTransfer.create({
        data: {
          transferNo,
          fromWarehouseId: Number(fromWarehouseId),
          toWarehouseId: Number(toWarehouseId),
          status,
          notes,
          createdBy: Number(createdBy),
          items: {
            create: items.map((item: any) => ({
              productId: Number(item.productId),
              quantity: Number(item.quantity),
              lotNumber: item.lotNumber || null
            }))
          }
        },
        include: {
          items: true
        }
      })

      // 3. If RECEIVED, deduct from fromWarehouse and add to toWarehouse
      if (status === 'RECEIVED') {
        for (const item of transfer.items) {
          // A. Deduct from fromWarehouse
          const fromBalance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(fromWarehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber
            }
          })

          if (!fromBalance) {
            throw new Error(`Không tìm thấy tồn kho đi cho sản phẩm ID ${item.productId}`)
          }

          await tx.stockBalance.update({
            where: { id: fromBalance.id },
            data: { quantity: fromBalance.quantity - item.quantity }
          })

          // B. Add to toWarehouse
          const toBalance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(toWarehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber
            }
          })

          if (toBalance) {
            await tx.stockBalance.update({
              where: { id: toBalance.id },
              data: { quantity: toBalance.quantity + item.quantity }
            })
          } else {
            await tx.stockBalance.create({
              data: {
                warehouseId: Number(toWarehouseId),
                productId: item.productId,
                lotNumber: item.lotNumber,
                quantity: item.quantity
              }
            })
          }

          // C. Record StockTransactions
          // OUT transaction for fromWarehouse
          await tx.stockTransaction.create({
            data: {
              warehouseId: Number(fromWarehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber,
              type: 'OUT',
              quantity: item.quantity,
              referenceType: 'TRANSFER',
              referenceId: transfer.id
            }
          })

          // IN transaction for toWarehouse
          await tx.stockTransaction.create({
            data: {
              warehouseId: Number(toWarehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber,
              type: 'IN',
              quantity: item.quantity,
              referenceType: 'TRANSFER',
              referenceId: transfer.id
            }
          })
        }
      }

      return transfer
    })
  })

  // 9. Stock Takes (Kiểm kê kho)
  ipcMain.handle('takes-get-all', async () => {
    return await prisma.stockTake.findMany({
      include: {
        warehouse: true,
        user: {
          select: { fullName: true }
        },
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('takes-create', async (_, data) => {
    const { takeNo, warehouseId, notes, createdBy, status, items } = data

    return await prisma.$transaction(async (tx) => {
      // 1. Create StockTake
      const take = await tx.stockTake.create({
        data: {
          takeNo,
          warehouseId: Number(warehouseId),
          status,
          notes,
          createdBy: Number(createdBy),
          items: {
            create: items.map((item: any) => ({
              productId: Number(item.productId),
              lotNumber: item.lotNumber || null,
              systemQuantity: Number(item.systemQuantity),
              actualQuantity: Number(item.actualQuantity),
              difference: Number(item.difference),
              notes: item.notes || null
            }))
          }
        },
        include: {
          items: true
        }
      })

      // 2. If status is COMPLETED, update StockBalances and log ADJUST transactions
      if (status === 'COMPLETED') {
        for (const item of take.items) {
          // Find the StockBalance
          const balance = await tx.stockBalance.findFirst({
            where: {
              warehouseId: Number(warehouseId),
              productId: item.productId,
              lotNumber: item.lotNumber
            }
          })

          if (balance) {
            await tx.stockBalance.update({
              where: { id: balance.id },
              data: { quantity: item.actualQuantity }
            })
          } else {
            // If it didn't exist in system but was found during stock take
            await tx.stockBalance.create({
              data: {
                warehouseId: Number(warehouseId),
                productId: item.productId,
                lotNumber: item.lotNumber,
                quantity: item.actualQuantity
              }
            })
          }

          // Log ADJUST transaction if there is a difference
          if (item.difference !== 0) {
            await tx.stockTransaction.create({
              data: {
                warehouseId: Number(warehouseId),
                productId: item.productId,
                lotNumber: item.lotNumber,
                type: 'ADJUST',
                quantity: item.difference, // can be positive or negative
                referenceType: 'TAKE',
                referenceId: take.id
              }
            })
          }
        }
      }

      return take
    })
  })

  // 10. Stock Transactions (Inventory Ledger)
  ipcMain.handle('transactions-get-all', async () => {
    const transactions = await prisma.stockTransaction.findMany({
      include: {
        product: true
      },
      orderBy: { createdAt: 'desc' }
    })

    // Fetch details to build mapping dictionaries
    const [warehouses, receipts, issues, transfers, takes] = await Promise.all([
      prisma.warehouse.findMany(),
      prisma.goodsReceipt.findMany({
        include: { user: { select: { fullName: true } } }
      }),
      prisma.goodsIssue.findMany({
        include: { user: { select: { fullName: true } } }
      }),
      prisma.stockTransfer.findMany({
        include: { user: { select: { fullName: true } } }
      }),
      prisma.stockTake.findMany({
        include: { user: { select: { fullName: true } } }
      })
    ])

    const warehouseMap = new Map(warehouses.map((w) => [w.id, w]))
    const receiptMap = new Map(receipts.map((r) => [r.id, r]))
    const issueMap = new Map(issues.map((i) => [i.id, i]))
    const transferMap = new Map(transfers.map((t) => [t.id, t]))
    const takeMap = new Map(takes.map((tk) => [tk.id, tk]))

    const formatted = transactions.map((t) => {
      const warehouse = warehouseMap.get(t.warehouseId)
      let docNo = ''
      let userFullName = 'Hệ thống'
      let details = ''

      if (t.referenceType === 'RECEIPT') {
        const doc = receiptMap.get(t.referenceId)
        if (doc) {
          docNo = doc.receiptNo
          userFullName = doc.user?.fullName || 'Hệ thống'
          details = 'Nhập kho'
        }
      } else if (t.referenceType === 'ISSUE') {
        const doc = issueMap.get(t.referenceId)
        if (doc) {
          docNo = doc.issueNo
          userFullName = doc.user?.fullName || 'Hệ thống'
          details = 'Xuất kho'
        }
      } else if (t.referenceType === 'TRANSFER') {
        const doc = transferMap.get(t.referenceId)
        if (doc) {
          docNo = doc.transferNo
          userFullName = doc.user?.fullName || 'Hệ thống'
          details = 'Điều chuyển kho'
        }
      } else if (t.referenceType === 'TAKE') {
        const doc = takeMap.get(t.referenceId)
        if (doc) {
          docNo = doc.takeNo
          userFullName = doc.user?.fullName || 'Hệ thống'
          details = 'Kiểm kê kho'
        }
      }

      return {
        ...t,
        warehouseName: warehouse ? warehouse.name : `Kho ID: ${t.warehouseId}`,
        warehouseCode: warehouse ? warehouse.code : '',
        docNo,
        userFullName,
        details
      }
    })

    return formatted
  })

  // 11. Expiry Date Alerts
  ipcMain.handle('stock-get-expiring', async () => {
    const balances = await prisma.stockBalance.findMany({
      where: {
        quantity: { gt: 0 },
        lotNumber: { not: null }
      },
      include: {
        product: {
          select: {
            id: true,
            code: true,
            name: true,
            unit: true
          }
        },
        warehouse: {
          select: {
            id: true,
            name: true,
            code: true
          }
        }
      }
    })

    const formatted: any[] = []
    for (const bal of balances) {
      const receiptItem = await prisma.goodsReceiptItem.findFirst({
        where: {
          productId: bal.productId,
          lotNumber: bal.lotNumber
        },
        select: {
          expiryDate: true
        },
        orderBy: { id: 'desc' }
      })

      if (receiptItem && receiptItem.expiryDate) {
        formatted.push({
          id: bal.id,
          warehouseName: bal.warehouse.name,
          warehouseCode: bal.warehouse.code,
          productCode: bal.product.code,
          productName: bal.product.name,
          unit: bal.product.unit,
          lotNumber: bal.lotNumber,
          quantity: bal.quantity,
          expiryDate: receiptItem.expiryDate
        })
      }
    }

    return formatted.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
  })

  // 12. Database Backup & Restore
  ipcMain.handle('db-backup', async (event) => {
    const webContents = event.sender
    const win = BrowserWindow.fromWebContents(webContents)
    if (!win) return { success: false, error: 'Không tìm thấy cửa sổ ứng dụng' }

    const { filePath } = await dialog.showSaveDialog(win, {
      title: 'Sao lưu Cơ sở dữ liệu',
      defaultPath: `wms-backup-${new Date().toISOString().split('T')[0]}.db`,
      filters: [{ name: 'SQLite Database', extensions: ['db'] }]
    })

    if (!filePath) return { success: false, cancelled: true }

    try {
      fs.copyFileSync(dbPath, filePath)
      return { success: true, filePath }
    } catch (err: any) {
      console.error(err)
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('db-restore', async (event) => {
    const webContents = event.sender
    const win = BrowserWindow.fromWebContents(webContents)
    if (!win) return { success: false, error: 'Không tìm thấy cửa sổ ứng dụng' }

    const { filePaths } = await dialog.showOpenDialog(win, {
      title: 'Khôi phục Cơ sở dữ liệu',
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['openFile']
    })

    if (!filePaths || filePaths.length === 0) return { success: false, cancelled: true }

    const sourcePath = filePaths[0]

    try {
      await prisma.$disconnect()
      fs.copyFileSync(sourcePath, dbPath)
      await prisma.$connect()
      return { success: true }
    } catch (err: any) {
      console.error(err)
      return { success: false, error: err.message }
    }
  })

  // 13. Users CRUD & Roles
  ipcMain.handle('users-get-all', async () => {
    const users = await prisma.user.findMany({
      include: {
        roles: {
          include: {
            role: true
          }
        }
      },
      orderBy: { username: 'asc' }
    })
    return users.map((u) => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      roles: u.roles.map((ur) => ur.role.name)
    }))
  })

  ipcMain.handle('roles-get-all', async () => {
    return await prisma.role.findMany({
      orderBy: { name: 'asc' }
    })
  })

  ipcMain.handle('users-create', async (_, data) => {
    const hashedPassword = crypto.createHash('sha256').update(data.password).digest('hex')
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: data.username,
          password: hashedPassword,
          fullName: data.fullName,
          isActive: data.isActive !== undefined ? data.isActive : true
        }
      })
      if (data.roles && data.roles.length > 0) {
        for (const roleName of data.roles) {
          const role = await tx.role.findUnique({ where: { name: roleName } })
          if (role) {
            await tx.userRole.create({
              data: {
                userId: user.id,
                roleId: role.id
              }
            })
          }
        }
      }
      return user
    })
  })

  ipcMain.handle('users-update', async (_, { id, ...data }) => {
    return await prisma.$transaction(async (tx) => {
      const updateData: any = {
        username: data.username,
        fullName: data.fullName,
        isActive: data.isActive
      }
      if (data.password) {
        updateData.password = crypto.createHash('sha256').update(data.password).digest('hex')
      }

      const user = await tx.user.update({
        where: { id: Number(id) },
        data: updateData
      })

      await tx.userRole.deleteMany({
        where: { userId: user.id }
      })

      if (data.roles && data.roles.length > 0) {
        for (const roleName of data.roles) {
          const role = await tx.role.findUnique({ where: { name: roleName } })
          if (role) {
            await tx.userRole.create({
              data: {
                userId: user.id,
                roleId: role.id
              }
            })
          }
        }
      }
      return user
    })
  })

  ipcMain.handle('users-delete', async (_, id) => {
    return await prisma.user.delete({
      where: { id: Number(id) }
    })
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
