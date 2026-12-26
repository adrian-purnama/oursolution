// Exact drawings of the same model from the same camera.
// pass=mask: white where there is model, for cutting it out. pass=lines: a line
// drawing with hidden lines removed. pass=plan: a cut drawing, walls filled.
export function draw({ THREE, scene, camera, renderer, W, H, pass, made, opt }) {
  const K = pass === 'lines' || pass === 'plan' ? 3 : 4, k = Math.max(1, Math.floor(Math.min(K, Math.sqrt(22e6 / (W * H)))))
  renderer.setSize(Math.round(W * k), Math.round(H * k)); renderer.setClearColor(0xffffff, 0); renderer.toneMapping = THREE.NoToneMapping
  const meshes = [], hide = []; scene.traverse((o) => { if (o.isMesh && o.visible && !(pass === 'plan' && o.userData.kind === 'dark')) meshes.push(o); else if (o.isMesh && pass === 'plan') hide.push(o) })
  if (pass === 'mask') { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); for (const o of meshes) o.material = m; renderer.render(scene, camera); window.done = renderer.domElement.toDataURL('image/png'); return }
  // what the light falls on, without the light: helps to clean the noise out of the render
  if (pass === 'albedo') { for (const o of meshes) o.material = new THREE.MeshBasicMaterial({ map: o.material.map, color: o.material.color, side: THREE.DoubleSide }); renderer.render(scene, camera); window.done = renderer.domElement.toDataURL('image/png'); return }
  if (pass === 'guide') { // which piece, and which way its face looks
    meshes.forEach((o, i) => { o.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { id: { value: ((i * 0.61803) % 1) } }, vertexShader: 'varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float id;varying vec3 n;void main(){vec3 m=normalize(n);gl_FragColor=vec4(m.x*.5+.5,m.y*.35+.35+.3*id*.0+.15,fract(id+m.z*.31),1.);}' }) }); renderer.render(scene, camera); window.done = renderer.domElement.toDataURL('image/png'); return
  }
  for (const o of hide) o.visible = false
  const ink = new THREE.Color(opt.ink ? '#' + opt.ink : '#1b1d1f'), signal = '#ff3d63', planes = []
  if (made.clip) { renderer.clippingPlanes = planes; planes.push(new THREE.Plane(new THREE.Vector3(...made.clip.slice(0, 3)), made.clip[3])) }
  const fills = { signal, kraft: '#dcb98a', grey: '#e3e5e4', white: '#ffffff', wood: '#ecd7b4', dark: '#9a9d9f' }
  const poche = { grey: '#8d9193', kraft: ink, white: '#1b1d1f', signal, wood: ink, dark: ink }
  const lines = new THREE.Group(), ink2 = new THREE.Group(), cuts = []
  for (const o of meshes) {
    const kind = o.userData.kind
    const c = pass === 'lines' ? '#ffffff' : (fills[kind] ?? '#ffffff')
    o.material = new THREE.MeshBasicMaterial({ color: pass !== 'lines' ? c : kind === 'signal' ? signal : ink, side: made.clip ? THREE.FrontSide : THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, ...(pass === 'lines' ? { colorWrite: false } : {}) })
    const ribs = o.geometry.index && o.geometry.attributes.position.count > 3000 // waves of the roof: only the outline
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, ribs ? 75 : 25), new THREE.LineBasicMaterial({ color: ink })); o.updateWorldMatrix(true, false); e.applyMatrix4(o.matrixWorld); e.renderOrder = 2; ink2.add(e)
    if (made.clip) { // looking straight down, the cut goes through a piece where its nearest face is a back face
      const cut = made.clip[3], y = new THREE.Box3().setFromObject(o)
      if (y.min.y < cut && y.max.y > cut && !o.userData.soft) {
        const one = new THREE.Scene(); for (const [side, order] of [[THREE.FrontSide, 0], [THREE.BackSide, 1]]) { const b = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: poche[kind] ?? ink, side, colorWrite: order === 1 })); b.applyMatrix4(o.matrixWorld); b.renderOrder = order; one.add(b) }
        cuts.push(one)
      }
    }
  }
  // lines are one pixel wide: draw them a few times, a pixel apart, for some weight
  scene.add(lines, ink2); ink2.visible = false
  renderer.render(scene, camera); renderer.autoClear = false
  if (pass === 'lines') { for (const m of meshes) m.material.colorWrite = m.userData.kind === 'signal' || m.geometry.type === 'CylinderGeometry'; renderer.render(scene, camera) }
  for (const one of cuts) { renderer.clearDepth(); renderer.render(one, camera) }
  if (cuts.length) { renderer.clearDepth(); for (const m of meshes) m.material.colorWrite = false; renderer.render(scene, camera) }
  ink2.visible = true
  const w = Math.round(W * k), h = Math.round(H * k), r = Number(opt.weight ?? 1.5)
  for (let a = 0; a < 12; a++) { const x = Math.cos(a / 12 * 6.2832) * r, y = Math.sin(a / 12 * 6.2832) * r; for (const m of meshes) m.material.colorWrite = false; lines.visible = false; camera.setViewOffset(w, h, x, y, w, h); renderer.render(ink2, camera) }
  window.done = renderer.domElement.toDataURL('image/png')
}
