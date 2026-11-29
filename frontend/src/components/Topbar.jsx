
const titles = {
  overview: ['Overview', 'Your household energy at a glance'],
  forecast: ['Energy forecasting', 'Explore consumption patterns and model predictions'],
  appliances: ['Appliance manager', 'Estimate and compare appliance-level energy use'],
  data: ['Meter data', 'Import historical smart-meter readings'],
  optimisation: ['Energy optimisation', 'Actionable opportunities based on your usage inputs'],
  assistant: ['WattWise assistant', 'Your household energy assistant'],
  settings: ['Settings', 'Configure household assumptions and electricity tariff'],
}

export default function Topbar({ active }) {
  const [title, subtitle] = titles[active] || titles.overview

  return (
    <header className="topbar">
      <div className="topbar-title">
        <div className="breadcrumb">
          WattWise <span>/</span> {title}
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
     </header>
  )
}
