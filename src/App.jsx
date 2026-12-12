import { useCallback, useEffect, useMemo, useState } from 'react'
import { addTest, deleteTest, isShared, listTests, readFamilyCode, saveFamilyCode, updateTest } from './store'
import { addDays, longLabel, today } from './dates'
import TestSheet from './TestSheet'
import { CHILDREN } from './kids'


function TestCard({ test, onOpen }) {
  const kid = CHILDREN[test.child] ?? { name: test.child, cls: '' }
  return (
    <button className={`card ${kid.cls}`} onClick={() => onOpen(test)}>
      <span className="kid">{kid.name}</span>
      <span className="subject">{test.subject}</span>
      {test.note && <span className="note">{test.note}</span>}
    </button>
  )
}

function DaySection({ title, sub, tests, empty, onOpen, highlight }) {
  return (
    <section className={`day ${highlight ? 'highlight' : ''}`}>
      <h2>
        {title}
        {sub && <small>{sub}</small>}
      </h2>
      {tests.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        tests.map(t => <TestCard key={t.id} test={t} onOpen={onOpen} />)
      )}
    </section>
  )
}

function CodeScreen({ onDone }) {
  const [value, setValue] = useState('')
  const ok = /^[a-f0-9]{16,64}$/i.test(value.trim())
  return (
    <main className="code-screen">
      <h1>Kids' tests</h1>
      <p>Enter your family code. If you open the link that has the code in it, you skip this step.</p>
      <input value={value} onChange={e => setValue(e.target.value)} placeholder="Family code" autoCapitalize="off" autoCorrect="off" />
      <button className="primary" disabled={!ok} onClick={() => { saveFamilyCode(value.trim()); onDone(value.trim()) }}>
        Continue
      </button>
    </main>
  )
}

export default function App() {
  const [code, setCode] = useState(() => readFamilyCode())
  const [tests, setTests] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // null | {} (new) | test
  const [showPast, setShowPast] = useState(false)
  const [toast, setToast] = useState('')
  const [day, setDay] = useState(today())

  const needCode = isShared && !code

  const load = useCallback(async () => {
    if (needCode) return
    try {
      const rows = await listTests(code)
      setTests(rows)
      setError('')
    } catch {
      setError('Could not load tests. Check your internet connection.')
    }
    setDay(today())
  }, [code, needCode])

  useEffect(() => { load() }, [load])

  // Pick up what the other phone added whenever the app comes back to the front.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') load() }
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('focus', onShow)
    return () => {
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', onShow)
    }
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const groups = useMemo(() => {
    const list = [...(tests ?? [])].sort((a, b) => a.test_date.localeCompare(b.test_date) || a.child.localeCompare(b.child))
    const t1 = addDays(day, 1)
    const t2 = addDays(day, 2)
    const later = new Map()
    const past = []
    for (const t of list) {
      if (t.test_date > t2) {
        if (!later.has(t.test_date)) later.set(t.test_date, [])
        later.get(t.test_date).push(t)
      } else if (t.test_date < day) past.push(t)
    }
    return {
      today: list.filter(t => t.test_date === day),
      tomorrow: list.filter(t => t.test_date === t1),
      dayAfter: list.filter(t => t.test_date === t2),
      later: [...later.entries()],
      past: past.reverse(),
      t1,
      t2,
    }
  }, [tests, day])

  async function handleSave(form, again) {
    try {
      if (editing?.id) {
        await updateTest(code, editing.id, form)
        setToast('Changes saved')
      } else {
        await addTest(code, form)
        setToast('Test added')
      }
      setEditing(again ? {} : null)
      await load()
      return true
    } catch {
      setToast('Could not save, please try again')
      return false
    }
  }

  async function handleDelete() {
    try {
      await deleteTest(code, editing.id)
      setEditing(null)
      setToast('Test deleted')
      await load()
    } catch {
      setToast('Could not delete, please try again')
    }
  }

  if (needCode) return <CodeScreen onDone={setCode} />

  return (
    <div className="app">
      <header>
        <h1>Kids' tests</h1>
        <p>{longLabel(day)}</p>
      </header>

      {!isShared && <p className="banner">Trial: tests are saved on this phone only for now.</p>}
      {error && <p className="banner error">{error} <button onClick={load}>Retry</button></p>}

      {tests === null && !error ? (
        <p className="loading">Loading…</p>
      ) : (
        <main>
          {groups.today.length > 0 && (
            <DaySection title="Today" sub={longLabel(day)} tests={groups.today} onOpen={setEditing} />
          )}
          <DaySection title="Tomorrow" sub={longLabel(groups.t1)} tests={groups.tomorrow} empty="No tests tomorrow" onOpen={setEditing} highlight />
          <DaySection title="Day after" sub={longLabel(groups.t2)} tests={groups.dayAfter} empty="No tests the day after" onOpen={setEditing} />

          <h3 className="later-title">Coming up</h3>
          {groups.later.length === 0 && <p className="empty">No more tests yet</p>}
          {groups.later.map(([date, list]) => (
            <DaySection key={date} title={longLabel(date)} tests={list} onOpen={setEditing} />
          ))}

          {groups.past.length > 0 && (
            <div className="past">
              <button className="link" onClick={() => setShowPast(s => !s)}>
                {showPast ? 'Hide past tests' : `Show past tests (${groups.past.length})`}
              </button>
              {showPast && groups.past.map(t => (
                <div key={t.id} className="past-row">
                  <span>{longLabel(t.test_date)}</span>
                  <TestCard test={t} onOpen={setEditing} />
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      <button className="fab" onClick={() => setEditing({})}>+ Add test</button>

      {editing && (
        <TestSheet
          key={editing.id ?? 'new-' + (tests?.length ?? 0)}
          test={editing}
          day={day}
          onClose={() => setEditing(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

