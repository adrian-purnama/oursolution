// Setangkai Malam. Everything on the page works without this file, except
// today's opening hours and the mark on the current month.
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
  matchMedia('(min-width: 1101px)').addEventListener('change', () => setMenu(false))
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
  '@type': 'Florist',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-alamat]'),
  telephone: say('[data-telepon]'),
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

// The season table: mark the current month.
const month = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', month: 'numeric' }).format(new Date())) - 1
const now = document.querySelector(`[data-bulan="${month}"]`)
if (now) {
  now.classList.add('is-now')
  now.setAttribute('aria-current', 'date')
}

// Motion while scrolling. Whole elements only: a heading split into words
// could no longer be translated or edited. Nothing is hidden in the CSS, and
// what is already on screen is left alone, so nothing flashes or gets lost.
gsap.registerPlugin(ScrollTrigger)

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings unfold from their foot upwards, as a stem opens.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { clipPath: 'inset(100% 0% 0% 0%)', y: 24 }, {
      clipPath: 'inset(-20% -5% -20% -5%)', y: 0, duration: 1, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 88%', once: true },
    })
  }

  // Rows and paragraphs follow one after another.
  const rows = below('.tag, .day li, .row, .cost tr, .faq-list details, .pack, .swaps div, .cares li, .ways div, .hints div, .field, .key li, .list-note, .care-note, .wed-note, .extra-swap, section:not(.hero, .page) .lead')
  gsap.set(rows, { opacity: 0, y: 32 })
  ScrollTrigger.batch(rows, {
    start: 'top 93%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, clearProps: 'opacity,transform' }),
  })

  // Photos open from the ground up and drift inside their frame.
  for (const frame of below('.farm-pic, .care-pic')) {
    gsap.fromTo(frame, { clipPath: 'inset(48% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: frame, start: 'top 78%', once: true },
    })
  }
  for (const photo of all('.farm-pic img, .care-pic img')) {
    gsap.fromTo(photo, { yPercent: -6, scale: 1.14 }, {
      yPercent: 6, scale: 1.14, ease: 'none',
      scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  // The tall stem sinks as the opening scrolls away, so its closed top comes
  // into view. The small bouquet rises a little against the list beside it.
  // On a phone the words are below the flowers, so there it rises instead.
  for (const stem of all('.stem')) {
    gsap.fromTo(stem, { y: 0 }, { y: () => (innerWidth > 860 ? innerHeight * 0.55 : -70), ease: 'none', scrollTrigger: { trigger: stem.closest('section'), start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } })
  }
  for (const pic of all('.price-pic img')) {
    gsap.fromTo(pic, { yPercent: 9 }, { yPercent: -3, ease: 'none', scrollTrigger: { trigger: pic.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
  }

  // The bouquet: each step adds its flower, from the tie upwards.
  // On a phone it stands above the words, so it starts sooner.
  const wide = () => innerWidth > 860
  const plies = all('.ply')
  const steps = all('.step')
  plies.forEach((ply, i) => {
    const step = steps[i]
    if (!step) return
    const tilt = i === plies.length - 1 ? 0 : i % 2 ? 7 : -7
    gsap.fromTo(ply, { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 12, rotation: tilt }, {
      clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, rotation: 0, ease: 'none',
      scrollTrigger: { trigger: step, start: () => (wide() && i ? 'top 82%' : 'top 100%'), end: () => (wide() ? (i ? 'top 30%' : 'top 50%') : 'top 62%'), scrub: 0.5, invalidateOnRefresh: true },
    })
  })

  // Strings of melati are let down from above, then swing a little.
  for (const string of below('.string')) {
    const side = string.classList.contains('string-l') ? 1 : -1
    gsap.fromTo(string, { yPercent: -70 }, { yPercent: 0, duration: 1.6, ease: 'power3.out', delay: side > 0 ? 0 : 0.15, scrollTrigger: { trigger: string.parentElement, start: 'top 70%', once: true } })
    gsap.fromTo(string, { rotation: 2.4 * side }, { rotation: -2.4 * side, ease: 'none', scrollTrigger: { trigger: string.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1.2 } })
  }

  // The road to the wedding day grows as it is read.
  for (const road of below('.road')) {
    gsap.fromTo(road, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: road, start: 'top 75%', end: 'bottom 65%', scrub: 0.4 } })
  }

  // The season table: the bars of each flower grow, month by month.
  for (const line of all('.cal tbody tr')) {
    gsap.fromTo(line.querySelectorAll('td'), { '--p': 0 }, { '--p': 1, duration: 0.8, ease: 'power3.out', stagger: 0.045, scrollTrigger: { trigger: line, start: 'top 90%', once: true } })
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
