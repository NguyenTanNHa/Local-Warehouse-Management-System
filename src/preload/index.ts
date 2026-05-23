import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  login: (credentials) => ipcRenderer.invoke('auth-login', credentials),
  getDashboardStats: () => ipcRenderer.invoke('dashboard-get-stats'),
  getProducts: () => ipcRenderer.invoke('products-get-all'),
  createProduct: (data) => ipcRenderer.invoke('products-create', data),
  updateProduct: (data) => ipcRenderer.invoke('products-update', data),
  deleteProduct: (id) => ipcRenderer.invoke('products-delete', id),
  getCategories: () => ipcRenderer.invoke('categories-get-all'),
  createCategory: (data) => ipcRenderer.invoke('categories-create', data),
  getWarehouses: () => ipcRenderer.invoke('warehouses-get-all'),
  createWarehouse: (data) => ipcRenderer.invoke('warehouses-create', data),
  getWarehouseStock: (warehouseId) => ipcRenderer.invoke('warehouses-get-stock', warehouseId),
  getPartners: () => ipcRenderer.invoke('partners-get-all'),
  createSupplier: (data) => ipcRenderer.invoke('partners-create-supplier', data),
  updateSupplier: (data) => ipcRenderer.invoke('partners-update-supplier', data),
  deleteSupplier: (id) => ipcRenderer.invoke('partners-delete-supplier', id),
  createCustomer: (data) => ipcRenderer.invoke('partners-create-customer', data),
  updateCustomer: (data) => ipcRenderer.invoke('partners-update-customer', data),
  deleteCustomer: (id) => ipcRenderer.invoke('partners-delete-customer', id),
  getReceipts: () => ipcRenderer.invoke('receipts-get-all'),
  createReceipt: (data) => ipcRenderer.invoke('receipts-create', data),
  getIssues: () => ipcRenderer.invoke('issues-get-all'),
  createIssue: (data) => ipcRenderer.invoke('issues-create', data),
  getTransfers: () => ipcRenderer.invoke('transfers-get-all'),
  createTransfer: (data) => ipcRenderer.invoke('transfers-create', data),
  getTakes: () => ipcRenderer.invoke('takes-get-all'),
  createTake: (data) => ipcRenderer.invoke('takes-create', data),
  getTransactions: () => ipcRenderer.invoke('transactions-get-all'),
  getExpiringStock: () => ipcRenderer.invoke('stock-get-expiring'),
  backupDatabase: () => ipcRenderer.invoke('db-backup'),
  restoreDatabase: () => ipcRenderer.invoke('db-restore'),
  getUsers: () => ipcRenderer.invoke('users-get-all'),
  createUser: (data) => ipcRenderer.invoke('users-create', data),
  updateUser: (data) => ipcRenderer.invoke('users-update', data),
  deleteUser: (id) => ipcRenderer.invoke('users-delete', id),
  getRoles: () => ipcRenderer.invoke('roles-get-all')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
