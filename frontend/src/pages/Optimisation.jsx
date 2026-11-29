import { useEffect, useState } from 'react'
import { BadgeIndianRupee, Lightbulb, TrendingDown, ShieldCheck } from 'lucide-react'
import { api, formatError } from '../api'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const rupee = (value) =>
  value == null
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

export default function Optimisation() {
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { 
    Promise.all([api.recommendations(), api.dashboard()])
      .then(([r, s]) => { setItems(r); setSummary(s) })
      .catch(e => setError(formatError(e)))
      .finally(() => setLoading(false)) 
  }, [])

  if (loading) return <Loading />
  if (error) return <Notice type="error">{error}</Notice>

  const totalKwhSaved = items.reduce((s, x) => s + Number(x.estimated_monthly_saving_kwh || 0), 0)
  const totalCostSaved = items.reduce((s, x) => s + Number(x.estimated_monthly_saving_cost || 0), 0)

  return (
    <div className="page-stack">
      
      {/* ─── Hero Section (Clean) ─── */}
      <section className="welcome-strip optimisation-strip">
        <div className="welcome-strip-copy">
          <span className="eyebrow">ENERGY OPTIMISATION</span>
          <h2>Save energy, save money</h2>
          <p>Discover practical changes you can make based on your appliance usage.</p>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <span className="welcome-pulse-ring" />
          <span className="welcome-pulse-ring welcome-pulse-ring-delayed" />
          <div className="welcome-bulb">
            <TrendingDown size={38} strokeWidth={1.8} />
          </div>
        </div>
      </section>

      {/* ─── Summary Stats ─── */}
      <div className="stats-grid two-stats">
        <div className="stat-card">
          <div className="stat-icon tone-green">
            <Lightbulb size={22} />
          </div>
          <div className="stat-label">Potential monthly savings</div>
          <div className="stat-value">{totalKwhSaved.toFixed(1)} <small>kWh</small></div>
          <div className="stat-detail">Illustrative opportunity, not guaranteed savings</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon tone-amber">
            <BadgeIndianRupee size={22} />
          </div>
          <div className="stat-label">Potential cost reduction</div>
          <div className="stat-value">{rupee(totalCostSaved)}</div>
          <div className="stat-detail">Based on your current tariff rate</div>
        </div>
      </div>

      {/* ─── Recommended Actions ─── */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Recommended actions</h3>
            <p>Review these suggestions and adjust your appliance usage where practical.</p>
          </div>
        </div>

        {items.length ? (
          <div className="recommendation-list">
            {items.map((item, index) => (
              <div className="recommendation-item" key={index}>
                <div className="rec-icon">
                  <Lightbulb size={20} />
                </div>
                
                <div className="recommendation-copy">
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                  <small>{item.basis}</small>
                </div>
                
                {item.estimated_monthly_saving_kwh > 0 && (
                  <div className="saving-chip">
                    Save {item.estimated_monthly_saving_kwh} kWh/mo
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-chart">
            <div className="empty-icon"><Lightbulb size={24} /></div>
            <strong>No suggestions yet</strong>
            <p>Once you add a few appliances, personalised saving tips will appear here.</p>
          </div>
        )}
      </section>

      {/* ─── Disclaimer ─── */}
      <div className="optimisation-disclaimer">
        <ShieldCheck size={18} />
        <p>
          Recommendations are rule-based and transparent. We will later improve them using your consumption patterns and the AI assistant. They are not automatically controlling your appliances.
        </p>
      </div>

    </div>
  )
}