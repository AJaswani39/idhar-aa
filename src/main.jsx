import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
if (import.meta.env.DEV && window.location.pathname === '/harmonic-soundboard') {
  const { default: HarmonicSoundboard } = await import('./components/HarmonicSoundboard.jsx')
  root.render(<StrictMode><HarmonicSoundboard /></StrictMode>)
} else if (import.meta.env.DEV && window.location.pathname === '/npc-lab') {
  const { default: NPCLaboratory } = await import('./components/NPCLaboratory.jsx')
  root.render(<StrictMode><NPCLaboratory /></StrictMode>)
} else if (import.meta.env.DEV && window.location.pathname === '/canon-inspector') {
  const { default: CanonInspector } = await import('./components/CanonInspector.jsx')
  root.render(<StrictMode><CanonInspector /></StrictMode>)
} else if (import.meta.env.DEV && window.location.pathname === '/horror-soundboard') {
  const { default: HorrorSoundboard } = await import('./components/HorrorSoundboard.jsx')
  root.render(<StrictMode><HorrorSoundboard /></StrictMode>)
} else if (import.meta.env.DEV && window.location.pathname === '/typography-preview') {
  const { default: TypographyPreview } = await import('./components/TypographyPreview.jsx')
  root.render(<StrictMode><TypographyPreview /></StrictMode>)
} else {
  root.render(<StrictMode><App /></StrictMode>)
}
