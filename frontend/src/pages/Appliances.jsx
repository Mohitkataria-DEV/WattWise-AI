import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2, Zap, Refrigerator, AirVent, WashingMachine, Lightbulb, Plug, Calculator } from 'lucide-react'
import { api, formatError } from '../api'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const emptyForm = { name: '', category: 'Other', rated_power_w: '100', hours_per_day: '2', days_per_month: '30', quantity: '1', notes: '' }
const categories = ['Cooling', 'Kitchen', 'Lighting', 'Entertainment', 'Laundry', 'Other']

const rupee = (value) =>
  value == null
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

export default function Appliances() {
  const [items, setItems] = useState([])
  const [tariff, setTariff] = useState({ tariff_rate: 8, currency: 'INR' })
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function load() {
    setLoading(true)
    try { 
      const [a, t] = await Promise.all([api.appliances(), api.tariff()])
      setItems(a)
      setTariff(t)
      setError('') 
    }
    catch (e) { setError(formatError(e)) }
    finally { setLoading(false) }
  }
  
  useEffect(() => { load() }, [])

  const totalKwh = useMemo(() => items.filter(x => x.is_active).reduce((sum, x) => sum + x.estimated_monthly_kwh, 0), [items])
  const totalCost = totalKwh * Number(tariff.tariff_rate || 0)

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await api.addAppliance({ 
        ...form, 
        rated_power_w: Number(form.rated_power_w), 
        hours_per_day: Number(form.hours_per_day), 
        days_per_month: Number(form.days_per_month), 
        quantity: Number(form.quantity) 
      })
      setForm(emptyForm)
      setShowForm(false)
      setSuccess('Appliance added successfully. Its consumption and cost are estimates based on the values you entered.')
      await load()
    } catch (e) { 
      setError(formatError(e)) 
    } finally { 
      setSaving(false) 
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this appliance?')) return
    try { 
      await api.deleteAppliance(id)
      await load() 
    } catch (e) { 
      setError(formatError(e)) 
    }
  }

  if (loading) return <Loading />

  return (
    <div className="page-stack">
      
      {/* ─── Summary Row ─── */}
      <div className="appliance-summary-row">
        <div className="summary-tile">
          <span>Active appliances</span>
          <strong>{items.filter(x => x.is_active).length}</strong>
        </div>
        <div className="summary-tile">
          <span>Estimated monthly use</span>
          <strong>{totalKwh.toFixed(1)} <small>kWh</small></strong>
        </div>
        <div className="summary-tile">
          <span>Estimated monthly cost</span>
          <strong>{rupee(totalCost)}</strong>
        </div>
        <button className="button button-primary add-appliance-button" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> Add appliance
        </button>
      </div>

      {error && <Notice type="error">{error}</Notice>}
      {success && <Notice type="success">{success}</Notice>}

      {/* ─── Add Form ─── */}
      {showForm && (
        <section className="panel form-panel">
          <div className="panel-heading">
            <div>
              <h3>Add a household appliance</h3>
              <p>Enter the rated power shown on the product label and typical usage.</p>
            </div>
          </div>
          <form onSubmit={submit}>
            <div className="form-grid three-col">
              <Field label="Appliance name">
                <input required maxLength="120" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Air conditioner" />
              </Field>
              <Field label="Category">
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {categories.map(c => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Rated power (W)">
                <input required type="number" min="1" max="100000" step="any" value={form.rated_power_w} onChange={e => setForm({ ...form, rated_power_w: e.target.value })} />
              </Field>
              <Field label="Hours used per day">
                <input required type="number" min="0" max="24" step="0.25" value={form.hours_per_day} onChange={e => setForm({ ...form, hours_per_day: e.target.value })} />
              </Field>
              <Field label="Days used per month">
                <input required type="number" min="0" max="31" step="1" value={form.days_per_month} onChange={e => setForm({ ...form, days_per_month: e.target.value })} />
              </Field>
              <Field label="Quantity">
                <input required type="number" min="1" max="100" step="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
              </Field>
            </div>
            <Field label="Notes (optional)">
              <input maxLength="500" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Model, usage assumptions, etc." />
            </Field>
            <div className="form-actions">
              <button type="button" className="button button-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : 'Save appliance'}</button>
            </div>
          </form>
        </section>
      )}

      {/* ─── Appliances Table ─── */}
      <section className="panel appliance-panel">
        <div className="panel-heading">
          <div>
            <h3>Your appliances</h3>
            <p>Ranked by estimated monthly electricity consumption.</p>
          </div>
          {/* Changed tag to plain text note */}
          <span className="appliance-note">Estimates only</span>
        </div>

        {items.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Appliance</th>
                  <th>Rated power</th>
                  <th>Usage</th>
                  <th>Monthly energy</th>
                  <th>Monthly cost</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...items].sort((a,b) => b.estimated_monthly_kwh - a.estimated_monthly_kwh).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="appliance-name">
                        <div className="appliance-mini-icon"><ApplianceIcon category={item.category} /></div>
                        <div>
                          <strong>{item.name}</strong>
                          <small>{item.category} · Qty {item.quantity}</small>
                        </div>
                      </div>
                    </td>
                    <td>{item.rated_power_w.toLocaleString()} W</td>
                    <td>{item.hours_per_day} h/day</td>
                    <td><strong className="highlight-text">{item.estimated_monthly_kwh.toFixed(1)} kWh</strong></td>
                    <td>{rupee(item.estimated_monthly_cost)}</td>
                    <td>
                      <button className="icon-button danger-icon" title="Delete appliance" onClick={() => remove(item.id)}>
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-chart">
            <div className="empty-icon"><Plug size={24} /></div>
            <strong>Your appliance list is empty</strong>
            <p>Add your household appliances to see their estimated energy consumption and cost.</p>
            <button className="button button-primary button-small" onClick={() => setShowForm(true)}>
              Add your first appliance
            </button>
          </div>
        )}
      </section>

      {/* ─── Bottom Note ─── */}
      <div className="appliance-explanation">
        <Calculator size={18} />
        <p>
          <strong>How we calculate this:</strong> Rated power (W) × Hours/day × Quantity ÷ 1,000 = Daily kWh. 
          This is multiplied by days/month to get monthly kWh. Actual usage can differ because many appliances cycle on and off.
        </p>
      </div>
    </div>
  )
}

function Field({ label, children }) { 
  return <label className="field-label">{label}{children}</label> 
}

function ApplianceIcon({ category }) { 
  if (category === 'Cooling') return <AirVent size={20} />; 
  if (category === 'Kitchen') return <Refrigerator size={20} />; 
  if (category === 'Laundry') return <WashingMachine size={20} />; 
  if (category === 'Lighting') return <Lightbulb size={20} />; 
  return <Zap size={20} />; 
}