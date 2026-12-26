// Tarrow & Lisle. Everything on the page can be read and used without this
// file, except the bars under "How long it takes" and today's opening hours.
//
// Class names this file needs, so the import keeps their styles:
// top burger links logo clause clause-hold clause-in sheet sheet-text notes note
// span spans fee fees fee-line entry entries ruled today hours now form-ok
// form-bad bundle bundle-pic meet-pic papers-pic knot-pic hour hour-step
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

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

// The menu link of the page being read. The button to the form is not a page.
for (const link of document.querySelectorAll('.links a:not([href*="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', 'page')
  }
}

// How long it takes: the bars are read from the words in the list ("8 to 12
// weeks"), so changing the words is enough. The whole line is one year.
const YEAR = { day: 365, week: 52, month: 12, year: 1 }
for (const row of document.querySelectorAll('.span')) {
  const words = row.querySelector('.span-text')?.textContent ?? ''
  const found = words.match(/(\d+(?:[.,]\d+)?)(?:\s*(?:to|-|–)\s*(\d+(?:[.,]\d+)?))?\s*(working\s+)?(day|week|month|year)/i)
  if (!found) continue
  const part = (text) => Math.min(1, (Number(text.replace(',', '.')) * (found[3] ? 1.4 : 1)) / YEAR[found[4].toLowerCase()])
  row.style.setProperty('--least', String(Math.max(0.008, part(found[1]))))
  row.style.setProperty('--most', String(Math.max(0.008, part(found[2] ?? found[1]))))
}

// Opening hours: read from the table, so editing the table is enough.
// A row is "09:00 to 17:30"; anything else, such as "Closed", is a closed day.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
for (const table of document.querySelectorAll('[data-hours]')) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: table.dataset.tz || undefined,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  )
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  const row = table.querySelector(`[data-day="${day}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.parentElement.querySelector('[data-status]')
  if (!status) continue
  const hours = row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  if (!hours) status.textContent = 'Closed today'
  else if (now < minutes(hours[1])) status.textContent = `Opens today at ${hours[1]}`
  else if (now < minutes(hours[2])) status.textContent = `Open now, until ${hours[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// Inquiry forms. The site saves them by itself; the second button opens
// WhatsApp instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-heading]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-by-whatsapp]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.heading]
    for (const field of form.querySelectorAll('.field input, .field select, .field textarea')) {
      const answer = field.value && (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  problem?.setAttribute('data-instatic-form-message', 'error')
  // Instatic has its own words for a failed send; keep ours.
  const words = problem?.textContent
  if (!problem) continue
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page so they always say
// what visitors see. Missing parts are left out.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const office = {
  '@context': 'https://schema.org',
  '@type': 'LegalService',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-address]'),
  telephone: say('[data-phone]'),
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) office.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-hours] [data-day]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  return hours ? [`${week[row.dataset.day]} ${hours[1].replace('.', ':')}-${hours[2].replace('.', ':')}`] : []
})
if (open.length) office.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(office)
document.head.append(details)

gsap.registerPlugin(ScrollTrigger)

// One clause explained. Each link in the clause names its note (#note-1), and
// a line runs from the end of the phrase, along the margin, to that note.
const clause = document.querySelector('.clause')
const stage = clause?.querySelector('.clause-in')
const pairs = [...(clause?.querySelectorAll('.sheet-text a[href*="#"]') ?? [])]
  .map((phrase) => ({ phrase, note: document.getElementById(phrase.href.split('#')[1]) }))
  .filter(({ note }) => note)
const wide = matchMedia('(min-width: 861px)')
if (stage && pairs.length) {
  const SVG = 'http://www.w3.org/2000/svg'
  const drawing = document.createElementNS(SVG, 'svg')
  drawing.setAttribute('aria-hidden', 'true')
  drawing.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;color:var(--accent)'
  for (const pair of pairs) {
    pair.line = document.createElementNS(SVG, 'path')
    for (const [name, value] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, pathLength: 1, 'stroke-dasharray': 1 })) pair.line.setAttribute(name, value)
    drawing.append(pair.line)
  }
  stage.append(drawing)
  const trace = () => {
    const live = clause.hasAttribute('data-live')
    drawing.style.display = wide.matches || live ? '' : 'none'
    const box = stage.getBoundingClientRect()
    const sheet = stage.querySelector('.sheet').getBoundingClientRect()
    pairs.forEach(({ phrase, note, line }, i) => {
      const rects = phrase.getClientRects()
      const last = rects[rects.length - 1]
      const to = note.getBoundingClientRect()
      const x = last.right - box.left
      const y = last.bottom - box.top - 1
      if (wide.matches) {
        // Lanes in the gap, so that lines never lie on top of each other.
        const gap = to.left - sheet.right
        const lane = sheet.right - box.left + gap * (0.24 + 0.13 * (to.top - box.top + 12 < y ? i : pairs.length - 1 - i))
        line.setAttribute('d', `M${x} ${y}H${lane}V${to.top - box.top + 12}H${to.left - box.left - 12}`)
      } else {
        const edge = sheet.right - box.left - 9
        line.setAttribute('d', `M${x} ${y}H${edge}V${to.top - box.top + 1}H${to.left - box.left}`)
      }
    })
  }
  new ResizeObserver(trace).observe(stage)
  document.fonts.ready.then(trace)

  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 861px)' }, (context) => {
    if (!context.conditions.motion) return
    // The scene stands still only when all of it fits on the screen.
    clause.setAttribute('data-live', '')
    const room = Math.min(innerHeight, 1100) - (context.conditions.wide ? 0 : 68)
    if (stage.offsetHeight + 24 > room) {
      clause.removeAttribute('data-live')
      trace()
      return
    }
    trace()
    const story = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: clause, start: 'top 15%', end: 'bottom bottom', scrub: 0.4, onRefresh: trace },
    })
    pairs.forEach(({ phrase, note, line }, i) => {
      const at = i * 1.25
      const small = !context.conditions.wide
      story.fromTo(phrase, { '--drawn': 0 }, { '--drawn': 1, duration: 0.35 }, at)
      story.fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: small ? 0.25 : 0.4 }, at + 0.25)
      story.fromTo(line, { opacity: 0 }, { opacity: 1, duration: 0.01 }, at + 0.25)
      story.fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.2 }, at + (small ? 0.3 : 0.55))
      if (small && i < pairs.length - 1) story.to([note, line], { opacity: 0, duration: 0.1 }, at + 1.42)
    })
    story.to({}, { duration: 0.5 })
    return () => {
      clause.removeAttribute('data-live')
      trace()
    }
  })
}

// Motion while scrolling. Whole elements only: a heading split into words
// could no longer be translated or edited. Nothing is hidden in the CSS, and
// what is already on screen is left alone, so nothing flashes or gets lost.
// GSAP copies the position an element has when it takes over, so it waits
// until the bundle, laid down by the stylesheet, lies still.
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // A rule is drawn first; the heading rises from it.
  for (const title of below('h2.ruled')) {
    gsap.timeline({ scrollTrigger: { trigger: title, start: 'top 88%', once: true } })
      .fromTo(title, { '--rule': 0 }, { '--rule': 1, duration: 0.9, ease: 'expo.out', clearProps: '--rule' })
      .fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% -2% -20% 0%)', duration: 0.9, ease: 'power3.out', clearProps: 'clipPath' }, 0.1)
  }
  for (const title of below('section h2:not(.ruled)')) {
    if (title.closest('.clause')) continue
    gsap.fromTo(title, { clipPath: 'inset(0% 100% 0% 0%)' }, {
      clipPath: 'inset(-10% -2% -20% 0%)', duration: 1, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    })
  }

  // Fees: the dots run to the price, line after line.
  const fees = below('.fee')
  gsap.set(fees, { opacity: 0, '--dots': 0 })
  ScrollTrigger.batch(fees, {
    start: 'top 92%',
    once: true,
    onEnter: (group) => {
      gsap.to(group, { opacity: 1, duration: 0.45, ease: 'power2.out', stagger: 0.09, clearProps: 'opacity' })
      gsap.to(group, { '--dots': 1, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: '--dots' })
    },
  })

  // Other rows follow one after another.
  const rows = below('.entry, .fact, .not, .hour-step, .bring-item, .faq-item, .plain li, .blank, .story-text p, .ways-table tbody tr, .field, .form-end')
  gsap.set(rows, { opacity: 0, y: 22 })
  ScrollTrigger.batch(rows, {
    start: 'top 94%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.07, clearProps: 'opacity,transform' }),
  })

  // The bars are pulled out like tape from a roll.
  const spans = below('.span')
  gsap.set(spans, { '--pull': 0 })
  ScrollTrigger.batch(spans, {
    start: 'top 88%',
    once: true,
    onEnter: (group) => gsap.to(group, { '--pull': 1, duration: 1.3, ease: 'power3.out', stagger: 0.1, clearProps: '--pull' }),
  })

  // Panels turn in from the left edge, like a page.
  for (const panel of below('.meet-pic img')) {
    gsap.fromTo(panel, { rotationY: -38, transformOrigin: '0% 50%', opacity: 0.3 }, {
      rotationY: 0, opacity: 1, duration: 1.2, ease: 'power3.out', clearProps: 'transform,opacity,transformOrigin',
      scrollTrigger: { trigger: panel.parentElement, start: 'top 72%', once: true },
    })
  }
  // The stack drifts a little against its text; the bundle slides off the desk.
  for (const stack of all('.papers-pic img, .knot-pic img')) {
    const near = stack.closest('.knot-pic')
    gsap.fromTo(stack, { yPercent: near ? -4 : 7, scale: near ? 1.12 : 1 }, { yPercent: near ? 4 : -5, scale: near ? 1.12 : 1, ease: 'none', scrollTrigger: { trigger: stack.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
  }
  for (const pic of all('.bundle-pic')) {
    landed(pic.parentElement).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(pic, { y: 0, rotation: 0 }, {
        y: 70, rotation: -2.5, ease: 'none',
        scrollTrigger: { trigger: pic.closest('section'), start: () => `top ${innerWidth > 860 ? 80 : 68}px`, end: 'bottom top', scrub: 0.5 },
      })
    }))
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
