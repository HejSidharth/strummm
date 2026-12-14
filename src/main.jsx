import React from 'react'
import ReactDOM from 'react-dom/client'
import Trainer from './Trainer.jsx'
import './index.css'
import './trainer.css'

const library = location.pathname === '/library'
const App = library ? React.lazy(() => import('./App.jsx')) : Trainer
document.documentElement.classList.toggle('dark', library)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <React.Suspense fallback={null}><App /></React.Suspense>
  </React.StrictMode>,
)

