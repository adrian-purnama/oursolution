// Aldrane. Everything on the page works without this file, except the size
// finder, today's opening hours and the four stages of the ring (without it
// the finished ring shows).
//
// Classes that only this file uses, or that only have longer rules:
// is-you today head-pic made-line lamp-on lamp-turn
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')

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
  head.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false)
  })
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !head.hasAttribute('data-open')) return
    setMenu(false)
    burger.focus()
  })
  matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false))
}

// The menu link of the page being read.
for (const link of $$('.links a:not([href^="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// Ring size from one measurement. US = (across - 11.63) / 0.8128; the EU size
// is the way round; a UK letter is 1.25 mm of the way round, A being 37.5.
const half = (number) => `${Math.floor(number)}${number % 1 ? '½' : ''}`
for (const form of $$('[data-sizer]')) {
  const field = $('input[name="mm"]', form)
  const out = $('[data-size-out]', form)
  if (!field || !out) continue
  field.type = 'number'
  const table = $('[data-size-table]')
  const work = () => {
    const typed = Number(field.value)
    const round = $('input[value="round"]', form)?.checked
    // Someone who types 54 has measured the way round, whatever is ticked.
    const across = round || typed > 30 ? typed / Math.PI : typed
    const us = Math.round((across - 11.63) / 0.8128 * 2) / 2
    let row
    if (!typed) out.textContent = 'Type what you measured'
    else if (us < 1 || us > 15) out.textContent = 'That is outside our table. Please measure again, or ask us'
    else {
      const way = (11.63 + 0.8128 * us) * Math.PI
      const letters = Math.round((way - 37.5) / 1.25 * 2) / 2
      const uk = letters < 26 ? `${String.fromCharCode(65 + Math.floor(letters))}${letters % 1 ? '½' : ''}` : `Z+${Math.floor(letters) - 25}`
      out.textContent = `US ${half(us)}, UK ${uk}, EU ${Math.round(way)}`
      const near = (tr) => Math.abs(Number(tr.dataset.mm) - (11.63 + 0.8128 * us))
      row = table && $$('tbody tr', table).find((tr) => near(tr) < 0.1)
    }
    if (table) for (const tr of $$('tbody tr', table)) tr.classList.toggle('is-you', tr === row)
  }
  form.addEventListener('input', work)
  form.addEventListener('submit', (event) => { event.preventDefault(); work() })
  for (const pick of $$('input[name="way"]', form)) {
    pick.addEventListener('change', () => {
      const typed = Number(field.value) // carry the same ring over to the other way
      if (typed) field.value = (pick.value === 'round' ? typed * (typed < 30 ? Math.PI : 1) : typed / (typed > 30 ? Math.PI : 1)).toFixed(1)
      work()
    })
  }
  work()
}

// "Try it on" takes the name of the piece along to the form.
for (const link of $$('[data-ask]')) {
  const name = $('.piece-name', link.closest('[data-piece]') ?? document)?.textContent.trim()
  if (!name) continue
  const to = new URL(link.href)
  to.searchParams.set('piece', name)
  link.href = to.href
  link.setAttribute('aria-label', `${link.textContent.trim()}: ${name}`)
}
const wanted = new URLSearchParams(location.search).get('piece')
const pieceField = $('input[name="piece"]')
if (wanted && pieceField) pieceField.value = wanted.slice(0, 160)

// Opening hours: read from the table, so editing the table is enough.
// A row is "10:00 to 18:00"; anything else, such as "Closed", is a closed day.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
const span = (row) => $('td', row).textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
for (const table of $$('[data-hours]')) {
  // data-tz="Europe/Paris" on the table makes this right for visitors elsewhere.
  const now = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: table.dataset.tz || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  const row = $(`[data-day="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(now.weekday)}"]`, table)
  if (!row) continue
  row.classList.add('today')
  const status = $('[data-status]', table.closest('section'))
  if (!status) continue
  const open = span(row)
  const time = Number(now.hour) * 60 + Number(now.minute)
  if (!open) status.textContent = 'Closed today'
  else if (time < minutes(open[1])) status.textContent = `Open today from ${open[1]}`
  else if (time < minutes(open[2])) status.textContent = `Here now, until ${open[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// The form. The site saves it in "Inquiries" by itself; the second button opens
// WhatsApp instead, with the same answers written out.
for (const form of $$('form[data-title]')) {
  const date = $('input[type="date"]', form)
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  $('[data-by-whatsapp]', form)?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.title]
    for (const field of $$('.field input, .field select, .field textarea', form)) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  // Instatic drops "data-instatic-" names it does not expect from imported
  // text, so the two messages get theirs here.
  $('.form-ok', form)?.setAttribute('data-instatic-form-message', 'success')
  $('.form-bad', form)?.setAttribute('data-instatic-form-message', 'error')
}

// Business details for search engines, read from the page so they always say
// what visitors see.
const say = (selector) => $(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org', '@type': 'JewelryStore', name: say('.foot-name'),
  description: $('meta[name="description"]')?.content || undefined, url: location.origin,
  address: say('[data-address]'), telephone: say('[data-phone]'),
}
const picture = $('meta[property="og:image"]')
if (picture) shop.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const opening = $$('[data-hours] [data-day]').flatMap((row) => { const open = span(row); return open ? [`${week[row.dataset.day]} ${open[1]}-${open[2]}`] : [] })
if (opening.length) shop.openingHours = opening
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

gsap.registerPlugin(ScrollTrigger)

// How a ring is made. The later stage is uncovered from the left by a hairline
// while its text comes past. It is tied to the visitor's own scrolling, so it
// also works with reduced motion: there each stage simply takes over.
const made = $('[data-made]')
if (made) {
  const stages = $$('.stage', made)
  const steps = $$('.made-step', made)
  const line = $('.made-line', made)
  const show = (at, part) => { // stage `at` is uncovered for `part` of its width
    stages.forEach((stage, i) => { stage.style.clipPath = i < at ? 'none' : i === at ? `inset(0% ${(100 - part * 100).toFixed(2)}% 0% 0%)` : 'inset(0% 100% 0% 0%)' })
    if (!line) return
    line.style.transform = `translateX(${part > 0 && part < 1 ? (part * line.parentElement.clientWidth).toFixed(1) : -2}px)`
  }
  const place = () => {
    // The change happens while the gap between two texts crosses the middle.
    const small = matchMedia('(max-width: 900px)').matches
    const mark = innerHeight * (small ? 0.86 : 0.72), way = innerHeight * (small ? 0.26 : 0.44)
    let at = 0, part = 1
    for (let i = 1; i < steps.length; i++) {
      const box = steps[i].firstElementChild.getBoundingClientRect()
      const done = Math.min(1, Math.max(0, (mark - box.top) / way + (small ? 0 : 0.15)))
      if (done > 0) { at = i; part = calm.matches ? Math.round(done) : done }
    }
    show(at, part)
  }
  ScrollTrigger.create({ trigger: made, start: 'top bottom', end: 'bottom top', onUpdate: place, onRefresh: place })
  place()
}

// Whole elements only: a heading split into words could no longer be edited or
// translated. Nothing is hidden in the CSS, and what is on screen is left alone.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => gsap.utils.toArray(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92)
  const once = (trigger, start = 'top 86%') => ({ trigger, start, once: true })

  // Headings are uncovered sideways, the way the ring is.
  for (const title of below('section h2, .made-step h3')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -20% 0%)' }, { clipPath: 'inset(-10% -5% -20% 0%)', duration: 1, ease: 'power2.inOut', clearProps: 'clipPath', scrollTrigger: once(title, 'top 96%') })
  }

  // Rows of facts and prices come up one after another.
  const rows = below('.cost-list tr, .marks-list > div, .facts > div, .care-list tr, .hours tr, .sums-list > div, .path-list li, .bring-list li, .plain li, .faq-list details, .way')
  gsap.set(rows, { opacity: 0, y: 22 })
  ScrollTrigger.batch(rows, { start: 'top 92%', once: true, onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'opacity,transform' }) })

  // Pieces open from the middle, like the slit of the tray.
  const frames = below('.tray-pic, .piece-pic')
  gsap.set(frames, { clipPath: 'inset(0% 32% 0% 32%)' })
  ScrollTrigger.batch(frames, { start: 'top 88%', once: true, onEnter: (group) => gsap.to(group, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', stagger: 0.12, clearProps: 'clipPath' }) })

  // Wide pictures drift inside their frame.
  for (const photo of gsap.utils.toArray('.marks-pic img, .hour-pic img, .fit-pic img, .old-pic img, .metal-pic img')) {
    gsap.fromTo(photo, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
  }

  // The hour: each line is as long as its part takes.
  for (const list of below('.hour-list')) {
    const time = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: list, start: 'top 86%', end: 'top 34%', scrub: 0.5 } })
    for (const [i, part] of [...list.children].entries()) time.fromTo(part, { '--p': 0 }, { '--p': 1, duration: [10, 25, 10, 15][i] ?? 10 })
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})

// The lamp over the ring: scrolling, or the mouse, moves it to the other side.
// It is a second render with the light in another place, faded over the first.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-width: 901px)', () => {
  const turn = $('.lamp-turn')
  const hero = turn?.closest('section')
  if (!hero) return
  let mouse = 0
  const to = gsap.quickTo(turn, 'opacity', { duration: 1.1, ease: 'power2.out' })
  const set = () => to(Math.min(1, Math.max(mouse, scrollY / (innerHeight * 0.6))))
  const move = (event) => { if (event.pointerType === 'mouse') { mouse = event.clientX / innerWidth; set() } }
  hero.addEventListener('pointermove', move)
  const scroll = ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: set })
  return () => { hero.removeEventListener('pointermove', move); scroll.kill(); turn.style.opacity = '' }
})
