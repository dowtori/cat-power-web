(() => {
  if (location.origin !== 'https://productlab-cat.siriai.co.kr') return
  const ga = 'G-D399CNVN6H'
  const project = '101feiih3cj'
  const key = 'cat-analytics-v1'
  const panel = document.querySelector('#analytics-choice')
  const settings = document.querySelector('#analytics-settings')
  let active = false
  let choice
  try { choice = localStorage.getItem(key) } catch {}

  function load(src) {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    document.head.append(script)
  }

  function start() {
    if (active) return
    active = true
    window.dataLayer = window.dataLayer || []
    window.gtag = function () { window.dataLayer.push(arguments) }
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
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
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
    load('https://www.clarity.ms/tag/' + project)
  }

  function stop() {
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
    if (!active) return
    window.gtag('event', name)
    window.clarity('event', name)
  }

  // Only fixed event names leave the page. Never read form values or link text.
  document.addEventListener('cat-spin', () => track('demo_spin'))
  document.addEventListener('feedback-saved', () => track('feedback_submit'))
  document.addEventListener('click', e => {
    if (!active || !e.isTrusted) return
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

  function showChoice() {
    panel.hidden = false
    for (const button of panel.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(choice === button.value))
    }
  }
  settings.hidden = false
  settings.onclick = () => {
    panel.classList.add('reopened')
    showChoice()
    panel.querySelector('button').focus()
  }
  for (const button of panel.querySelectorAll('button')) {
    button.onclick = () => {
      choice = button.value
      try { localStorage.setItem(key, choice) } catch {}
      panel.hidden = true
      if (choice === 'yes') start()
      else if (active) stop()
    }
  }
  addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return
    choice = event.newValue
    if (choice !== 'yes' && active) stop()
    else if (choice === 'yes' && !active) { panel.hidden = true; start() }
    else if (choice) panel.hidden = true
    else showChoice()
  })
  if (choice === 'yes') start()
  else if (choice !== 'no' && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') showChoice()
})()
