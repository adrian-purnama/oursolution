// Fernlatch. The whole site can be read and used without this file. It adds
// the day at the window, the rough total in the form, and motion.
//
// Classes that only a script or a pseudo element would show, listed so the
// import keeps their styles: stage scene views view wall wall-wide wall-tall
// wall-bare wall-first leaves leaves-dawn leaves-night leaf leaf-l leaf-r
// leaf-in leaf-out route-pic land-far land-mid land-near land-road land-dash
// land-tree land-pine land-trunk land-line land-rope land-water land-shade
// land-blue land-sign land-house land-roof land-glass land-shut land-mist sum sum-bad sum-total sum-nights sum-room
// sum-less
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

gsap.registerPlugin(ScrollTrigger)
const all = (selector, root = document) => [...root.querySelectorAll(selector)]
const clamp = gsap.utils.clamp(0, 1)
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// The phone menu: the button opens the links over the whole screen.
const head = document.querySelector('.top')
const burger = document.querySelector('.burger')
if (head && burger) {
  const setMenu = (open) => {
    head.toggleAttribute('data-open', open)
    burger.setAttribute('aria-expanded', String(open))
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const rest of all('main, footer')) rest.inert = open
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
for (const link of all('.links a:not(.nav-go)')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// A room's link carries its name, so the form on the next page can choose it.
for (const link of all('.room-ask')) {
  const name = link.closest('.room, .big')?.querySelector('.room-name')?.textContent.trim()
  if (name) link.href = `${link.href.split('?')[0]}?room=${encodeURIComponent(name)}`
}

// Forms. The site saves them in the "Inquiries" table by itself. The room box
// becomes a list of the rooms on this page, and dates give a rough total.
const rooms = new Map(all('.room, .fare').map((row) => [
  row.querySelector('.room-name')?.textContent.trim(),
  row.querySelector('.room-price')?.textContent.trim() ?? '',
]))
const wanted = new URLSearchParams(location.search).get('room')
for (const form of all('form[data-title]')) {
  const arrive = form.querySelector('[name="date"]')
  const leave = form.querySelector('[name="leave"]')
  let room = form.querySelector('[data-room-field]')
  if (room && rooms.size) {
    const list = document.createElement('select')
    list.name = room.name
    list.id = room.id
    list.add(new Option(room.placeholder || 'Any room', ''))
    for (const name of rooms.keys()) list.add(new Option(name, name))
    if (rooms.has(wanted)) list.value = wanted
    room.replaceWith(list)
    room = list
  }
  const day = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  if (arrive) arrive.min = day(new Date())

  const sum = form.querySelector('[data-sum]')
  const bad = form.querySelector('.sum-bad')
  const count = () => {
    const nights = Math.round((Date.parse(leave?.value) - Date.parse(arrive?.value)) / 86400000)
    if (bad) bad.hidden = !(nights <= 0)
    leave?.setCustomValidity(nights <= 0 ? bad?.textContent ?? 'Check the dates' : '')
    const price = rooms.get(room?.value) ?? ''
    const amount = Number(price.replace(/[^\d.]/g, ''))
    if (!sum) return
    sum.hidden = !(nights > 0 && amount > 0)
    if (sum.hidden) return
    const long = nights >= 5 // the long stay discount written on the rooms page
    const total = amount * nights * (long ? 0.9 : 1)
    sum.querySelector('.sum-total').textContent = price.replace(/[\d.,]+/, total.toLocaleString('en-US', { maximumFractionDigits: total % 1 ? 2 : 0, minimumFractionDigits: total % 1 ? 2 : 0 }))
    sum.querySelector('.sum-less').hidden = !long
    sum.querySelector('.sum-nights').textContent = nights === 1 ? '1 night' : `${nights} nights`
    sum.querySelector('.sum-room').textContent = room.value
  }
  for (const field of [arrive, leave, room]) field?.addEventListener('change', count)

  // "Question" needs no dates.
  const topic = form.querySelector('select[name="topic"]')
  const dates = all('[data-dates]', form)
  const show = () => {
    const asking = topic.value === 'question'
    for (const field of dates) field.hidden = asking
    for (const box of [arrive, leave]) if (box) box.required = !asking
    if (asking) for (const field of dates) for (const box of all('input, select', field)) if (box.type !== 'number') box.value = ''
    const guests = form.querySelector('[name="quantity"]')
    if (guests) guests.disabled = asking
    count()
  }
  topic?.addEventListener('change', show)
  if (topic) show()

  form.querySelector('[data-via-wa]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.title]
    for (const box of all('.field input, .field select, .field textarea', form)) {
      if (box.disabled || box.closest('[hidden]')) continue
      const answer = (box.selectedOptions?.[0]?.textContent ?? box.value).trim()
      if (answer) lines.push(`${box.labels[0].textContent.replace(/ \(.*\)$|\?$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  // Instatic keeps "data-instatic-" names for itself and may drop them from
  // imported text, so the two messages get theirs here.
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  problem?.setAttribute('data-instatic-form-message', 'error')
  const words = problem?.textContent
  if (problem) new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const place = {
  '@context': 'https://schema.org', '@type': 'BedAndBreakfast', name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin, address: say('[data-address]'), telephone: say('[data-phone]'),
}
const picture = document.querySelector('meta[property="og:image"]')
if (picture) place.image = new URL(picture.content, location.href).href
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(place)
document.head.append(details)

// One day at the window. "now" runs from 0 (dawn) to 5 (night); between two
// hours the next picture fades in on top, then the old one goes, so the wall
// never turns see-through. After the last hour the shutters close.
const section = document.querySelector('.day')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
if (section) {
  const says = [section.querySelector('.hello'), ...all('.hour', section)]
  const stage = section.querySelector('.stage')
  const views = all('.view', section)
  const layers = all('.wall', section).map((el) => ({ el, bare: 'bare' in el.dataset, hour: Number(el.dataset.hour ?? el.dataset.bare) }))
  const night = section.querySelector('.leaves-night')
  const leaves = all('.leaf', night)
  const phone = matchMedia('(max-width: 900px)')
  const CLAY = ['#57291c', '#7a402c', '#84472f', '#7d4326', '#5f2b1c', '#4a2415']
  let marks = [], line = 0, still = null
  const measure = () => {
    const y = section.getBoundingClientRect().top
    marks = says.map((el, i) => {
      const box = el.getBoundingClientRect()
      const inner = el.firstElementChild.getBoundingClientRect(), last = el.lastElementChild.getBoundingClientRect()
      return i ? (inner.top + last.bottom) / 2 - y : box.top - y + Math.min(box.height, stage.offsetHeight) / 2
    })
    line = phone.matches ? (stage.offsetHeight + 60 + innerHeight) / 2 : stage.offsetHeight * 0.52
    // the first caption is six o'clock, the light that is already there
    marks.splice(0, 1)
  }
  const draw = () => {
    const at = line - section.getBoundingClientRect().top
    let now = 0
    if (at >= marks[5]) now = 5
    else for (let i = 0; i < 5; i++) if (at >= marks[i]) now = i + ease(0.28, 0.72, (at - marks[i]) / (marks[i + 1] - marks[i]))
    const end = section.offsetHeight - innerHeight * 0.62
    const shut = calm.matches ? 0 : ease(0, 1, (at - marks[5] - innerHeight * 0.14) / Math.max(1, end - marks[5] - innerHeight * 0.14))
    const key = `${now.toFixed(3)} ${shut.toFixed(3)}`
    if (key === still) return
    still = key
    const from = Math.floor(now), t = now - from
    views.forEach((el, i) => { el.style.opacity = i === from ? 1 : i === from + 1 ? t : 0 })
    for (const { el, hour, bare } of layers) {
      let shown = hour === from ? 1 - clamp((t - 0.6) / 0.4) : hour === from + 1 ? clamp(t / 0.6) : 0
      if (hour === 5 && from === 5) shown = bare ? 1 : shut > 0 ? 0 : 1
      else if (hour === 5 && bare) shown = 0
      if (hour === 0 && bare && from > 0) shown = 0
      el.style.opacity = shown
    }
    night.style.visibility = shut > 0 ? 'visible' : 'hidden'
    leaves.forEach((el, i) => { el.style.transform = `rotateY(calc(var(--turn) * ${1 - ease(i ? 0 : 0.06, i ? 0.94 : 1, shut)}))` })
    section.style.setProperty('--clay', gsap.utils.interpolate(CLAY[from], CLAY[Math.min(5, from + 1)], t))
  }
  // The opening belongs to the stylesheet; this takes over once it is done.
  const first = section.querySelector('.leaves-dawn')
  Promise.allSettled(section.getAnimations({ subtree: true }).map((move) => move.finished)).then(() => {
    for (const el of [first, ...all('.wall-first', section)]) el.style.animation = 'none'
    still = null
    draw()
  })
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onUpdate: draw, onRefresh: () => { measure(); still = null; draw() } })
  measure()
  draw()
}

// Motion while scrolling. Whole elements only: a heading split into words
// could no longer be translated or edited. Nothing is hidden in the CSS, and
// what is already on screen is left alone.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92)

  // Headings come up from behind an edge.
  for (const title of below('section:not(.day) h2')) {
    if (title.closest('.big')) continue
    gsap.fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)', y: 40 }, {
      clipPath: 'inset(-20% -5% -20% -5%)', y: 0, duration: 0.9, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }

  // Every room photo is behind its own pair of shutters.
  for (const window of below('.room-pic')) {
    gsap.fromTo(window, { '--open': 0 }, {
      '--open': 1, duration: 1.2, ease: 'power2.inOut', clearProps: '--open',
      scrollTrigger: { trigger: window, start: 'top 84%', once: true },
    })
  }

  // The trail is drawn as far as you have walked.
  for (const trail of below('.trail')) {
    gsap.fromTo(trail, { '--walk': 0 }, {
      '--walk': 1, ease: 'none', scrollTrigger: { trigger: trail, start: 'top 62%', end: 'bottom 62%', scrub: 0.4 },
    })
    for (const stop of trail.children) {
      const side = matchMedia('(min-width: 901px)').matches ? ([...trail.children].indexOf(stop) % 2 ? 60 : -60) : 0
      gsap.from(stop.querySelector('.stop-pic'), { x: side, y: side ? 0 : 40, opacity: 0, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: stop, start: 'top 80%', once: true } })
      gsap.from(stop.querySelector('.stop-say'), { y: 28, opacity: 0, duration: 0.7, delay: 0.12, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: stop, start: 'top 80%', once: true } })
    }
  }

  // The road runs on under the four landmarks, which come up one by one.
  for (const route of below('.route')) {
    gsap.fromTo(route, { '--road': 240 }, { '--road': 0, ease: 'none', scrollTrigger: { trigger: route, start: 'top bottom', end: 'bottom 40%', scrub: 0.4 } })
    gsap.from(all('.route-stop h3, .route-stop p', route), { y: 20, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: route, start: 'top 55%', once: true } })
  }

  // Facts follow one after another.
  const rows = below('.ticks li, .crosses li, .extras > div, .ways > div, .clock > div, .fare')
  gsap.set(rows, { opacity: 0, y: 18 })
  ScrollTrigger.batch(rows, {
    start: 'top 94%', once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05, clearProps: 'opacity,transform' }),
  })

  // Large photos drift a little inside their frame.
  for (const photo of all('.price-pic img, .arrive-pic img, .tell-pic img, .tell-two img, .stop-pic img, .out-pic img')) {
    gsap.fromTo(photo, { yPercent: -5, scale: 1.12 }, {
      yPercent: 5, scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  // The view sits far behind the window: it shifts a little with the mouse.
  const far = document.querySelector('.views')
  let drop
  if (far && matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)').matches) {
    const inner = all('.view', far)
    gsap.set(inner, { scale: 1.03 })
    const x = gsap.quickTo(inner, 'xPercent', { duration: 0.9, ease: 'power3.out' })
    const y = gsap.quickTo(inner, 'yPercent', { duration: 0.9, ease: 'power3.out' })
    const look = (event) => { x((event.clientX / innerWidth - 0.5) * -2.4); y((event.clientY / innerHeight - 0.5) * -1.8) }
    section.addEventListener('pointermove', look)
    drop = () => section.removeEventListener('pointermove', look)
  }

  return () => drop?.()
})

// Translations, fonts and pictures change heights after the page has loaded.
const measureAll = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
new ResizeObserver(() => measureAll.restart(true)).observe(document.body)
