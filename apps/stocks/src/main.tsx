import { createRoot } from 'react-dom/client'
import './index.css'
import '@salad/log/client'
import '@salad/fonts/fonts.css'
import App from './app.tsx'

createRoot(document.getElementById('root')!).render(<App />)
