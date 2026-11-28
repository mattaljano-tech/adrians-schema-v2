import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ParentApp from './parent/ParentApp.jsx'
import LinkDeviceScreen from './child/LinkDeviceScreen.jsx'

// Enkel routing via adressens #-del, så att dagens app fungerar som förut:
//   (ingen #)      → barnets app (som i dag)
//   #/foralder     → föräldravyn (inloggning, familj, barn)
//   #/koppla       → koppla barnets enhet med en kod
const routeFromHash = () => {
  const hash = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  if (hash === 'foralder') return 'parent'
  if (hash === 'koppla') return 'link'
  return 'child'
}

const Root = () => {
  const [route, setRoute] = useState(routeFromHash)
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  if (route === 'parent') return <ParentApp />
  if (route === 'link') return <LinkDeviceScreen />
  return <App />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
