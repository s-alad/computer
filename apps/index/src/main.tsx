import '@salad/log/client'
import '@salad/ui/base.css'
import { createRoot } from 'react-dom/client'
import App from './app.tsx'

createRoot(document.getElementById('root')!).render(<App />)
