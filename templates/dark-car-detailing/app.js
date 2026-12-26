// Lampblack Detailing. Without this file every page still reads in full: the
// paint shows as a still picture, all prices are listed, the menu links show.
//
// Classes that only the script or a drawing uses:
// today, is-live, is-on, burger-line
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
  matchMedia('(min-width: 961px)').addEventListener('change', () => setMenu(false))
}

// The menu link of the page being read.
for (const link of document.querySelectorAll('.links a')) {
  if (!link.hash && new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
    link.setAttribute('aria-current', 'page')
  }
}

// The car size: one choice, and every price list shows that column.
const sizes = [...document.querySelectorAll('[data-size-pick]')]
const pickSize = (button) => {
  for (const other of sizes) other.setAttribute('aria-pressed', String(other === button))
  for (const group of document.querySelectorAll('.group')) group.dataset.sizes = button.dataset.sizePick
}
for (const button of sizes) button.addEventListener('click', () => pickSize(button))
if (sizes.length) pickSize(sizes.find((button) => button.getAttribute('aria-pressed') === 'true') ?? sizes[0])

// Opening hours are read from the table: "8:00-18:00", or anything else for a
// closed day. data-tz can name the workshop's own time zone.
const minutes = (text) => {
  const [hour, minute = '0'] = text.split(/[.:]/)
  return Number(hour) * 60 + Number(minute)
}
const span = /(\d+[.:]\d+)\D+(\d+[.:]\d+)/
for (const table of document.querySelectorAll('[data-hours]')) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: table.dataset.tz || undefined, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((part) => [part.type, part.value]),
  )
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  const row = table.querySelector(`[data-day="${day}"]`)
  if (!row) continue
  row.classList.add('today')
  const status = table.parentElement.querySelector('[data-status]')
  if (!status) continue
  const hours = row.querySelector('td').textContent.match(span)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  if (!hours) status.textContent = 'Closed today'
  else if (now < minutes(hours[1])) status.textContent = `Opens today at ${hours[1]}`
  else if (now < minutes(hours[2])) status.textContent = `Open now, until ${hours[2]}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// Inquiry forms are saved by the site. The second button opens WhatsApp with
// the same answers written out.
for (const form of document.querySelectorAll('form[data-subject]')) {
  const date = form.querySelector('input[type="date"]')
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  form.querySelector('[data-by-wa]')?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const lines = [form.dataset.subject]
    for (const field of form.querySelectorAll('.field input, .field select, .field textarea')) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) lines.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(lines.join('\n'))}`, link.target || '_self')
  })
  form.querySelector('.form-ok')?.setAttribute('data-instatic-form-message', 'success')
  const problem = form.querySelector('.form-bad')
  problem?.setAttribute('data-instatic-form-message', 'error')
  const words = problem?.textContent
  if (!problem) continue
  new MutationObserver(() => {
    if (problem.textContent !== words) problem.textContent = words
  }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => document.querySelector(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org', '@type': 'AutoRepair', name: say('.foot-name'),
  description: document.querySelector('meta[name="description"]')?.content || undefined,
  url: location.origin, address: say('[data-address]'), telephone: say('[data-phone]'),
}
const sharePicture = document.querySelector('meta[property="og:image"]')
if (sharePicture) shop.image = new URL(sharePicture.content, location.href).href
const week = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const open = [...document.querySelectorAll('[data-hours] [data-day]')].flatMap((row) => {
  const hours = row.querySelector('td').textContent.match(span)
  return hours ? [`${week[row.dataset.day]} ${hours[1].padStart(5, '0')}-${hours[2].padStart(5, '0')}`] : []
})
if (open.length) shop.openingHours = open
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

// ---------------------------------------------------------------------------
// The paint. A still picture is in the page; where the browser can, the same
// paint is drawn live so the lamp can move: its reflection slides over the
// real curve of the bonnet, and of 40,000 fine scratches only those lying
// across the light show, which is why swirl marks look like rings.
// The shader is made from render/body.glsl and render/live.glsl.
// <shader>
const SHADER = `uniform vec2 R;
uniform vec4 fit;
uniform vec2 plateSize;
uniform vec3 eye, look;
uniform float fov, power, wear, line, soft, worn, sharp, reach;
uniform vec3 lamp;
uniform vec4 head;
uniform sampler2D plate, lampPic;
out vec4 o;
float shut(float zz){return .665+.06*zz;}
float body(vec2 p){
float x=abs(p.x),z=p.y-.26*x*x,q=z/1.2;
float h=.86+.185*q-.075*q*q-.085*x*x-.05*x*x*x*x;
float c=mix(.25,.47,clamp(q,-.2,1.2)),e=(x-c)/.075;
h+=.010*(1./(1.+exp(clamp(e*3.4,-30.,30.))));
float n=max(0.,.30-z);h-=n*n*(.75+1.6*n);
float a=x-shut(q);
h+=.030*smoothstep(-.03,.11,a);
float s=max(0.,x-.785);h-=s*s*(7.+30.*s);
return h;}
const float PI=3.14159265,BINS=22.;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lines(vec2 p,float ang,float row,float len,float seed,vec2 dx,vec2 dy,float keep){
float c=cos(ang),s=sin(ang);vec2 U=vec2(c,s),V=vec2(-s,c);
float u=dot(p,U),v=dot(p,V),px=max(1e-6,length(vec2(dot(dx,V),dot(dy,V))));
float sum=0.,r0=floor(v/row);
for(int i=-1;i<=1;i++){float r=r0+float(i),a=h1(vec2(r,seed));
float uu=u/len+a*17.,cell=floor(uu),f=fract(uu)-.5;
float b=h1(vec2(cell+r*3.1,seed+7.3)),k=h1(vec2(cell-r*1.7,seed+3.9)),e=h1(vec2(cell+r,seed+11.7));
if(b>keep)continue;
float at=(r+.15+.7*k)*row+(e-.5)*3.4*f*f*len*len;
float d=abs(v-at)/px;
float half_=mix(.22,.5,e);
sum+=clamp(1.05-d,0.,1.)*smoothstep(half_,half_*.55,abs(f))*(.12+.88*k*k*k);}
return sum*min(1.,.0007/px+.12);}
vec3 toneIt(vec3 L){L=L*(1.+L/9.)/(1.+L);return pow(clamp(L,0.,1.),vec3(1./2.2));}
void main(){
vec2 frag=gl_FragCoord.xy,uv=fit.xy+fit.zw*frag/R;
vec3 L=texture(plate,vec2(uv.x,.5+.5*clamp(uv.y,.001,.999))).rgb;L*=L*.5;
float paint=texture(plate,vec2(uv.x,.5*clamp(uv.y,.001,.999))).r;
vec2 q=(uv-.5)*vec2(plateSize.x/plateSize.y,1.)*2.*tan(fov*PI/360.);
vec3 f=normalize(look-eye),r=normalize(cross(vec3(0,1,0),f)),k=cross(f,r),D=normalize(f+q.x*r+q.y*k);
float t=(1.03-eye.y)/min(D.y,-.02);vec3 P=eye+D*t;
for(int i=0;i<44;i++){float g=P.y-body(P.xz);if(g<.00004)break;t+=g*.62;P=eye+D*t;}
vec2 dx=dFdx(P.xz),dy=dFdy(P.xz);
if(paint>.004&&t<6.){
float e=.0012;vec2 g=vec2(body(P.xz+vec2(e,0))-body(P.xz-vec2(e,0)),body(P.xz+vec2(0,e))-body(P.xz-vec2(0,e)))/(2.*e);
vec3 N=normalize(vec3(-g.x,1.,-g.y)),W=lamp-P;float d2=dot(W,W);vec3 I=W/sqrt(d2),H=normalize(I-D);
float c=max(0.,-dot(N,D)),F=.043+.957*pow(1.-c,5.);
float fall=power*max(0.,dot(N,I))*max(0.,I.y)/(d2+.03);
float nh=clamp(dot(N,H),0.,1.),th=acos(nh);
float edge=line+.008*sin(P.z*9.+1.)+.003*sin(P.z*31.);
float bad=wear*mix(1.,smoothstep(-soft,soft,P.x-edge),worn);
vec3 tint=vec3(.040,.108,.245),warm=vec3(1.,.80,.56);
vec3 add=tint*warm*fall*(1.9*pow(nh,70.)+.62*pow(nh,14.)+.10);
add+=warm*fall*bad*(.030/(1.+pow(th/.13,2.))+.0035);
vec3 M=reflect(D,N);float u=(lamp.y-P.y)/max(M.y,.02);vec2 at=(P+M*u-lamp).xz;float rho=length(at),aa=max(.0012,.75*length(vec2(dFdx(rho),dFdy(rho))));aa=min(aa,.02);
float disc=smoothstep(.105+aa,.105-aa,rho);
float glow=.012/(1.+pow(max(0.,rho-.09)/.035,2.))+.0035/(1.+pow(rho/.32,2.));
add+=vec3(1.,.80,.52)*power*(F/.05)*(disc*(4.6+3.4*smoothstep(.11,.0,rho))*mix(1.,.72,bad)+glow*mix(1.,2.2,bad)*step(.0,M.y));
if(bad>.003){
float gx=H.x+H.y*g.x,gz=H.z+H.y*g.y;
float a=atan(-gx,gz);a=fract(a/PI)*BINS;float i0=floor(a),m=a-i0;
float away=pow(th/reach,2.);float lum=fall/(1.+away*away*.35+away);
vec2 pp=P.xz;float w0=smoothstep(1.,0.,m),w1=1.-w0,s=0.;
for(int j=0;j<2;j++){float n=mod(i0+float(j),BINS),ang=(n+.5)*PI/BINS,w=j==0?w0:w1;
s+=w*lines(pp,ang,.0042,.15,n*5.+1.,dx,dy,.55);
s+=w*lines(pp+.37,ang,.0125,.26,n*5.+2.,dx,dy,.5)*1.7;
s+=w*lines(pp+.71,ang,.0023,.085,n*5.+3.,dx,dy,.5)*.5;}
add+=(1.-disc)*vec3(1.,.87,.70)*lum*s*bad*sharp;}
L+=add*paint;}
vec2 z=(frag-head.xy)/head.z;
if(max(abs(z.x),abs(z.y))<1.){vec4 s=texture(lampPic,z*.5+.5);vec3 c=s.rgb/max(s.a,.001);c*=c;vec3 lit=c*3.;float hot=smoothstep(1.6,2.6,lit.r);lit*=mix(1.,min(1.15,power*1.3),hot);L=mix(L,lit,s.a);}
if(z.y>.44){float x=abs(z.x),pxl=1./head.z;L=mix(L,vec3(.0035,.004,.005)+vec3(.030,.034,.040)*exp(-(z.y-.44)*1.5),smoothstep(.014+pxl,.014-pxl,x));}
float gl=length(z*vec2(.55,1.)-vec2(0,-.45));L+=vec3(1.,.78,.52)*power*.017/(1.+pow(gl*1.5,3.));
vec3 C=toneIt(L);
float n=fract(52.9829189*fract(dot(frag,vec2(.06711056,.00583715))));
o=vec4(C+(n-.5)/200.,1);}`
// </shader>
const VERTEX = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'
const sub = (a, b) => a.map((x, i) => x - b[i])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a) => a.map((x) => x / Math.hypot(...a))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// Where the camera stood for each plate, by the picture's name.
const VIEWS = {
  'dark-plate-wide': { eye: [0.55, 1.44, -0.42], look: [-0.36, 1.02, 0.75], fov: 47, at: [0.62, 0.5] },
  'dark-plate-tall': { eye: [0.42, 1.62, -0.62], look: [-0.16, 1.3, 0.7], fov: 62, at: [0.5, 0.2] },
  'dark-plate-close': { eye: [0, 1.72, -0.1], look: [0, 0.94, 0.47], fov: 36, at: [0.5, 0.5] },
}

const picture = (src) => new Promise((ok, fail) => {
  const image = new Image()
  image.onload = () => ok(image)
  image.onerror = fail
  image.src = src
})

async function livePaint(canvas, plateSrc, lampSrc) {
  const view = VIEWS[Object.keys(VIEWS).find((name) => plateSrc.includes(name))]
  const gl = view && canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const [plate, lampPic] = await Promise.all([picture(plateSrc), picture(lampSrc)])
  const program = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${SHADER}`]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const places = {}
  const at = (name) => (places[name] ??= gl.getUniformLocation(program, name))
  const texture = (image, unitNo, name, alpha) => {
    gl.activeTexture(gl.TEXTURE0 + unitNo)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alpha)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (alpha) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, alpha ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.uniform1i(at(name), unitNo)
  }
  texture(plate, 0, 'plate', false)
  texture(lampPic, 1, 'lampPic', true)

  // The plate holds the picture on top and the paint's outline below it.
  const wide = plate.naturalWidth, high = plate.naturalHeight / 2, shape = wide / high
  const { eye, look, fov } = view
  const f = unit(sub(look, eye)), r = unit(cross([0, 1, 0], f)), k = cross(f, r)
  const tan = Math.tan((fov * Math.PI) / 360)
  gl.uniform2f(at('plateSize'), wide, high)
  gl.uniform3f(at('eye'), ...eye)
  gl.uniform3f(at('look'), ...look)
  gl.uniform1f(at('fov'), fov)

  let scale = Math.min(devicePixelRatio || 1, 2), fit = [0, 0, 1, 1]
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const s = Math.min(scale, Math.sqrt(2.9e6 / (w * h)))
    canvas.width = Math.round(w * s)
    canvas.height = Math.round(h * s)
    gl.viewport(0, 0, canvas.width, canvas.height)
    const c = w / h, sx = Math.min(1, c / shape), sy = Math.min(1, shape / c)
    fit = [(1 - sx) * view.at[0], (1 - sy) * view.at[1], sx, sy]
    gl.uniform2f(at('R'), canvas.width, canvas.height)
    gl.uniform4f(at('fit'), ...fit)
  }
  size()
  return {
    size,
    slower() { scale *= 0.75; size() },
    // Where a point of the workshop falls on the canvas, 0 to 1 from bottom left.
    draw({ lamp, power = 0.85, wear = 1, line = 0, soft = 0.012, worn = 0 }) {
      const d = sub(lamp, eye), z = dot(d, f)
      const x = (dot(d, r) / z / tan / 2 / shape + 0.5 - fit[0]) / fit[2], y = (dot(d, k) / z / tan / 2 + 0.5 - fit[1]) / fit[3]
      gl.uniform4f(at('head'), x * canvas.width, y * canvas.height, (0.17 / z / tan / 2 / fit[3]) * canvas.height, 0)
      gl.uniform3f(at('lamp'), ...lamp)
      for (const [name, value] of Object.entries({ power, wear, line, soft, worn, sharp: 1, reach: 0.3 })) gl.uniform1f(at(name), value)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

// Draws only while the picture is on screen and something has moved.
async function stage(box, state, move) {
  const canvas = box.querySelector('canvas')
  const still = [...box.querySelectorAll('.paint-still')].find((image) => image.checkVisibility())
  const parts = [...box.querySelectorAll('.paint-parts img')].map((image) => image.getAttribute('src'))
  // A customer's own picture stays a picture.
  if (!canvas || !still?.getAttribute('src').includes('dark-still')) return null
  const tall = still.getAttribute('src').includes('tall')
  const plateSrc = parts.find((src) => src.includes('plate') && src.includes('tall') === tall)
  const paint = await livePaint(canvas, plateSrc, parts.find((src) => src.includes('dark-lamp'))).catch(() => null)
  if (!paint) return null
  let seen = true, dirty = true, last = 0, late = 0, before = 0
  const frame = (now) => {
    if (!seen) return void (last = 0)
    requestAnimationFrame(frame)
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    if (!move(state, step) && !dirty) return void (before = 0)
    if (before && now - before > 34) late++
    else late = Math.max(0, late - 0.25)
    before = now
    if (late > 14) { late = -60; paint.slower() }
    dirty = false
    paint.draw(state)
  }
  paint.draw(state)
  box.classList.add('is-live')
  new IntersectionObserver(([entry]) => {
    const start = entry.isIntersecting && !seen
    seen = entry.isIntersecting
    if (start) requestAnimationFrame(frame)
  }).observe(box)
  new ResizeObserver(() => { paint.size(); paint.draw(state); dirty = true }).observe(canvas)
  canvas.addEventListener('webglcontextlost', () => box.classList.remove('is-live'))
  requestAnimationFrame(frame)
  return paint
}

const near = (from, to, speed, step) => from + (to - from) * (1 - Math.exp(-speed * step))

gsap.registerPlugin(ScrollTrigger)
const media = gsap.matchMedia()

// The opening: the lamp has just been let go. It swings, settles, and then
// follows the mouse; on a phone it travels as the page scrolls.
const hero = document.querySelector('.hero')
const heroPaint = hero?.querySelector('.paint')
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches
if (heroPaint && !calm) {
  const tall = matchMedia('(max-width: 768px)').matches
  const rest = tall ? [-0.03, 1.32, 0.55] : [0, 1.345, 0.66]
  const state = { lamp: [...rest], power: 0.85 }
  const goal = [rest[0], rest[2]], base = [rest[0], rest[2]]
  let time = 0
  stage(heroPaint, state, (now, step) => {
    time += step
    const swing = time < 7 ? 0.17 * Math.sin(time * 2.7) * Math.exp(-time * 0.62) : 0
    base[0] = near(base[0], goal[0], 4.5, step)
    base[1] = near(base[1], goal[1], 4.5, step)
    const x = base[0] + swing, z = base[1] + swing * 0.25
    const moved = Math.abs(x - now.lamp[0]) + Math.abs(z - now.lamp[2]) > 0.00008
    if (moved) { now.lamp[0] = x; now.lamp[2] = z }
    return moved
  })
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', (event) => {
      const box = heroPaint.getBoundingClientRect()
      goal[0] = -0.34 + 0.72 * ((event.clientX - box.left) / box.width)
      goal[1] = 0.92 - 0.46 * ((event.clientY - box.top) / box.height)
    })
    hero.addEventListener('pointerleave', () => { goal[0] = rest[0]; goal[1] = rest[2] })
  } else {
    addEventListener('scroll', () => {
      const p = Math.min(1, scrollY / hero.offsetHeight)
      goal[0] = rest[0] + 0.26 * Math.sin(p * 5)
      goal[1] = rest[2] + 0.22 * p
    }, { passive: true })
  }
}

// What paint correction does: scrolling carries the lamp over the bonnet, and
// the swirl marks are gone behind it.
const pass = document.querySelector('.pass')
if (pass && !calm) {
  const state = { lamp: [-0.8, 1.5, 0.66], power: 0.75, worn: 1, line: -0.8, wear: 1.15 }
  let goal = 0, shown = 0
  const reach = () => (innerWidth <= 768 ? 0.42 : 0.76)
  const steps = [...pass.querySelectorAll('.pass-step')]
  stage(pass.querySelector('.paint'), state, (now, step) => {
    const next = near(shown, goal, 9, step)
    if (Math.abs(next - shown) < 0.00005 && now.set) return false
    shown = next
    now.set = true
    now.lamp[0] = -reach() + 2 * reach() * shown
    now.lamp[2] = 0.66 + 0.04 * Math.sin(shown * 6)
    // The mirrored lamp lies between the camera and the lamp itself.
    now.line = shown > 0.995 ? 9 : now.lamp[0] * 0.58
    return true
  }).then((paint) => {
    if (!paint) return
    pass.classList.add('is-live')
    ScrollTrigger.create({
      trigger: pass.querySelector('.pass-run'), start: 'top top', end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        goal = Math.min(1, Math.max(0, (progress - 0.04) / 0.9))
        const on = goal < 0.3 ? 0 : goal < 0.72 ? 1 : 2
        steps.forEach((one, i) => one.classList.toggle('is-on', i === on))
      },
    })
    steps[0]?.classList.add('is-on')
    ScrollTrigger.refresh()
  })
}

// Arrivals. Whole elements only, and only what is still below the screen.
media.add('(prefers-reduced-motion: no-preference)', () => {
  const below = (selector) => gsap.utils.toArray(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92)

  // Headings are wiped on from the left, the way a cloth goes over a panel.
  for (const title of below('main h2')) {
    gsap.fromTo(title, { clipPath: 'inset(-10% 100% -20% 0%)' }, {
      clipPath: 'inset(-10% -4% -20% 0%)', duration: 1, ease: 'expo.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: title, start: 'top 90%', once: true },
    })
  }
  // Rows come up one after another.
  const rows = below('.pack, .rate, .stay li, .bring li, .rules > div, .kit tr, .wash li, .faq-list details, .hours tr')
  gsap.set(rows, { opacity: 0, y: 26 })
  ScrollTrigger.batch(rows, {
    start: 'top 94%', once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }),
  })
  // Marks: the lamp finds them, left to right.
  for (const strip of below('.marks')) {
    gsap.fromTo(strip.querySelectorAll('.mark-pic'), { clipPath: 'circle(34% at 50% 60%)' }, {
      clipPath: 'circle(90% at 50% 60%)', duration: 1.1, ease: 'expo.out', stagger: 0.12, clearProps: 'clipPath',
      scrollTrigger: { trigger: strip, start: 'top 82%', once: true },
    })
  }
  // The clear coat is shaved as you scroll.
  for (const shave of below('.layer-off')) {
    gsap.fromTo(shave, { yPercent: 0, x: 0, rotation: 0 }, {
      yPercent: -190, x: 10, rotation: -0.5, ease: 'none',
      scrollTrigger: { trigger: '.layers', start: 'top 62%', end: 'top 18%', scrub: 0.5 },
    })
  }
  // Months of protection run out to their length.
  const bars = below('.last-bar')
  if (bars.length) gsap.from(bars, {
    scaleX: 0, transformOrigin: '0 50%', duration: 1.2, ease: 'power3.out', stagger: 0.12, clearProps: 'transform',
    scrollTrigger: { trigger: bars[0].closest('.last'), start: 'top 78%', once: true },
  })
  // Photos drift inside their frame.
  for (const photo of gsap.utils.toArray('.drift img')) {
    gsap.fromTo(photo, { yPercent: -5, scale: 1.12 }, {
      yPercent: 5, scale: 1.12, ease: 'none',
      scrollTrigger: { trigger: photo.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }

  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
