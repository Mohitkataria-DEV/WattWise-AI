export default function Loading({ label = 'Loading your energy data…' }) {
  return <div className="loading-state"><span className="spinner" />{label}</div>
}
