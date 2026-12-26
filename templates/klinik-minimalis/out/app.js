// Klinik Gigi Lengkung. The page reads and works without this file; it adds the
// phone menu, the moving chart, the age slider and today's opening hours.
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
  matchMedia('(min-width: 961px)').addEventListener('change', () => setMenu(false))
}

// The menu link of the page being read. Links with a # are a place on a page.
for (const link of document.querySelectorAll('.links a:not([href*="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', 'page')
  }
}

gsap.registerPlugin(ScrollTrigger)

// The chart. Each step names its teeth in data-gigi ("36", "18 28 38 48" or
// "semua"); the view moves to them by itself. data-lihat looks elsewhere,
// data-tambah shows a drawn layer: a filling, root canals, a wire.
const peta = document.querySelector('[data-peta]')
const stage = peta?.querySelector('[data-panggung]')
const odon = stage?.querySelector('svg')
if (odon) {
  const small = matchMedia('(max-width: 960px)')
  const steps = [...peta.querySelectorAll('[data-gigi]')].filter((el) => !odon.contains(el))
  const teeth = new Map([...odon.querySelectorAll('[data-g]')].map((g) => {
    const [x, y] = g.getAttribute('transform').match(/-?[\d.]+/g).map(Number)
    return [g.dataset.g, { g, x, y }]
  }))
  const pick = (text) => (text === 'semua' ? [...teeth.keys()] : (text ?? '').split(/\s+/).filter((id) => teeth.has(id)))
  const layers = [...odon.querySelectorAll('[data-lapis]')]
  let views = []
  let shown = -1

  // data-awal is the opening view: middle, top edge and width.
  // A view is the middle of the picture and how many chart units one pixel is.
  const measure = () => {
    const width = stage.clientWidth
    const height = stage.clientHeight
    const [x, top, w] = (small.matches ? stage.dataset.awalHp : stage.dataset.awal).split(' ').map(Number)
    const u = w / width
    views = [{ x, y: top + (height * u) / 2, u }]
    for (const step of steps) {
      const ids = pick(step.dataset.lihat || step.dataset.gigi)
      if (!ids.length) { views.push(views.at(-1)); continue }
      const xs = ids.map((id) => teeth.get(id).x)
      const ys = ids.map((id) => teeth.get(id).y)
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const room = ids.length > 1 ? 120 : 145
      views.push({ x: (left + right) / 2, y: (top + bottom) / 2, u: Math.max((right - left + room * 2) / width, (bottom - top + room * 2) / height) })
    }
  }
  const look = (at) => {
    const from = views[Math.floor(at)]
    const to = views[Math.min(Math.ceil(at), views.length - 1)]
    const part = at % 1
    const p = part * part * (3 - 2 * part)
    // Far apart, it steps back on the way, so there is always a tooth in view.
    const [width, height] = [stage.clientWidth, stage.clientHeight]
    const plain = from.u * (to.u / from.u) ** p
    const both = Math.max((Math.abs(to.x - from.x) + 170) / width, (Math.abs(to.y - from.y) + 170) / height)
    const u = plain * (1 + Math.max(0, both / plain - 1) * Math.sin(Math.PI * p))
    const [w, h] = [width * u, height * u]
    odon.setAttribute('viewBox', [from.x + (to.x - from.x) * p - w / 2, from.y + (to.y - from.y) * p - h / 2, w, h].map((n) => n.toFixed(2)).join(' '))
    odon.style.strokeWidth = u * 1.4
  }
  const light = (index) => {
    if (index === shown) return
    shown = index
    const step = steps[index - 1]
    const lit = new Set(pick(step?.dataset.gigi))
    let order = 0
    for (const [id, { g }] of teeth) {
      g.firstElementChild.style.transitionDelay = lit.size > 8 && !calm.matches ? `${(order++ % 8) * 50}ms` : ''
      g.toggleAttribute('data-nyala', lit.has(id))
    }
    for (const layer of layers) layer.toggleAttribute('data-nyala', layer.dataset.lapis === step?.dataset.tambah)
  }
  // How far the reader is: 0 at the opening, 2.5 halfway from step 2 to 3.
  const reach = () => {
    const screen = innerHeight
    const [start, end] = small.matches ? [0.88, 0.58] : [0.8, 0.25]
    return steps.reduce((sum, step) => {
      const top = step.getBoundingClientRect().top
      const from = Math.min(screen * start, top + scrollY)
      return sum + Math.min(1, Math.max(0, (from - top) / (screen * (start - end))))
    }, 0)
  }
  const now = { at: 0 }
  const draw = () => { look(now.at); light(Math.floor(now.at + 0.5)) }
  const glide = gsap.quickTo(now, 'at', { duration: 0.6, ease: 'power3.out', onUpdate: draw })
  const follow = (jump) => {
    if (jump || calm.matches) {
      now.at = calm.matches ? Math.round(reach()) : reach()
      draw()
    } else glide(reach())
  }
  measure()
  follow(true)
  addEventListener('scroll', () => follow(false), { passive: true })
  const again = () => { measure(); follow(true) }
  addEventListener('resize', again)
  new ResizeObserver(again).observe(peta)
}

// The layers of a tooth: the one being read is coloured.
const cut = document.querySelector('[data-dalam]')
if (cut) {
  const rows = [...cut.querySelectorAll('[data-ke]')]
  const show = (name) => {
    for (const layer of cut.querySelectorAll('[data-lapis-gigi]')) layer.toggleAttribute('data-nyala', layer.dataset.lapisGigi === name)
  }
  const read = () => {
    const line = innerHeight * (innerWidth > 960 ? 0.55 : 0.8)
    show((rows.filter((row) => row.getBoundingClientRect().top < line).at(-1) ?? rows[0]).dataset.ke)
  }
  read()
  addEventListener('scroll', read, { passive: true })
}

// Milk teeth: the usual month each one comes through, lower and upper jaw.
const child = document.querySelector('[data-anak]')
const age = child?.querySelector('.umur')
if (age) {
  age.type = 'range' // Instatic has no slider input, so it arrives as a text box
  const months = { 51: 10, 52: 11, 53: 19, 54: 16, 55: 29, 81: 8, 82: 13, 83: 20, 84: 16, 85: 27 }
  const set = () => {
    let count = 0
    for (const tooth of child.querySelectorAll('[data-g]')) {
      const id = Number(tooth.dataset.g)
      const month = months[id] ?? months[id - 10] ?? months[id + 10]
      const out = Number(age.value) >= month
      tooth.toggleAttribute('data-nyala', out)
      count += out
    }
    child.querySelector('[data-jumlah]').textContent = count
    const now = child.querySelector('[data-umur-kini]')
    now.textContent = `${age.value} ${now.textContent.replace(/^[\d\s]+/, '')}`
  }
  age.addEventListener('input', set)
  set()
}

// Opening hours: read from the table, so editing the table is enough.
// A row is "09.00-20.00"; anything else, such as "Tutup", is a closed day.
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
  row.classList.add('hari-ini')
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

// The form. The site saves it by itself; the second button opens WhatsApp
// instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-judul]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-lewat-wa]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.judul]
    for (const field of form.querySelectorAll('.field input, .field textarea')) {
      const answer = field.value.trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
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

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const clinic = {
  '@context': 'https://schema.org',
  '@type': 'Dentist',
  name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin,
  address: say('[data-alamat]'),
  telephone: say('[data-telepon]'),
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) clinic.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-jam] [data-hari]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
  return hours ? [`${week[row.dataset.hari]} ${hours[1].replace('.', ':')}-${hours[2].replace('.', ':')}`] : []
})
if (open.length) clinic.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(clinic)
document.head.append(details)

// Arrivals. Nothing is hidden in the CSS; what is on screen already stays.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => gsap.utils.toArray(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Section headings are uncovered from left to right, the way one reads.
  for (const title of below('.rasa h2, .bayar h2, .awal h2, .datang h2, .dalam h2, .tanya h2, .tutup h2, .anak h2, .dokter h2, .gawat h2, .janji h2, .sampai h2')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -20% 0%)' }, {
      clipPath: 'inset(-10% -2% -20% 0%)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }

  // Lists: the rule is drawn first, then its row appears on it.
  for (const row of below('.fakta > div, .urut > li')) {
    gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 92%', once: true } })
      .fromTo(row, { '--l': 0 }, { '--l': 1, duration: 1, ease: 'power3.inOut', clearProps: '--l' })
      .from(row.children, { opacity: 0, duration: 0.6, ease: 'power1.out', stagger: 0.08, clearProps: 'opacity' }, 0.35)
  }

  // Tables and steps settle row by row.
  const rows = below('.harga tr, .harga caption, .praktik tbody tr, .tahap li, .waktu li, .tanya-list details, .anak-tips > div, .form > *')
  gsap.set(rows, { opacity: 0, y: 14 })
  ScrollTrigger.batch(rows, {
    start: 'top 94%',
    once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }),
  })

  // The line of what you feel is drawn as you scroll.
  for (const curve of below('.kurva-svg')) {
    gsap.fromTo(curve, { clipPath: 'inset(0% 100% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: curve, start: 'top 88%', end: 'bottom 45%', scrub: 0.5 },
    })
  }

  // Translations, fonts and pictures change heights after the page has loaded.
  const again = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => again.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
