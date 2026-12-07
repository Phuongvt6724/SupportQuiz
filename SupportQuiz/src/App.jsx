import { useEffect, useMemo, useRef, useState } from 'react';

const SAMPLE = ``   

const API_URL = 'https://6b096ec76a4ecd58b0075efe.mockapi.io/dataQuiz'
const ADMIN_PASSWORD = 'phuongdeptrai'
const ADMIN_SESSION_KEY = 'supportquiz-admin-session'
const QUIZ_RESULTS_STORAGE_KEY = 'supportquiz-results'
const THEME_STORAGE_KEY = 'supportquiz-theme'
const SUBJECTS = [
  { id: '1', name: 'Lịch sử' },
  { id: '2', name: 'Địa lí' },
]
const HISTORY_LESSON = [
  'Bài 1 – Liên Hợp Quốc',
  'Bài 2 – Trật tự thế giới trong Chiến tranh lạnh',
  'Bài 3 – Trật tự thế giới sau Chiến tranh lạnh',
  'Bài 4 – Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á (ASEAN)',
  'Bài 5 – Cộng đồng ASEAN: từ ý tưởng đến hiện thực',
  'Bài 6 – Cách mạng tháng Tám năm 1945',
  'Bài 7 – Cuộc kháng chiến chống thực dân Pháp (1945 – 1954)',
  'Bài 8 – Cuộc kháng chiến chống Mỹ, cứu nước (1954 – 1975)',
  'Bài 9 – Bài 9 – Đấu tranh bảo vệ Tổ quốc từ sau tháng 4 năm 1975 đến nay. Một số bài học lịch sử của các cuộc kháng chiến bảo vệ Tổ quốc từ năm 1945 đến nay',
  'Bài 10 – Khái quát về công cuộc Đổi mới từ năm 1986 đến nay',
  'Bài 11 – Thành tựu cơ bản và bài học của công cuộc Đổi mới ở Việt Nam từ năm 1986 đến nay',
  'Bài 12 – Hoạt động đối ngoại của Việt Nam từ đầu thế kỉ XX đến năm 1975',
  'Bài 13 – Hoạt động đối ngoại của Việt Nam từ năm 1975 đến nay',
  'Bài 14 – Khái quát về cuộc đời và sự nghiệp của Hồ Chí Minh',
  'Bài 15 – Hồ Chí Minh – Anh hùng giải phóng dân tộc',
  'Bài 16 – Dấu ấn Hồ Chí Minh trong lòng nhân dân thế giới và Việt Nam',
]
const GEOGRAPHY_LESSON = [
  // 'Bài 1 – Vị trí địa lí và lãnh thổ Việt Nam',
  // 'Bài 2 – Thiên nhiên nhiệt đới ẩm gió mùa',
  // 'Bài 3 – Sự phân hóa đa dạng của thiên nhiên',
  // 'Bài 4 – Đất nước nhiều đồi núi',
]

function sortNumber(value) {
  const number = Number(value)
  return value == null || value === '' || !Number.isFinite(number)
    ? Number.MAX_SAFE_INTEGER
    : number
}

function formatLesson(value) {
  if (value == null || value === '') return ''
  if (typeof value === 'number' && Number.isInteger(value)) {
    return `Bài ${value}`
  }
  const lesson = String(value).trim()
  return lesson
}

export default function App() {
  const [quizList, setQuizList] = useState([])
  const [selectedQuizId, setSelectedQuizId] = useState('')
  const [editingQuizId, setEditingQuizId] = useState('')
  const [quizTitle, setQuizTitle] = useState('')
  const [quizSubject, setQuizSubject] = useState('')
  const [quizLesson, setQuizLesson] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterLesson, setFilterLesson] = useState('')
  const [isAdmin, setIsAdmin] = useState(
    () => sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true',
  )
  const [adminPassword, setAdminPassword] = useState('')
  const [adminError, setAdminError] = useState('')
  const [theme, setTheme] = useState(
    () => localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
  )
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [raw, setRaw] = useState(SAMPLE)
  const [richHtml, setRichHtml] = useState(SAMPLE)
  const editorRef = useRef(null)
  const [questions, setQuestions] = useState(() => parseQuiz(SAMPLE))
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [quizResults, setQuizResults] = useState(() => {
    const savedResults = localStorage.getItem(QUIZ_RESULTS_STORAGE_KEY)
    if (savedResults) { 
      try {
        return JSON.parse(savedResults)
      } catch {
        return {}
      }
    }

    const oldSessionResults = sessionStorage.getItem(QUIZ_RESULTS_STORAGE_KEY)
    if (oldSessionResults) {
      try {
        const migratedResults = JSON.parse(oldSessionResults)
        localStorage.setItem(QUIZ_RESULTS_STORAGE_KEY, oldSessionResults)
        sessionStorage.removeItem(QUIZ_RESULTS_STORAGE_KEY)
        return migratedResults
      } catch {
        sessionStorage.removeItem(QUIZ_RESULTS_STORAGE_KEY)
      }
    }

    return {}
  })
  const [view, setView] = useState('exams')

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem(QUIZ_RESULTS_STORAGE_KEY, JSON.stringify(quizResults))
  }, [quizResults])

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers])
  const lessonsForSubject = quizSubject === '1'
    ? HISTORY_LESSON
    : quizSubject === '2'
      ? GEOGRAPHY_LESSON
      : []
  const lessonsForFilter = filterSubject === '1'
    ? HISTORY_LESSON
    : filterSubject === '2'
      ? GEOGRAPHY_LESSON
      : [...HISTORY_LESSON, ...GEOGRAPHY_LESSON]
  const score = useMemo(() => {
    return questions.filter((q) => {
      const chosen = answers[q.number]
      return chosen && q.options.find((o) => o.label === chosen)?.isCorrect
    }).length
  }, [questions, answers])
  const sortedQuizList = useMemo(() => {
    return [...quizList].sort((first, second) => {
      const subjectOrder = sortNumber(first.subject) - sortNumber(second.subject)
      if (subjectOrder) return subjectOrder

      const firstLesson = formatLesson(first.lesson)
      const secondLesson = formatLesson(second.lesson)
      if (!firstLesson || !secondLesson) {
        if (firstLesson !== secondLesson) return firstLesson ? -1 : 1
      } else {
        const lessonOrder = firstLesson.localeCompare(
          secondLesson,
          'vi',
          { numeric: true, sensitivity: 'base' },
        )
        if (lessonOrder) return lessonOrder
      }

      return (first.title || '').localeCompare(second.title || '', 'vi')
    })
  }, [quizList])
  const filteredQuizList = useMemo(() => {
    return sortedQuizList.filter((quiz) => {
      const matchesSubject = !filterSubject || String(quiz.subject) === filterSubject
      const matchesLesson = !filterLesson || formatLesson(quiz.lesson) === filterLesson
      return matchesSubject && matchesLesson
    })
  }, [sortedQuizList, filterSubject, filterLesson])

  function loginAdmin(event) {
    event.preventDefault()

    if (!ADMIN_PASSWORD) {
      setAdminError('Chưa cấu hình mật khẩu admin trong .env.local.')
      return
    }

    if (adminPassword !== ADMIN_PASSWORD) {
      setAdminError('Mật khẩu không chính xác.')
      setAdminPassword('')
      return
    }

    sessionStorage.setItem(ADMIN_SESSION_KEY, 'true')
    setIsAdmin(true)
    setAdminPassword('')
    setAdminError('')
  }

  function logoutAdmin() {
    sessionStorage.removeItem(ADMIN_SESSION_KEY)
    setIsAdmin(false)
    setView('exams')
  }

  function handleSelectQuiz(id) {
    if (!id) {
      setSelectedQuizId('')
      setEditingQuizId('')
      setQuizTitle('')
      setQuizSubject('')
      setQuizLesson('')
      setRichHtml('')
      setRaw('')
      setQuestions([])
      return
    }

    const selected = quizList.find((quiz) => String(quiz.id) === id)

    if (!selected) return

    const content = Array.isArray(selected.data)
      ? selected.data.join('\n')
      : selected.data || ''
    setSelectedQuizId(id)
    setEditingQuizId('')
    setQuizTitle(selected.title || '')
    setQuizSubject(selected.subject == null ? '' : String(selected.subject))
    setQuizLesson(formatLesson(selected.lesson))
    setRichHtml(content)
    setRaw('')
    setQuestions(parseQuiz(content))
    setAnswers({})
    setSubmitted(false)
    setError('')
  }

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
      const rawLine = segments.map(segment => segment.text).join('').replace(/\u00a0/g, ' ')
      const optionPrefixLength = rawLine.match(/^\s*[A-D]\s*[.)\]:-]\s*/i)?.[0].length ?? 0
      let segmentOffset = 0
      const boldText = segments.some(segment => {
        const segmentStart = segmentOffset
        segmentOffset += segment.text.length
        const answerStart = Math.max(segmentStart, optionPrefixLength)
        const segmentEnd = segmentStart + segment.text.length

        return (
          segment.bold &&
          segmentEnd > optionPrefixLength &&
          rawLine.slice(answerStart, segmentEnd).trim().length > 0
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

useEffect(() => {
  const fetchQuiz = async () => {
    try {
      setLoading(true)
      setLoadError('')

      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error('Không thể tải dữ liệu đề thi')
      }

      const result = await response.json()

      setQuizList(Array.isArray(result) ? result : [])

      // Tự động chọn đề đầu tiên
      if (Array.isArray(result) && result.length > 0) {
        const content = Array.isArray(result[0].data)
          ? result[0].data.join('\n')
          : result[0].data || ''
        setSelectedQuizId(String(result[0].id))
        setQuizTitle(result[0].title || '')
        setQuizSubject(result[0].subject == null ? '' : String(result[0].subject))
        setQuizLesson(formatLesson(result[0].lesson))
        setRichHtml(content)
        setQuestions(parseQuiz(content))
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tải đề thi')
    } finally {
      setLoading(false)
    }
  }

  fetchQuiz()
}, [])

  function syncEditor() {
    const editor = editorRef.current
    if (!editor) return
    setRichHtml(editor.innerHTML)
    setRaw(editor.innerText || editor.textContent || '')
    setQuestions(parseQuiz(editor.innerHTML))
    setError('')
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

  function startEditingQuiz(quiz) {
    const content = Array.isArray(quiz.data)
      ? quiz.data.join('\n')
      : quiz.data || ''
    setEditingQuizId(String(quiz.id))
    setSelectedQuizId(String(quiz.id))
    setQuizTitle(quiz.title || '')
    setQuizSubject(quiz.subject == null ? '' : String(quiz.subject))
    setQuizLesson(formatLesson(quiz.lesson))
    setRichHtml(content)
    setRaw('')
    setQuestions(parseQuiz(content))
    setAnswers({})
    setSubmitted(false)
    setError('')
    setView('create')
  }

  async function saveQuiz() {
    const title = quizTitle.trim()
    const lesson = quizLesson.trim()
    const content = richHtml || raw
    const parsed = parseQuiz(content)

    if (!title) {
      setError('Vui lòng nhập tiêu đề bài thi.')
      return
    }

    if (!quizSubject || !lesson) {
      setError('Vui lòng chọn môn học và bài học.')
      return
    }

    if (!parsed.length) {
      setError('Vui lòng nhập ít nhất một câu hỏi hợp lệ.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const isEditing = Boolean(editingQuizId)
      const response = await fetch(
        isEditing ? `${API_URL}/${editingQuizId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            data: [content],
            subject: Number(quizSubject),
            lesson,
          }),
        },
      )

      if (!response.ok) {
        throw new Error('Không thể lưu bài thi. Vui lòng thử lại.')
      }

      const savedQuiz = await response.json()
      setQuizList((current) => (
        isEditing
          ? current.map((quiz) => (
            String(quiz.id) === editingQuizId ? savedQuiz : quiz
          ))
          : [savedQuiz, ...current]
      ))
      setQuestions(parsed)
      setAnswers({})
      setSubmitted(false)
      setEditingQuizId('')
      setSelectedQuizId('')
      setQuizTitle('')
      setQuizSubject('')
      setQuizLesson('')
      setRichHtml('')
      setRaw('')
      setView('exams')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi lưu bài thi')
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuiz(quiz) {
    if (!window.confirm(`Bạn có chắc muốn xóa bài thi "${quiz.title}"?`)) return

    setError('')

    try {
      const response = await fetch(`${API_URL}/${quiz.id}`, { method: 'DELETE' })
      if (!response.ok) {
        throw new Error('Không thể xóa bài thi. Vui lòng thử lại.')
      }

      setQuizList((current) => current.filter(
        (item) => String(item.id) !== String(quiz.id),
      ))
      clearQuizResult(String(quiz.id))
      if (String(selectedQuizId) === String(quiz.id)) {
        setSelectedQuizId('')
      }
      if (String(editingQuizId) === String(quiz.id)) {
        setEditingQuizId('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi xóa bài thi')
    }
  }

  function takeQuiz(quiz) {
    const content = Array.isArray(quiz.data)
      ? quiz.data.join('\n')
      : quiz.data || ''
    const parsed = parseQuiz(content)

    if (!parsed.length) {
      setError('Bài thi này chưa có câu hỏi hợp lệ.')
      return
    }

    setSelectedQuizId(String(quiz.id))
    setQuizTitle(quiz.title || '')
    setQuizSubject(quiz.subject == null ? '' : String(quiz.subject))
    setQuizLesson(formatLesson(quiz.lesson))
    setQuestions(parsed)
    setAnswers({})
    setSubmitted(false)
    setError('')
    setView('take')
  }

  function reviewQuiz(quiz) {
    const result = quizResults[String(quiz.id)]
    if (!result?.questions || !result?.answers) {
      setError('Bài làm này chưa lưu câu trả lời chi tiết nên không thể xem lại.')
      return
    }

    setSelectedQuizId(String(quiz.id))
    setQuizTitle(result.title || quiz.title || '')
    setQuizSubject(result.subject == null ? String(quiz.subject || '') : result.subject)
    setQuizLesson(result.lesson || formatLesson(quiz.lesson))
    setQuestions(result.questions)
    setAnswers(result.answers)
    setSubmitted(true)
    setError('')
    setView('take')
  }

  function choose(number, label) {
    if (submitted) return
    setAnswers((prev) => ({ ...prev, [number]: label }))
  }

  function submitQuiz() {
    setSubmitted(true)
    if (selectedQuizId) {
      setQuizResults((current) => ({
        ...current,
        [selectedQuizId]: {
          score,
          total: questions.length,
          title: quizTitle,
          subject: quizSubject,
          lesson: quizLesson,
          questions,
          answers,
        },
      }))
    }
  }

  function clearQuizResult(quizId) {
    setQuizResults((current) => {
      if (!current[quizId]) return current
      const next = { ...current }
      delete next[quizId]
      return next
    })
  }

  function resetQuiz() {
    setAnswers({})
    setSubmitted(false)
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="topbar">
        <button className="brand" onClick={() => setView('exams')} aria-label="Trang chủ">
          <span className="brand-mark">Q</span>
          <span>Quiz<span>Lab</span></span>
        </button>
        <nav className="tabs" aria-label="Chức năng">
          {isAdmin && (
            <button className={view === 'create' ? 'active' : ''} onClick={() => { setError(''); setView('create') }}>Soạn đề</button>
          )}
          <button className={view === 'exams' ? 'active' : ''} onClick={() => setView('exams')}>Bài thi</button>
          <button className={view === 'take' ? 'active' : ''} onClick={() => setView('take')}>Làm bài</button>
        </nav>
        <div className="topbar-actions">
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            aria-label={theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
            aria-pressed={theme === 'dark'}
            title={theme === 'light' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
          >
            <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
            {theme === 'light' ? 'Tối' : 'Sáng'}
          </button>
          <div className="progress-pill">
            <span className="status-dot" />
            {submitted ? 'Đã nộp bài' : 'Chưa nộp bài'}
          </div>
        </div>
      </header>

      <main>
        {view === 'create' && isAdmin ? (
          <section className="create-layout">
            <div className="intro">
              <p className="eyebrow">TRÌNH TẠO ĐỀ THÔNG MINH</p>
              <h1>Dán nội dung.<br /><em>Nhận bài trắc nghiệm.</em></h1>
              <p>Nhập tiêu đề và nội dung câu hỏi. Đáp án đúng chỉ cần được định dạng <strong>in đậm</strong> để hệ thống tự nhận diện.</p>
            </div>

            <div className="editor-card">
              <div className="editor-head">
                <div>
                  <span className="step">01</span>
                  <h2>{editingQuizId ? 'Chỉnh sửa bài thi' : 'Tạo bài thi'}</h2>
                </div>
                <button className="clear-btn" onClick={() => { setRaw(''); setRichHtml(''); setQuestions([]) }}>Xóa nội dung</button>
              </div>
              
<div className="quiz-selector">
  <label htmlFor="source-quiz">Tải nội dung từ bộ đề có sẵn</label>

  {loading ? (
    <p>Đang tải dữ liệu...</p>
  ) : loadError ? (
    <p>{loadError}</p>
  ) : (
    <select
      id="source-quiz"
      value={selectedQuizId}
      onChange={(e) => handleSelectQuiz(e.target.value)}
    >
      <option value="">Chọn bộ đề</option>
      {quizList.map(quiz => (
        <option key={quiz.id} value={String(quiz.id)}>
          {quiz.title}
        </option>
      ))}
    </select>
  )}
</div>

              <div className="title-field">
                <label htmlFor="quiz-title">Tiêu đề bài thi</label>
                <input
                  id="quiz-title"
                  value={quizTitle}
                  onChange={(event) => { setQuizTitle(event.target.value); setError('') }}
                  placeholder="Ví dụ: Kiểm tra kiến thức Toán"
                  maxLength={120}
                />
              </div>

              <div className="classification-fields">
                <div>
                  <label htmlFor="quiz-subject">Môn học</label>
                  <select
                    id="quiz-subject"
                    value={quizSubject}
                    onChange={(event) => {
                      setQuizSubject(event.target.value)
                      setQuizLesson('')
                      setError('')
                    }}
                  >
                    <option value="">Chọn môn học</option>
                    <option value="1">Lịch sử</option>
                    <option value="2">Địa lí</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="quiz-lesson">Tên bài học</label>
                  <select
                    id="quiz-lesson"
                    value={quizLesson}
                    disabled={!quizSubject}
                    onChange={(event) => {
                      setQuizLesson(event.target.value)
                      setError('')
                    }}
                  >
                    <option value="">Chọn bài học</option>
                    {quizLesson &&
                      !lessonsForSubject.includes(quizLesson) && (
                        <option value={quizLesson}>{quizLesson}</option>
                      )}
                    {lessonsForSubject.map((lesson) => (
                      <option key={lesson} value={lesson}>{lesson}</option>
                    ))}
                  </select>
                </div>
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
                <button className="primary-btn" onClick={saveQuiz} disabled={saving}>
                  {saving ? 'Đang lưu...' : editingQuizId ? 'Lưu thay đổi' : 'Tạo bài thi'} <b>→</b>
                </button>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
          </section>
        ) : view !== 'take' ? (
          <section className="exams-layout">
            <div className="exams-heading">
              <div>
                <p className="eyebrow">KHO BÀI THI</p>
                <h1>Bài thi của bạn</h1>
              </div>
              <div className="admin-controls">
                {isAdmin ? (
                  <div className="admin-session">
                    <span>Đang ở chế độ admin</span>
                    <button className="exam-secondary-btn" onClick={logoutAdmin}>Đăng xuất</button>
                    <button className="primary-btn" onClick={() => { setEditingQuizId(''); setSelectedQuizId(''); setQuizTitle(''); setQuizSubject(''); setQuizLesson(''); setRichHtml(''); setRaw(''); setQuestions([]); setError(''); setView('create') }}>
                      + Tạo bài thi
                    </button>
                  </div>
                ) : (
                  <form className="admin-login" onSubmit={loginAdmin}>
                    <input
                      type="password"
                      autoComplete="current-password"
                      aria-label="Mật khẩu admin"
                      placeholder="Mật khẩu admin"
                      value={adminPassword}
                      onChange={(event) => {
                        setAdminPassword(event.target.value)
                        setAdminError('')
                      }}
                    />
                    <button className="exam-secondary-btn" type="submit">Đăng nhập admin</button>
                  </form>
                )}
                {adminError && <p className="admin-error" role="alert">{adminError}</p>}
              </div>
            </div>
            <div className="exam-filters">
              <label>
                <span>Môn học</span>
                <select
                  value={filterSubject}
                  onChange={(event) => {
                    setFilterSubject(event.target.value)
                    setFilterLesson('')
                  }}
                >
                  <option value="">Tất cả môn học</option>
                  <option value="1">Lịch sử</option>
                  <option value="2">Địa lí</option>
                </select>
              </label>
              <label>
                <span>Bài học</span>
                <select
                  value={filterLesson}
                  onChange={(event) => setFilterLesson(event.target.value)}
                >
                  <option value="">Tất cả bài học</option>
                  {lessonsForFilter.map((lesson) => (
                    <option key={lesson} value={lesson}>{lesson}</option>
                  ))}
                </select>
              </label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            {loading ? (
              <div className="empty-state"><p>Đang tải danh sách bài thi...</p></div>
            ) : loadError ? (
              <div className="empty-state"><h2>Không tải được bài thi</h2><p>{loadError}</p></div>
            ) : filteredQuizList.length === 0 ? (
              <div className="empty-state">
                <h2>{quizList.length ? 'Không có bài thi phù hợp' : 'Chưa có bài thi nào'}</h2>
                <p>
                  {quizList.length
                    ? 'Thử đổi bộ lọc môn học hoặc bài học.'
                    : 'Tạo bài thi đầu tiên với tiêu đề và các câu hỏi của bạn.'}
                </p>
                {quizList.length > 0 && (
                  <button
                    className="exam-secondary-btn"
                    onClick={() => { setFilterSubject(''); setFilterLesson('') }}
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            ) : (
              <div className="exam-grid">
                {filteredQuizList.map((quiz) => {
                  const content = Array.isArray(quiz.data)
                    ? quiz.data.join('\n')
                    : quiz.data || ''
                  const questionCount = parseQuiz(content).length
                  const subjectName = SUBJECTS.find(
                    (subject) => subject.id === String(quiz.subject),
                  )?.name || 'Chưa phân loại'
                  const lessonName = formatLesson(quiz.lesson) || 'Chưa nhập bài học'
                  const result = quizResults[String(quiz.id)]
                  return (
                    <article className="exam-card" key={quiz.id}>
                      <div className="exam-card-top">
                        <span className="exam-icon">Q</span>
                        <span className="exam-count">{questionCount} câu hỏi</span>
                      </div>
                      <div className="exam-classification">
                        <span>{subjectName}</span>
                        <strong>{lessonName}</strong>
                      </div>
                      <h2>{quiz.title || 'Bài thi chưa có tiêu đề'}</h2>
                      {result && (
                        <p className="exam-result" aria-label={`Đã hoàn thành, đạt ${result.score} trên ${result.total} điểm`}>
                          <span aria-hidden="true">✓</span> Hoàn thành · Điểm {result.score}/{result.total}
                        </p>
                      )}
                      {result && (!result.questions || !result.answers) && (
                        <p className="exam-result-note">Bài làm trước chưa lưu câu trả lời để xem lại.</p>
                      )}
                      <div className="exam-actions">
                        {result?.questions && result?.answers && (
                          <button className="exam-secondary-btn" onClick={() => reviewQuiz(quiz)}>Xem lại</button>
                        )}
                        <button className="primary-btn" onClick={() => takeQuiz(quiz)}>{result ? 'Làm lại' : 'Làm bài'}</button>
                        {isAdmin && (
                          <>
                            <button className="exam-secondary-btn" onClick={() => startEditingQuiz(quiz)}>Sửa</button>
                            <button className="exam-delete-btn" onClick={() => deleteQuiz(quiz)}>Xóa</button>
                          </>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        ) : (
          <section className="quiz-layout">
            <aside className="quiz-sidebar">
              <p className="eyebrow">{submitted ? 'XEM LẠI BÀI ĐÃ NỘP' : 'BÀI TRẮC NGHIỆM'}</p>
              <h1>{quizTitle || 'Kiểm tra kiến thức'}</h1>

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
                <button className="back-btn" onClick={() => setView('exams')}>← Danh sách bài thi</button>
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
                            disabled={submitted}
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
