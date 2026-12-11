import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import './App.css'
import './provider-portal.css'
import './landing-about.css'
import './footer.css'
import './landing-navigation.css'
import './auth-pages.css'

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
