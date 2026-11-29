import { useEffect, useState } from 'react'
import { Save, Settings as SettingsIcon, IndianRupee, Zap, Info } from 'lucide-react'
import { api, formatError } from '../api'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

export default function Settings() {
  const [form, setForm] = useState({
    tariff_rate: 8,
    currency: 'INR',
    monthly_limit_kwh: 300,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    api.tariff()
      .then(data => setForm(data))
      .catch(e => setError(formatError(e)))
      .finally(() => setLoading(false))
  }, [])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const data = await api.updateTariff({
        tariff_rate: Number(form.tariff_rate),
        currency: form.currency,
        monthly_limit_kwh: Number(form.monthly_limit_kwh),
      })
      setForm(data)
      setSuccess('Your electricity settings have been saved successfully.')
    } catch (e) {
      setError(formatError(e))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="page-stack">
      <section className="panel settings-panel">
        
        <div className="panel-heading">
          <div>
            <h3>Electricity settings</h3>
            <p>Manage your tariff rate and monthly usage target.</p>
          </div>
          <div className="upload-icon">
            <SettingsIcon size={22} />
          </div>
        </div>

        <form onSubmit={submit} className="settings-form">
          <div className="form-grid two-col">
            
            {/* Pricing Group */}
            <div className="settings-group">
              <div className="settings-group-title">
                <IndianRupee size={16} /> Pricing
              </div>
              
              <label className="field-label">
                Rate per kWh
                <input
                  required
                  type="number"
                  min="0.01"
                  max="10000"
                  step="0.01"
                  value={form.tariff_rate}
                  onChange={e => setForm({ ...form, tariff_rate: e.target.value })}
                />
              </label>

              <label className="field-label">
                Currency
                <select
                  value={form.currency}
                  onChange={e => setForm({ ...form, currency: e.target.value })}
                >
                  <option value="INR">INR (₹) - Indian Rupee</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                </select>
              </label>
            </div>

            {/* Usage Group */}
            <div className="settings-group">
              <div className="settings-group-title">
                <Zap size={16} /> Usage target
              </div>
              
              <label className="field-label">
                Monthly electricity limit (kWh)
                <input
                  required
                  type="number"
                  min="0.01"
                  max="100000"
                  step="0.01"
                  value={form.monthly_limit_kwh}
                  onChange={e => setForm({ ...form, monthly_limit_kwh: e.target.value })}
                />
              </label>
              <p className="field-help">
                Example: A typical household might use around 300 kWh per month.
              </p>
            </div>

          </div>

          <div className="form-actions settings-actions">
            <button
              className="button button-primary"
              disabled={saving}
              type="submit"
            >
              {saving ? (
                'Saving...'
              ) : (
                <>
                  <Save size={18} />
                  Save settings
                </>
              )}
            </button>
          </div>
        </form>

        {error && <Notice type="error">{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
      </section>

      {/* ─── Info Box ─── */}
      <div className="settings-info">
        <Info size={20} />
        <div>
          <strong>How we use these settings</strong>
          <p>
            WattWise AI uses your monthly limit to track usage, show remaining units, and calculate a dynamic daily allowance. 
            The tariff rate is used only for estimates — your actual bill may include fixed charges, taxes, and slab-based rates.
          </p>
        </div>
      </div>
    </div>
  )
}