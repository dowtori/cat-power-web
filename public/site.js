// Real game sprites. The preview listens only to the button.
const roll = document.querySelector('.roll')
const cat = roll.querySelector('.cat')
const hint = roll.querySelector('.hint span')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let turns = 0, timer, frame = 0
function spin(direction) {
  if (timer) return
  document.dispatchEvent(new Event('cat-spin'))
  const finish = () => {
    timer = null
    roll.removeAttribute('data-spinning')
    cat.dataset.frame = frame = 0
    hint.textContent = (++turns).toLocaleString('ko-KR') + '바퀴 · 한 번 더!'
    document.querySelector('[role="status"]').textContent = '고양이 ' + turns + '바퀴'
  }
  if (reduced.matches) return finish()
  roll.setAttribute('data-spinning', '')
  let step = 0
  const tick = () => {
    if (++step === 8 || reduced.matches) return finish()
    frame = (frame + direction + 8) % 8
    cat.dataset.frame = frame
    timer = setTimeout(tick, step === 7 ? 100 : 68)
  }
  tick()
}
roll.disabled = false
let start, dragged = false
roll.onpointerdown = e => {
  start = e.clientX
  dragged = false
}
roll.onpointerup = e => {
  const diff = e.clientX - start
  if (Math.abs(diff) > 24) {
    dragged = true
    spin(Math.sign(diff))
  }
}
roll.onclick = e => {
  if (!dragged || e.detail === 0) spin(1)
  dragged = false
}

// Real links work without JS. Keep bookmarks for individual releases.
const guide = document.querySelector('.guide')
const links = [...guide.querySelectorAll('.tabs a')]
const sections = [...guide.querySelectorAll('section')]
function showSection(scroll) {
  const target = document.getElementById(location.hash.slice(1))
  const active = target?.closest('.guide section') || sections[0]
  sections.forEach(s => s.hidden = s !== active)
  for (const link of links) {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
  if (target?.matches('#updates details')) {
    target.open = true
    target.scrollIntoView({block:'center'})
  } else if (scroll && target && guide.contains(target)) {
    guide.scrollIntoView({block:'start'})
  }
}
document.documentElement.classList.add('enhanced')
showSection(true)
addEventListener('hashchange', () => showSection(true))
document.querySelectorAll('a[href^="#"]').forEach(link => {
  const section = sections.find(s => link.hash === '#' + s.id)
  if (!section) return
  link.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    const tab = guide.querySelector('a[href="' + link.hash + '"]')
    tab.focus({preventScroll:true})
    showSection(!guide.querySelector('.tabs').contains(link))
  }
})

// Windows gets Microsoft's signed web installer. Other platforms and no-JS visits get the Store page.
const windowsDesktop = navigator.userAgentData?.platform === 'Windows' || /Windows NT 10\./.test(navigator.userAgent)
if (windowsDesktop) {
  document.querySelectorAll('.download').forEach(link => { link.href = link.dataset.installer })
} else {
  document.querySelectorAll('.download').forEach(link => { link.textContent = 'Microsoft Store에서 보기 ↗' })
}
document.querySelector('.actions .download')?.addEventListener('click', e => {
  if (windowsDesktop && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    guide.querySelector('a[href="#download"]').click()
  }
})

const shots = [...document.querySelectorAll('.gallery a')]
const dialog = document.querySelector('dialog[aria-labelledby="view-title"]')
const [closeButton, previous, next] = dialog.querySelectorAll('button')
let index = 0
function view(i) {
  index = (i + shots.length) % shots.length
  const item = shots[index]
  const image = dialog.querySelector('img')
  image.alt = item.querySelector('img').alt
  image.src = item.href
  dialog.querySelector('h2').textContent = item.querySelector('h3').firstChild.textContent
    + ' · ' + (index + 1) + ' / ' + shots.length
}
if (dialog.showModal) shots.forEach((item, i) => {
  item.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    view(i)
    dialog.showModal()
  }
})
closeButton.onclick = () => dialog.close()
previous.onclick = () => view(index - 1)
next.onclick = () => view(index + 1)
dialog.onkeydown = e => {
  if (e.key === 'ArrowLeft') previous.click()
  if (e.key === 'ArrowRight') next.click()
}
dialog.onclick = e => {
  if (e.target === dialog) dialog.close()
}

// The full text stays on this page. With no dialog support, keep the guide links.
const notice = document.getElementById('notice')
if (notice.showModal) {
  document.querySelectorAll('.notice-link').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog')
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      notice.showModal()
      notice.scrollTop = 0
    }
  })
  notice.querySelector('button').onclick = () => notice.close()
  notice.onclick = event => {
    if (event.target === notice) notice.close()
  }
}

const feedback = document.querySelector('#feedback')
const form = feedback.querySelector('form')
const message = form.elements.message
const submit = form.querySelector('.primary')
const error = form.querySelector('[role=alert]')
const thanks = feedback.querySelector('.thanks')
const count = form.querySelector('.feedback-meta span')
const prompts = {
  '제안':message.placeholder,
  '설치 문제':'어느 단계에서 멈췄나요? 경고 문구도 알려주시면 도움이 돼요.',
  '오류':'어떤 행동을 했을 때 무슨 일이 생겼나요?',
  '기타':'버터냥에게 전하고 싶은 말을 남겨주세요.'
}
function updatePrompt() {
  message.placeholder = prompts[form.elements.category.value]
}
form.onchange = updatePrompt
message.oninput = () => {
  count.textContent = message.value.length + ' / 1000'
  error.textContent = ''
}
document.querySelectorAll('[data-feedback]').forEach(button => {
  button.onclick = () => {
    if (notice.open) notice.close()
    if (!message.value && !submit.disabled) {
      form.elements.category.value = button.dataset.feedback || '제안'
      updatePrompt()
    }
    feedback.showModal()
  }
})
feedback.querySelector('.bar button').onclick = thanks.querySelector('button').onclick = () => feedback.close()
feedback.onclose = () => {
  if (thanks.hidden) return
  thanks.hidden = true
  form.hidden = false
}
form.onsubmit = async event => {
  event.preventDefault()
  if (submit.disabled) return
  if (!message.value.trim()) {
    error.textContent = '내용을 입력해 주세요.'
    message.focus()
    return
  }
  const body = JSON.stringify(Object.fromEntries(new FormData(form)))
  error.textContent = ''
  form.querySelector('fieldset').disabled = message.readOnly = submit.disabled = true
  submit.textContent = '보내는 중…'
  try {
    const res = await fetch('/api/feedback', {
      method:'POST', headers:{'Content-Type':'application/json'}, body, signal:AbortSignal.timeout(15000)
    })
    if (res.status === 429) {
      error.textContent = '방금 의견을 받았어요. 15초 뒤에 다시 보내주세요.'
      return
    }
    if (res.status !== 201 || !(await res.json()).ok) throw Error()
    document.dispatchEvent(new Event('feedback-saved'))
    form.reset()
    message.oninput()
    if (feedback.open) {
      form.hidden = true
      thanks.hidden = false
      thanks.querySelector('button').focus()
    }
  } catch {
    error.textContent = '접수를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'
  } finally {
    form.querySelector('fieldset').disabled = message.readOnly = submit.disabled = false
    submit.textContent = '의견 보내기'
  }
}
