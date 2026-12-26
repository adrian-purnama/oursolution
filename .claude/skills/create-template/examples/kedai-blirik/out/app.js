// Kedai Blirik. Everything on the page works without this file, except the
// cup picker and today's opening hours.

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
for (const link of document.querySelectorAll('.links a')) {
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
