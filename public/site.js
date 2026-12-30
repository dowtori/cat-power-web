// Real game sprites. The preview listens only to the button.
const roll = document.querySelector('.roll')
const cat = roll.querySelector('.cat')
const hint = roll.querySelector('.hint span')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let turns = 0, timer, frame = 0
function spin(direction) {
  if (timer) return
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

// Keep the native installer link and reveal the installation steps on this page.
document.querySelector('.actions .download')?.addEventListener('click', e => {
  if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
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
