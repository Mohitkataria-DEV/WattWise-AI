
import {
  Activity, BrainCircuit, ChartNoAxesCombined, ChevronLeft, FileUp,
  House, Lightbulb, Settings, Zap,
} from 'lucide-react'

const items = [
  { id: 'overview', label: 'Overview', icon: House, section: 'WORKSPACE' },
  { id: 'forecast', label: 'Energy forecasting', icon: ChartNoAxesCombined },
  { id: 'appliances', label: 'Appliances', icon: Zap },
  { id: 'data', label: 'Meter data', icon: FileUp },
  { id: 'optimisation', label: 'Optimisation', icon: Lightbulb, section: 'INTELLIGENCE' },
  { id: 'assistant', label: 'AI assistant', icon: BrainCircuit },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'PREFERENCES' },
]

export default function Sidebar({ active, onNavigate, collapsed, onToggle }) {
  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="brand-row">
        <div className="brand-mark">
          <Zap size={20} fill="currentColor" />
        </div>

        {!collapsed && (
          <div className="brand-copy">
            <strong>WattWise<span>AI</span></strong>
            <small>ENERGY INTELLIGENCE</small>
          </div>
        )}

        <button
          className="collapse-button"
          onClick={onToggle}
          aria-label="Toggle sidebar"
        >
          <ChevronLeft size={18} />
        </button>
      </div>

      <div className="workspace-pill">
        <div className="workspace-avatar">
          <House size={14} strokeWidth={2.5} />
        </div>
        {!collapsed && (
          <>
            <span>My Household</span>
            <span className="online-dot" />
          </>
        )}
      </div>

      <nav className="side-nav">
        {items.map((item) => {
          const Icon = item.icon

          return (
            <div key={item.id}>
              {item.section && !collapsed && (
                <div className="nav-section">{item.section}</div>
              )}

              <button
                className={`nav-item ${active === item.id ? 'active' : ''} ${item.future ? 'nav-future' : ''}`}
                onClick={() => onNavigate(item.id)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} strokeWidth={1.8} />

                {!collapsed && (
                  <>
                    <span>{item.label}</span>
                    {item.future && <em>SOON</em>}
                  </>
                )}
              </button>
            </div>
          )
        })}
      </nav>

      {!collapsed && (
        <div className="sidebar-bottom">
          <div className="sidebar-tip-icon">
            <Activity size={16} />
          </div>
          <div>
            <strong>Build smarter habits</strong>
            <p>Small changes can make a measurable difference.</p>
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        {!collapsed && <span>WATTWISE AI · LOCAL PROTOTYPE</span>}
      </div>
    </aside>
  )
}
