
import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Overview from './pages/Overview'
import Forecasting from './pages/Forecasting'
import Appliances from './pages/Appliances'
import DataImport from './pages/DataImport'
import Optimisation from './pages/Optimisation'
import Settings from './pages/Settings'
import ExtensionPage from './pages/ExtensionPage'
import Assistant from './pages/Assistant'
import { Zap } from 'lucide-react'

export default function App() {
  const [active, setActive] = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  function navigate(id) {
    setActive(id)
    setMobileOpen(false)
  }

  const page = {
    overview: <Overview onNavigate={navigate} />,
    forecast: <Forecasting />,
    appliances: <Appliances />,
    data: <DataImport />,
    optimisation: <Optimisation />,
    assistant: <Assistant />,
    vision: <ExtensionPage type="vision" onNavigate={navigate} />,
    settings: <Settings />,
  }[active]

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop ${mobileOpen ? 'show' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <div className={`sidebar-wrap ${mobileOpen ? 'mobile-open' : ''}`}>
        <Sidebar
          active={active}
          onNavigate={navigate}
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
        />
      </div>

      <main className="main-area">
        <div className="mobile-brand">
          <button onClick={() => setMobileOpen(true)}>☰</button>
          <span>
            <Zap size={17} fill="currentColor" />
            WattWise<span>AI</span>
          </span>
        </div>

        <Topbar active={active} />

        <div className="page-content">{page}</div>

        <footer className="app-footer">
          <span>© 2026 WattWise AI</span>
          <span>Energy intelligence · Local prototype</span>
        </footer>
      </main>
    </div>
  )
}
