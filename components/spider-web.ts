// Web simulation adapted from the supplied Originkit Spider Button.
const NP = 12 // points per thread
const SENSE = 290, REACH = 140, RELEASE = 245
const PAD = Math.max(SENSE, RELEASE) + 64
type Strand = {
  x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array
  spread: number; s: number; slack: number; width: number
  ex: number; ey: number
  seg: number; phase: number; hair: boolean
}

export function attachSpiderWeb(btn: HTMLButtonElement, face: HTMLSpanElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const pointer = { x: 0, y: 0 }
  const pull = { x: 0, y: 0, vx: 0, vy: 0 }
  let scale = 1

  // Work in the source button's 64px coordinate system, scaled to the visible button.
  const pill = { x: PAD, y: PAD, w: 0, h: 64, r: 32, ls: 0, P: 1 }
  const fit = () => {
    scale = btn.offsetHeight / pill.h
    pill.w = btn.offsetWidth / scale
    pill.ls = Math.max(0, pill.w - pill.h)
    pill.P = 2 * pill.ls + 2 * Math.PI * pill.r
    const dpr = Math.min(2, window.devicePixelRatio)
    const w = (pill.w + 2 * PAD) * scale, h = (pill.h + 2 * PAD) * scale
    if (canvas.width === Math.ceil(w * dpr) && canvas.height === Math.ceil(h * dpr)) return
    canvas.style.width = w + "px"
    canvas.style.height = h + "px"
    canvas.width = Math.ceil(w * dpr)
    canvas.height = Math.ceil(h * dpr)
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
  }

  const at = (s: number) => {
    const { x, y, w: W, h: H, r, ls, P } = pill
    s = ((s % P) + P) % P
    if (s < ls) return { x: x + r + s, y, nx: 0, ny: -1 }
    s -= ls
    if (s < Math.PI * r) {
      const a = -Math.PI / 2 + s / r
      return { x: x + W - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }
    }
    s -= Math.PI * r
    if (s < ls) return { x: x + W - r - s, y: y + H, nx: 0, ny: 1 }
    s -= ls
    const a = Math.PI / 2 + s / r
    return { x: x + r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }
  }
  const nearest = (qx: number, qy: number) => {
    const { x, w: W, r, ls } = pill
    const cy = pill.y + r
    const cx = Math.max(x + r, Math.min(x + W - r, qx))
    const dist = Math.hypot(qx - cx, qy - cy) - r
    let s: number
    if (qx > x + W - r) s = ls + (Math.atan2(qy - cy, qx - cx) + Math.PI / 2) * r
    else if (qx < x + r) {
      let a = Math.atan2(qy - cy, qx - cx)
      if (a < -Math.PI / 2) a += Math.PI * 2
      s = 2 * ls + Math.PI * r + (a - Math.PI / 2) * r
    } else s = qy < cy ? qx - (x + r) : ls + Math.PI * r + (x + W - r - qx)
    return { s, dist }
  }
  const loopDiff = (a: number, b: number) => {
    const P = pill.P
    let d = (b - a) % P
    if (d > P / 2) d -= P
    if (d < -P / 2) d += P
    return d
  }

  let mode: "idle" | "seek" | "grow" | "hold" | "snap" = "idle"
  let grow = 0
  let seekF = 0
  let list: Strand[] = []
  let webs: [number, number, number, number, number][] = []
  let fireS = 0
  let wrap = 0
  let splat: [number, number][] = []

  const spawn = () => {
    list = []
    const total = 7 // four main strands with a fine thread between each pair
    const root = at(fireS)
    for (let k = 0; k < total; k++) {
      const hair = k % 2 === 1
      list.push({
        x: new Float32Array(NP).fill(root.x), y: new Float32Array(NP).fill(root.y),
        px: new Float32Array(NP).fill(root.x), py: new Float32Array(NP).fill(root.y),
        spread: (k / (total - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.15,
        s: fireS,
        slack: 1.02 + Math.random() * (hair ? 0.2 : 0.12),
        width: hair ? 0.5 : 0.8 + Math.random() * 0.45,
        ex: root.x, ey: root.y,
        seg: 0, phase: Math.random() * 10, hair,
      })
    }
    webs = []
    // the cross threads that string neighbouring threads into a net
    for (let k = 0; k < list.length - 1; k++) {
      const count = 2 + Math.floor(Math.random() * 3)
      for (let c = 0; c < count; c++) {
        const i = 3 + Math.floor(Math.random() * (NP - 5))
        const j = Math.max(2, Math.min(NP - 2, i + Math.round((Math.random() - 0.5) * 3)))
        webs.push([k, k + 1, i, j, (Math.random() - 0.5) * 5])
      }
    }
    splat = Array.from({ length: 9 }, () => [(Math.random() - 0.5) * 0.35, 0.8 + Math.random() * 0.35] as [number, number])
    grow = 0
  }

  let raf = 0, prev = 0
  let present = false
  let pressed = false, press = 1, pressV = 0

  const draw = (now: number) => {
    const dt = Math.max(0, Math.min(.033, (now - prev) / 1000))
    prev = now
    const time = now / 1000
    const near = nearest(pointer.x, pointer.y)
    const D = Math.max(0, near.dist)
    if (present) fireS = near.s
    if (mode === "idle" && present) {
      spawn()
      mode = "seek"
    } else if (mode === "seek") {
      if (!present) { mode = "idle"; list = []; webs = [] }
      else if (D < REACH) mode = "grow"
    } else if ((mode === "hold" || mode === "grow") && (!present || D > RELEASE)) {
      mode = "snap"
    }
    const holding = mode === "hold" || mode === "grow"
    const seeking = mode === "seek"
    // how hard it is reaching: nothing at the edge of its senses, everything at grabbing range
    const fT = seeking ? Math.max(0, Math.min(1, (SENSE - D) / (SENSE - REACH))) : holding ? 1 : 0
    seekF += (fT - seekF) * Math.min(1, dt * 5)
    const stretch = holding ? Math.min(1, D / RELEASE) : 0
    if (mode === "grow") {
      grow = Math.min(1, grow + dt / .14)
      if (grow >= 1) mode = "hold"
    }

    // Only the button face moves. The hit area and the canvas stay in pointer coordinates.
    const cx = pill.x + pill.w / 2, cy = pill.y + pill.h / 2
    const dx = pointer.x - cx, dy = pointer.y - cy
    const length = Math.hypot(dx, dy) || 1
    const force = mode === "hold" ? stretch / length : 0
    const h = dt / 4
    for (let i = 0; i < 4; i++) {
      pressV += (420 * ((pressed ? .96 : 1) - press) - 18 * pressV) * h
      press += pressV * h
      pull.vx += (360 * (dx * force * 8 - pull.x) - 16 * pull.vx) * h
      pull.vy += (360 * (dy * force * 22 - pull.y) - 16 * pull.vy) * h
      pull.x += pull.vx * h
      pull.y += pull.vy * h
    }
    if (Math.abs(press - 1) < 1e-4 && Math.abs(pressV) < 1e-3) { press = 1; pressV = 0 }
    const moving = Math.hypot(pull.x, pull.y, pull.vx, pull.vy) > .02
    if (!moving) pull.x = pull.y = pull.vx = pull.vy = 0
    const sx = press + Math.abs(pull.x) * .007 - Math.abs(pull.y) * .002
    const sy = press + Math.abs(pull.y) * .007 - Math.abs(pull.x) * .005
    face.style.transform = moving || press !== 1
      ? `translate(${pull.x * scale}px, ${pull.y * scale}px) scale(${sx}, ${sy})`
      : ""

    // Verlet integration, segment length constraints and bending stiffness.
    const gravity = 65, swayAmp = 5
    const taut = (st: Strand) => 1 + (st.slack - 1) * .25 * (1 - stretch)
    // the lines spread along the edge round the point nearest the pointer
    const spreadPx = Math.max(14, Math.min(pill.w * 0.3, D * 0.4 + 14)) * (seeking ? 0.65 : 1)
    let alive = 0
    for (const st of list) {
      const target = fireS + st.spread * spreadPx
      st.s += loopDiff(st.s, target) * Math.min(1, dt * (mode === "snap" ? 1.5 : 6))
      const root = at(st.s)
      // Apply the face transform to each strand's attachment point.
      const rx = cx + pull.x + (root.x - cx - root.nx * 2.6) * sx
      const ry = cy + pull.y + (root.y - cy - root.ny * 2.6) * sy
      const pinTip = mode !== "snap"
      if (seeking) {
        // nothing leaves the button yet: the spider sense does the warning (drawn below)
        st.ex = rx
        st.ey = ry
        st.seg = 0.01
      } else if (holding) {
        const progress = 1 - Math.pow(1 - grow, 3)
        const angle = st.spread * Math.PI
        st.ex = rx + (pointer.x + 6 * Math.cos(angle) - rx) * progress
        st.ey = ry + (pointer.y + 6 * Math.sin(angle) - ry) * progress
        st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * taut(st)) / (NP - 1)
      } else {
        st.seg *= Math.exp(-dt * 5.5) // reel back in
        if (st.seg * (NP - 1) > 1.5) alive++
      }
      const damp = mode === "snap" ? .86 : .92
      const flutter = Math.sin(time * (36 + 36 * stretch) + st.phase) * 5800 * stretch ** 2
      for (let i = 1; i < NP; i++) {
        const vx = (st.x[i] - st.px[i]) * damp, vy = (st.y[i] - st.py[i]) * damp
        st.px[i] = st.x[i]; st.py[i] = st.y[i]
        const mid = Math.sin((i / (NP - 1)) * Math.PI)
        const wx = Math.sin(time * 1.6 + st.phase + i * 0.55) * swayAmp * mid
        const wy = Math.cos(time * 1.3 + st.phase * 1.3 + i * 0.45) * swayAmp * mid
        st.x[i] += vx + (wx - dy / length * flutter * mid) * dt * dt
        st.y[i] += vy + (gravity + wy + dx / length * flutter * mid) * dt * dt
      }
      st.x[0] = st.px[0] = rx; st.y[0] = st.py[0] = ry
      if (pinTip) { st.x[NP - 1] = st.ex; st.y[NP - 1] = st.ey }
      const len = Math.max(0.01, st.seg)
      for (let it = 0; it < 14; it++) {
        for (let i = 0; i < NP - 1; i++) {
          const dx = st.x[i + 1] - st.x[i], dy = st.y[i + 1] - st.y[i]
          const d = Math.hypot(dx, dy) || 0.0001
          const diff = (d - len) / d
          const a = i === 0 ? 0 : 0.5, b = pinTip && i + 1 === NP - 1 ? 0 : i === 0 ? 1 : 0.5
          const m = a + b || 1
          st.x[i] += dx * diff * (a / m); st.y[i] += dy * diff * (a / m)
          st.x[i + 1] -= dx * diff * (b / m); st.y[i + 1] -= dy * diff * (b / m)
        }
      }
      // a little bending stiffness, so a thread curves instead of folding into kinks
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < NP - 1; i++) {
          st.x[i] += ((st.x[i - 1] + st.x[i + 1]) / 2 - st.x[i]) * 0.22
          st.y[i] += ((st.y[i - 1] + st.y[i + 1]) / 2 - st.y[i]) * 0.22
        }
      }
      if (!Number.isFinite(st.x[NP - 1])) { st.x.fill(rx); st.y.fill(ry); st.px.fill(rx); st.py.fill(ry) }
    }
    if (mode === "snap" && alive === 0) { mode = "idle"; list = []; webs = [] }
    const thin = 1 - .3 * stretch

    wrap = mode === "hold" ? Math.min(1, wrap + dt / .6) : 0

    ctx.clearRect(0, 0, pill.w + PAD * 2, pill.h + PAD * 2)
    ctx.strokeStyle = document.documentElement.classList.contains("dark") ? "#fff" : "#000"
    const ink = (width: number, alpha = 1) => {
      ctx.globalAlpha = alpha
      ctx.lineWidth = width
      ctx.stroke()
    }
    const tingle = seeking ? seekF : 0
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    if (tingle > 0.02) {
      // Short zigzags flickering out from the button on the side the pointer is coming
      // from, fanned across 140 degrees: longer and brighter the closer it gets.
      const toward = Math.atan2(dy, dx)
      const n = 7
      for (let k = 0; k < n; k++) {
        const a = toward + ((k / (n - 1)) * 2 - 1) * 1.22
        const ca = Math.cos(a), sa = Math.sin(a)
        // start just off the pill's edge (an ellipse round it is close enough)
        const off = 10
        const r0x = pill.w / 2 + off, r0y = pill.h / 2 + off
        const flick = 0.75 + 0.25 * Math.sin(time * 31 + k * 2.3)
        const len = (10 + 20 * tingle) * flick
        const bx = cx + ca * r0x, by = cy + sa * r0y
        ctx.beginPath()
        ctx.moveTo(bx, by)
        for (let z = 1; z <= 4; z++) {
          const t = (z / 4) * len, side = (z % 2 ? 1 : -1) * 3.2 * (z < 4 ? 1 : 0)
          ctx.lineTo(bx + ca * t - sa * side, by + sa * t + ca * side)
        }
        ink(2, Math.min(1, .25 + .85 * tingle))
      }
    }
    if (list.length && !seeking) {
      // every line is drawn, from where it leaves the button to where it sticks
      for (const st of list) {
        ctx.beginPath()
        ctx.moveTo(st.x[0], st.y[0])
        for (let i = 1; i < NP - 1; i++) ctx.quadraticCurveTo(st.x[i], st.y[i], (st.x[i] + st.x[i + 1]) / 2, (st.y[i] + st.y[i + 1]) / 2)
        ctx.lineTo(st.x[NP - 1], st.y[NP - 1])
        ink((st.hair ? .7 : 1.5 * st.width) * thin, .95)
      }
      if (holding) {
        // the net between neighbouring threads, each cross thread sagging a little
        for (const [a, b, i, j, kink] of webs) {
          const As = list[a], Bs = list[b]
          if (!As || !Bs) continue
          ctx.beginPath()
          ctx.moveTo(As.x[i], As.y[i])
          ctx.quadraticCurveTo((As.x[i] + Bs.x[j]) / 2 + kink * 0.3, (As.y[i] + Bs.y[j]) / 2 + Math.abs(kink) * 0.8, Bs.x[j], Bs.y[j])
          ink(.6, .7)
        }
      }
    }

    // The browser draws the user's own cursor above this web, centered on its hotspot.
    if (present && wrap > .01 && splat.length) {
      const e = wrap * wrap * (3 - 2 * wrap)
      const mx = pointer.x, my = pointer.y
      const R = 7 + e * 17
      const spokes = splat.map(([j, l], k) => {
        const a = (k / splat.length) * Math.PI * 2 + j
        return [mx + Math.cos(a) * R * l, my + Math.sin(a) * R * l]
      })
      ctx.beginPath()
      for (const [x, y] of spokes) { ctx.moveTo(mx, my); ctx.lineTo(x, y) }
      ink(.95)
      for (const f of [0.38, 0.7, 1]) {
        if (f > 0.4 + e) continue
        ctx.beginPath()
        spokes.forEach(([x, y], k) => {
          const [nx, ny] = spokes[(k + 1) % spokes.length]
          const ax = mx + (x - mx) * f, ay = my + (y - my) * f
          const bx = mx + (nx - mx) * f, by = my + (ny - my) * f
          // each ring sags toward the middle between two spokes
          const sx = mx + ((ax + bx) / 2 - mx) * 0.78, sy = my + ((ay + by) / 2 - my) * 0.78
          if (k === 0) ctx.moveTo(ax, ay)
          ctx.quadraticCurveTo(sx, sy, bx, by)
        })
        ink(.75)
      }
    }

    raf = present || moving || mode !== "idle" || press !== 1 || pressed ? requestAnimationFrame(draw) : 0
  }

  const wake = () => {
    if (raf) return
    prev = performance.now()
    raf = requestAnimationFrame(draw)
  }
  const leave = () => {
    present = false
    pressed = false
  }
  const follow = (event: PointerEvent) => {
    const target = event.target
    if (event.pointerType === "touch" || !(target instanceof Element) || btn.closest("[inert]")) return leave()
    if (!btn.contains(target) && target.closest("button, a, input, select, textarea, [role=button]")) return leave()
    const rect = btn.getBoundingClientRect()
    const range = mode === "hold" || mode === "grow" ? RELEASE : SENSE
    if (!rect.width || rect.bottom <= 0 || rect.top >= window.innerHeight ||
      event.clientY > rect.bottom + range || event.clientY < rect.top - range ||
      event.clientX < rect.left - range || event.clientX > rect.right + range) return leave()
    if (!raf) fit()
    pointer.x = PAD + (event.clientX - rect.left) * pill.w / rect.width
    pointer.y = PAD + (event.clientY - rect.top) * pill.h / rect.height
    if (nearest(pointer.x, pointer.y).dist > range) return leave()
    present = true
    wake()
  }

  const controller = new AbortController()
  const { signal } = controller
  const pressDown = () => {
    if (!raf) fit()
    pressed = true
    wake()
  }
  const pressUp = () => { pressed = false }
  window.addEventListener("pointermove", follow, { signal })
  window.addEventListener("blur", leave, { signal })
  window.addEventListener("scroll", leave, { signal })
  window.addEventListener("resize", leave, { signal })
  document.documentElement.addEventListener("pointerleave", leave, { signal })
  btn.addEventListener("pointerdown", pressDown, { signal })
  window.addEventListener("pointerup", pressUp, { signal })
  window.addEventListener("pointercancel", pressUp, { signal })
  btn.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") pressDown()
  }, { signal })
  btn.addEventListener("keyup", pressUp, { signal })
  btn.addEventListener("blur", pressUp, { signal })

  return () => {
    controller.abort()
    cancelAnimationFrame(raf)
    leave()
    face.style.transform = ""
    canvas.width = 0
  }
}
