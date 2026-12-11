import {createRoot} from 'react-dom/client'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './studio.css'
import './simulator.css'
import {App} from './App'
createRoot(document.getElementById('root')!).render(<App/>)
