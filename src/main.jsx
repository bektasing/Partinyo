import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { migrateLegacyStorage } from './utils/storageMigration.js'
import './index.css'

migrateLegacyStorage()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
