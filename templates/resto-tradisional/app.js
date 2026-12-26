// Hampar Ambu. Everything on the page works without this file, except today's
// opening hours and the WhatsApp button that carries the answers of the form.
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

// The menu link of the page being read. Links to a part of a page are left out.
for (const link of document.querySelectorAll('.links a')) {
  const goal = new URL(link.href)
  if (!goal.hash && goal.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// Opening hours: read from the table, so editing the table is enough.
// A row is "11.00-21.00"; anything else, such as "Tutup", is a closed day.
const HOURS = /(\d+[.:]\d+)\D+(\d+[.:]\d+)/
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
for (const table of document.querySelectorAll('[data-jam]')) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: table.dataset.tz || 'Asia/Jakarta', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  )
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  const row = table.querySelector(`[data-hari="${day}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.parentElement.querySelector('[data-status]')
  if (!status) continue
  const hours = row.querySelector('td').textContent.match(HOURS)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  if (!hours) status.textContent = 'Hari ini tutup'
  else if (now < minutes(hours[1])) status.textContent = `Hari ini buka jam ${hours[1]}`
  else if (now < minutes(hours[2])) status.textContent = `Sekarang buka, sampai jam ${hours[2]}`
  else status.textContent = 'Hari ini sudah tutup'
  status.hidden = false
}

// The site saves the form by itself. The second button opens WhatsApp instead,
// with the same answers written out.
for (const form of document.querySelectorAll('form[data-judul]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-lewat-wa]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.judul]
    for (const field of form.querySelectorAll('.field input, .field textarea')) {
      const answer = field.value.trim()
      if (answer) lines.push(`${field.labels[0].textContent}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  // Instatic drops its own "data-instatic-" names from imported text.
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  if (!problem) continue
  problem.setAttribute('data-instatic-form-message', 'error')
  // Instatic explains a failed send in English; say it in the site's language.
  const words = problem.textContent
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const place = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-alamat]'),
  telephone: say('[data-telepon]'),
  menu: document.querySelector('.foot-links a')?.href,
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) place.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-jam] [data-hari]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(HOURS)
  return hours ? [`${week[row.dataset.hari]} ${hours[1].replace('.', ':')}-${hours[2].replace('.', ':')}`] : []
})
if (open.length) place.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(place)
document.head.append(details)

// Motion while scrolling. Things are put down from above, never faded up from
// below. Nothing is hidden in the CSS, and what is already on screen stays.
gsap.registerPlugin(ScrollTrigger)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))
const imageOf = (plate) => plate.querySelector('img')

gsap.matchMedia().add({ moving: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1001px)' }, (motion) => {
  const { moving, wide } = motion.conditions
  if (!moving) return
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight)

  // The leaf table, laid dish by dish in the order they reach the table.
  const scene = document.querySelector('.gelar')
  const dishes = all('.saji')
  const put = (line, dish, at, lean) => {
    const plate = dish.querySelector('.cobek')
    line.fromTo(plate, { '--turun': 0 }, { '--turun': 1, duration: 1, ease: 'power2.in' }, at)
      .fromTo(imageOf(plate), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, at)
      .fromTo(imageOf(plate), { scale: 1.5, yPercent: -16, rotation: lean }, { scale: 1, yPercent: 0, rotation: 0, duration: 1, ease: 'power2.in' }, at)
      .fromTo(dish.querySelector('.saji-say'), { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, at + 0.8)
  }
  if (scene && scene.getBoundingClientRect().top > innerHeight * 0.4) {
    if (wide) {
      gsap.fromTo('.daun-lebar', { clipPath: 'inset(0% 60% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: '.meja', start: 'top 100%', end: 'top 40%', scrub: true },
      })
      const bar = head?.offsetHeight ?? 0
      const fits = scene.offsetHeight <= innerHeight - bar + 24
      const line = gsap.timeline({
        scrollTrigger: fits
          ? { trigger: scene, start: `top ${bar}px`, end: '+=190%', pin: true, scrub: 0.4, invalidateOnRefresh: true }
          : { trigger: '.meja', start: 'top 70%', end: 'bottom 100%', scrub: 0.4 },
      })
      dishes.forEach((dish, i) => put(line, dish, 0.15 + i * 0.85, i % 2 ? 16 : -16))
      line.to({}, { duration: 0.9 })
    } else {
      gsap.fromTo('.daun-tinggi', { clipPath: 'inset(0% 0% 75% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: '.meja', start: 'top 90%', end: 'bottom 130%', scrub: true },
      })
      dishes.forEach((dish, i) => {
        const line = gsap.timeline({ scrollTrigger: { trigger: dish, start: 'top 88%', once: true }, defaults: { overwrite: 'auto' } })
        put(line, dish, 0, i % 2 ? 14 : -14)
        line.timeScale(1.9)
      })
    }
  }

  // Headings are painted from left to right, like a sign.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -20% -2%)' }, {
      clipPath: 'inset(-10% -5% -20% -2%)', duration: 0.9, ease: 'power2.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }

  // Rows are put down one after another.
  const rows = below('.tabel tbody tr, .cabai li, .fakta > div, .langkah li, .daftar li, .tanya-list details')
  gsap.set(rows, { opacity: 0, y: -30 })
  ScrollTrigger.batch(rows, {
    start: 'top 94%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.in', stagger: 0.07, clearProps: 'opacity,transform' }),
  })

  // Single plates land, with their shadow closing in under them.
  for (const plate of below('.jenis-cobek, .datang-cobek, .acara-b, .pesan-cobek')) {
    gsap.timeline({ scrollTrigger: { trigger: plate, start: 'top 88%', once: true } })
      .fromTo(plate, { '--turun': 0 }, { '--turun': 1, duration: 0.55, ease: 'power2.in', clearProps: '--turun' }, 0)
      .fromTo(imageOf(plate), { opacity: 0 }, { opacity: 1, duration: 0.2, clearProps: 'opacity' }, 0)
      .fromTo(imageOf(plate), { scale: 1.35, yPercent: -18, rotation: -12 }, { scale: 1, yPercent: 0, rotation: 0, duration: 0.55, ease: 'power2.in', clearProps: 'transform' }, 0)
  }

  // The mortar turns while the sambal is ground; the big plate turns slower.
  for (const [selector, from, to] of [['.pedas-cobek img', -38, 26], ['.acara-a img', -14, 10]]) {
    for (const plate of all(selector)) {
      gsap.fromTo(plate, { rotation: from }, {
        rotation: to, ease: 'none',
        scrollTrigger: { trigger: plate.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 0.5 },
      })
    }
  }

  const under = head?.offsetHeight ?? 0
  // The first plate is turned towards the next guest as the opening leaves.
  for (const plate of all('.hero-cobek img, .kepala-cobek img')) {
    landed(plate).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(plate, { rotation: 0 }, {
        rotation: 24, ease: 'none',
        scrollTrigger: { trigger: plate.closest('section'), start: `top ${under}px`, end: 'bottom top', scrub: 0.5 },
      })
    }))
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  let tall = document.body.scrollHeight
  const watcher = new ResizeObserver(() => {
    if (document.body.scrollHeight === tall) return
    tall = document.body.scrollHeight
    measure.restart(true)
  })
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
