(() => {
  if (location.origin !== 'https://productlab-cat.siriai.co.kr') return
  const ga = 'G-D399CNVN6H'
  const project = '101feiih3cj'
  const key = 'cat-analytics-v1'
  const panel = document.querySelector('#analytics-choice')
  const settings = document.querySelector('#analytics-settings')
  let active = false
  let choice
  try { choice = localStorage.getItem(key) } catch { choice = 'no' }

  const privacySignal = navigator.globalPrivacyControl || navigator.doNotTrack === '1'
  const mode = value => ['no','yes','basic'].includes(value) ? value : privacySignal ? 'no' : 'basic'
  choice = mode(choice)
  const totals = ['page_view','demo_spin','install_click','store_click','feedback_submit']
  let pending = []
  async function count(event) {
    try {
      const response = await fetch('/api/activity', {
        method:'POST', credentials:'omit', referrerPolicy:'origin', keepalive:true,
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({event})
      })
      return (await response.json()).basic === true
    } catch { return false }
  }

  function load(src) {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    document.head.append(script)
  }

  function start() {
    const storage = choice === 'yes' ? 'granted' : 'denied'
    if (active) return
    active = true
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('consent', 'default', {
      analytics_storage: storage, ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    })
    window.gtag('set', {
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      cookie_domain: location.hostname, cookie_prefix: 'cat',
      allow_google_signals: false, allow_ad_personalization_signals: false
    })
    window.gtag('js', new Date())
    window.gtag('config', ga)
    load('https://www.googletagmanager.com/gtag/js?id=' + ga)

    window.clarity = function () { (window.clarity.q ||= []).push(arguments) }
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: storage })
    load('https://www.clarity.ms/tag/' + project)
    pending.forEach(send)
    pending = null
  }

  function reset() {
    active = false
    window['ga-disable-' + ga] = true
    window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' })
    for (const cookie of document.cookie.split('; ')) {
      const name = cookie.split('=')[0]
      if (/^((cat)?_ga($|_D399CNVN6H$)|_clck$|_clsk$)/.test(name)) {
        document.cookie = name + '=; Path=/; Max-Age=0'
        document.cookie = name + '=; Path=/; Max-Age=0; Domain=' + location.hostname
      }
    }
    location.reload()
  }

  function track(name) {
    if (choice === 'no') return
    if (totals.includes(name)) void count(name)
    if (active) send(name)
    else if (pending && pending.length < 20) pending.push(name)
  }

  function send(name) {
    window.gtag('event', name)
    window.clarity('event', name)
  }

  // Only fixed event names leave the page. Never read form values or link text.
  document.addEventListener('cat-spin', () => track('demo_spin'))
  document.addEventListener('feedback-saved', () => track('feedback_submit'))
  document.addEventListener('click', e => {
    if (choice === 'no' || !e.isTrusted) return
    const link = e.target.closest('a, button')
    if (!link) return
    if (link.matches('.download')) track(link.href === link.dataset.installer ? 'install_click' : 'store_click')
    else if (link.matches('.store-page')) track('store_click')
    else if (link.matches('[data-feedback]')) track('feedback_open')
    else if (link.matches('.notice-link')) track('notice_open')
    else if (link.matches('.gallery a')) track('screenshot_open')
    else if (link.matches('.tabs a') && ['#about','#download','#updates','#faq'].includes(link.hash)) {
      track('section_' + link.hash.slice(1))
    }
  }, true)

  settings.hidden = false
  settings.onclick = () => {
    for (const button of panel.querySelectorAll('form > button')) {
      button.setAttribute('aria-pressed', String(choice === button.value))
    }
    panel.returnValue = ''
    panel.showModal()
  }
  panel.onclose = () => {
    const value = panel.returnValue
    if (!['basic','yes','no'].includes(value) || value === choice) return
    try { localStorage.setItem(key, value) } catch {
      if (value === 'no') { choice = 'no'; reset() }
      else alert('이 브라우저에서 설정을 저장할 수 없어요.')
      return
    }
    choice = value
    reset()
  }
  addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return
    if (choice !== mode(event.newValue)) reset()
  })
  if (choice === 'no') return
  const region = count('page_view')
  if (choice === 'yes') start()
  else region.then(basic => {
    if (basic && choice === 'basic') start()
    else pending = null
  })
})()
