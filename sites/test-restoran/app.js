// Phone menu. Classes only set here: nav-open
const button = document.querySelector('.burger')
const links = document.querySelector('.links')
if (button && links) {
  const set = (open) => {
    button.setAttribute('aria-expanded', String(open))
    button.textContent = open ? 'Tutup' : 'Menu'
    links.toggleAttribute('data-open', open)
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const part of document.querySelectorAll('main, footer')) part.inert = open
  }
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'))
  links.addEventListener('click', (event) => { if (event.target.closest('a')) set(false) })
  addEventListener('keydown', (event) => { if (event.key === 'Escape') { set(false) } })
  matchMedia('(min-width: 760px)').addEventListener('change', () => set(false))
  for (const link of links.querySelectorAll('a')) if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page')
}
