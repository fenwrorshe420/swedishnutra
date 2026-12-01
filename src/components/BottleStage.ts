import * as THREE from 'three'

/*
 * 3D boce za točak na početnom ekranu, sve na jednom WebGL platnu.
 * Svaki model je napravljen iz fotografije boce sprijeda:
 * - oblik: obris sa slike zavrti se oko ose (LatheGeometry)
 * - etiketa: ista slika projektovana na prednju stranu
 * Zadnja strana je bijela jer za nju nemamo grafiku, pa se boce okreću samo do oko ±35°.
 */

/** Gdje je boca na ekranu; isto kao HTML dugme preko kojeg se klikće. */
export type BottlePose = {
  x: number // centar u px, od lijeve ivice
  y: number // centar u px, od gornje ivice
  angle: number // nagib na točku, u radijanima (u smjeru kazaljke)
  box: number // visina okvira proizvoda u px
  scale: number
  offset: number // koliko je proizvod udaljen od sredine (−2…2)
  visible: boolean
}

export type Stage = {
  render: (poses: BottlePose[], time: number, sway: boolean, pointer: number) => void
  dispose: () => void
}

const BOX_RATIO = 0.64 // širina okvira / visina, kao u CSS-u (.reel__item)

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

// mjeri obris boce red po red prema providnosti slike; za obris je dovoljna manja kopija (brže)
function measure(image: HTMLImageElement) {
  const scale = Math.min(1, 480 / image.height)
  const w = Math.max(1, Math.round(image.width * scale))
  const h = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0, w, h)
  const { data } = context.getImageData(0, 0, w, h)

  const rows = Array.from({ length: h }, (_, y) => {
    let left = -1
    let right = -1
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 150) {
        if (left < 0) left = x
        right = x
      }
    }
    return left < 0 ? null : { left, right, width: right - left }
  })
  const widest = Math.max(...rows.map((r) => r?.width ?? 0))
  const top = rows.findIndex((r) => r && r.width > widest * 0.15)
  // dno je zadnji široki red; sjenka i odsjaj ispod boce su providniji
  let bottom = rows.length - 1
  while (bottom > top && !(rows[bottom] && rows[bottom]!.width > widest * 0.72)) bottom--
  const centers = rows
    .filter((r) => r && r.width > widest * 0.9)
    .map((r) => (r!.left + r!.right) / 2)
    .sort((a, b) => a - b)
  // sve mjere su u pikselima umanjene kopije (w × h)
  return { rows, top, bottom, center: centers[Math.floor(centers.length / 2)], w, h }
}

function build(image: HTMLImageElement) {
  const { rows, top, bottom, center, w, h } = measure(image)
  const body = bottom - top
  const SAMPLES = 150
  const raw = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const row = rows[Math.round(bottom - (i / SAMPLES) * body)]
    return row ? row.width / 2 / body : 0
  })
  // blago ravnanje obrisa, da nema nazubljenih ivica
  const radius = raw.map((_, i) => {
    const near = raw.slice(Math.max(0, i - 1), i + 2)
    return near.reduce((a, b) => a + b, 0) / near.length
  })
  const points = [
    new THREE.Vector2(0, 0),
    ...radius.map((r, i) => new THREE.Vector2(r, i / SAMPLES)),
    new THREE.Vector2(0, 1),
  ]
  const geometry = new THREE.LatheGeometry(points, 96)

  // slika na neprovidnoj podlozi, da poluprovidne ivice ne potamne
  const art = document.createElement('canvas')
  art.width = image.width
  art.height = image.height
  const paint = art.getContext('2d')!
  paint.fillStyle = '#e9ecec'
  paint.fillRect(0, 0, art.width, art.height)
  paint.drawImage(image, 0, 0)
  const texture = new THREE.CanvasTexture(art)
  texture.anisotropy = 8

  const material = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      opacity: { value: 1 },
      map: { value: texture },
      across: { value: new THREE.Vector2(center / w, w / body) },
      down: { value: new THREE.Vector2(top / h, body / h) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      varying vec3 vNormal;
      void main() {
        vLocal = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec2 across;
      uniform vec2 down;
      uniform float opacity;
      varying vec3 vLocal;
      varying vec3 vNormal;
      void main() {
        float r = max(length(vLocal.xz), 0.0001);
        float u = across.x + (vLocal.x * 0.985) / across.y;
        float v = 1.0 - (down.x + (1.0 - clamp(vLocal.y, 0.004, 0.996)) * down.y);
        vec3 label = texture2D(map, vec2(u, v)).rgb;
        float front = smoothstep(0.02, 0.38, vLocal.z / r);
        vec3 color = mix(vec3(0.9, 0.92, 0.93), label, front);

        vec3 n = normalize(vNormal);
        float facing = clamp(n.z, 0.0, 1.0);
        color *= 0.84 + 0.16 * facing;
        vec3 light = normalize(vec3(-0.55, 0.35, 0.75));
        color += pow(max(dot(n, light), 0.0), 40.0) * 0.4;           // sjajni odsjaj
        vec3 rim = normalize(vec3(0.7, 0.2, 0.6));
        color += pow(max(dot(n, rim), 0.0), 60.0) * 0.22;            // drugi, manji odsjaj
        // uska uspravna traka svjetla, kao na lakiranoj plastici
        color += exp(-pow((n.x + 0.42) / 0.07, 2.0)) * 0.3 * smoothstep(0.05, 0.3, vLocal.y);
        color += exp(-pow((n.x - 0.62) / 0.05, 2.0)) * 0.14;
        color = mix(color, color * 0.8, pow(1.0 - facing, 2.5));     // tamnije ivice daju oblik
        gl_FragColor = vec4(color, opacity);
      }
    `,
  })

  const mesh = new THREE.Mesh(geometry, material)
  return {
    mesh,
    geometry,
    material,
    texture,
    width: w,
    height: h,
    body,
    // gdje je centar slike u jedinicama modela (1 = visina boce)
    centerY: (bottom - h / 2) / body,
    axisX: (center - w / 2) / body,
    maxRadius: Math.max(...radius),
  }
}

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(0,0,0,0.42)')
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * lite (telefon i tablet): jedno platno i manja rezolucija; boce sa strane su samo prozirnije,
 * jer je zamućenje cijelog platna preskupo za telefon.
 */
export async function createStage(host: HTMLElement, sources: string[], lite = false): Promise<Stage | null> {
  // računar: "meko" platno (zamućeno CSS-om) za boce sa strane i oštro za bocu u sredini
  let soft: THREE.WebGLRenderer | null = null
  let sharp: THREE.WebGLRenderer
  try {
    if (!lite) soft = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' })
    sharp = new THREE.WebGLRenderer({ alpha: true, antialias: !lite, powerPreference: 'high-performance' })
  } catch {
    soft?.dispose()
    return null // bez WebGL-a ostaju obične slike
  }

  const images = await Promise.all(sources.map(loadImage))
  sharp.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.75 : 2))
  if (soft) {
    soft.setPixelRatio(0.6) // ionako je zamućeno, pa manja rezolucija štedi rad
    soft.domElement.classList.add('is-soft')
    host.append(soft.domElement)
  }
  host.append(sharp.domElement)
  const renderers = soft ? [soft, sharp] : [sharp]

  const scene = new THREE.Scene()
  // kamera u pikselima ekrana, da se boce poklope s HTML rasporedom
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -4000, 4000)
  const shadow = shadowTexture()
  const plane = new THREE.PlaneGeometry(1, 1)

  // boce se prave jedna po jedna, s predahom, da stranica ostane odzivna
  const prepare = (image: HTMLImageElement) => {
    const model = build(image)
    const pivot = new THREE.Group() // položaj, nagib i veličina na točku
    const axis = new THREE.Group() // okretanje oko ose boce
    axis.position.x = model.axisX
    model.mesh.position.y = -model.centerY
    axis.add(model.mesh)
    const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })
    const floor = new THREE.Mesh(plane, shadowMaterial)
    floor.position.set(model.axisX, -model.centerY - 0.02, -model.maxRadius * 1.3)
    floor.scale.set(model.maxRadius * 2.8, 0.14, 1)
    floor.renderOrder = -1
    pivot.add(floor, axis)
    scene.add(pivot)
    return { ...model, pivot, axis, shadowMaterial, blur: 0, visible: false }
  }
  // svaka boca se priprema kad je uređaj slobodan, a slika se odmah šalje grafičkoj kartici,
  // da ne bi sve odjednom pri prvom crtanju (to je ranije izazivalo kratak zastoj)
  const idle = () =>
    new Promise<void>((resolve) =>
      'requestIdleCallback' in window
        ? window.requestIdleCallback(() => resolve(), { timeout: 250 })
        : setTimeout(resolve, 16),
    )
  const models: Array<ReturnType<typeof prepare>> = []
  for (const image of images) {
    await idle()
    const model = prepare(image)
    sharp.initTexture(model.texture)
    models.push(model)
  }
  await idle()
  sharp.compile(scene, camera)
  if (soft) soft.compile(scene, camera)

  let width = 1
  let height = 1
  const resize = new ResizeObserver(() => {
    width = host.clientWidth || 1
    height = host.clientHeight || 1
    for (const renderer of renderers) renderer.setSize(width, height, false)
    camera.right = width
    camera.top = height
    camera.updateProjectionMatrix()
  })
  resize.observe(host)

  // isti prizor se crta na oba platna; svaka boca je na mekom platnu onoliko koliko je daleko od sredine
  const pass = (renderer: THREE.WebGLRenderer, blurred: boolean) => {
    for (const model of models) {
      const amount = lite ? 1 - model.blur * 0.55 : blurred ? model.blur : 1 - model.blur
      model.pivot.visible = model.visible && amount > 0.01
      model.material.uniforms.opacity.value = amount
      model.shadowMaterial.opacity = amount
    }
    renderer.render(scene, camera)
  }

  return {
    render(poses, time, sway, pointer) {
      models.forEach((model, k) => {
        const pose = poses[k]
        model.visible = pose.visible
        model.blur = smooth(0.15, 0.7, Math.abs(pose.offset))
        if (!pose.visible) return
        // slika je u okviru smještena kao object-fit: contain
        const shown = model.width / model.height <= BOX_RATIO ? pose.box : (pose.box * BOX_RATIO * model.height) / model.width
        const unit = (shown * pose.scale * model.body) / model.height
        model.pivot.position.set(pose.x, height - pose.y, -Math.abs(pose.offset) * 400)
        model.pivot.rotation.z = -pose.angle
        model.pivot.scale.setScalar(unit)
        // boca se blago njiše, a dok putuje po točku okreće se ka sredini
        const turn = gsapClamp(pose.offset * 0.32, -0.38, 0.38)
        model.axis.rotation.y = (sway ? Math.sin(time / 1400 + k * 1.7) * 0.3 : 0) - turn + pointer * 0.22
      })
      if (soft) pass(soft, true)
      pass(sharp, false)
    },
    dispose() {
      resize.disconnect()
      models.forEach((m) => {
        m.geometry.dispose()
        m.material.dispose()
        m.texture.dispose()
        m.shadowMaterial.dispose()
      })
      plane.dispose()
      shadow.dispose()
      for (const renderer of renderers) {
        renderer.dispose()
        renderer.domElement.remove()
      }
    },
  }
}

const gsapClamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
