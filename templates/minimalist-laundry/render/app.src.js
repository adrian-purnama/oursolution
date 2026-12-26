// Quarterfold. Everything on the page works without this file, except the
// price calculator and the shirt that folds while you scroll (without it, the
// shirt lies folded on the pile).
//
// Attributes used inside inline drawings, for the styles: data-thing, data-fold.
// Class names built or switched here: today, rate-on, item-in.
//
// render/make.mjs writes app.js from render/engine.js, render/scenes.js and
// render/app.src.js. Edit those, not app.js.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

/* ENGINE */

const $ = (selector, from = document) => from.querySelector(selector)
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')
gsap.registerPlugin(ScrollTrigger)

// The phone menu: the button opens the links over the whole screen.
const head = $('.top')
const burger = $('.burger')
if (head && burger) {
  const setMenu = (open) => {
    head.toggleAttribute('data-open', open)
    burger.setAttribute('aria-expanded', String(open))
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const rest of $$('main, footer')) rest.inert = open
  }
  burger.addEventListener('click', () => setMenu(!head.hasAttribute('data-open')))
  head.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false) })
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !head.hasAttribute('data-open')) return
    setMenu(false)
    burger.focus()
  })
  matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false))
}
for (const link of $$('.links a:not([href^="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// Opening hours, read from the table: "7 am to 8 pm" or "07:00-20:00".
// Anything else, such as "Closed", is a closed day. Put data-tz="Europe/Paris"
// on the table if visitors may be in another time zone.
const clock = (text) => [...text.matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)?/gi)].map(([, h, m = 0, half]) => {
  const hour = half ? (Number(h) % 12) + (/pm/i.test(half) ? 12 : 0) : Number(h)
  return hour * 60 + Number(m)
})
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const nowIn = (timeZone) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  return { day: DAYS.indexOf(parts.weekday), minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}
for (const table of $$('[data-hours]')) {
  const now = nowIn(table.dataset.tz || undefined)
  const row = $(`[data-day="${now.day}"]`, table)
  if (!row) continue
  row.classList.add('today')
  const status = $('[data-status]', table.parentElement)
  if (!status) continue
  const text = $('td', row).textContent
  const [from, to] = clock(text), [opens, shuts] = text.split(/\s*(?:to|-|–)\s*/)
  if (to === undefined) status.textContent = 'Closed today'
  else if (now.minutes < from) status.textContent = `Opens today at ${opens}`
  else if (now.minutes < to) status.textContent = `Open now, until ${shuts}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// The next pickup, read from the week: which bar is next, and when it is back.
for (const list of $$('[data-slots]')) {
  const now = nowIn(list.dataset.tz || undefined)
  let best
  for (const slot of $$('[data-day]', list)) {
    const hours = clock($('.slot-out span', slot).textContent.replace(/^(\d+)( to .*?(am|pm))/, '$1 $3$2'))
    let wait = (Number(slot.dataset.day) - now.day + 7) % 7
    if (wait === 0 && now.minutes >= hours[0]) wait = 7
    if (!best || wait < best.wait) best = { slot, wait }
  }
  if (!best) continue
  best.slot.classList.add('today')
  const say = (part) => { const [day, time] = $(part, best.slot).children; return [day.textContent, time.textContent.replaceAll(' ', '\u00a0')] }
  const [day, time] = say('.slot-out'), [back, until] = say('.slot-back')
  const line = $('[data-next]', list.parentElement)
  if (line) line.textContent = `Next pickup: ${best.wait === 0 ? 'today' : best.wait === 1 ? 'tomorrow' : day}, ${time}. Back on ${back}, ${until}.`
}

// Money keeps the way it is written in the list: "$4.50", "Rp45.000", "30 €".
const money = (text) => {
  const found = text.match(/\d[\d.,]*/)
  if (!found) return null
  const cents = /[.,]\d{2}$/.test(found[0])
  const value = Number(cents ? found[0].slice(0, -3).replace(/\D/g, '') + '.' + found[0].slice(-2) : found[0].replace(/\D/g, ''))
  const point = cents ? found[0].at(-3) : ''
  const [before, after] = text.trim().split(found[0])
  const group = point === ',' ? '.' : !cents && /\.\d{3}/.test(found[0]) ? '.' : ','
  return { value, write: (n) => {
    const [whole, rest] = (cents ? n.toFixed(2) : String(Math.round(n))).split('.')
    return before + whole.replace(/\B(?=(\d{3})+$)/g, group) + (rest ? point + rest : '') + after
  } }
}
const kilos = (text) => Number((text.match(/\d+(?:[.,]\d+)?/) ?? ['0'])[0].replace(',', '.'))

// The calculator. Weights, prices and fees are read from the page, so editing
// the text or the price list is enough.
const counts = $('[data-counts]')
const pileBox = $('[data-pile]')
if (counts && pileBox) {
  const LOOKS = {
    shirts: { h: 12, cloths: ['stripe', 'sky', 'white', 'check', 'wide', 'fine'] },
    jeans: { h: 22, kind: 'jeans', cloths: ['navy'] },
    towels: { h: 25, kind: 'towel', cloths: ['white', 'sky'] },
    sheets: { h: 30, kind: 'sheet', cloths: ['wide', 'white'] },
  }
  const things = []
  let made = 0
  const add = (piece, at = things.length) => {
    const { h, kind, cloths } = LOOKS[piece], n = things.filter((t) => t.piece === piece).length
    const thing = { piece, h, kind, cloth: cloths[n % cloths.length], seed: ++made, shift: [0, -2, 1.5, -1, 2.5, -1.5, 1][made % 7], half: 58 + ((made * 5) % 6), drop: 0 }
    things.splice(at, 0, thing)
    return thing
  }
  const view = { scale: 3 }
  const W = 440, H = 680
  pileBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}"></svg>`
  const picture = pileBox.firstChild
  const tall = () => things.reduce((sum, t) => sum + t.h, 0)
  const fit = () => Math.min(3.3, (H - 40) / (tall() * 0.98 + 46))
  const draw = () => {
    const look = camera({ tilt: 1.32, scale: view.scale, x: W / 2, y: H - 14, cy: HALF, cz: 0, far: 2600, line: 0.8 })
    let z = 0, out = ''
    things.forEach((thing, i) => {
      const last = i === things.length - 1
      out += last && thing.piece === 'shirts' ? folded(look, z + thing.drop, thing.h) : item({ ...thing, z: z + thing.drop, open: last || things[i + 1].drop - thing.drop > 2 }, look)
      z += thing.h
    })
    picture.innerHTML = out
  }
  const settle = () => {
    if (calm.matches) { view.scale = fit(); draw(); return }
    gsap.to(view, { scale: fit(), duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: draw })
  }
  const boxes = $$('[data-piece]', counts).map((box) => ({ box, piece: box.dataset.piece, each: kilos($('.count-kg', box).textContent), out: $('.count-num', box), n: Number($('.count-num', box).textContent) || 0 })).filter(({ piece }) => LOOKS[piece])
  const order = ['sheets', 'towels', 'jeans', 'shirts']
  for (const piece of order) for (let i = 0; i < (boxes.find((b) => b.piece === piece)?.n ?? 0); i++) add(piece)

  const rates = $$('.rate').map((el) => ({ el, price: money($('.rate-fig', el).textContent), name: $('.rate-name', el).textContent, ready: $('.rate-ready', el).textContent })).filter((r) => r.price)
  let rate = rates[0]
  const min = kilos($('[data-min]')?.textContent ?? '0'), free = kilos($('[data-free]')?.textContent ?? '0'), fee = money($('[data-fee]')?.textContent ?? '')
  const book = $('[data-book]'), bookTo = book?.getAttribute('href')
  const sum = () => {
    const kg = Math.round(boxes.reduce((all, b) => all + b.n * b.each, 0) * 10) / 10
    const paid = kg ? Math.max(kg, min) : 0
    const trip = kg && fee && kg < free ? fee.value : 0
    $('[data-kg]').textContent = `${kg} kg`
    $('[data-total]').textContent = rate.price.write(paid * rate.price.value + trip)
    $('[data-how]').textContent = !kg ? 'The basket is empty.' : `${rate.name}${kg < min ? `, charged as ${min} kg` : ''}. ${trip ? `Includes ${fee.write(trip)} for pickup and delivery` : 'Pickup and delivery are free'}.`
    if (book) book.setAttribute('href', kg ? `${bookTo}?kg=${kg}` : bookTo)
    for (const b of boxes) { b.out.textContent = b.n; $('[data-less]', b.box).disabled = b.n === 0; $('[data-more]', b.box).disabled = b.n >= 15 }
  }
  if (rates.length) {
    $('.rates').setAttribute('role', 'radiogroup')
    $('.rates').setAttribute('aria-label', 'Service')
    const pick = (chosen, focus) => {
      rate = chosen
      for (const r of rates) { r.el.classList.toggle('rate-on', r === chosen); r.el.setAttribute('aria-checked', String(r === chosen)); r.el.tabIndex = r === chosen ? 0 : -1 }
      if (focus) chosen.el.focus()
      sum()
    }
    rates.forEach((r, i) => {
      r.el.setAttribute('role', 'radio')
      r.el.addEventListener('click', () => pick(r))
      r.el.addEventListener('keydown', (event) => {
        const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
        if (by) { event.preventDefault(); pick(rates[(i + by + rates.length) % rates.length], true) }
        else if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); pick(r) }
      })
    })
    for (const b of boxes) {
      $('[data-more]', b.box).addEventListener('click', () => {
        b.n++
        const thing = add(b.piece)
        if (!calm.matches) { thing.drop = 90; gsap.to(thing, { drop: 0, duration: 0.45, ease: 'power3.in', onUpdate: draw }) }
        settle(); sum()
      })
      $('[data-less]', b.box).addEventListener('click', () => {
        if (!b.n) return
        b.n--
        const at = things.findLastIndex((t) => t.piece === b.piece)
        things.splice(at, 1)
        settle(); sum()
      })
    }
    pick(rates[0])
    $('[data-sum]').hidden = false
    view.scale = fit()
    draw()
    // The first time it is seen, the basket is stacked piece by piece.
    if (!calm.matches && pileBox.getBoundingClientRect().top > innerHeight * 0.9) {
      const waiting = things.map((t) => t)
      ScrollTrigger.create({ trigger: pileBox, start: 'top 75%', once: true, onEnter: () => {
        waiting.forEach((t, i) => gsap.fromTo(t, { drop: 60 + i * 34 }, { drop: 0, duration: 0.5 + i * 0.06, ease: 'power2.in', onUpdate: i === waiting.length - 1 ? draw : undefined }))
      } })
    }
  }
}
// The kilos from the calculator arrive in the booking form.
const guess = new URLSearchParams(location.search).get('kg')
const kgField = $('[data-kg-field]') ?? $('#p-kg')
if (guess && kgField && Number(guess) > 0) kgField.value = String(Number(guess))

// The shirt that folds. Position p runs from 0 (collected) to 5 (back home):
// each step's text brings one fold, finished by the time the text is centred.
const stage = $('[data-stage]')
const steps = $$('.step')
if (stage && steps.length === 6) {
  const svg = $('svg', stage)
  const ease = (from, to) => (p) => soft(clamp((p - from) / (to - from)))
  const wash = ease(0.12, 0.42), right = ease(0.4, 0.95), left = ease(1.4, 1.95), tail = ease(2.4, 2.95), turn = ease(3.35, 3.95), down = ease(4.25, 4.9)
  const wide = matchMedia('(min-width: 861px)')
  let drawn = -1
  const show = (p) => {
    if (Math.abs(p - drawn) < 0.001) return
    drawn = p
    const d = down(p)
    const zoom = lerp(lerp(2.38, 2.7, left(p)), 3.9, tail(p))
    const look = camera({ tilt: lerp(0.1, 1.3, d), scale: lerp(zoom, wide.matches ? 4.5 : 4.05, d), x: 500, y: lerp(lerp(440, 455, tail(p)), wide.matches ? 330 : 290, d), cy: lerp(lerp(140, 72, tail(p)), 146, d), cz: lerp(0, 15, d), far: 1100, line: lerp(1, 0.7, d) })
    let out = ''
    if (d > 0) {
      // the pile comes up from below, then the shirt lies on it
      const rise = 1 - clamp(d * 1.15)
      const from = ([x, y, z]) => { const [a, b] = look([x, y, z - rise * 40]); return [a, b + rise * 620] }
      from.scale = look.scale
      from.line = look.line
      out += pile(from, { sock: false, open: p < 4.7 })
    }
    if (p >= 4.9) out += folded(look, 0, SHIRT_H)
    else {
      if (d > 0) out += item({ cloth: 'stripe', z: 0, h: SHIRT_H, seed: 3 }, look)
      const a = turn(p)
      const cloth = fold({ right: right(p), left: left(p), tail: tail(p), turn: a }, SHIRT_H * d)
      out += drawPieces(d > 0 ? cloth.filter((x) => x.name === 'body').slice(-1) : cloth, look, { spot: 1 - wash(p), shade: 0.3 * Math.sin(TAU * a) })
    }
    svg.innerHTML = out
  }
  svg.setAttribute('aria-label', 'A striped shirt being folded in five steps')
  const state = { p: 0 }
  let marks = []
  let stuck = null
  const target = () => {
    // On a phone a step's text sticks under the shirt, and its fold plays
    // while that text is there.
    if (stuck) {
      for (let i = steps.length - 1; i > 0; i--) {
        const from = stuck.at[i] - stuck.gap * 0.12
        if (scrollY >= from) return i - 1 + clamp((scrollY - from) / (stuck.gap * 0.67))
      }
      return 0
    }
    const line = wide.matches ? 0.5 : 0.78
    const y = scrollY + innerHeight * line
    if (!marks.length || y <= marks[0]) return 0
    for (let i = 1; i < marks.length; i++) if (y < marks[i]) return i - 1 + (y - marks[i - 1]) / (marks[i] - marks[i - 1])
    return marks.length - 1
  }
  const mark = () => {
    stuck = null
    const css = getComputedStyle(steps[0])
    if (css.position === 'sticky') {
      const list = steps[0].parentElement
      let y = list.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(list).paddingTop) - parseFloat(css.top)
      const at = steps.map((step) => {
        y += parseFloat(getComputedStyle(step).marginTop)
        const here = y
        y += step.offsetHeight
        return here
      })
      stuck = { at, gap: at[2] - at[1] }
      return
    }
    marks = steps.map((step) => { const box = $('.step-say', step).getBoundingClientRect(); return box.top + scrollY + box.height / 2 })
  }
  const follow = () => {
    const p = target()
    if (calm.matches) show(Math.round(p))
    else gsap.to(state, { p, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate: () => show(state.p) })
  }
  mark()
  state.p = target()
  show(calm.matches ? Math.round(state.p) : state.p)
  ScrollTrigger.create({ trigger: '.day', start: 'top bottom', end: 'bottom top', onUpdate: follow, onRefresh: () => { mark(); follow() } })
}

// Inquiry forms. The site saves them by itself; the second button opens
// WhatsApp instead, with the same answers written out.
for (const form of $$('form[data-title]')) {
  const date = $('input[type="date"]', form)
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  $('[data-by-wa]', form)?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const said = [form.dataset.title]
    for (const field of $$('.field input, .field select, .field textarea', form)) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) said.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(said.join('\n'))}`, link.target || '_self')
  })
  // Instatic drops "data-instatic-" names from imported text, so the two
  // messages get theirs here.
  $('.form-ok', form)?.setAttribute('data-instatic-form-message', 'success')
  const problem = $('.form-bad', form)
  if (!problem) continue
  problem.setAttribute('data-instatic-form-message', 'error')
  const words = problem.textContent
  new MutationObserver(() => { if (problem.textContent !== words) problem.textContent = words }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => $(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org', '@type': 'DryCleaningOrLaundry', name: say('.foot-name'),
  description: $('meta[name="description"]')?.content || undefined, url: location.origin,
  address: say('[data-address]'), telephone: say('[data-phone]'),
}
const share = $('meta[property="og:image"]')
if (share) shop.image = new URL(share.content, location.href).href
const two = (n) => String(n).padStart(2, '0')
const hours = $$('[data-hours] [data-day]').flatMap((row) => {
  const [from, to] = clock($('td', row).textContent)
  const time = (m) => `${two(Math.floor(m / 60))}:${two(m % 60)}`
  return to === undefined ? [] : [`${DAYS[row.dataset.day].slice(0, 2)} ${time(from)}-${time(to)}`]
})
if (hours.length) shop.openingHours = hours
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

// Motion while scrolling. Whole elements only, nothing is hidden in the CSS,
// and what is already on screen is left alone.
const landed = (el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((move) => move.finished))
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings unfold downwards from their top edge.
  for (const title of below('section h2:not(.sort-name)')) {
    gsap.fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)', y: -22 }, {
      clipPath: 'inset(-10% -5% -20% -5%)', y: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    })
  }
  // List rows are laid down one after another.
  const rows = below('.price, .facts > div, .wrongs > div, .ready-list li, .prose p, .hours tr, .count').filter((el) => !el.closest('.page-top'))
  gsap.set(rows, { opacity: 0, y: 30 })
  ScrollTrigger.batch(rows, {
    start: 'top 93%', once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }),
  })
  // Pickup bars unroll from the day out to the day back.
  for (const list of all('.slots')) {
    if (list.getBoundingClientRect().top < innerHeight * 0.9) continue
    gsap.fromTo(list.children, { clipPath: 'inset(0% 70% 0% 0% round 34px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 34px)', duration: 0.9, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath',
      scrollTrigger: { trigger: list, start: 'top 82%', once: true },
    })
  }
  // What we refuse is struck through.
  for (const word of below('.not-word')) {
    gsap.fromTo(word, { '--strike': 0 }, { '--strike': 1, duration: 0.7, ease: 'power3.inOut', scrollTrigger: { trigger: word, start: 'top 78%', once: true } })
  }
  // The sock hangs from the edge and swings.
  for (const hung of all('.wrong-pic, .lost-pic')) {
    gsap.fromTo(hung, { rotation: hung.matches('.lost-pic') ? 0 : 9 }, { rotation: -7, transformOrigin: '30% 0%', ease: 'none', scrollTrigger: { trigger: hung.closest('section'), start: hung.matches('.lost-pic') ? 0 : 'top bottom', end: 'bottom top', scrub: 0.7 } })
  }
  // The pile airs a little as the opening scrolls away.
  const heroPile = $('.hero-pile')
  if (heroPile) landed(heroPile).then(() => calm.matches || motion.add(() => {
    const parts = $$('[data-thing]', heroPile)
    parts.forEach((part, i) => gsap.fromTo(part, { y: 0 }, { y: -(i + 1) * 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top 72px', end: 'bottom top', scrub: 0.4 } }))
  }))
  // The three sorted piles come up to their height.
  for (const pic of below('.sort-pic')) gsap.fromTo(pic, { clipPath: 'inset(55% 0% 0% 0%)', y: 40 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: pic, start: 'top 88%', once: true } })

  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
