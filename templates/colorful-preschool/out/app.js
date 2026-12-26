// Merrystack Preschool. Without this file the page still reads from top to
// bottom: the day is then seven pictures, and the week planner shows a sample.
// Class names used here, or only inside pictures: is-film is-now is-short today
// stage stage-sky stage-box stage-sun stage-film day-nav day-nav-btn plan-pick
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

const $ = (selector, from = document) => from.querySelector(selector)
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)]
const make = (tag, name, more = {}) => Object.assign(document.createElement(tag), { className: name, ...more })

// The phone menu: the button opens the links over the whole screen.
const head = $('.top')
const burger = $('.burger')
if (head && burger) {
  const setMenu = (open) => {
    head.toggleAttribute('data-open', open)
    burger.setAttribute('aria-expanded', String(open))
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const rest of $$('main, footer')) rest.inert = open
  }
  burger.addEventListener('click', () => setMenu(!head.hasAttribute('data-open')))
  head.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false) })
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !head.hasAttribute('data-open')) return
    setMenu(false)
    burger.focus()
  })
  matchMedia('(min-width: 961px)').addEventListener('change', () => setMenu(false))
}
for (const link of $$('.link')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// The week: a group and some days make a price. Names and prices are read from
// the list of groups on the page, so changing the list is enough.
const plan = $('[data-plan]')
const KEEP = 'merrystack-week'
if (plan) {
  const groups = $$('.group').map((card) => {
    const price = card.dataset.price ?? ''
    const amount = price.match(/\d[\d.,]*/)?.[0] ?? '0'
    return { name: card.dataset.name, amount: Number(amount.replace(/,/g, '')), show: (sum) => price.replace(amount, sum.toLocaleString('en-US', { maximumFractionDigits: 2 })) }
  })
  const row = $('[data-plan-groups]', plan), line = $('[data-plan-line]', plan), total = $('[data-plan-total]', plan), least = $('[data-plan-min]', plan)
  const cubes = $$('.cube', plan)
  let chosen = 0, shown = null
  const update = () => {
    const group = groups[chosen]
    const days = cubes.filter((cube) => cube.getAttribute('aria-pressed') === 'true').map((cube) => cube.dataset.day)
    const sum = group.amount * days.length
    row.childNodes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === chosen)))
    line.textContent = `${group.name}, ${days.length} ${days.length === 1 ? 'day' : 'days'}`
    least.classList.toggle('is-short', days.length < Number(least.dataset.planMin))
    if (shown === null || calm.matches) total.textContent = group.show(sum)
    else gsap.to({ v: shown }, { v: sum, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate() { total.textContent = group.show(Math.round(this.targets()[0].v)) }, onComplete: () => { total.textContent = group.show(sum) } })
    shown = sum
    try { sessionStorage.setItem(KEEP, days.length ? `${group.name}: ${days.join(', ')}` : '') } catch { /* private window */ }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  groups.forEach((group, i) => {
    const button = make('button', 'plan-pick', { type: 'button', textContent: group.name })
    button.addEventListener('click', () => { chosen = i; update() })
    row.append(button)
  })
  for (const cube of cubes) cube.addEventListener('click', () => { cube.setAttribute('aria-pressed', String(cube.getAttribute('aria-pressed') !== 'true')); update() })
  if (groups.length) { update(); try { sessionStorage.removeItem(KEEP) } catch { /* private window */ } }
}
// On the visit page the chosen week is already in the message.
const topic = $('#visit-topic')
if (topic) {
  let week = ''
  try { week = sessionStorage.getItem(KEEP) ?? '' } catch { /* private window */ }
  const message = $('#visit-message')
  if (week && message && !message.value) { message.value = week; topic.value = 'place' }
}

// Opening hours are read from the table. "Closed" is a closed day.
const minutes = (text) => { const [hour, minute] = text.split(/[.:]/); return Number(hour) * 60 + Number(minute) }
for (const table of $$('[data-hours]')) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: table.dataset.tz || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  const row = $(`[data-day="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)}"]`, table)
  const status = $('[data-status]', table.parentElement)
  if (!row) continue
  row.classList.add('today')
  if (!status) continue
  const hours = $('td', row).textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  if (!hours) status.textContent = 'Closed today'
  else if (now < minutes(hours[1])) status.textContent = `Opens today at ${hours[1]}`
  else if (now < minutes(hours[2])) status.textContent = `Open now, until ${hours[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// Forms are saved by the site. The second button opens WhatsApp instead, with
// the same answers written out.
for (const form of $$('form[data-title]')) {
  $('[data-by-wa]', form)?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.title]
    for (const field of $$('.input', form)) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    window.open(`${event.currentTarget.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  })
  $('.form-ok', form)?.setAttribute('data-instatic-form-message', 'success')
  $('.form-bad', form)?.setAttribute('data-instatic-form-message', 'error')
}

// Business details for search engines, read from the page.
const say = (selector) => $(selector)?.textContent.trim() || undefined
const facts = { '@context': 'https://schema.org', '@type': 'Preschool', name: say('.foot-name'), description: $('meta[name="description"]')?.content, url: location.origin, address: say('[data-address]'), telephone: say('[data-phone]') }
const share = $('meta[property="og:image"]')
if (share) facts.image = new URL(share.content, location.href).href
document.head.append(make('script', '', { type: 'application/ld+json', textContent: JSON.stringify(facts) }))

gsap.registerPlugin(ScrollTrigger)

// The pictures further down do not wait for the visitor to get close: they
// come right after the opening, and before most of the day's pictures.
const opened = new Promise((done) => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })))
const pictures = opened.then(() => navigator.connection?.saveData ? [] : Promise.all($$('img[loading="lazy"]').filter((img) => !img.closest('.film')).map((img) => {
  img.fetchPriority = 'high'
  img.loading = 'eager'
  return img.decode().catch(() => {})
})))

// One day. Sixty-one pictures of the same blocks: ten from each hour to the
// next. Scrolling turns them over; the sun and the shadows go with them.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => {
  const day = $('.day')
  const pin = $('.day-pin'), track = $('.day-track'), hours = $$('.hour')
  const files = $$('.film-pic').map((img) => img.currentSrc || img.src)
  if (!day || files.length < 2 || navigator.connection?.saveData) return
  const colours = hours.map((hour) => getComputedStyle(hour).backgroundColor)
  const stage = make('div', 'stage'), under = make('div', 'stage-sky'), over = make('div', 'stage-sky'), box = make('div', 'stage-box')
  const sun = make('img', 'stage-sun', { alt: '', src: $('.film-sun').currentSrc || $('.film-sun').src })
  const canvas = make('canvas', 'stage-film')
  stage.setAttribute('aria-hidden', 'true')
  box.append(sun, canvas); stage.append(under, over, box); pin.prepend(stage)
  const nav = make('div', 'day-nav')
  const buttons = hours.map((hour, i) => {
    const button = make('button', 'day-nav-btn', { type: 'button', textContent: $('.hour-time', hour).textContent })
    button.addEventListener('click', () => {
      const at = track.getBoundingClientRect().top + scrollY - head.offsetHeight
      scrollTo({ top: at + ((track.offsetHeight - pin.offsetHeight) * (i + (i === 0 ? 0 : 0.2))) / (hours.length - 1 + 0.4) })
    })
    nav.append(button)
    return button
  })
  pin.append(nav)
  day.classList.add('is-film')

  // Once the day is near: every tenth picture, then the rest of the page's
  // own, then the ones between.
  const last = files.length - 1, each = last / (hours.length - 1)
  const film = []
  const pen = canvas.getContext('2d')
  let frame = 0, drawn = -1, started = false
  const draw = () => {
    let best = -1
    for (let i = 0; i <= last; i++) if (film[i]?.ready && (best < 0 || Math.abs(i - frame) < Math.abs(best - frame))) best = i
    if (best < 0 || best === drawn) return
    const img = film[best]
    if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight }
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.drawImage(img, 0, 0)
    drawn = best
  }
  const fetchFilm = async () => {
    if (started) return
    started = true
    const order = [...files.keys()].sort((a, b) => (a % each ? (a % 2 ? 2 : 1) : 0) - (b % each ? (b % 2 ? 2 : 1) : 0) || a - b)
    const next = async () => {
      while (order.length) {
        const i = order.shift(), img = new Image()
        if (i % each) await pictures
        img.fetchPriority = 'low'
        img.src = files[i]
        try { await img.decode(); img.ready = true; film[i] = img; draw() } catch { /* the nearest one stands in */ }
      }
    }
    for (let i = 0; i < 6; i++) next()
  }

  let now = -1, wide = 0, tall = 0, size = 0, wash
  const spot = { x: 0, y: 0 }
  const measure = () => { wide = box.clientWidth; tall = box.clientHeight; size = sun.offsetWidth || wide * 0.17 }
  const setHour = (next) => {
    if (next === now) return
    const first = now < 0
    under.style.backgroundColor = over.style.backgroundColor || colours[next]
    over.style.backgroundColor = colours[next]
    wash?.cancel()
    if (!first) {
      // the new colour spreads from the sun
      const from = box.getBoundingClientRect(), whole = pin.getBoundingClientRect()
      const at = `${from.left - whole.left + spot.x + size / 2}px ${from.top - whole.top + spot.y + size / 2}px`
      wash = over.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${at})` }], { duration: 900, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' })
      hours[next].firstElementChild.animate([{ transform: `translateY(${next > now ? 40 : -40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
    }
    hours.forEach((hour, i) => hour.classList.toggle('is-now', i === next))
    buttons.forEach((button, i) => (i === next ? button.setAttribute('aria-current', 'true') : button.removeAttribute('aria-current')))
    now = next
  }
  // 0..1 of the scroll to a picture: every hour stands still for a while.
  const show = (progress) => {
    const at = progress * (hours.length - 1 + 0.4), hour = Math.min(hours.length - 1, Math.floor(at)), part = at - hour
    const inside = hour === hours.length - 1 ? 0 : part < 0.42 ? (part / 0.42) * 0.2 : 0.2 + ((part - 0.42) / 0.58) * 0.8
    const place = (hour + inside) / (hours.length - 1)
    frame = Math.round(place * last)
    spot.x = (0.1 + 0.82 * place ** 0.55) * (wide - size)
    spot.y = tall * (0.56 - 0.54 * Math.sin(Math.PI * (0.06 + 0.8 * place)))
    sun.style.transform = `translate(${spot.x}px, ${spot.y}px) rotate(${place * 160}deg)`
    setHour(Math.min(hours.length - 1, Math.floor(hour + inside + 0.45)))
    draw()
  }
  const state = { p: 0 }
  measure(); show(0)
  const move = gsap.to(state, { p: 1, ease: 'none', onUpdate: () => show(state.p), scrollTrigger: { trigger: track, start: () => `top ${head.offsetHeight}px`, end: 'bottom bottom', scrub: 0.35, invalidateOnRefresh: true, onRefresh: () => { measure(); show(state.p) } } })
  const near = ScrollTrigger.create({ trigger: day, start: 'top bottom+=60%', once: true, onEnter: fetchFilm })
  if (day.getBoundingClientRect().top < innerHeight * 1.6) fetchFilm()
  ScrollTrigger.refresh()
  return () => { move.scrollTrigger?.kill(); near.kill(); stage.remove(); nav.remove(); day.classList.remove('is-film'); hours.forEach((hour) => hour.classList.remove('is-now')) }
})

// Arrivals. Whole elements only, hidden by the script and only below the screen.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => gsap.utils.toArray(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92)

  // Headings come up from behind an edge.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)', y: 44 }, { clipPath: 'inset(-20% -5% -20% -5%)', y: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: title, start: 'top 90%', once: true } })
  }
  // Blocks fall and land.
  const fall = below('.group-pic, .room-pic, .way, .space, .bag-item, .safe-pic, .pick-pic')
  gsap.set(fall, { y: -90, opacity: 0 })
  ScrollTrigger.batch(fall, { start: 'top 96%', once: true, onEnter: (group) => {
    gsap.to(group, { y: 0, duration: 0.62, ease: 'bounce.out', stagger: 0.1, clearProps: 'transform' })
    gsap.to(group, { opacity: 1, duration: 0.2, stagger: 0.1, clearProps: 'opacity' })
  } })
  // Rows slide in from the left, one after another.
  const rows = below('.menu tbody tr, .ill tbody tr, .date, .fact, .faq-item, .open tr')
  gsap.set(rows, { x: -44, opacity: 0 })
  ScrollTrigger.batch(rows, { start: 'top 94%', once: true, onEnter: (group) => gsap.to(group, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity' }) })

  // The cubes of the week drop in once.
  const week = below('.cubes')[0]
  if (week) gsap.from($$('.cube', week), { y: -120, opacity: 0, duration: 0.6, ease: 'bounce.out', stagger: 0.09, clearProps: 'transform,opacity', scrollTrigger: { trigger: week, start: 'top 90%', once: true } })

  // The plate slides onto the table.
  const plate = below('.food-img')[0]
  if (plate) gsap.fromTo(plate, { xPercent: -26, rotation: -9 }, { xPercent: 0, rotation: 0, ease: 'power1.out', scrollTrigger: { trigger: '.food', start: 'top 95%', end: 'top 15%', scrub: 0.5 } })

  // The staircase is built from left to right.
  const stairs = below('.stairs-pic')[0]
  if (stairs) {
    gsap.fromTo(stairs, { clipPath: 'inset(0% 78% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'steps(4)', scrollTrigger: { trigger: stairs, start: 'top 72%', end: 'bottom 74%', scrub: 0.2 } })
    if (innerWidth > 1000) gsap.fromTo('.step', { opacity: 0.15, y: 24 }, { opacity: 1, y: 0, stagger: 0.25, ease: 'none', scrollTrigger: { trigger: stairs, start: 'top 66%', end: 'bottom 80%', scrub: 0.3 } })
  }

  // The school sinks a little as the opening scrolls away.
  const school = $('.school')
  if (school) gsap.fromTo(school, { yPercent: 0 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '.hero', start: () => `top ${head.offsetHeight}px`, end: 'bottom top', scrub: true } })

  // Translations, fonts and pictures change heights after the page has loaded.
  const again = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => again.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
