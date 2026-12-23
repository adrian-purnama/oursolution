// Pangkas Baut. Everything on the page works without this file, except the
// guard scene, which then stands still at number 4, and today's hours.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

gsap.registerPlugin(ScrollTrigger)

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
  '@type': 'HairSalon',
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

// Waiting times: the bar follows the minutes written above it.
for (const bar of document.querySelectorAll('.tunggu')) {
  const wait = parseInt(bar.querySelector('.tunggu-menit').textContent, 10)
  if (Number.isNaN(wait)) continue
  bar.style.setProperty('--m', Math.min(wait, 60))
  bar.classList.toggle('ramai', wait >= 30)
}

// The guard scene. The list says the numbers and lengths; the hair is drawn
// to that length on a millimetre scale, and the clipper passes over it.
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const REST = 22 // where the blade stops, in mm from the left
const UNCUT = 34 // hair not cut yet, in mm
for (const stage of document.querySelectorAll('.panggung')) {
  const list = stage.parentElement.querySelectorAll('[data-mm]')
  const machine = stage.querySelector('.mesin')
  const limit = stage.querySelector('.batas')
  const table = stage.querySelector('.meja-ukur')
  const guards = stage.querySelectorAll('[data-sisir]')
  const still = stage.querySelector('.rambut')
  if (!list.length || !machine || !still) continue

  const canvas = document.createElement('canvas')
  canvas.className = 'rambut-gambar'
  still.replaceWith(canvas)
  const pen = canvas.getContext('2d')
  let seed = 8
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let mm = 1
  let wide = 0
  let hairs = []

  const draw = () => {
    const tall = canvas.height
    pen.clearRect(0, 0, canvas.width, tall)
    for (const hair of hairs) {
      const length = hair.length * hair.even * mm
      const x = hair.x * mm
      pen.globalAlpha = hair.light
      pen.lineWidth = hair.thick * mm
      pen.beginPath()
      pen.moveTo(x, tall)
      pen.quadraticCurveTo(x, tall - length * 0.55, x + hair.lean * length, tall - length)
      pen.stroke()
    }
  }
  const size = () => {
    const box = table.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio || 1, 2)
    const unit = box.height / 36
    if (!unit) return
    canvas.width = Math.round(box.width * scale)
    canvas.height = Math.round(box.height * scale)
    mm = unit * scale
    pen.strokeStyle = getComputedStyle(stage).color
    if (Math.abs(wide - box.width / unit) > 1) {
      wide = box.width / unit
      seed = 8
      const now = hairs.find((hair) => hair.x > REST)?.length ?? 13
      hairs = Array.from({ length: Math.round(wide * 13) }, () => {
        const x = random() * wide
        return { x, length: x < REST ? UNCUT : now, even: 0.975 + random() * 0.04, lean: random() * 0.13 - 0.045, light: 0.45 + random() * 0.55, thick: 0.1 + random() * 0.09 }
      })
    }
    draw()
  }
  new ResizeObserver(size).observe(table)
  size()

  const at = { x: REST, h: 13 }
  const place = () => {
    machine.style.setProperty('--x', at.x)
    machine.style.setProperty('--h', at.h)
    limit?.style.setProperty('--h', at.h)
  }
  let shown = null
  let run = null
  let target = 13
  const cut = (from, h) => {
    for (const hair of hairs) if (hair.x >= REST && hair.x >= from) hair.length = h
    draw()
  }
  const show = (step, quick) => {
    if (step === shown) return
    shown = step
    for (const other of list) other.classList.toggle('aktif', other === step)
    const h = parseFloat(step.dataset.mm)
    const next = [...guards].find((guard) => guard.dataset.sisir === step.dataset.no)
    if (run?.isActive()) {
      run.kill()
      cut(REST, target)
    }
    target = h
    const fit = () => {
      gsap.set(guards, { clearProps: 'transform,opacity' })
      for (const guard of guards) guard.classList.toggle('pasang', guard === next)
    }
    if (quick || calm.matches) {
      fit()
      Object.assign(at, { x: REST, h })
      place()
      cut(REST, h)
      return
    }
    // Off with the old guard, the new one clicks on, one pass, stop.
    const old = stage.querySelector('.pasang')
    run = gsap.timeline({ onUpdate: place })
    if (old && old !== next) run.to(old, { x: -46, y: 26, opacity: 0, duration: 0.11, ease: 'power2.in' })
    run.call(fit)
    if (next) run.fromTo(next, { x: -54, y: 30, opacity: 0.4 }, { x: 0, y: 0, opacity: 1, duration: 0.15, ease: 'power3.in', immediateRender: false })
    run.to(at, { h: h + 1.2, duration: 0.05, ease: 'none' })
      .to(at, { h, duration: 0.05, ease: 'none' })
      .to(at, { x: wide + 10, duration: 0.16, ease: 'power2.in' })
      .to(at, { x: REST, duration: 0.32, ease: 'power1.in', onUpdate: () => cut(at.x, h) })
      .call(cut, [REST, h])
      .to(at, { x: REST + 0.9, duration: 0.04, ease: 'none' })
      .to(at, { x: REST, duration: 0.05, ease: 'none' })
  }
  show(list[0], true)

  gsap.matchMedia().add({ phone: '(max-width: 860px)', desk: '(min-width: 861px)' }, (media) => {
    const line = media.conditions.phone ? '78%' : '58%'
    for (const step of list) {
      ScrollTrigger.create({ trigger: step, start: `top ${line}`, end: `bottom ${line}`, onToggle: (self) => self.isActive && show(step) })
    }
  })
}

// Motion while scrolling. Whole elements only: a heading split into words
// could no longer be translated or edited. Nothing is hidden in the CSS, and
// what is already on screen is left alone. Everything is short and stops dead,
// like a part that clicks into place.
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings are stamped on.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { opacity: 0, scale: 1.09, transformOrigin: '0% 60%' }, {
      opacity: 1, scale: 1, duration: 0.24, ease: 'power3.in', clearProps: 'opacity,transform,transformOrigin',
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    })
  }

  // Rows slide in along their rail, one after another.
  const slide = (selector, from, stagger, duration = 0.28) => {
    const rows = below(selector)
    if (!rows.length) return
    gsap.set(rows, { opacity: 0, ...from })
    ScrollTrigger.batch(rows, {
      start: 'top 96%',
      once: true,
      onEnter: (group) => gsap.to(group, { opacity: 1, x: 0, y: 0, duration, ease: 'power2.in', stagger, clearProps: 'opacity,transform' }),
    })
  }
  slide('.tarif, .fakta > div, .cek li, .lokasi .jam tr', { x: -44 }, 0.06)
  slide('.tanya-isi details, .contoh-list li, .zona > div', { x: 44 }, 0.07)
  slide('.cara-dua, .field', { y: 24 }, 0.06)
  slide('.lokasi .rak-foto', { y: -60 }, 0.07, 0.2) // guards put down on the shelf

  // Waiting times are cut to length: from full height down to their own.
  for (const chart of below('.tunggu-list')) {
    gsap.from(chart.children, {
      '--m': 48, duration: 0.3, ease: 'power2.in', stagger: 0.09,
      scrollTrigger: { trigger: chart, start: 'top 84%', once: true },
    })
  }

  // The photo opens like a rolling door, notch by notch.
  for (const door of below('.cara-foto')) {
    gsap.fromTo(door, { clipPath: 'inset(0% 0% 50% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'steps(9)', clearProps: 'clipPath',
      scrollTrigger: { trigger: door, start: 'top 70%', once: true },
    })
  }
  for (const photo of all('.cara-img')) {
    gsap.fromTo(photo, { yPercent: -5, scale: 1.12 }, {
      yPercent: 5, scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  // The clipper is pulled back along its own line as the opening leaves.
  for (const tool of all('.hero-alat, .page-alat')) {
    landed(tool).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(tool, { xPercent: 0, yPercent: 0 }, {
        xPercent: 14, yPercent: -6, ease: 'none',
        scrollTrigger: { trigger: tool.closest('section'), start: 'top top', end: 'bottom top', scrub: 0.2 },
      })
    }))
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
