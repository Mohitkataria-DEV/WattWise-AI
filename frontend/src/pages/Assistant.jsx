
import { useEffect, useRef, useState } from 'react'
import {
  Bot, Send, Sparkles, User, Zap, BookOpen, LoaderCircle,
} from 'lucide-react'
import { api } from '../api'

const suggestions = [
  'How much electricity have I consumed this month?',
  'Am I within my monthly electricity budget?',
  'Which appliances consume the most electricity?',
  'How can I reduce my electricity bill?',
]

export default function Assistant() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(text = input) {
    const message = text.trim()

    if (!message || loading) return

    setError('')
    setInput('')
    setMessages((previous) => [
      ...previous,
      { role: 'user', content: message },
    ])
    setLoading(true)

    try {
      const result = await api.assistantChat(message)

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: result.answer,
          sources: Array.isArray(result.sources) ? result.sources : [],
          dataDate: result.household_data_date || null,
        },
      ])
    } catch (err) {
      setError(err.message || 'Unable to connect to the AI assistant.')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="page-stack assistant-page">

      <section className="panel assistant-chat-panel">
        <div className="assistant-chat-header">
          <div className="assistant-avatar">
            <Zap size={20} fill="currentColor" />
          </div>
          <div>
            <strong>WattWise Assistant</strong>
            <span>Powered by Gemini + RAG</span>
          </div>
        </div>

        <div className="assistant-messages">
          {messages.length === 0 && (
            <div className="assistant-welcome">
              <div className="assistant-welcome-icon">
                <Sparkles size={28} />
              </div>

              <h3>How can I help you today?</h3>

              <p>
                I can analyse your recorded meter readings, appliance
                estimates and electricity budget, and provide practical
                energy-saving guidance.
              </p>

              <div className="assistant-suggestions">
                <span>TRY ASKING</span>

                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setInput(suggestion)
                      inputRef.current?.focus()
                    }}
                  >
                    <Sparkles size={14} />
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              className={`assistant-message-row ${message.role}`}
              key={index}
            >
              <div className="assistant-message-avatar">
                {message.role === 'user'
                  ? <User size={17} />
                  : <Bot size={18} />}
              </div>

              <div className="assistant-message-content">
                <span className="assistant-message-name">
                  {message.role === 'user' ? 'You' : 'WattWise AI'}
                </span>

                <div className="assistant-message-bubble">
                  {message.content}
                </div>

                {message.role === 'assistant' && message.dataDate && (
                  <div className="assistant-data-date">
                    Household data as of {message.dataDate}
                  </div>
                )}

                {message.role === 'assistant' &&
                  message.sources?.length > 0 && (
                    <div className="assistant-sources">
                      <div className="assistant-sources-heading">
                        <BookOpen size={14} />
                        Retrieved sources
                      </div>

                      {message.sources.map((source, sourceIndex) => (
                        <div
                          className="assistant-source-item"
                          key={sourceIndex}
                        >
                          <strong>
                            {source.title || 'Knowledge reference'}
                          </strong>

                          {source.source && (
                            <span>{String(source.source)}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="assistant-message-row assistant">
              <div className="assistant-message-avatar">
                <Bot size={18} />
              </div>

              <div className="assistant-message-content">
                <span className="assistant-message-name">WattWise AI</span>

                <div className="assistant-loading">
                  <LoaderCircle size={17} className="assistant-spinner" />
                  Analysing your question...
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="assistant-error" role="alert">
            {error}
            <span> Your message is still visible above. You can try again.</span>
          </div>
        )}

        <div className="assistant-composer">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your household energy..."
            rows={2}
            maxLength={1000}
            disabled={loading}
          />

          <div className="assistant-composer-footer">
            <span>Enter to send · Shift + Enter for a new line</span>

            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              aria-label="Send message"
            >
              <Send size={17} />
              Send
            </button>
          </div>
        </div>
      </section>

      <p className="assistant-disclaimer">
        <Sparkles size={14} />
        Answers use available household records and retrieved energy
        references. Appliance consumption is estimated, not individually
        measured.
      </p>
    </div>
  )
}
