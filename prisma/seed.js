const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
const crypto = require('crypto')

async function main() {
  console.log('Seeding database...')

  // Clear existing database
  await prisma.userRole.deleteMany()
  await prisma.permission.deleteMany()
  await prisma.role.deleteMany()
  await prisma.stockBalance.deleteMany()
  await prisma.stockTransaction.deleteMany()
  await prisma.goodsReceiptItem.deleteMany()
  await prisma.goodsReceipt.deleteMany()
  await prisma.goodsIssueItem.deleteMany()
  await prisma.goodsIssue.deleteMany()
  await prisma.product.deleteMany()
  await prisma.productCategory.deleteMany()
  await prisma.warehouse.deleteMany()
  await prisma.supplier.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.user.deleteMany()

  // 1. Create Roles
  const adminRole = await prisma.role.create({
    data: { name: 'Admin', description: 'Quản trị hệ thống' }
  })
  const managerRole = await prisma.role.create({
    data: { name: 'Warehouse Manager', description: 'Quản lý kho' }
  })
  const staffRole = await prisma.role.create({
    data: { name: 'Staff', description: 'Nhân viên kho' }
  })

  // Helper to hash passwords using SHA256
  const hashPassword = (password) => {
    return crypto.createHash('sha256').update(password).digest('hex')
  }

  // 2. Create Users
  const adminUser = await prisma.user.create({
    data: {
      username: 'admin',
      password: hashPassword('123456'),
      fullName: 'Quản trị viên',
      isActive: true,
      roles: {
        create: {
          roleId: adminRole.id
        }
      }
    }
  })

  const managerUser = await prisma.user.create({
    data: {
      username: 'manager',
      password: hashPassword('123456'),
      fullName: 'Nguyễn Văn Quản Lý',
      isActive: true,
      roles: {
        create: {
          roleId: managerRole.id
        }
      }
    }
  })

  const staffUser = await prisma.user.create({
    data: {
      username: 'staff',
      password: hashPassword('123456'),
      fullName: 'Trần Văn Nhân Viên',
      isActive: true,
      roles: {
        create: {
          roleId: staffRole.id
        }
      }
    }
  })

  // 3. Create Warehouses
  const whA = await prisma.warehouse.create({
    data: { code: 'KHO-A', name: 'Kho chính (Hà Nội)', address: '123 Đường Láng, Hà Nội', notes: 'Kho chứa thiết bị điện tử chính' }
  })
  const whB = await prisma.warehouse.create({
    data: { code: 'KHO-B', name: 'Kho chi nhánh (TP.HCM)', address: '456 Nguyễn Huệ, Quận 1, TP.HCM', notes: 'Kho chứa linh kiện & phụ kiện' }
  })

  // 4. Create Product Categories
  const catMobile = await prisma.productCategory.create({
    data: { name: 'Điện thoại' }
  })
  const catLaptop = await prisma.productCategory.create({
    data: { name: 'Máy tính xách tay' }
  })
  const catAccessory = await prisma.productCategory.create({
    data: { name: 'Phụ kiện' }
  })

  // 5. Create Products
  const prodIphone = await prisma.product.create({
    data: {
      code: 'IP15P',
      name: 'iPhone 15 Pro 128GB',
      barcode: '190198066548',
      categoryId: catMobile.id,
      unit: 'Chiếc',
      purchasePrice: 24000000,
      sellingPrice: 28000000,
      minStock: 5,
      maxStock: 50
    }
  })

  const prodMacbook = await prisma.product.create({
    data: {
      code: 'MBP14',
      name: 'MacBook Pro 14 M3 8GB/512GB',
      barcode: '195949603522',
      categoryId: catLaptop.id,
      unit: 'Chiếc',
      purchasePrice: 35000000,
      sellingPrice: 39500000,
      minStock: 2,
      maxStock: 20
    }
  })

  const prodMouse = await prisma.product.create({
    data: {
      code: 'MX2S',
      name: 'Chuột không dây Logitech MX Master 2S',
      barcode: '097855132048',
      categoryId: catAccessory.id,
      unit: 'Chiếc',
      purchasePrice: 1200000,
      sellingPrice: 1600000,
      minStock: 10,
      maxStock: 100
    }
  })

  const prodKeyboard = await prisma.product.create({
    data: {
      code: 'K2V2',
      name: 'Bàn phím cơ Keychron K2 V2',
      barcode: '489709382218',
      categoryId: catAccessory.id,
      unit: 'Chiếc',
      purchasePrice: 1500000,
      sellingPrice: 1950000,
      minStock: 5,
      maxStock: 50
    }
  })

  // 6. Create Suppliers & Customers
  const supA = await prisma.supplier.create({
    data: { code: 'NCC-APPLE', name: 'Công ty TNHH Apple Việt Nam', phone: '18001127', email: 'contact@apple.com.vn', address: 'Quận 1, TP.HCM' }
  })
  const supB = await prisma.supplier.create({
    data: { code: 'NCC-LOGITECH', name: 'Nhà phân phối Logitech SPC', phone: '02437918666', email: 'spc@spc.com.vn', address: 'Cầu Giấy, Hà Nội' }
  })

  const cusX = await prisma.customer.create({
    data: { code: 'KH-MINH', name: 'Nguyễn Tuấn Minh', phone: '0988777666', email: 'minh.nt@gmail.com', address: 'Thanh Xuân, Hà Nội' }
  })
  const cusY = await prisma.customer.create({
    data: { code: 'KH-LAN', name: 'Hoàng Thị Lan', phone: '0912345678', email: 'lan.ht@yahoo.com', address: 'Quận 3, TP.HCM' }
  })

  // 7. Initial Goods Receipts (Nhập kho)
  // Receipt 1: iPhone 15 Pro into Warehouse A
  const receipt1 = await prisma.goodsReceipt.create({
    data: {
      receiptNo: 'GR-20260522-01',
      warehouseId: whA.id,
      supplierId: supA.id,
      status: 'COMPLETED',
      notes: 'Nhập hàng iPhone 15 Pro đợt 1',
      createdBy: adminUser.id,
      createdAt: new Date(),
      items: {
        create: [
          { productId: prodIphone.id, quantity: 20, price: 24000000, lotNumber: 'LOT-IP15-01', expiryDate: new Date('2028-12-31') }
        ]
      }
    }
  })

  await prisma.stockBalance.create({
    data: { warehouseId: whA.id, productId: prodIphone.id, lotNumber: 'LOT-IP15-01', quantity: 20 }
  })
  await prisma.stockTransaction.create({
    data: { warehouseId: whA.id, productId: prodIphone.id, lotNumber: 'LOT-IP15-01', type: 'IN', quantity: 20, referenceType: 'RECEIPT', referenceId: receipt1.id }
  })

  // Receipt 2: Logitech & Keychron accessories into Warehouse B
  const receipt2 = await prisma.goodsReceipt.create({
    data: {
      receiptNo: 'GR-20260522-02',
      warehouseId: whB.id,
      supplierId: supB.id,
      status: 'COMPLETED',
      notes: 'Nhập phụ kiện Logitech & Keychron',
      createdBy: managerUser.id,
      createdAt: new Date(),
      items: {
        create: [
          { productId: prodMouse.id, quantity: 50, price: 1200000, lotNumber: 'LOT-MX2S-01', expiryDate: new Date('2027-06-30') },
          { productId: prodKeyboard.id, quantity: 15, price: 1500000, lotNumber: 'LOT-K2V2-01', expiryDate: new Date('2027-12-31') }
        ]
      }
    }
  })

  await prisma.stockBalance.create({
    data: { warehouseId: whB.id, productId: prodMouse.id, lotNumber: 'LOT-MX2S-01', quantity: 50 }
  })
  await prisma.stockTransaction.create({
    data: { warehouseId: whB.id, productId: prodMouse.id, lotNumber: 'LOT-MX2S-01', type: 'IN', quantity: 50, referenceType: 'RECEIPT', referenceId: receipt2.id }
  })

  await prisma.stockBalance.create({
    data: { warehouseId: whB.id, productId: prodKeyboard.id, lotNumber: 'LOT-K2V2-01', quantity: 15 }
  })
  await prisma.stockTransaction.create({
    data: { warehouseId: whB.id, productId: prodKeyboard.id, lotNumber: 'LOT-K2V2-01', type: 'IN', quantity: 15, referenceType: 'RECEIPT', referenceId: receipt2.id }
  })

  // 8. Initial Goods Issue (Xuất kho)
  // Issue 1: 2 mice Logitech from Warehouse B to Customer Minh
  const issue1 = await prisma.goodsIssue.create({
    data: {
      issueNo: 'GI-20260522-01',
      warehouseId: whB.id,
      customerId: cusX.id,
      status: 'COMPLETED',
      notes: 'Bán lẻ chuột Logitech cho khách hàng Nguyễn Tuấn Minh',
      createdBy: staffUser.id,
      createdAt: new Date(),
      items: {
        create: [
          { productId: prodMouse.id, quantity: 2, price: 1600000, lotNumber: 'LOT-MX2S-01' }
        ]
      }
    }
  })

  await prisma.stockBalance.update({
    where: {
      warehouseId_productId_lotNumber: {
        warehouseId: whB.id,
        productId: prodMouse.id,
        lotNumber: 'LOT-MX2S-01'
      }
    },
    data: { quantity: 48 }
  })

  await prisma.stockTransaction.create({
    data: { warehouseId: whB.id, productId: prodMouse.id, lotNumber: 'LOT-MX2S-01', type: 'OUT', quantity: 2, referenceType: 'ISSUE', referenceId: issue1.id }
  })

  console.log('Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
