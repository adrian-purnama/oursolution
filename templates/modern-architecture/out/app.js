// Cardle Row. Everything on the page can be read and used without this file.
// It adds: the house that assembles, the marks on the section, the sun slider,
// the fee and date calculators, "Look inside" and today's opening hours.
//
// Classes that only this file uses, or that only have longer rules:
// thread is-on is-open is-live today kinds-marks flute sun-range fee-range
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const small = matchMedia('(max-width: 900px)')
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
gsap.registerPlugin(ScrollTrigger)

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
  small.addEventListener('change', () => setMenu(false))
}

// The menu link of the page being read.
for (const link of $$('.links a:not(.btn)')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// The house in five layers. Pictures: "stage 2" is the model up to layer 2 with
// its shadows, "layer 2" is that layer alone. A layer comes down on its threads
// while its text scrolls past; when it lands, the next stage takes over.
// Threads hang from these points of each layer, in percent of the picture.
const CORNERS = [null, [[25.2, 44.3], [52, 58.2], [67.1, 48.1]], [[25.2, 35.8], [63.7, 54.6], [76.9, 45.7]], [[34.9, 33.1], [63.4, 47.9], [76.1, 39.3]], [[32.2, 34.3], [63.6, 50.6], [78.8, 40.4]]]
const GAP = 17
for (const box of $$('[data-layers]')) {
  const stack = $('.stack', box)
  const steps = $$('.layer-step', box)
  const stages = $$('[data-stage]', box)
  const layers = $$('[data-layer]', box)
  if (!stack || steps.length !== 5 || stages.length !== 5 || layers.length !== 4) continue
  // Without motion the finished house stands there from the start.
  if (calm.matches) continue
  const threads = layers.map((layer, i) => CORNERS[i + 1].map(([x]) => {
    const thread = document.createElement('i')
    thread.className = 'thread'
    Object.assign(thread.style, { left: `${x}%`, top: 0, height: '100%' })
    layer.before(thread)
    return thread
  }))
  const now = [0, 0, 0, 0]
  const goal = [0, 0, 0, 0]
  const show = (el, opacity) => { el.style.visibility = opacity > 0 ? 'visible' : 'hidden'; el.style.opacity = opacity }
  const draw = () => {
    const down = now.map((t) => t * t * (3 - 2 * t))
    let off = 0
    show(stages[0], down[0] < 1 ? 1 : 0)
    layers.forEach((layer, i) => {
      const under = off
      off += GAP * (1 - down[i])
      layer.style.transform = `translateY(${-off}%)`
      show(layer, down[i] < 1 ? 1 : 0)
      show(stages[i + 1], down[i + 1] === 1 ? 0 : clamp((down[i] - 0.93) / 0.07))
      threads[i].forEach((thread, n) => { thread.style.transform = `translateY(${CORNERS[i + 1][n][1] - off}%) scaleY(${((off - under) / 100).toFixed(4)})` })
    })
    // step back while the layers hang high, come closer as they land
    stack.style.transform = `translateY(${off * 0.4 - (small.matches ? 7 : 0)}%) scale(${1 / (1 + off / 146)})`
  }
  const aim = () => {
    const from = innerHeight * (small.matches ? 1 : 0.82), way = innerHeight * (small.matches ? 0.32 : 0.5)
    for (let i = 0; i < 4; i++) goal[i] = clamp((from - steps[i + 1].getBoundingClientRect().top) / way)
  }
  const follow = () => {
    let moving = false
    for (let i = 0; i < 4; i++) {
      const left = goal[i] - now[i]
      if (!left) continue
      now[i] = Math.abs(left) < 0.002 ? goal[i] : now[i] + left * 0.16
      moving = true
    }
    if (moving) draw()
  }
  ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onUpdate: aim, onRefresh: aim, onToggle: ({ isActive }) => gsap.ticker[isActive ? 'add' : 'remove'](follow) })
  draw()
}

// Kinds of work: each lights its own rooms in the section.
for (const list of $$('[data-kinds]')) {
  const kinds = [...list.children]
  const zones = $$('[data-zone]', list.parentElement)
  let held = false
  const pick = (at) => {
    kinds.forEach((kind, i) => kind.classList.toggle('is-on', i === at))
    zones.forEach((zone, i) => { zone.style.opacity = i === at ? 1 : 0; if (!calm.matches) zone.style.transition = 'opacity 260ms ease' })
  }
  kinds.forEach((kind, i) => {
    for (const type of ['pointerenter', 'focusin', 'click']) kind.addEventListener(type, (event) => { if (event.pointerType === 'touch' && type === 'pointerenter') return; held = true; pick(i) })
  })
  const along = () => {
    if (small.matches) {
      const line = innerHeight * 0.72
      pick(Math.max(0, kinds.findLastIndex((kind) => kind.getBoundingClientRect().top < line)))
    } else if (!held) {
      const at = (innerHeight * 0.98 - list.getBoundingClientRect().top) / (innerHeight * 0.62)
      pick(Math.floor(clamp(at, 0, 0.999) * 4))
    }
  }
  ScrollTrigger.create({ trigger: list, start: 'top bottom', end: 'bottom top', onUpdate: along, onRefresh: along, onLeaveBack: () => { held = false }, onLeave: () => { held = false } })
}

// Look inside: the same model from the same spot, with its roof off.
for (const model of $$('[data-model]')) {
  const inside = $('.model-open', model)
  const button = $('.lift', model)
  if (!inside?.getAttribute('src')) { inside?.remove(); continue }
  if (!button) continue
  button.hidden = false
  const words = button.textContent
  button.addEventListener('click', () => {
    const open = !model.classList.contains('is-open')
    model.classList.toggle('is-open', open)
    button.setAttribute('aria-pressed', String(open))
    button.textContent = words
  })
  const name = $('h3', model)?.textContent.trim()
  if (name) button.setAttribute('aria-label', `${words}: ${name}`)
}

// Instatic turns sliders into text boxes, so they get their type back here.
const slider = (field, low, high, step) => {
  const value = field.value
  field.type = 'range'
  field.min ||= low
  field.max ||= high
  field.step = step
  field.value = value
  return field
}

// A day of sun, one picture per hour.
for (const box of $$('[data-sun]')) {
  const range = $('.sun-range', box)
  const frames = $$('.sun-frame', box)
  const notes = $$('.sun-notes li', box)
  if (!range || !frames.length) continue
  slider(range, 6, 20, 1)
  $('.sun-set', box).hidden = false
  $('.sun-notes', box)?.classList.add('is-live')
  const show = () => {
    const hour = Number(range.value)
    for (const frame of frames) frame.style.visibility = Number(frame.dataset.hour) === hour ? 'visible' : 'hidden'
    const at = notes.findLastIndex((note) => Number(note.dataset.from) <= hour)
    notes.forEach((note, i) => { note.style.visibility = i === at ? 'visible' : 'hidden' })
    $('[data-sun-time]', box).textContent = `${hour}:00`
    range.setAttribute('aria-valuetext', `${hour}:00`)
  }
  range.addEventListener('input', show)
  show()
  if (calm.matches) continue
  // The day runs by once, until someone takes the slider.
  const day = { hour: 6 }
  const run = gsap.to(day, { hour: 16, duration: 4.2, ease: 'none', paused: true, onUpdate: () => { const hour = String(Math.round(day.hour)); if (range.value !== hour) { range.value = hour; show() } } })
  for (const type of ['pointerdown', 'keydown']) range.addEventListener(type, () => run.kill())
  ScrollTrigger.create({ trigger: $('.sun-pic', box), start: 'top 62%', once: true, onEnter: () => Promise.allSettled(frames.map((frame) => { frame.loading = 'eager'; return frame.decode() })).then(() => run.play()) })
}

// The fee. Rates and starting sums are on the buttons, the shares on the list.
for (const form of $$('[data-fees]')) {
  const range = $('.fee-range', form)
  const section = form.closest('section')
  const out = $('[data-fee-cost]', form)
  if (!range || !out) continue
  const sign = out.textContent.match(/^\D*/)[0]
  const money = (sum) => sign + Math.round(sum).toLocaleString('en-US')
  slider(range, 40, 1500, 10)
  const work = () => {
    const kind = $('input[name="kind"]:checked', form)
    const rate = Number(kind.value)
    const cost = Number(range.value) * 1000
    const fee = cost * rate / 100
    out.textContent = money(cost)
    range.setAttribute('aria-valuetext', money(cost))
    $('[data-fee-sum]', section).textContent = money(fee)
    $('[data-fee-rate]', section).textContent = `${rate}% of the building cost`
    for (const row of $$('[data-share]', section)) $('b', row).textContent = money(fee * Number(row.dataset.share) / 100)
  }
  form.addEventListener('submit', (event) => event.preventDefault())
  form.addEventListener('input', (event) => {
    const kind = event.target.closest('input[name="kind"]')
    if (kind) { range.min = kind.dataset.min; range.value = kind.dataset.start }
    work()
  })
  work()
}

// Dates from a starting month. The weeks are on the list.
for (const box of $$('[data-when]')) {
  const rows = $$('[data-weeks]', box)
  const pick = $('select', box)
  const all = rows.reduce((sum, row) => sum + Number(row.dataset.weeks), 0)
  let at = 0
  for (const row of rows) {
    const line = $('.when-line', row)
    line.style.setProperty('--from', at / all)
    line.style.setProperty('--len', Number(row.dataset.weeks) / all)
    at += Number(row.dataset.weeks)
  }
  if (!pick) continue
  const today = new Date()
  const month = (date, long) => date.toLocaleDateString('en-US', { month: long ? 'long' : 'short', year: 'numeric' })
  for (let i = 1; i <= 12; i++) {
    const first = new Date(today.getFullYear(), today.getMonth() + i, 1)
    pick.add(new Option(month(first, true), first.getTime()))
  }
  const work = () => {
    let date = new Date(Number(pick.value))
    for (const row of rows) {
      const end = new Date(date)
      end.setDate(end.getDate() + Number(row.dataset.weeks) * 7)
      const same = date.getFullYear() === end.getFullYear()
      const from = same ? date.toLocaleDateString('en-US', { month: 'short' }) : month(date)
      $('.when-from', row).textContent = month(date) === month(end) ? month(end) : `${from} to ${month(end)}`
      date = end
    }
    $('[data-when-end]', box).textContent = month(date, true)
  }
  pick.addEventListener('change', work)
  $('form', box).hidden = false
  $('form', box).addEventListener('submit', (event) => event.preventDefault())
  work()
}

// Opening hours: read from the table, so editing the table is enough.
// A row is "9:00 to 17:00"; anything else, such as "Closed", is a closed day.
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
  else if (time < minutes(open[2])) status.textContent = `Open now, until ${open[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// The form. The site saves it in "Inquiries" by itself; the second button opens
// WhatsApp instead, with the same answers written out.
for (const form of $$('form[data-title]')) {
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
const studio = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', name: say('.foot-name'),
  description: $('meta[name="description"]')?.content || undefined, url: location.origin,
  address: say('[data-address]'), telephone: say('[data-phone]'),
}
const picture = $('meta[property="og:image"]')
if (picture) studio.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const opening = $$('[data-hours] [data-day]').flatMap((row) => { const open = span(row); return open ? [`${week[row.dataset.day]} ${open[1]}-${open[2]}`] : [] })
if (opening.length) studio.openingHours = opening
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(studio)
document.head.append(details)

// Whole elements only: a heading split into words could no longer be edited or
// translated. Nothing is hidden in the CSS, and what is on screen is left alone.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => gsap.utils.toArray(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.94)
  const once = (trigger, start = 'top 88%') => ({ trigger, start, once: true })

  // Headings come up from behind an edge.
  for (const title of below('section h2:not(.crew h2)')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% -5% 100% -5%)', y: 44 }, { clipPath: 'inset(-10% -5% -20% -5%)', y: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: once(title, 'top 96%') })
  }
  // Ruled rows are pulled tight from the left, like a string.
  const rows = below('.facts > div, .fee-list li, .bring li, .gets-list tr, .tariff-list tr, .plain li, .faq-list details, .after li, .hours tr, .when-list li')
  gsap.set(rows, { clipPath: 'inset(0% 100% 0% 0%)' })
  ScrollTrigger.batch(rows, { start: 'top 94%', once: true, onEnter: (group) => gsap.to(group, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power3.inOut', stagger: 0.06, clearProps: 'clipPath' }) })
  // Models are put down on the page from above.
  for (const model of below('.model-pic, .crew-pic, .ideas-pic, .find-pic, .why-pic img')) {
    gsap.fromTo(model, { opacity: 0, y: -46 }, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', clearProps: 'opacity,transform', scrollTrigger: once(model, 'top 82%') })
  }
  // The time line runs from phase to phase.
  for (const line of below('.when-line')) gsap.fromTo(line, { '--p': 0 }, { '--p': 1, duration: 0.9, ease: 'power2.inOut', scrollTrigger: once(line, 'top 86%') })

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})

// Scrolling away from the opening takes the card off again, roof first, and
// leaves the drawing. The next section then builds the house up in layers.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-width: 901px)', (motion) => {
  const model = $('.hero-model')
  const table = $('.talk-pic img')
  if (table) gsap.fromTo(table, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: table.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } })
  if (!model) return
  Promise.allSettled(model.getAnimations().map((move) => move.finished)).then(() => calm.matches || motion.add(() => {
    const peel = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: model.closest('section'), start: `top ${head?.offsetHeight ?? 80}px`, end: 'bottom 48%', scrub: 0.3 } })
    peel.fromTo('.hero-lines', { opacity: 0 }, { opacity: 1, duration: 0.08 }).fromTo(model, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(88% 0% 0% 0%)', duration: 1 }, 0)
  }))
})
