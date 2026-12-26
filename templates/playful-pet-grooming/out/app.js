// Mop & Tub. Everything on the page works without this file, except the phone
// menu, the price picker and today's opening hours: then lists simply show.
//
// Class names made or used here only (the site keeps the styles of names it
// finds in this file): wash-bar wash-seg wash-fill chip chip-sub today now
// btn acts lead logo-mark burger-bar nav-book stage-pic stage-say wash-pin
// wash-in wash-top wash-for wash-clock wash-sun wash-foam wash-foam-pic
// wash-water wash-water-pic coat coat-pic coat-say coat-prices coat-time coats
// mini mini-row mini-note mini-time groom-note groom-time coat-note run runs
// rule fact tell tells no shy pets pet pets-list foot-links jump cost-more
// ask ask-in ask-say ask-pic groom-pic foot field book-say book hero page-wide way calm-say story-text faq-list hours
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const head = document.querySelector('.top')
const burger = document.querySelector('.burger')

// The phone menu: the button opens the links over the whole screen.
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
for (const link of document.querySelectorAll('.links a:not([href*="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// The price picker. The dogs, names, prices and times are the rows of the
// list on the page; the script only shows one row and one size at a time.
// A time written "1 h / 1 h 30 / 2 h" is small / medium / large.
const picker = document.querySelector('[data-pick]')
const coats = [...document.querySelectorAll('.coats .coat')]
if (picker && coats.length) {
  const sizes = [...picker.querySelectorAll('[data-size]')]
  const grow = { small: 0.6, medium: 0.8, large: 1 }
  const times = coats.map((coat) => coat.querySelector('.coat-time')?.textContent.trim() ?? '')
  const names = coats.map((coat) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'chip'
    button.textContent = coat.querySelector('.coat-name').textContent
    picker.querySelector('[data-coats]').append(button)
    return button
  })
  let coat = Math.min(2, coats.length - 1)
  let size = 'medium'
  const show = () => {
    names.forEach((button, i) => button.setAttribute('aria-pressed', String(i === coat)))
    sizes.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.size === size)))
    coats.forEach((row, i) => {
      row.hidden = i !== coat
      row.style.setProperty('--k', grow[size])
      const prices = [...row.querySelectorAll('.coat-price')]
      const mine = prices.find((price) => price.dataset.for === size && price.textContent.trim()) ?? prices.find((price) => price.dataset.for === 'any')
      for (const price of prices) price.hidden = price !== mine
      const parts = times[i].split(' / ')
      const time = row.querySelector('.coat-time')
      if (time && parts.length === 3) time.textContent = parts[['small', 'medium', 'large'].indexOf(size)]
    })
  }
  const pop = () => {
    if (calm.matches) return
    coats[coat].querySelector('.coat-prices').animate([{ transform: 'scale(0.9) rotate(-3deg)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' })
  }
  names.forEach((button, i) => button.addEventListener('click', () => { coat = i; show(); pop() }))
  sizes.forEach((button) => button.addEventListener('click', () => { size = button.dataset.size; show(); pop() }))
  document.querySelector('.coats').setAttribute('data-live', '')
  picker.hidden = false
  show()
}

// Opening hours: read from the table, so editing the table is enough. A row is
// "8:30-17:30"; anything else, such as "Closed", is a closed day. data-tz can
// name the salon's time zone ("Europe/London"); empty means the visitor's own.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
const span = (row) => row.querySelector('td').textContent.match(/(\d+[.:]\d+)\D+(\d+[.:]\d+)/)
for (const table of document.querySelectorAll('[data-hours]')) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: table.dataset.tz || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  )
  const row = table.querySelector(`[data-day="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.parentElement.querySelector('[data-status]')
  if (!status) continue
  const hours = span(row)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  const { saySoon, sayNow, sayShut, sayOff } = status.dataset
  if (!hours) status.textContent = sayOff
  else if (now < minutes(hours[1])) status.textContent = saySoon?.replace('{time}', hours[1])
  else if (now < minutes(hours[2])) status.textContent = sayNow?.replace('{time}', hours[2])
  else status.textContent = sayShut
  status.hidden = !status.textContent
}

// Inquiry forms. The site saves them in the "Inquiries" table by itself; the
// second button opens WhatsApp instead, with the same answers written out.
for (const form of document.querySelectorAll('form[data-title]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-by-whatsapp]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.title]
    for (const field of form.querySelectorAll('.field input, .field select, .field textarea')) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  if (!problem) continue
  problem.setAttribute('data-instatic-form-message', 'error')
  const words = problem.textContent
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const shop = { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: say('.foot-name'), description: document.querySelector('meta[name="description"]')?.content || undefined, url: location.origin, address: say('[data-address]'), telephone: say('[data-phone]') }
const picture = document.querySelector('meta[property="og:image"]')
if (picture) shop.image = new URL(picture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-hours] [data-day]')].flatMap((row) => {
  const hours = span(row)
  return hours ? [`${week[row.dataset.day]} ${hours[1].padStart(5, '0')}-${hours[2].padStart(5, '0')}`] : []
})
if (open.length) shop.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

// Motion. Whole elements only, so texts stay editable and translatable. Nothing
// is hidden in the CSS; what is on screen already is left alone.
gsap.registerPlugin(ScrollTrigger)
const landed = (el) => Promise.allSettled(el.getAnimations().map((move) => move.finished))

// The wash: one picture and one text at a time, tied to scrolling. Without
// motion the five stages stand in a row instead.
const washing = (wash) => {
  const pin = wash.querySelector('.wash-pin')
  const pics = [...wash.querySelectorAll('.stage-pic')]
  const texts = [...wash.querySelectorAll('.stage-say')]
  const mins = [...wash.querySelectorAll('.stage-min')].map((el) => parseInt(el.textContent, 10) || 10)
  const all = mins.reduce((a, b) => a + b, 0)
  const clock = wash.querySelector('.wash-clock')
  const foam = wash.querySelector('.wash-foam')
  const water = wash.querySelector('.wash-water')
  const sun = wash.querySelector('.wash-sun')
  if (pics.length !== 5 || !foam) return
  wash.setAttribute('data-live', '')
  for (const pic of pics) pic.loading = 'eager'
  const bar = document.createElement('div')
  bar.className = 'wash-bar'
  bar.setAttribute('aria-hidden', 'true')
  const fills = mins.map((m) => {
    const seg = document.createElement('span')
    const fill = document.createElement('span')
    seg.className = 'wash-seg'
    fill.className = 'wash-fill'
    seg.style.flex = `${m} 1 0`
    seg.append(fill)
    bar.append(seg)
    return fill
  })
  clock.after(bar)
  clock.hidden = false
  // Where each stage begins on the timeline.
  const at = [0, 1.55, 3.05, 4.55, 6.05, 7.3]
  const tell = () => {
    const t = line.time()
    let i = at.findIndex((_, n) => t < (at[n + 1] ?? Infinity))
    i = Math.min(i, 4)
    const done = mins.slice(0, i).reduce((a, b) => a + b, 0) + mins[i] * Math.min(1, (t - at[i]) / (at[i + 1] - at[i]))
    const text = clock.dataset.words.replace('{now}', Math.round(done)).replace('{all}', all)
    if (clock.textContent !== text) clock.textContent = text
  }
  const low = () => pin.clientHeight
  // How deep the bumpy edge of the foam is.
  const edge = () => foam.firstElementChild.offsetWidth * 0.17
  const line = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: () => tell(),
    scrollTrigger: { trigger: wash, start: () => `top ${head?.offsetHeight ?? 0}px`, end: 'bottom bottom', scrub: 0.35, invalidateOnRefresh: true },
  })
  const swap = (i, t) => {
    line.to(texts[i - 1], { autoAlpha: 0, y: -24, duration: 0.16 }, t - 0.16)
    line.fromTo(texts[i], { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.24, ease: 'back.out(1.8)' }, t + 0.02)
  }
  gsap.set(pics.slice(1), { autoAlpha: 0 })
  gsap.set(texts.slice(1), { autoAlpha: 0 })
  fills.forEach((fill, i) => line.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: at[i + 1] - at[i] }, at[i]))
  // 1 to 2: foam rises over everything, he is in the tub when it falls.
  line.fromTo(foam, { y: () => low() + 10 }, { y: -60, duration: 0.55, ease: 'power1.in' }, 0.95)
  line.set(pics[0], { autoAlpha: 0 }, 1.52).set(pics[1], { autoAlpha: 1 }, 1.52)
  swap(1, 1.55)
  line.to(foam, { y: () => low() - Math.min(edge() * 0.58, low() * 0.14), duration: 0.5, ease: 'power2.out' }, 1.62)
  // 2 to 3: water comes down and takes the foam with it.
  line.set(pics[2], { autoAlpha: 1 }, 2.7)
  line.fromTo(pics[1], { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.55 }, 2.75)
  line.fromTo(pics[2], { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55 }, 2.75)
  line.set(water, { opacity: 1 }, 2.7)
  line.fromTo(water, { y: () => pics[1].offsetTop - water.offsetHeight }, { y: () => pics[1].offsetTop + pics[1].offsetHeight - water.offsetHeight * 0.6, duration: 0.55 }, 2.75)
  line.to(water, { opacity: 0, duration: 0.12 }, 3.24)
  line.to(foam, { y: () => low() + 10, duration: 0.35, ease: 'power1.in' }, 3.0)
  swap(2, 3.05)
  // 3 to 4: he trembles, then shakes.
  line.to(pics[2], { keyframes: { rotation: [0, 2, -3, 3, -4, 0] }, duration: 0.3, transformOrigin: '50% 90%' }, 4.2)
  line.set(pics[2], { autoAlpha: 0 }, 4.5).set(pics[3], { autoAlpha: 1 }, 4.5)
  line.fromTo(pics[3], { rotation: -7 }, { keyframes: { rotation: [-7, 8, -8, 7, -6, 5, -3, 0] }, duration: 0.95, transformOrigin: '50% 90%' }, 4.5)
  swap(3, 4.55)
  // 4 to 5: dry.
  line.fromTo(sun, { clipPath: 'circle(0% at 72% 70%)' }, { clipPath: 'circle(150% at 72% 70%)', duration: 0.5, ease: 'power1.in' }, 5.75)
  line.set(pics[3], { autoAlpha: 0 }, 6).set(pics[4], { autoAlpha: 1 }, 6)
  line.fromTo(pics[4], { scale: 0.84 }, { scale: 1, duration: 0.45, ease: 'back.out(3)', transformOrigin: '50% 98%' }, 6)
  swap(4, 6.05)
  line.to({}, { duration: 0.01 }, 7.29)
  tell()
  return () => {
    bar.remove()
    clock.hidden = true
    wash.removeAttribute('data-live')
  }
}

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const undo = all('[data-wash]').map(washing)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9 && !el.closest('[data-wash]'))

  // Headings hop up, a little crooked, and straighten.
  for (const title of below('section h2')) {
    gsap.fromTo(title, { opacity: 0, y: 54, rotation: 2.5 }, {
      opacity: 1, y: 0, rotation: 0, transformOrigin: '0% 100%', duration: 0.7, ease: 'back.out(2)', clearProps: 'opacity,transform',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }
  // Rows slide in one after another.
  const rows = below('.mini-row, .run, .tell, .groom, .brings-item, .fact, .faq-list details, .mat-table tbody tr, .story-text p')
  gsap.set(rows, { opacity: 0, x: -34 })
  ScrollTrigger.batch(rows, { start: 'top 94%', once: true, onEnter: (group) => gsap.to(group, { opacity: 1, x: 0, duration: 0.55, ease: 'back.out(1.6)', stagger: 0.06, clearProps: 'opacity,transform' }) })
  // Rules are wiped clean from left to right.
  for (const rule of below('.rule')) {
    gsap.fromTo(rule, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: { trigger: rule, start: 'top 90%', once: true } })
  }
  // Animals pop up from behind the edge of their field.
  for (const pet of below('.pet-pic, .shy-pic, .calm-pic, .no-pic, .book-pic, .ask-pic')) {
    gsap.fromTo(pet, { yPercent: 55 }, { yPercent: 0, duration: 0.8, ease: 'back.out(1.5)', clearProps: 'transform', scrollTrigger: { trigger: pet.parentElement, start: () => `top+=${pet.offsetTop - pet.parentElement.offsetTop} 82%`, once: true } })
  }
  // The price card and the forms land.
  for (const card of below('.cost-show, .form')) {
    gsap.fromTo(card, { opacity: 0, y: 70, rotation: -2 }, { opacity: 1, y: 0, rotation: 0, duration: 0.75, ease: 'back.out(1.5)', clearProps: 'opacity,transform', scrollTrigger: { trigger: card, start: 'top 90%', once: true } })
  }

  // The dog sinks into the tub as the opening scrolls away.
  for (const dog of all('.mop-head')) {
    landed(dog).then(() => calm.matches || motion.add(() => {
      gsap.fromTo(dog, { yPercent: 0 }, { yPercent: 26, ease: 'none', scrollTrigger: { trigger: dog.closest('section'), start: () => `top ${head?.offsetHeight ?? 0}px`, end: 'bottom top', scrub: 0.4 } })
    }))
  }

  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => {
    watcher.disconnect()
    for (const back of undo) back?.()
  }
})

// With a mouse, the dog's head follows it.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', (motion) => {
  const dog = document.querySelector('.mop-head')
  if (!dog) return
  let tilt, slide
  landed(dog).then(() => calm.matches || motion.add(() => {
    tilt = gsap.quickTo(dog, 'rotation', { duration: 0.7, ease: 'back.out(2)' })
    slide = gsap.quickTo(dog, 'xPercent', { duration: 0.7, ease: 'power3.out' })
  }))
  const follow = (event) => {
    if (!tilt) return
    const box = dog.parentElement.getBoundingClientRect()
    const side = gsap.utils.clamp(-1, 1, (event.clientX - box.left - box.width / 2) / (innerWidth / 2))
    tilt(side * 9)
    slide(side * 1.6)
  }
  const hero = dog.closest('section')
  hero.addEventListener('pointermove', follow)
  return () => hero.removeEventListener('pointermove', follow)
})
