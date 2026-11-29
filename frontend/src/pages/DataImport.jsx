
import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Zap,
  Save,
  RefreshCw,
  CheckCircle2,
  Info,
} from 'lucide-react'
import { api, formatError } from '../api'
import Notice from '../components/Notice'

function getLocalDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getCurrentMonth() {
  return getLocalDateString().slice(0, 7)
}

export default function DataImport() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [readings, setReadings] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const today = getLocalDateString()

  const { year, month } = useMemo(() => {
    const [selectedYear, selectedMonthNumber] = selectedMonth
      .split('-')
      .map(Number)

    return {
      year: selectedYear,
      month: selectedMonthNumber,
    }
  }, [selectedMonth])

  const daysInMonth = useMemo(() => {
    if (!year || !month) return 0
    return new Date(year, month, 0).getDate()
  }, [year, month])

  const dates = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    })
  }, [year, month, daysInMonth])

  useEffect(() => {
    let cancelled = false

    async function loadReadings() {
      if (!year || !month) return

      setLoading(true)
      setError('')
      setResult(null)
      setReadings({})

      try {
        const data = await api.monthlyReadings(year, month)

        if (cancelled) return

        const values = {}

        data.forEach((reading) => {
          const readingDate = reading.reading_time.slice(0, 10)
          values[readingDate] = String(reading.consumption_kwh)
        })

        setReadings(values)
      } catch (err) {
        if (!cancelled) {
          setError(formatError(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadReadings()

    return () => {
      cancelled = true
    }
  }, [year, month])

  function updateReading(date, value) {
    setReadings((previous) => ({
      ...previous,
      [date]: value,
    }))

    setResult(null)
  }

  async function saveAllReadings() {
    const entries = dates
      .filter((date) => {
        return readings[date] !== undefined &&
          readings[date] !== '' &&
          Number.isFinite(Number(readings[date]))
      })
      .map((date) => ({
        reading_date: date,
        consumption_kwh: Number(readings[date]),
      }))

    if (entries.length === 0) {
      setError('Please enter at least one daily reading before saving.')
      return
    }

    const invalidEntry = entries.find((entry) => {
      return entry.consumption_kwh < 0 ||
        entry.consumption_kwh > 10000
    })

    if (invalidEntry) {
      setError('Consumption must be between 0 and 10,000 kWh.')
      return
    }

    setSaving(true)
    setError('')
    setResult(null)

    try {
      const response = await api.saveMonthlyReadings(entries)

      setResult(response)

      // Reload saved readings to keep the table in sync.
      const updatedData = await api.monthlyReadings(year, month)

      const updatedValues = {}

      updatedData.forEach((reading) => {
        const readingDate = reading.reading_time.slice(0, 10)
        updatedValues[readingDate] = String(reading.consumption_kwh)
      })

      setReadings(updatedValues)
    } catch (err) {
      setError(formatError(err))
    } finally {
      setSaving(false)
    }
  }

  const recordedCount = dates.filter((date) => {
    return readings[date] !== undefined && readings[date] !== ''
  }).length

  const totalConsumption = dates.reduce((total, date) => {
    const value = readings[date]

    if (value === undefined || value === '') return total
    return total + Number(value || 0)
  }, 0)

  const monthLabel = selectedMonth
    ? new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString(
        'en-IN',
        { month: 'long', year: 'numeric' }
      )
    : ''

  return (
    <div className="page-stack">

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Monthly Meter Readings</h3>
            <p>
              Select a month and enter your daily electricity
              consumption directly into the table.
            </p>
          </div>

          <div className="upload-icon">
            <Zap size={22} />
          </div>
        </div>

        <div className="form-grid two-col">
          <label className="field-label">
            <span className="label-text">
              <CalendarDays size={16} />
              Select month
            </span>

            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </label>

          <div className="field-label">
            <span className="label-text">
              <CheckCircle2 size={16} />
              Reading progress
            </span>

            <div style={{
              padding: '12px 14px',
              border: '1px solid var(--border-color, #ddd)',
              borderRadius: '10px',
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              fontWeight: 600,
            }}>
              {recordedCount} / {daysInMonth} days entered
            </div>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>{monthLabel} Reading Sheet</h3>
            <p>
              Enter consumption in kWh for each date.
              Existing readings can also be edited.
            </p>
          </div>

          <button
            type="button"
            className="button button-secondary"
            onClick={() => setSelectedMonth(getCurrentMonth())}
            disabled={loading || saving}
          >
            <RefreshCw size={16} />
            Current month
          </button>
        </div>

        {error && <Notice type="error">{error}</Notice>}

        {result && (
          <Notice type="success">
            {result.message} New readings: {result.new_readings}.
            Updated readings: {result.updated_readings}.
          </Notice>
        )}

        {loading ? (
          <div style={{
            padding: '35px 10px',
            textAlign: 'center',
            color: 'var(--text-secondary, #888)',
          }}>
            Loading monthly readings...
          </div>
        ) : (
          <>
            <div style={{
              overflowX: 'auto',
              width: '100%',
              marginTop: '18px',
            }}>
              <table style={{
                width: '100%',
                minWidth: '540px',
                borderCollapse: 'collapse',
                textAlign: 'left',
              }}>
                <thead>
                  <tr style={{
                    background: 'var(--surface-secondary, #f3f4f6)',
                  }}>
                    <th style={cellStyle}>Date</th>
                    <th style={cellStyle}>Day</th>
                    <th style={cellStyle}>Consumption (kWh)</th>
                    <th style={cellStyle}>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {dates.map((date) => {
                    const dayDate = new Date(`${date}T00:00:00`)
                    const weekday = dayDate.toLocaleDateString(
                      'en-IN',
                      { weekday: 'short' }
                    )

                    const isFuture = date > today
                    const hasReading =
                      readings[date] !== undefined &&
                      readings[date] !== ''

                    return (
                      <tr
                        key={date}
                        style={{
                          borderBottom: '1px solid var(--border-color, #e5e7eb)',
                          opacity: isFuture ? 0.5 : 1,
                        }}
                      >
                        <td style={cellStyle}>
                          {dayDate.toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </td>

                        <td style={cellStyle}>
                          {weekday}
                        </td>

                        <td style={cellStyle}>
                          <input
                            type="number"
                            min="0"
                            max="10000"
                            step="0.01"
                            value={readings[date] ?? ''}
                            onChange={(e) =>
                              updateReading(date, e.target.value)
                            }
                            placeholder="Enter kWh"
                            disabled={isFuture || saving}
                            style={{
                              width: '145px',
                              maxWidth: '100%',
                              padding: '9px 10px',
                              border: '1px solid var(--border-color, #ccc)',
                              borderRadius: '8px',
                              background: 'var(--input-background, transparent)',
                              color: 'inherit',
                              fontSize: '14px',
                            }}
                          />
                        </td>

                        <td style={cellStyle}>
                          {isFuture ? (
                            <span style={{ color: '#999' }}>
                              Upcoming
                            </span>
                          ) : hasReading ? (
                            <span style={{
                              color: '#16a34a',
                              fontWeight: 600,
                            }}>
                              Recorded
                            </span>
                          ) : (
                            <span style={{ color: '#d97706' }}>
                              Not entered
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '15px',
              marginTop: '22px',
            }}>
              <div>
                <div style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary, #888)',
                }}>
                  Total entered consumption
                </div>

                <div style={{
                  fontSize: '25px',
                  fontWeight: 700,
                  marginTop: '3px',
                }}>
                  {totalConsumption.toFixed(2)} kWh
                </div>
              </div>

              <button
                type="button"
                className="button button-primary"
                onClick={saveAllReadings}
                disabled={saving || loading || recordedCount === 0}
              >
                <Save size={17} />
                {saving ? 'Saving readings...' : 'Save All Readings'}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <div className="forecast-note-box">
          <Info size={18} />
          <p>
            Enter the daily consumption value in kWh shown by your
            PSPCL app or meter. Do not enter the cumulative meter
            reading. Empty dates are ignored and are not treated as zero.
            WattWise AI is not directly connected to the PSPCL smart meter.
          </p>
        </div>
      </section>
    </div>
  )
}

const cellStyle = {
  padding: '12px 14px',
  fontSize: '14px',
  whiteSpace: 'nowrap',
}
