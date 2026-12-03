import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
if (import.meta.env.DEV && window.location.pathname === '/harmonic-soundboard') {
  const { default: HarmonicSoundboard } = await import('./components/HarmonicSoundboard.jsx')
  root.render(<StrictMode><HarmonicSoundboard /></StrictMode>)
} else {
  root.render(<StrictMode><App /></StrictMode>)
}
