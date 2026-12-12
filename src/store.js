// Data layer. With Supabase settings it shares tests between phones through
// the family code; without them it keeps tests on this phone only (for trying it out).
import { createClient } from '@supabase/supabase-js'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const CODE_KEY = 'kta.familyCode'
const LOCAL_KEY = 'kta.localTests'

export const isShared = Boolean(URL_ && KEY)
const supabase = isShared ? createClient(URL_, KEY, { auth: { persistSession: false } }) : null

// The family code arrives once in the link (?f=...), then lives in this phone's storage.
export function readFamilyCode() {
  const params = new URLSearchParams(window.location.search)
  const fromLink = params.get('f')
  if (fromLink && /^[a-f0-9]{16,64}$/i.test(fromLink)) {
    try { localStorage.setItem(CODE_KEY, fromLink) } catch { /* private mode */ }
    params.delete('f')
    const rest = params.toString()
    window.history.replaceState(null, '', window.location.pathname + (rest ? '?' + rest : ''))
    return fromLink
  }
  try { return localStorage.getItem(CODE_KEY) } catch { return null }
}

export function saveFamilyCode(code) {
  try { localStorage.setItem(CODE_KEY, code) } catch { /* ignore */ }
}

// ---- local (this phone only) ----
let memory = null
function localLoad() {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) return (memory = JSON.parse(raw))
  } catch { /* ignore */ }
  memory = [{ id: 'seed-1', child: 'ishaan', subject: 'Hindi', test_date: '2026-12-14', note: null, created_at: new Date().toISOString() }]
  localSave(memory)
  return memory
}
function localSave(list) {
  memory = list
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)) } catch { /* ignore */ }
}

function clean(t) {
  return { child: t.child, subject: t.subject.trim(), test_date: t.test_date, note: t.note?.trim() || null }
}

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw error
  return data
}

export async function listTests(code) {
  if (!isShared) return [...localLoad()]
  return rpc('list_tests', { p_code: code })
}

export async function addTest(code, t) {
  const c = clean(t)
  if (!isShared) {
    const row = { ...c, id: crypto.randomUUID?.() ?? String(Date.now()), created_at: new Date().toISOString() }
    localSave([...localLoad(), row])
    return row
  }
  return rpc('add_test', { p_code: code, p_child: c.child, p_subject: c.subject, p_date: c.test_date, p_note: c.note })
}

export async function updateTest(code, id, t) {
  const c = clean(t)
  if (!isShared) {
    localSave(localLoad().map(r => (r.id === id ? { ...r, ...c } : r)))
    return
  }
  return rpc('update_test', { p_code: code, p_id: id, p_child: c.child, p_subject: c.subject, p_date: c.test_date, p_note: c.note })
}

export async function deleteTest(code, id) {
  if (!isShared) {
    localSave(localLoad().filter(r => r.id !== id))
    return
  }
  return rpc('delete_test', { p_code: code, p_id: id })
}
