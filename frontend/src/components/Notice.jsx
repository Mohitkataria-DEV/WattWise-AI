import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

export default function Notice({ type = 'info', children }) {
  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info
  return <div className={`notice notice-${type}`}><Icon size={17} /><div>{children}</div></div>
}
