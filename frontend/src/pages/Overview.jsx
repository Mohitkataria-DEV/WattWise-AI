
import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Database,
  IndianRupee,
  Lightbulb,
  TrendingUp,
  Zap,
  Receipt,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api, formatError } from '../api'
import StatCard from '../components/StatCard'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const number = (value, digits = 1) =>
  value == null
    ? '—'
    : Number(value).toLocaleString('en-IN', { maximumFractionDigits: digits })

const rupee = (value) =>
  value == null
    ? '—'
    : `₹${Number(value).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`

const chartTooltipStyle = {
  border: '1px solid #e2e8e4',
  borderRadius: 10,
  boxShadow: '0 8px 24px rgba(20, 40, 30, 0.10)',
  fontSize: 13,
  padding: '10px 14px',
  background: '#fff',
}

export default function Overview({ onNavigate }) {
  const [summary, setSummary] = useState(null)
  const [readings, setReadings] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.dashboard(),
      api.readings('daily', 30),
      api.recommendations(),
    ])
      .then(([s, r, rec]) => {
        setSummary(s)
        setReadings(r)
        setRecommendations(rec)
      })
      .catch((err) => setError(formatError(err)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading />

  if (error) {
    return (
      <Notice type="error">
        {error}. Check that the backend is running at <code>http://localhost:8000</code>.
      </Notice>
    )
  }

  const chartData = readings.map((r) => ({
    date: new Date(r.reading_time).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
    kwh: Number(r.consumption_kwh),
  }))

  const monthlyLimit = Number(summary.monthly_limit_kwh || 300)
  const monthlyUsed = Number(summary.current_month_kwh || 0)
  const remainingUnits = Number(summary.remaining_monthly_kwh || 0)
  const dailyBudget = Number(summary.daily_budget_kwh || 0)

  const budgetPercent =
    monthlyLimit > 0 ? Math.min((monthlyUsed / monthlyLimit) * 100, 100) : 0

  const budgetWarning =
    monthlyUsed >= monthlyLimit
      ? 'exceeded'
      : budgetPercent >= 80
        ? 'warning'
        : 'normal'

  const todayUsage = Number(summary.today_consumption_kwh || 0)
  const dailyTarget = Number(summary.daily_target_kwh || 0)
  const dailyAlertStatus = summary.daily_alert_status

  const estimatedBill = Number(summary.estimated_current_bill || 0)
  const tariffRate = Number(summary.tariff_rate || 0)
  const currency = summary.currency || 'INR'

  const budgetChartData = [
    { name: 'Used', value: Math.min(monthlyUsed, monthlyLimit) },
    { name: 'Remaining', value: Math.max(monthlyLimit - monthlyUsed, 0) },
  ].filter((item) => item.value > 0)

  const averageUsage =
    chartData.length > 0
      ? chartData.reduce((total, item) => total + item.kwh, 0) / chartData.length
      : null

  return (
    <div className="page-stack overview-page">

      <section className="welcome-strip">
        <div className="welcome-strip-copy">
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Your electricity, at a glance</h2>
          <p>
            Track your meter readings, stay on top of your monthly target, and
            see where your units are going.
          </p>
        </div>

        <div className="welcome-art" aria-hidden="true">
          <span className="welcome-pulse-ring" />
          <span className="welcome-pulse-ring welcome-pulse-ring-delayed" />
          <div className="welcome-bulb">
            <Lightbulb size={40} strokeWidth={1.8} />
          </div>
        </div>
      </section>

      {/* Monthly electricity budget */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Your monthly electricity budget</h3>
            <p>
              Total units used this month, compared with your target of{' '}
              {number(monthlyLimit)} kWh.
            </p>
          </div>
          <span
            className={`status-pill ${
              budgetWarning === 'normal' ? 'status-ready' : 'status-missing'
            }`}
          >
            {budgetWarning === 'exceeded'
              ? 'Over budget'
              : budgetWarning === 'warning'
                ? 'Near limit'
                : 'On track'}
          </span>
        </div>

        <div className="overview-budget-main">
          <div className="overview-budget-used">
            <span>Used so far</span>
            <strong>{number(monthlyUsed)} <small>kWh</small></strong>
          </div>
          <div className="overview-budget-remaining">
            <span>Still available</span>
            <strong>{number(remainingUnits)} <small>kWh</small></strong>
          </div>
          <div className="overview-budget-target">
            <span>Monthly target</span>
            <strong>{number(monthlyLimit)} kWh</strong>
          </div>
        </div>

        <div className="overview-progress-area">
          <div className="overview-progress-track">
            <div
              className={`overview-progress-fill ${
                budgetWarning === 'exceeded'
                  ? 'is-exceeded'
                  : budgetWarning === 'warning'
                    ? 'is-warning'
                    : ''
              }`}
              style={{ width: `${budgetPercent}%` }}
            />
          </div>
          <div className="overview-progress-caption">
            <span>{number(budgetPercent)}% of your target used</span>
            <span>
              Suggested daily allowance:{' '}
              <strong>{number(dailyBudget)} kWh/day</strong>
            </span>
          </div>
        </div>

        <div className="overview-today-line">
          {dailyAlertStatus === 'no_data' ? (
            <p className="overview-today-text">
              <Activity size={16} />
              <span>No reading for today yet. Add today's meter reading to see progress.</span>
            </p>
          ) : dailyAlertStatus === 'monthly_budget_exceeded' ? (
            <p className="overview-today-text is-error">
              <Activity size={16} />
              <span>
                You've gone over your monthly target. Today's usage:{' '}
                <strong>{number(todayUsage)} kWh</strong>.
              </span>
            </p>
          ) : dailyAlertStatus === 'limit_reached' ? (
            <p className="overview-today-text is-error">
              <Activity size={16} />
              <span>
                Today's usage (<strong>{number(todayUsage)} kWh</strong>) is above
                your daily allowance of {number(dailyTarget)} kWh.
              </span>
            </p>
          ) : (
            <p className="overview-today-text is-success">
              <Activity size={16} />
              <span>
                Today's usage: <strong>{number(todayUsage)} kWh</strong> out of a
                daily allowance of {number(dailyTarget)} kWh.
              </span>
            </p>
          )}
        </div>
      </section>

      {/* Estimated electricity bill */}
      <section className="panel bill-estimate-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">MONTHLY BILL ESTIMATE</span>
            <h3>Your estimated electricity bill</h3>
            <p>Based on your current month's recorded meter consumption.</p>
          </div>
          <div className="rec-icon">
            <Receipt size={22} />
          </div>
        </div>

        <div className="bill-estimate-main">
          <div>
            <span className="bill-estimate-label">Estimated energy charges</span>
            <strong className="bill-estimate-amount">
              {rupee(estimatedBill)}
            </strong>
            <span className="bill-estimate-caption">
              {number(monthlyUsed, 2)} units × {currency === 'INR' ? '₹' : ''}
              {number(tariffRate, 2)} per unit
            </span>
          </div>
          <div className="bill-estimate-icon">
            <IndianRupee size={30} />
          </div>
        </div>

        <div className="bill-estimate-details">
          <div>
            <span>Units consumed</span>
            <strong>{number(monthlyUsed, 2)} kWh</strong>
          </div>
          <div>
            <span>Tariff rate</span>
            <strong>{currency === 'INR' ? '₹' : ''}{number(tariffRate, 2)} / kWh</strong>
          </div>
          <div>
            <span>Monthly energy budget</span>
            <strong>{number(monthlyLimit)} kWh</strong>
          </div>
        </div>

        <p className="bill-estimate-disclaimer">
          This is an estimate of energy charges only. Actual electricity bills
          may include fixed charges, taxes, duties, slab-wise rates and other
          adjustments.
        </p>
      </section>

      {/* Stat cards */}
      <div className="section-heading">
        <div>
          <h3>This month at a glance</h3>
          <p>Real meter readings and appliance estimates, shown separately.</p>
        </div>
        <button className="text-button" onClick={() => onNavigate('data')}>
          Manage meter data <ArrowRight size={15} />
        </button>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={Activity}
          label="Latest meter reading"
          value={
            summary.latest_daily_kwh == null
              ? '—'
              : `${number(summary.latest_daily_kwh)} kWh`
          }
          detail={
            summary.latest_daily_date
              ? new Date(summary.latest_daily_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                })
              : 'No readings yet'
          }
          tone="green"
        />
        <StatCard
          icon={BarChart3}
          label="Last 30 days total"
          value={
            summary.last_30_days_kwh == null
              ? '—'
              : `${number(summary.last_30_days_kwh)} kWh`
          }
          detail="Sum of recorded meter readings"
          tone="green"
        />
        <StatCard
          icon={Zap}
          label="Appliance estimate"
          value={`${number(summary.estimated_monthly_appliance_kwh)} kWh`}
          detail={`${summary.appliance_count} active appliances`}
          tone="amber"
        />
        <StatCard
          icon={IndianRupee}
          label="Estimated monthly appliance cost"
          value={rupee(summary.estimated_monthly_appliance_cost)}
          detail={`At ₹${number(tariffRate, 2)} per kWh`}
          tone="green"
        />
      </div>

      {/* Monthly budget donut */}
      <section className="panel overview-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>How much of your monthly target is used</h3>
            <p>
              The green slice shows units you've used this month. The grey slice
              is what's left before you hit your monthly target.
            </p>
          </div>
        </div>

        <div className="overview-donut-block">
          <div className="overview-donut-wrap">
            {budgetChartData.length ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={budgetChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="70%"
                      outerRadius="93%"
                      paddingAngle={4}
                      stroke="none"
                      cornerRadius={6}
                    >
                      <Cell fill="#2b7a4f" />
                      <Cell fill="#e2ebe4" />
                    </Pie>
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(value) => [`${number(value)} kWh`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="overview-donut-center">
                  <strong>{number(budgetPercent, 0)}%</strong>
                  <span>used</span>
                </div>
              </>
            ) : (
              <div className="overview-donut-empty">
                <TrendingUp size={28} />
                <strong>No data yet</strong>
                <span>Add a meter reading to see this chart.</span>
              </div>
            )}
          </div>

          <div className="overview-donut-legend">
            <div>
              <span className="legend-dot legend-used" />
              <span>Used this month</span>
              <strong>{number(monthlyUsed)} kWh</strong>
            </div>
            <div>
              <span className="legend-dot legend-remaining" />
              <span>Remaining</span>
              <strong>{number(remainingUnits)} kWh</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Daily usage chart */}
      <section className="panel overview-chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Your daily electricity use over the last 30 days</h3>
            <p>
              Each point is one day's meter reading. A higher point means you
              used more units that day. The shaded area shows the overall trend.
            </p>
          </div>
          {averageUsage != null && (
            <div className="overview-chart-average">
              <span>Daily average</span>
              <strong>{number(averageUsage, 2)} kWh</strong>
            </div>
          )}
        </div>

        {chartData.length ? (
          <div className="overview-area-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 20, right: 20, left: 0, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="usageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2b7a4f" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#2b7a4f" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eef2ef" strokeDasharray="4 5" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#7a8c80', fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                  tickMargin={12}
                />
                <YAxis
                  tick={{ fill: '#7a8c80', fontSize: 13 }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  width={52}
                  label={{
                    value: 'kWh per day',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fill: '#8a998f', fontSize: 12 },
                  }}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value) => [`${Number(value).toFixed(3)} kWh`, 'Used that day']}
                  labelStyle={{ color: '#1c2b23', fontWeight: 700, marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="kwh"
                  stroke="#2b7a4f"
                  strokeWidth={2.5}
                  fill="url(#usageGradient)"
                  activeDot={{ r: 6, fill: '#2b7a4f', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="empty-chart">
            <div className="empty-icon"><Database size={22} /></div>
            <strong>No readings yet</strong>
            <p>
              Add daily readings from your PSPCL app or import a CSV file, and
              your usage will appear here.
            </p>
            <button
              className="button button-primary button-small"
              onClick={() => onNavigate('data')}
            >
              Add meter readings
            </button>
          </div>
        )}
      </section>

      {/* Recommendations */}
      <div className="section-heading">
        <div>
          <h3>Ways to save energy</h3>
          <p>Small changes you could make based on your appliance inputs.</p>
        </div>
        <button className="text-button" onClick={() => onNavigate('optimisation')}>
          See all suggestions <ArrowRight size={15} />
        </button>
      </div>

      {recommendations.length ? (
        <div className="recommendation-grid">
          {recommendations.slice(0, 2).map((item, index) => (
            <div className="recommendation-card" key={index}>
              <div className="rec-icon"><Lightbulb size={18} /></div>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
                {item.estimated_monthly_saving_kwh > 0 && (
                  <span className="saving-text">
                    Could save about {number(item.estimated_monthly_saving_kwh)}{' '}
                    kWh / month ({rupee(item.estimated_monthly_saving_cost)})
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="empty-chart">
            <Lightbulb size={22} className="muted-icon" />
            <strong>No suggestions yet</strong>
            <p>
              Once you add a few appliances, personalised saving tips will appear
              here.
            </p>
          </div>
        </div>
      )}

      <div className="disclaimer-line">
        Meter readings are the actual units recorded on your electricity meter.
        Appliance figures are estimates based on the details you enter.
        Electricity bill figures are estimates and may differ from the actual utility bill.
      </div>
    </div>
  )
}
