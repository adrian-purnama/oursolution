// Peggy Loaf. Everything on the page can be read and used without this file.
// It adds the clock in the oven, the week squares, today's hours and motion.
//
// Classes that exist only inside drawings or are set here, listed so the
// import keeps their styles: icon dial dial-rim dial-face dial-pin tick
// tick-big hand-hour hand-min doily doily-paper doily-holes doily-line
// week-cell is-on is-now today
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
  matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false))
}

// The menu link of the page being read.
for (const link of document.querySelectorAll('.links a:not(.nav-go)')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', 'page')
  }
}

// "7:30 am", "7.30", "19:30" or "7 pm" as minutes after midnight.
const minutes = (text) => {
  const found = text?.match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?/i)
  if (!found) return null
  let hour = Number(found[1])
  if (found[3]) hour = (hour % 12) + (found[3].toLowerCase() === 'p' ? 12 : 0)
  return hour * 60 + Number(found[2] ?? 0)
}
const TIMES = /(\d{1,2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?)\D+?(\d{1,2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?)/i

// The day and time at the shop, not at the visitor.
const shopTable = document.querySelector('[data-hours]')
const parts = Object.fromEntries(
  new Intl.DateTimeFormat('en-US', {
    ...(shopTable?.dataset.tz ? { timeZone: shopTable.dataset.tz } : {}),
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(new Date())
    .map((part) => [part.type, part.value]),
)
const today = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
const clockNow = Number(parts.hour) * 60 + Number(parts.minute)

// Opening hours are read from the table, so editing the table is enough. A row
// is "7:00 am to 6:00 pm"; anything else, such as "Closed", is a closed day.
for (const table of document.querySelectorAll('[data-hours]')) {
  const row = table.querySelector(`[data-day="${today}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.closest('section').querySelector('[data-status]')
  if (!status) continue
  const hours = row.querySelector('td').textContent.match(TIMES)
  if (!hours) status.textContent = 'Closed today'
  else if (clockNow < minutes(hours[1])) status.textContent = `Opens today at ${hours[1].trim()}`
  else if (clockNow < minutes(hours[2])) status.textContent = `Open now, until ${hours[2].trim()}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// The week: "Every day", "Mon to Sat", "Tue, Thu" become seven squares. Words
// it cannot read stay as they are, without squares.
const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const daysIn = (text) => {
  const words = text.toLowerCase()
  if (/every ?day|daily|all week/.test(words)) return new Set([0, 1, 2, 3, 4, 5, 6])
  const days = new Set()
  if (/weekdays?/.test(words)) [1, 2, 3, 4, 5].forEach((day) => days.add(day))
  if (/weekends?/.test(words)) [0, 6].forEach((day) => days.add(day))
  for (const [, from, to] of words.matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:to|until|through|-|–)\s*(sun|mon|tue|wed|thu|fri|sat)/g)) {
    for (let day = WEEK.indexOf(from); ; day = (day + 1) % 7) {
      days.add(day)
      if (day === WEEK.indexOf(to)) break
    }
  }
  for (const [, day] of words.matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)/g)) days.add(WEEK.indexOf(day))
  return days
}
const SHOWN = [1, 2, 3, 4, 5, 6, 0]
for (const row of document.querySelectorAll('.week-row')) {
  const days = daysIn(row.querySelector('[data-days]')?.textContent ?? '')
  if (!days.size) continue
  for (const day of SHOWN) {
    const cell = document.createElement('span')
    cell.className = 'week-cell'
    cell.setAttribute('aria-hidden', 'true')
    cell.classList.toggle('is-on', days.has(day))
    cell.classList.toggle('is-now', day === today)
    row.append(cell)
  }
}
document.querySelectorAll('.week-d').forEach((name, i) => name.classList.toggle('is-now', SHOWN[i] === today))
for (const key of document.querySelectorAll('.week-key')) key.hidden = !document.querySelector('.week-cell')

// The oven clock: it shows the time of the tray being read. Between two trays
// it runs on, so the day passes as you scroll.
const dayList = document.querySelector('.day-list')
const readingLine = () => innerHeight * 0.68
if (dayList) {
  const stops = []
  for (const label of dayList.querySelectorAll('.tray-time')) {
    const time = minutes(label.textContent)
    if (time === null) continue
    const row = label.closest('.tray-row, .day-stop')
    stops.push({ row, time: Math.max(time, stops.at(-1)?.time ?? 0) })
  }
  const twelve = /[ap]\.?m/i.test(dayList.textContent)
  const face = document.querySelector('[data-clock]')
  const hourHand = document.querySelector('[data-hour]')
  const minuteHand = document.querySelector('[data-minute]')
  let shown = -1
  const tell = () => {
    if (!stops.length) return
    const line = readingLine()
    const at = stops.map(({ row }) => {
      const box = row.getBoundingClientRect()
      return box.top + box.height / 2
    })
    let time = stops[0].time
    const next = at.findIndex((y) => y > line)
    if (next === -1) time = stops.at(-1).time
    else if (next > 0) time = stops[next - 1].time + (stops[next].time - stops[next - 1].time) * ((line - at[next - 1]) / (at[next] - at[next - 1]))
    time = Math.round(time)
    if (time === shown) return
    shown = time
    hourHand?.setAttribute('transform', `rotate(${time / 2})`)
    minuteHand?.setAttribute('transform', `rotate(${time * 6})`)
    const step = Math.floor(time / 5) * 5
    const hour = Math.floor(step / 60) % 24
    const rest = String(step % 60).padStart(2, '0')
    if (face) face.textContent = twelve ? `${hour % 12 || 12}:${rest} ${hour < 12 ? 'am' : 'pm'}` : `${hour}:${rest}`
  }
  let asked = false
  const ask = () => {
    if (asked) return
    asked = true
    requestAnimationFrame(() => {
      asked = false
      tell()
    })
  }
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  tell()
}

// Inquiry forms. The site saves them in the "Inquiries" table by itself; the
// second button opens WhatsApp instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-subject]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) {
    const first = new Date()
    first.setDate(first.getDate() + Number(date.dataset.ahead ?? 0))
    date.min = first.toLocaleDateString('en-CA')
  }
  form.querySelector('[data-by-chat]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.subject]
    for (const field of form.querySelectorAll('.field input, .field select, .field textarea')) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  // Instatic keeps "data-instatic-" names for itself and drops them from
  // imported text, so the two messages get theirs here.
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  form.querySelector('.form-bad')?.setAttribute('data-instatic-form-message', 'error')
}

// Business details for search engines, read from the page so they always say
// what visitors see. Missing parts are left out.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org',
  '@type': 'Bakery',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-address]'),
  telephone: say('[data-phone]'),
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) shop.image = new URL(picture.content, location.href).href
const clock24 = (text) => {
  const time = minutes(text)
  return `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`
}
const open = [...document.querySelectorAll('[data-hours] [data-day]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(TIMES)
  return hours ? [`${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][row.dataset.day]} ${clock24(hours[1])}-${clock24(hours[2])}`] : []
})
if (open.length) shop.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

// Motion while scrolling. Whole elements only: a heading split into words
// could no longer be translated or edited. Nothing is hidden in the CSS, and
// what is already on screen is left alone, so nothing flashes or gets lost.
gsap.registerPlugin(ScrollTrigger)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const landed = (el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((move) => move.finished))

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings are rolled on from the left, like ink from a cylinder.
  for (const title of below('section h2').filter((el) => !el.closest('.tag'))) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -10% -2%)', x: -18 }, {
      clipPath: 'inset(-10% -2% -10% -2%)', x: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 88%', once: true },
    })
  }

  // Rows follow one after another.
  const rows = below('.keep-list > div, .keep-no, .facts > div, .faq-list details, .hours tr, .fit-table tbody tr, .bread, .prose p, .size, .step').filter((el) => !el.closest('.page-top'))
  gsap.set(rows, { opacity: 0, y: 30 })
  ScrollTrigger.batch(rows, {
    start: 'top 92%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.07, clearProps: 'opacity,transform' }),
  })

  // A tray slides out of the oven when the clock reaches its time, and back
  // in when the day is turned back.
  for (const row of all('.tray-row')) {
    const tray = row.querySelector('.tray')
    if (row.getBoundingClientRect().top < innerHeight * 0.68) continue
    gsap.timeline({ scrollTrigger: { trigger: row, start: 'center 72%', toggleActions: 'play none none reverse' } })
      .fromTo(tray, { xPercent: -112 }, { xPercent: 0, duration: 0.8, ease: 'power3.out' })
      .fromTo(row.querySelector('.tray-pic'), { rotation: -5, transformOrigin: '50% 100%' }, { rotation: 0, duration: 0.7, ease: 'back.out(3)' }, 0.25)
  }

  // The week is stamped square by square.
  for (const row of below('.week-row')) {
    gsap.from(row.querySelectorAll('.week-cell'), {
      opacity: 0, scale: 1.25, duration: 0.32, ease: 'power2.in', stagger: 0.045, clearProps: 'opacity,transform',
      scrollTrigger: { trigger: row, start: 'top 90%', once: true },
    })
  }

  // The doily turns slowly under the cake.
  for (const plate of all('.doily')) {
    gsap.fromTo(plate, { rotation: -14 }, {
      rotation: 14, ease: 'none',
      scrollTrigger: { trigger: plate.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 0.5 },
    })
  }

  // Price tickets swing on their string.
  for (const tag of below('.tag')) {
    gsap.from(tag, {
      opacity: 0, y: -36, rotation: tag.matches('.tag-b') ? 9 : -9, duration: 1.1, ease: 'elastic.out(1, 0.55)', clearProps: 'opacity,transform',
      scrollTrigger: { trigger: tag, start: 'top 88%', once: true },
    })
  }

  // Cut-out bakes are set down.
  for (const pic of below('.sweet-pic img, .savoury-pic img, .cake-pic img')) {
    gsap.from(pic, {
      opacity: 0, y: -40, rotation: -5, duration: 0.7, ease: 'back.out(1.6)', clearProps: 'opacity,transform',
      scrollTrigger: { trigger: pic.parentElement, start: 'top 78%', once: true },
    })
  }

  // The printed loaves drift; the two inks come together.
  for (const pic of all('.keep-pic img, .made-pic img')) {
    gsap.fromTo(pic, { xPercent: -8 }, { xPercent: 2, ease: 'none', scrollTrigger: { trigger: pic.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
  }
  for (const inks of all('.inks-pic')) {
    const run = { ease: 'none', scrollTrigger: { trigger: inks, start: 'top 95%', end: 'center 50%', scrub: 0.4 } }
    gsap.from(inks.querySelector('.ink-mint'), { ...run, xPercent: -35 })
    gsap.from(inks.querySelector('.ink-red'), { ...run, scrollTrigger: { ...run.scrollTrigger }, xPercent: 35 })
  }

  // As the opening scrolls away the loaves sink back into the bag.
  const loaves = document.querySelector('.loaves')
  if (loaves) {
    landed(loaves).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(loaves, { y: 0 }, { y: () => innerHeight * 0.16, ease: 'none', scrollTrigger: { trigger: '.hero', start: `top ${head?.offsetHeight ?? 0}px`, end: 'bottom top', scrub: 0.3, invalidateOnRefresh: true } })
    }))
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
