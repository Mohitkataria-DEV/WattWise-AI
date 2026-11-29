
import { ArrowRight, Sparkles } from 'lucide-react'

export default function ExtensionPage({ type, onNavigate }) {
  return (
    <div className="page-stack">
      <section className="panel extension-panel">
        <div className="extension-hero-icon">
          <Sparkles size={31} />
        </div>

        <span className="tag tag-violet">NEXT DEVELOPMENT PHASE</span>

        <h2>WattWise AI Assistant</h2>

        <p>
          The assistant answers household energy-related questions using
          meter history, appliance estimates and retrieval-backed knowledge.
        </p>

        <div className="extension-list">
          {[
            'Structured queries against meter and appliance data',
            'Semantic retrieval for energy-related questions',
            'RAG over a curated reference collection',
            'Answers with evidence and clear estimate/forecast labels',
          ].map((item, index) => (
            <div key={index}>
              <span>{index + 1}</span>
              {item}
            </div>
          ))}
        </div>

        <div className="extension-actions">
          <button
            className="button button-primary"
            onClick={() => onNavigate('overview')}
          >
            Back to project overview <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  )
}
