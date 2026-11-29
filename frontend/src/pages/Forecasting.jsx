
import { useEffect, useState } from 'react'
import {
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  RefreshCw,
  Info,
  Zap,
} from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api, formatError } from '../api'
import Notice from '../components/Notice'
import Loading from '../components/Loading'

function getTomorrow() {
  const date = new Date()
  date.setDate(date.getDate() + 1)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function Forecasting() {
  const [targetDate, setTargetDate] = useState(getTomorrow())
  const [lag1, setLag1] = useState('')
  const [lag7, setLag7] = useState('')
  const [lag14, setLag14] = useState('')

  const [models, setModels] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [result, setResult] = useState(null)

  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.modelStatus(), api.metrics()])
      .then(([modelData, metricData]) => {
        setModels(modelData)
        setMetrics(metricData)
      })
      .catch((err) => setError(formatError(err)))
      .finally(() => setInitialLoading(false))
  }, [])

  async function runForecast(e) {
    e.preventDefault()

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await api.manualDailyForecast({
        target_date: targetDate,
        lag_1: Number(lag1),
        lag_7: Number(lag7),
        lag_14: Number(lag14),
      })

      setResult(response)
    } catch (err) {
      setError(formatError(err))
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) return <Loading />

  const ready = models?.daily_random_forest?.ready
  const metric = metrics?.daily

  const chartData = result?.points?.map((point) => ({
    label: new Date(point.timestamp).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
    kwh: point.predicted_kwh,
  })) || []

  const predictedValue = result?.points?.[0]?.predicted_kwh
  const formattedDate = result?.points?.[0]?.timestamp
    ? new Date(result.points[0].timestamp).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ''

  return (
    <div className="page-stack">

      {/* Prediction inputs */}
      <section className="panel forecast-control-panel">
        <div className="panel-heading">
          <div>
            <h3>Daily electricity forecast</h3>
            <p>
              Enter three previous consumption values to predict your
              electricity usage for a selected date.
            </p>
          </div>

          <div className="forecast-badge">
            <BrainCircuit size={18} /> Random Forest Model
          </div>
        </div>

        <form onSubmit={runForecast}>
          <div className="form-grid two-col">

            <label className="field-label">
              <span className="label-text">
                <CalendarDays size={16} /> Prediction date
              </span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                required
              />
              <small>Select the date you want to predict.</small>
            </label>

            <label className="field-label">
              <span className="label-text">
                <Zap size={16} /> Yesterday's electricity usage (kWh)
              </span>
              <input
                type="number"
                min="0"
                max="10000"
                step="0.01"
                value={lag1}
                onChange={(e) => setLag1(e.target.value)}
                placeholder="Example: 6.5"
                required
              />
              <small>Consumption on the day before your prediction date.</small>
            </label>

            <label className="field-label">
              <span className="label-text">
                <Zap size={16} /> Electricity usage 7 days ago (kWh)
              </span>
              <input
                type="number"
                min="0"
                max="10000"
                step="0.01"
                value={lag7}
                onChange={(e) => setLag7(e.target.value)}
                placeholder="Example: 5.8"
                required
              />
              <small>Consumption exactly one week before the prediction date.</small>
            </label>

            <label className="field-label">
              <span className="label-text">
                <Zap size={16} /> Electricity usage 14 days ago (kWh)
              </span>
              <input
                type="number"
                min="0"
                max="10000"
                step="0.01"
                value={lag14}
                onChange={(e) => setLag14(e.target.value)}
                placeholder="Example: 7.2"
                required
              />
              <small>Consumption exactly two weeks before the prediction date.</small>
            </label>

          </div>

          <div className="forecast-actions">
            <button
              type="submit"
              className="button button-primary"
              disabled={!ready || loading}
            >
              {loading ? (
                <>
                  <RefreshCw size={16} className="spin" />
                  Predicting...
                </>
              ) : (
                <>
                  <ChartNoAxesCombined size={16} />
                  Predict Daily Consumption
                </>
              )}
            </button>

            <span className={`status-pill ${ready ? 'status-ready' : 'status-missing'}`}>
              {ready ? 'Model ready' : 'Model missing'}
            </span>
          </div>
        </form>

        {!ready && (
          <Notice type="info">
            The daily Random Forest model is not ready. Check the model and
            feature files inside backend/models/.
          </Notice>
        )}

        {error && <Notice type="error">{error}</Notice>}
      </section>

      {/* Prediction chart and highlighted result */}
      <section className="panel chart-panel forecast-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Predicted electricity consumption</h3>
            <p>
              {result
                ? `Daily prediction for ${formattedDate}`
                : 'Your electricity consumption prediction will appear here.'}
            </p>
          </div>
        </div>

        {loading ? (
          <Loading label="Generating daily prediction..." />
        ) : chartData.length ? (
          <div className="forecast-result-wrap">

            {/* Green prediction card */}
            <div
              style={{
                background: 'linear-gradient(135deg, #e5f7eb, #d1f0dc)',
                border: '1px solid #a8dfba',
                borderRadius: '16px',
                padding: '26px',
                marginBottom: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div>
                <div style={{
                  color: '#267344',
                  fontSize: '14px',
                  fontWeight: 700,
                  marginBottom: '8px',
                }}>
                  PREDICTED DAILY CONSUMPTION
                </div>

                <div style={{
                  color: '#155c32',
                  fontSize: '42px',
                  fontWeight: 800,
                  lineHeight: 1.2,
                }}>
                  {Number(predictedValue).toFixed(3)}
                  <span style={{ fontSize: '20px', marginLeft: '8px' }}>
                    kWh
                  </span>
                </div>

                <div style={{
                  color: '#397451',
                  fontSize: '14px',
                  marginTop: '8px',
                }}>
                  Expected electricity usage for the selected date
                </div>
              </div>

              <div style={{
                background: '#ffffff',
                borderRadius: '12px',
                padding: '14px 20px',
                color: '#267344',
                fontWeight: 600,
              }}>
                <CalendarDays size={15} style={{
                  display: 'inline',
                  marginRight: '7px',
                  verticalAlign: 'middle',
                }} />
                {formattedDate}
              </div>
            </div>

            {/* Chart */}
            <div className="chart-wrap forecast-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 20, right: 25, left: 5, bottom: 15 }}
                >
                  <CartesianGrid
                    strokeDasharray="4 4"
                    stroke="#eef2ef"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#7a8c80', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                  />

                  <YAxis
                    tick={{ fill: '#7a8c80', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={10}
                    width={55}
                    label={{
                      value: 'kWh',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: '#8a998f', fontSize: 12 },
                    }}
                  />

                  <Tooltip
                    contentStyle={{
                      border: '1px solid #e2e8e4',
                      borderRadius: 10,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                    formatter={(value) => [
                      `${Number(value).toFixed(3)} kWh`,
                      'Predicted consumption',
                    ]}
                  />

                  <Line
                    type="monotone"
                    dataKey="kwh"
                    stroke="#2b7a4f"
                    strokeWidth={3}
                    dot={{ r: 6, fill: '#2b7a4f', strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="forecast-note-box">
              <Info size={18} />
              <p>{result.note}</p>
            </div>

            <p className="strategy-note">
              <strong>Model:</strong> {result.model_name}
            </p>
          </div>
        ) : (
          <div className="empty-chart">
            <div className="empty-icon">
              <ChartNoAxesCombined size={24} />
            </div>
            <strong>Your prediction will appear here</strong>
            <p>
              Enter the three historical consumption values and generate
              your daily forecast.
            </p>
          </div>
        )}
      </section>

      {/* Daily model evaluation */}
      <div className="section-heading">
        <div>
          <h3>Daily model evaluation results</h3>
          <p>
            Lower error values indicate better predictions on historical test data.
          </p>
        </div>
      </div>

      <div className="panel metrics-panel">
        <div className="metric-title">
          Daily Random Forest Model
        </div>

        <div className="metrics-grid">
          <Metric
            label="Previous-day baseline MAE"
            subtitle="Simple baseline error"
            value={metric?.test?.previous_day_baseline?.mae}
          />

          <Metric
            label="Random Forest MAE"
            subtitle="Our model's average error"
            value={metric?.test?.random_forest?.mae}
          />

          <Metric
            label="Previous-day baseline RMSE"
            subtitle="Baseline larger errors"
            value={metric?.test?.previous_day_baseline?.rmse}
          />

          <Metric
            label="Random Forest RMSE"
            subtitle="Our model's larger errors"
            value={metric?.test?.random_forest?.rmse}
          />
        </div>

        <div className="metric-footnote">
          <Info
            size={14}
            style={{
              display: 'inline',
              marginRight: 6,
              verticalAlign: 'text-bottom',
            }}
          />
          {metric?.note} These results were recorded in the Kaggle notebook
          and have not been rerun by this web app.
        </div>
      </div>

      <div className="disclaimer-line">
        This is a model-based estimate, not a guaranteed reading of future
        electricity consumption. Actual usage may differ.
      </div>
    </div>
  )
}

function Metric({ label, subtitle, value }) {
  return (
    <div className="metric-cell">
      <span>{label}</span>
      <small className="metric-subtitle">{subtitle}</small>
      <strong>
        {value == null ? '—' : Number(value).toFixed(4)}
      </strong>
    </div>
  )
}
