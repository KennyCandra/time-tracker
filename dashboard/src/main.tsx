import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <p className="p-8 font-num text-2xl">Time Tracker</p>
  </StrictMode>,
)
