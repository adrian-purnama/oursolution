// Tare Strength. Everything can be read without this file; it adds the phone
// menu, the day switch, today's hours, WhatsApp messages and the motion.
//
// Class names used only from here or built in a loop, kept in the page's CSS:
// board, tabs, tab, days, day, day-name, day-none, day-tag, slot, slot-time, slot-name,
// slot-meta, slot-spots, slot-type, now, now-day, form-ok, form-bad, sum-num,
// load-scene, stage, on, disc, sleeve, step, hours
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

// The phone menu: the button opens the links over the whole screen.
const head = document.querySelector('.top')
const burger = document.querySelector('.burger')
if (head && burger) {
  const setMenu = (open) => {
    head.toggleAttribute('data-open', open)
    burger.setAttribute('aria-expanded', String(open))
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const rest of document.querySelectorAll('main, footer')) rest.inert = open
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
for (const link of document.querySelectorAll('.links a:not([href*="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// A choice from the CMS may arrive as its value ("all"); show its label.
const WORDS = { all: 'All levels', beginner: 'Beginner', advanced: 'Advanced', strength: 'Strength', conditioning: 'Conditioning', mobility: 'Mobility' }
for (const word of document.querySelectorAll('[data-word]')) {
  const value = word.textContent.trim()
  word.textContent = WORDS[value] ?? value
  if (word.classList.contains('slot-type')) word.closest('.slot').dataset.type = value.toLowerCase()
}

// The timetable: today is marked and shown first, the buttons change the day.
const clock = (zone) => Object.fromEntries(
  new Intl.DateTimeFormat('en-US', { timeZone: zone || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((part) => [part.type, part.value]),
)
const zone = document.querySelector('[data-tz]')?.dataset.tz
const today = clock(zone).weekday.toLowerCase()
for (const board of document.querySelectorAll('[data-board]')) {
  const days = [...board.querySelectorAll('.day')]
  const tabs = [...board.querySelectorAll('.tab')]
  const show = (name) => {
    for (const day of days) day.toggleAttribute('data-shown', day.dataset.day === name)
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.pick === name))
  }
  for (const part of [...days, ...tabs]) part.toggleAttribute('data-now', (part.dataset.day ?? part.dataset.pick) === today)
  const here = days.find((day) => day.dataset.day === today)?.querySelector('.day-name')
  if (here) {
    const tag = document.createElement('span')
    tag.className = 'day-tag'
    tag.textContent = ', today'
    here.append(tag)
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      show(tab.dataset.pick)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const rows = board.querySelectorAll('.day[data-shown] .slot, .day[data-shown] .day-none')
      gsap.killTweensOf(rows)
      gsap.fromTo(rows, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power3.out', stagger: 0.04, clearProps: 'transform,opacity' })
    })
  }
  show(today)
  board.dataset.ready = ''
}

// Opening hours, read from the table. A row is "06:00-21:30"; any other text
// is a closed day. data-tz on the table takes a time zone, such as
// "Europe/Berlin"; empty means the visitor's own clock.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
const times = (row) => row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
for (const table of document.querySelectorAll('[data-hours]')) {
  const now = clock(table.dataset.tz)
  const row = table.querySelector(`[data-weekday="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(now.weekday)}"]`)
  if (!row) continue
  row.classList.add('now-day')
  const status = table.closest('section').querySelector('[data-status]')
  if (!status) continue
  const hours = times(row)
  const at = Number(now.hour) * 60 + Number(now.minute)
  if (!hours) status.textContent = 'Closed today'
  else if (at < minutes(hours[1])) status.textContent = `Opens today at ${hours[1]}`
  else if (at < minutes(hours[2])) status.textContent = `Open now, until ${hours[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// Requests. The site saves them under Inquiries by itself; the second button
// opens WhatsApp instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-heading]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-by-whatsapp]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.heading]
    for (const field of form.querySelectorAll('.field input, .field select, .field textarea')) {
      if (!field.value.trim()) continue
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  // Instatic keeps "data-instatic-" names for itself, so they are set here.
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  problem?.setAttribute('data-instatic-form-message', 'error')
  const words = problem?.textContent
  if (!problem) continue
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const gym = {
  '@context': 'https://schema.org',
  '@type': 'ExerciseGym',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-address]'),
  telephone: say('[data-phone]'),
}
const share = document.querySelector('meta[property="og:image"]')
if (share) gym.image = new URL(share.content, location.href).href
const open = [...document.querySelectorAll('[data-hours] [data-weekday]')].flatMap((row) => {
  const hours = times(row)
  return hours ? [`${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][row.dataset.weekday]} ${hours[1].replace('.', ':')}-${hours[2].replace('.', ':')}`] : []
})
if (open.length) gym.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(gym)
document.head.append(details)

// Motion while scrolling. Whole elements only, nothing hidden in the CSS, and
// what is already on screen is left alone.
gsap.registerPlugin(ScrollTrigger)
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))
const calm = matchMedia('(prefers-reduced-motion: reduce)')

gsap.matchMedia().add({ wide: '(min-width: 901px) and (prefers-reduced-motion: no-preference)', small: '(max-width: 900px) and (prefers-reduced-motion: no-preference)' }, (motion) => {
  const { wide } = motion.conditions
  const undo = []
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Loading the bar: each plate comes out of its own colour field and slides
  // onto the sleeve. The number follows once the plate is home.
  const scene = document.querySelector('.load-scene')
  const number = scene?.querySelector('[data-sum]')
  if (number) {
    const stage = scene.querySelector('.stage-in')
    const plates = all('.load-scene .on')
    const steps = all('.steps .step')
    const full = number.textContent
    const count = { kg: 20 }
    let shown = 0
    const total = () => {
      const on = plates.filter((plate) => (parseFloat(plate.style.getPropertyValue('--slide')) || 0) < 3).length
      if (on === shown) return
      shown = on
      const kg = 20 + steps.slice(0, on).reduce((sum, step) => sum + 2 * Number(step.dataset.kg || 0), 0)
      gsap.to(count, { kg, duration: 0.45, ease: 'power2.out', overwrite: true, onUpdate: () => { number.textContent = String(Math.round(count.kg)) } })
    }
    number.textContent = '20'
    const away = () => `${scene.getBoundingClientRect().right - stage.getBoundingClientRect().left + 40}px`
    steps.forEach((step, i) => {
      if (!plates[i]) return
      gsap.fromTo(plates[i], { '--slide': away }, {
        '--slide': '0px', ease: 'power2.out', onUpdate: total,
        scrollTrigger: {
          trigger: step, invalidateOnRefresh: true, scrub: 0.35,
          start: i ? (wide ? 'top 74%' : 'top 96%') : (wide ? 'top 50%' : 'top 60%'),
          end: i ? (wide ? 'top 24%' : 'top 60%') : (wide ? 'top 4%' : 'top 48%'),
        },
      })
    })
    undo.push(() => { number.textContent = full })
  }

  // Headings are wiped in from the left, the way the plates come in.
  for (const title of below('section:not(.load) h2:not(.sr), .kind-name, .jobs h3, .lesson-name')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -10% 0%)', x: -40 }, {
      clipPath: 'inset(-10% -5% -10% -5%)', x: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }
  const arrive = (selector, from, gap = 0.06) => {
    const rows = below(selector)
    if (!rows.length) return
    gsap.set(rows, { opacity: 0, ...from })
    ScrollTrigger.batch(rows, {
      start: 'top 94%', once: true,
      onEnter: (group) => gsap.to(group, { opacity: 1, x: 0, y: 0, duration: 0.65, ease: 'power3.out', stagger: gap, clearProps: 'opacity,transform' }),
    })
  }
  arrive('.board-home .day[data-shown] .slot, .board-home .day[data-shown] .day-none, .hours tr, .plain-big li', { x: wide ? 90 : 48 })
  arrive('.fee, .worry, .facts > div, .faq details', { y: 44 })
  arrive('.kind-note, .kind-meta, .jobs p, .lesson-text, .lesson-meta', { x: -28 })
  arrive('.form', { y: 80 })

  // The colour code: each row is pushed in from the side.
  below('.code-row').forEach((row) => {
    gsap.fromTo(row, { clipPath: 'inset(0% 0% 0% 60%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: row, start: 'top 96%', once: true },
    })
  })

  // The rack of plates is pushed along; the pile drifts under its frame.
  for (const rack of all('.rack')) {
    gsap.fromTo(rack, { xPercent: wide ? 5 : 12 }, { xPercent: wide ? -5 : -18, ease: 'none', scrollTrigger: { trigger: rack, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
  }
  for (const pile of all('.pile-pic')) {
    gsap.fromTo(pile, { yPercent: 0, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.pile', start: 'top bottom', end: 'bottom top', scrub: true } })
  }

  // The big plate slides off as the opening scrolls away.
  for (const plate of all('.hero-plate, .page-plate')) {
    landed(plate).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(plate, { xPercent: 0, yPercent: 0 }, {
        xPercent: 16, yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: plate.closest('section'), start: () => `top ${head?.offsetHeight ?? 0}px`, end: 'bottom top', scrub: 0.4 },
      })
    }))
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => { watcher.disconnect(); for (const step of undo) step() }
})
