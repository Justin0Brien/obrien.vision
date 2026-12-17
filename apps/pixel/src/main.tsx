import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      // Include the site's canonical /pixel URL as well as /pixel/* assets.
      // The response's Service-Worker-Allowed header permits this exact scope.
      scope: import.meta.env.BASE_URL.replace(/\/$/, ''),
    }).catch(() => {
      // Offline caching is optional; a restricted browser can still use Pixel.
    })
  })
}
