const el = s => document.querySelector(s)
const form = el('form'), panel = el('section'), notes = el('#notes')
const error = el('[role=alert]'), statusLine = el('[role=status]')
const out = el('#logout'), more = el('#more'), key = el('#key')
const time = new Intl.DateTimeFormat('ko-KR', {dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Seoul'})
let cursor = null
const rows = el('#activity tbody')
const metricsState = el('#activity-state')
let version = 0
async function showActivity() {
  const current = ++version
  metricsState.textContent = '집계 중…'
  try {
    const res = await fetch('/api/inbox', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'activity'}),
      signal:AbortSignal.timeout(15000)
    })
    if (!res.ok) throw Error()
    const {days} = await res.json()
    if (current !== version) return
    rows.replaceChildren()
    for (const day of days) {
      const row = rows.insertRow()
      row.insertCell().textContent = day.date.slice(5).replace('-', '/')
      for (const name of ['page_view','demo_spin','install_click','store_click','feedback_submit']) {
        row.insertCell().textContent = day[name].toLocaleString('ko-KR')
      }
    }
    metricsState.textContent = ''
  } catch {
    if (current === version) metricsState.textContent = '통계를 불러오지 못했어요. 새로고침해 주세요.'
  }
}
function lock() {
  version++
  rows.replaceChildren()
  panel.hidden = out.hidden = true
  notes.replaceChildren()
  cursor = null
  form.hidden = false
  key.focus()
}
function render(note) {
  const row = document.createElement('article')
  const category = document.createElement('strong')
  const date = document.createElement('time')
  const text = document.createElement('p')
  date.dateTime = note.createdAt
  date.textContent = time.format(new Date(note.createdAt)) + ' KST'
  category.textContent = note.category
  text.textContent = note.message
  row.append(category, date, text)
  notes.append(row)
}
async function request(action, append = false) {
  error.textContent = ''
  statusLine.textContent = '불러오는 중…'
  document.querySelectorAll('button').forEach(b => b.disabled = true)
  try {
    const res = await fetch('/api/inbox', {
      method:'POST', headers:{'Content-Type':'application/json'}, cache:'no-store',
      body:JSON.stringify({action, key:action === 'login' ? key.value.trim() : undefined, cursor:append ? cursor : undefined}),
      signal:AbortSignal.timeout(25000)
    })
    key.value = ''
    if (res.status === 401) {
      lock()
      if (action === 'login') error.textContent = '접속 키를 다시 확인해 주세요.'
      return
    }
    if (!res.ok) throw Error()
    if (action === 'logout') return lock()
    if (action === 'login') return await request('list')
    const page = await res.json()
    form.hidden = true
    out.hidden = panel.hidden = false
    if (!append) { notes.replaceChildren(); showActivity() }
    page.notes.forEach(render)
    if (!notes.childElementCount) notes.textContent = '아직 도착한 의견이 없어요.'
    cursor = page.cursor
    more.hidden = !cursor
  } catch {
    error.textContent = action === 'logout' ? '로그아웃에 실패했어요. 다시 시도해 주세요.' : '의견함을 열지 못했어요. 새로고침해 주세요.'
    if (panel.hidden) lock()
  } finally {
    statusLine.textContent = ''
    document.querySelectorAll('button').forEach(b => b.disabled = false)
  }
}
form.onsubmit = e => { e.preventDefault(); request('login') }
more.onclick = () => request('list', true)
el('#refresh').onclick = () => request('list')
out.onclick = () => request('logout')
addEventListener('pagehide', lock)
addEventListener('pageshow', () => request('list'))
