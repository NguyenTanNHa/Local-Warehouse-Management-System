import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { createLocalStorageFallbackApi } from './lib/fallbackApi'

if (!window.api) {
  window.api = createLocalStorageFallbackApi()
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
