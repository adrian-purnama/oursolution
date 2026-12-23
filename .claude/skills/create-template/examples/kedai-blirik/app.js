// Kedai Blirik. Everything on the page works without this file, except the
// cup picker and today's opening hours.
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

// The cup: the drink spreads over what is already in it.
const OPEN = 'ellipse(33% 17% at 40.5% 31%)'
const SHUT = 'ellipse(0% 0% at 40.5% 31%)'
const calm = matchMedia('(prefers-reduced-motion: reduce)')
let top = 1
for (const button of document.querySelectorAll('[data-pilih]')) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return
    const drink = button.dataset.pilih
    for (const other of document.querySelectorAll('[data-pilih]')) {
      other.setAttribute('aria-pressed', String(other === button))
    }
    for (const note of document.querySelectorAll('[data-ket]')) {
      note.hidden = note.dataset.ket !== drink
    }
    const fill = document.querySelector(`[data-isi="${drink}"]`)
    if (!fill) return
    fill.style.zIndex = String(++top)
    fill.style.clipPath = OPEN
    if (!calm.matches) {
      fill.animate([{ clipPath: SHUT }, { clipPath: OPEN }], {
        duration: 700,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      })
    }
  })
}

// The menu link of the page being read.
for (const link of document.querySelectorAll('.links a:not([href^="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', 'page')
  }
}

// Opening hours: read from the table, so editing the table is enough.
// A row is "07.00-22.00"; anything else, such as "Tutup", is a closed day.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
for (const table of document.querySelectorAll('[data-jam]')) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: table.dataset.tz || 'Asia/Jakarta',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  )
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  const row = table.querySelector(`[data-hari="${day}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.parentElement.querySelector('[data-status]')
  if (!status) continue
  const hours = row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  if (!hours) status.textContent = 'Hari ini tutup'
  else if (now < minutes(hours[1])) status.textContent = `Buka hari ini jam ${hours[1]}`
  else if (now < minutes(hours[2])) status.textContent = `Buka sekarang, sampai jam ${hours[2]}`
  else status.textContent = 'Sudah tutup untuk hari ini'
  status.hidden = false
}

// Inquiry forms. The site saves them in the "Pesan masuk" table by itself; the
// second button opens WhatsApp instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-judul]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-lewat-wa]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.judul]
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
  const problem = form.querySelector('.form-bad')
  problem?.setAttribute('data-instatic-form-message', 'error')
  // Instatic explains a failed send in English; say it in the site's language.
  const words = problem?.textContent
  if (!problem) continue
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page so they always say
// what visitors see. Missing parts are left out.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org',
  '@type': 'CafeOrCoffeeShop',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-alamat]'),
  telephone: say('[data-telepon]'),
  hasMenu: `${location.origin}/menu`,
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) shop.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-jam] [data-hari]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  return hours ? [`${week[row.dataset.hari]} ${hours[1].replace('.', ':')}-${hours[2].replace('.', ':')}`] : []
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

// The cup is put down by the stylesheet. GSAP copies the position an element
// has when it takes over, so it waits until the cup stands still.
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings come up from behind an edge.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)', y: 48 }, {
      clipPath: 'inset(-20% -5% -20% -5%)', y: 0, duration: 0.9, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 88%', once: true },
    })
  }

  // Rows and blocks follow one after another.
  const rows = below('.dish, .facts > div, .faq-list details, .hours tr, .big, .note, .prose p, .plate, section:not(.hero, .page-top) .lead')
    .filter((el) => !el.parentElement.closest('.plate'))
  gsap.set(rows, { opacity: 0, y: 36 })
  ScrollTrigger.batch(rows, {
    start: 'top 92%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, clearProps: 'opacity,transform' }),
  })

  // Photos open like a curtain and drift a little inside their frame.
  for (const frame of below('.fav-pic, .bean-pic')) {
    gsap.fromTo(frame, { clipPath: 'inset(45% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: frame, start: 'top 90%', once: true },
    })
  }
  for (const photo of all('.fav-pic img, .bean-pic img, .farm img')) {
    gsap.fromTo(photo, { yPercent: -7, scale: 1.16 }, {
      yPercent: 7, scale: 1.16, ease: 'none',
      scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  // The cup tips forward as the opening scrolls away.
  for (const cup of all('.cup, .page-cup')) {
    landed(cup).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(cup, { yPercent: 0, rotation: 0 }, {
        yPercent: 12, rotation: 9, ease: 'none',
        scrollTrigger: { trigger: cup.closest('section'), start: 'top top', end: 'bottom top', scrub: 0.5 },
      })
    }))
  }

  // Five minutes: the line runs as long as each step takes.
  for (const time of below('.time')) {
    const line = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: time, start: 'top 82%', end: 'bottom 55%', scrub: 0.5 } })
    for (const step of time.children) {
      const length = step.classList.contains('long') ? 2.6 : 1
      line.fromTo(step, { '--p': 0 }, { '--p': 1, duration: length })
      line.from(step.children, { opacity: 0.25, duration: 0.5 }, '<')
    }
  }

  // The yellow band widens to the edges.
  for (const band of below('.place')) {
    gsap.fromTo(band, { clipPath: 'inset(0% 6% 0% 6% round 48px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: band, start: 'top bottom', end: 'top 35%', scrub: true },
    })
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})

// With a mouse, the cup leans towards it.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', (motion) => {
  const cup = document.querySelector('.cup')
  if (!cup) return
  let turnX, turnY
  landed(cup).then(() => calm.matches || motion.add(() => {
    gsap.set(cup, { transformPerspective: 1000 })
    turnX = gsap.quickTo(cup, 'rotationX', { duration: 0.8, ease: 'power3.out' })
    turnY = gsap.quickTo(cup, 'rotationY', { duration: 0.8, ease: 'power3.out' })
  }))
  const lean = (event) => {
    if (!turnX) return
    turnY((event.clientX / innerWidth - 0.5) * 16)
    turnX((0.5 - event.clientY / innerHeight) * 12)
  }
  const hero = cup.closest('section')
  hero.addEventListener('pointermove', lean)
  return () => hero.removeEventListener('pointermove', lean)
})
