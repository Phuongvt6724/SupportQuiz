import { useMemo, useRef, useState } from 'react'

const SAMPLE = ``


function parseQuiz(input) {
  if (!input?.trim()) return []

  const doc = new DOMParser().parseFromString(input, 'text/html')

  // Chuyển HTML thành các dòng văn bản, giữ nguyên định dạng in đậm.
  const lines = []

  function isBold(el) {
    if (!el || el.nodeType !== 1) return false

    const tag = el.tagName.toLowerCase()
    if (tag === 'b' || tag === 'strong') return true

    const weight = el.style?.fontWeight
    return (
      weight === 'bold' ||
      Number.parseInt(weight, 10) >= 600
    )
  }

  function walk(node, inheritedBold = false) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent
      if (text) {
        lines.push({
          text,
          bold: inheritedBold,
        })
      }
      return
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return

    const tag = node.tagName.toLowerCase()

    if (tag === 'br') {
      lines.push({ text: '\n', bold: false })
      return
    }

    const blockTags = [
      'p', 'div', 'li', 'h1', 'h2',
      'h3', 'h4', 'h5', 'h6'
    ]

    const isBlock = blockTags.includes(tag)

    if (isBlock && lines.length > 0) {
      lines.push({ text: '\n', bold: false })
    }

    const bold = inheritedBold || isBold(node)

    node.childNodes.forEach(child => walk(child, bold))

    if (isBlock) {
      lines.push({ text: '\n', bold: false })
    }
  }

  doc.body.childNodes.forEach(node => walk(node))

  const textLines = []
  let currentLine = []

  for (const item of lines) {
    const parts = item.text.split('\n')

    parts.forEach((part, index) => {
      if (part) {
        currentLine.push({
          text: part,
          bold: item.bold,
        })
      }

      if (index < parts.length - 1) {
        textLines.push(currentLine)
        currentLine = []
      }
    })
  }

  if (currentLine.length) {
    textLines.push(currentLine)
  }

  const questions = []
  let current = null

  for (const segments of textLines) {
    const line = segments
      .map(item => item.text)
      .join('')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    if (!line) continue

    // Nhận diện câu hỏi
    const questionMatch = line.match(
      /^(?:Câu\s*)?(\d+)\s*[.:)]\s*(.+)$/i
    )

    if (questionMatch) {
      current = {
        number: Number(questionMatch[1]),
        text: questionMatch[2].trim(),
        options: [],
      }

      questions.push(current)
      continue
    }

    // Nhận diện đáp án A, B, C, D
    const optionMatch = line.match(
      /^([A-D])\s*[.)\]:-]\s*(.*)$/i
    )

    if (optionMatch && current) {
      const label = optionMatch[1].toUpperCase()

      // Xác định đáp án có chữ in đậm
      const optionTextStart = line.indexOf(optionMatch[2])
      const boldText = segments.some(segment => {
        const segmentStart = line.indexOf(segment.text)
        return (
          segment.bold &&
          segmentStart >= optionTextStart
        )
      })

      current.options.push({
        label,
        text: optionMatch[2].trim(),
        isCorrect: boldText,
      })
    }
  }

  return questions
}


export default function App() {
  const [raw, setRaw] = useState(SAMPLE)
  const [richHtml, setRichHtml] = useState(SAMPLE)
  const editorRef = useRef(null)
  const [questions, setQuestions] = useState(() => parseQuiz(SAMPLE))
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [view, setView] = useState('create')

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers])
  const score = useMemo(() => {
    return questions.filter((q) => {
      const chosen = answers[q.number]
      return chosen && q.options.find((o) => o.label === chosen)?.isCorrect
    }).length
  }, [questions, answers])

  function syncEditor() {
    const editor = editorRef.current
    if (!editor) return
    setRichHtml(editor.innerHTML)
    setRaw(editor.innerText || editor.textContent || '')
  }

  function handlePaste(event) {
    const html = event.clipboardData.getData('text/html')
    if (!html) return

    event.preventDefault()

    const template = document.createElement('template')
    template.innerHTML = html
    template.content.querySelectorAll('script, style, meta, link').forEach((el) => el.remove())

    document.execCommand('insertHTML', false, template.innerHTML)
    requestAnimationFrame(syncEditor)
  }

  function createQuiz() {
    const parsed = parseQuiz(richHtml || raw)
    setQuestions(parsed)
    setAnswers({})
    setSubmitted(false)
    if (parsed.length) setView('take')
  }

  function choose(number, label) {
    if (submitted) return
    setAnswers((prev) => ({ ...prev, [number]: label }))
  }

  function submitQuiz() {
    setSubmitted(true)
  }

  function resetQuiz() {
    setAnswers({})
    setSubmitted(false)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView('create')} aria-label="Trang chủ">
          <span className="brand-mark">Q</span>
          <span>Quiz<span>Lab</span></span>
        </button>
        <nav className="tabs" aria-label="Chức năng">
          <button className={view === 'create' ? 'active' : ''} onClick={() => setView('create')}>Soạn đề</button>
          <button className={view === 'take' ? 'active' : ''} onClick={() => setView('take')}>Làm bài</button>
        </nav>
        <div className="progress-pill">
          <span className="status-dot" />
          {submitted ? 'Đã nộp bài' : 'Chưa nộp bài'}
        </div>
      </header>

      <main>
        {view === 'create' ? (
          <section className="create-layout">
            <div className="intro">
              <p className="eyebrow">TRÌNH TẠO ĐỀ THÔNG MINH</p>
              <h1>Dán nội dung.<br /><em>Nhận bài trắc nghiệm.</em></h1>
              <p>Đáp án đúng chỉ cần được định dạng <strong>in đậm</strong>. Hệ thống sẽ tự nhận diện và chấm điểm.</p>
            </div>

            <div className="editor-card">
              <div className="editor-head">
                <div>
                  <span className="step">01</span>
                  <h2>Nội dung trắc nghiệm</h2>
                </div>
                <button className="clear-btn" onClick={() => { setRaw(''); setRichHtml('') }}>Xóa nội dung</button>
              </div>
              <div
                ref={editorRef}
                className="editor-area"
                contentEditable
                suppressContentEditableWarning
                onInput={syncEditor}
                onPaste={handlePaste}
                spellCheck="false"
                data-placeholder="Dán HTML hoặc văn bản có các câu hỏi và đáp án tại đây..."
                dangerouslySetInnerHTML={{ __html: richHtml }}
              ></div>
              <div className="editor-foot">
                <span>{questions.length ? `${questions.length} câu đã nhận diện` : 'Chờ nhận diện câu hỏi'}</span>
                <button className="primary-btn" onClick={createQuiz}>Tạo bài thi <b>→</b></button>
              </div>
            </div>
          </section>
        ) : (
          <section className="quiz-layout">
            <aside className="quiz-sidebar">
              <p className="eyebrow">BÀI TRẮC NGHIỆM</p>
              <h1>Kiểm tra<br />kiến thức</h1>

              {submitted && (
                <div className="score-card">
                  <span>KẾT QUẢ</span>
                  <strong>{score}<small>/{questions.length}</small></strong>
                  <p>{score === questions.length ? 'Xuất sắc!' : score >= questions.length / 2 ? 'Làm tốt lắm!' : 'Cần ôn tập thêm'}</p>
                </div>
              )}

              <div className="quiz-meta">
                <div><span>Số câu</span><strong>{questions.length}</strong></div>
                <div><span>Đã chọn</span><strong>{answeredCount}/{questions.length}</strong></div>
              </div>

              <div className="side-actions">
                {!submitted ? (
                  <button className="primary-btn wide" onClick={submitQuiz} disabled={answeredCount === 0}>Nộp bài</button>
                ) : (
                  <button className="primary-btn wide" onClick={resetQuiz}>Làm lại</button>
                )}
                <button className="back-btn" onClick={() => setView('create')}>← Chỉnh sửa đề</button>
              </div>
            </aside>

            <div className="questions-column">
              {questions.length === 0 ? (
                <div className="empty-state"><h2>Chưa có câu hỏi</h2><p>Hãy quay lại phần soạn đề để dán nội dung.</p></div>
              ) : questions.map((q, index) => (
                <article className="question-card" key={q.number}>
                  <div className="question-number">{String(index + 1).padStart(2, '0')}</div>
                  <div className="question-content">
                    <h2><span>Câu {q.number}:</span> {q.text}</h2>
                    <div className="options">
                      {q.options.map((option) => {
                        const selected = answers[q.number] === option.label
                        const correct = submitted && option.isCorrect
                        const wrong = submitted && selected && !option.isCorrect
                        return (
                          <button
                            key={option.label}
                            className={`option ${selected ? 'selected' : ''} ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''}`}
                            onClick={() => choose(q.number, option.label)}
                          >
                            <span className="option-label">{option.label}</span>
                            <span className="option-text">{option.text}</span>
                            {correct && <span className="result-icon">✓</span>}
                            {wrong && <span className="result-icon">×</span>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
