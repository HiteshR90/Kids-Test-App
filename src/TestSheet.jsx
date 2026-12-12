import { useState } from 'react'
import { CHILDREN } from './kids'
import { addDays, longLabel } from './dates'

const SUBJECTS = ['English', 'Hindi', 'Gujarati', 'Maths', 'Science', 'Social Science', 'Sanskrit', 'Computer']

export default function TestSheet({ test, day, onClose, onSave, onDelete }) {
  const isEdit = Boolean(test.id)
  const [child, setChild] = useState(test.child ?? '')
  const [subject, setSubject] = useState(test.subject ?? '')
  const [date, setDate] = useState(test.test_date ?? addDays(day, 1))
  const [note, setNote] = useState(test.note ?? '')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const valid = child && subject.trim() && /^\d{4}-\d{2}-\d{2}$/.test(date)
  const t1 = addDays(day, 1)
  const t2 = addDays(day, 2)

  async function save(again) {
    if (!valid || busy) return
    setBusy(true)
    const ok = await onSave({ child, subject, test_date: date, note }, again)
    if (!ok) setBusy(false)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-head">
          <h2>{isEdit ? 'Edit test' : 'New test'}</h2>
          <button className="close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <label>Whose test?</label>
        <div className="choice two">
          {Object.entries(CHILDREN).map(([id, k]) => (
            <button key={id} className={`${k.cls} ${child === id ? 'on' : ''}`} onClick={() => setChild(id)}>{k.name}</button>
          ))}
        </div>

        <label>Subject</label>
        <div className="chips">
          {SUBJECTS.map(s => (
            <button key={s} className={subject === s ? 'on' : ''} onClick={() => setSubject(s)}>{s}</button>
          ))}
        </div>
        <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Or type a subject" maxLength={60} />

        <label>When?</label>
        <div className="choice two">
          <button className={date === t1 ? 'on' : ''} onClick={() => setDate(t1)}>Tomorrow</button>
          <button className={date === t2 ? 'on' : ''} onClick={() => setDate(t2)}>Day after</button>
        </div>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        {date && <p className="hint">{longLabel(date)}</p>}

        <label>Note (optional)</label>
        <input value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Chapters 3 and 4" maxLength={200} />

        <div className="actions">
          <button className="primary" disabled={!valid || busy} onClick={() => save(false)}>Save</button>
          {!isEdit && (
            <button className="secondary" disabled={!valid || busy} onClick={() => save(true)}>Save and add another</button>
          )}
          {isEdit && !confirmDelete && (
            <button className="danger-link" onClick={() => setConfirmDelete(true)}>Delete this test</button>
          )}
          {isEdit && confirmDelete && (
            <div className="confirm">
              <span>Delete this test?</span>
              <button className="danger" onClick={onDelete}>Yes, delete</button>
              <button className="secondary" onClick={() => setConfirmDelete(false)}>No</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
