// Generuje rysunki zastępcze kart ćwiczeń (spec, rozdz. 7) do public/exercises/.
// Para A/B o identycznym kadrze: na A segment konturem, na B ten sam segment
// wypełniony kolorem primary ze strzałką. Dla kart z odbiciem lustrzanym
// powstają też pliki strony prawej (-p), w których napis nie jest odwrócony.
// Uruchomienie: node scripts/rysunki-zastepcze.mjs
import { mkdirSync, writeFileSync } from "node:fs"

const W = 320
const H = 200
const PRIMARY = "#0069c6" // --primary z app/globals.css w sRGB
const BODY = "#a3a3a3"
const INK = "#262626"

const rad = (deg) => (deg * Math.PI) / 180
const end = ([x, y], len, deg) => [x + len * Math.cos(rad(deg)), y + len * Math.sin(rad(deg))]
const line = (a, b, color, w) =>
  `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`
const circle = (c, r, fill, stroke = "none", sw = 0) =>
  `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`

// Szablony sylwetek: części jako odcinki [punkt, długość, kąt] i głowa.
const TEMPLATES = {
  plecy: {
    support: `<rect x="30" y="128" width="260" height="14" rx="4" fill="#e5e5e5"/>`,
    parts: {
      head: { joint: [74, 112], len: 8, deg: 180, head: 15 },
      trunk: { joint: [180, 112], len: 100, deg: 180 },
      arm: { joint: [100, 108], len: 70, deg: 0 },
      leg: { joint: [180, 114], len: 100, deg: 0 },
    },
  },
  bok: {
    support: `<rect x="30" y="140" width="260" height="14" rx="4" fill="#e5e5e5"/>`,
    parts: {
      head: { joint: [78, 108], len: 8, deg: 180, head: 15 },
      trunk: { joint: [180, 116], len: 100, deg: 185 },
      arm: { joint: [100, 112], len: 60, deg: 45 },
      leg: { joint: [180, 120], len: 100, deg: 8 },
    },
  },
  siad: {
    support: `<rect x="120" y="138" width="90" height="12" rx="4" fill="#e5e5e5"/><rect x="112" y="70" width="12" height="80" rx="4" fill="#e5e5e5"/>`,
    parts: {
      head: { joint: [140, 62], len: 8, deg: 270, head: 15 },
      trunk: { joint: [140, 130], len: 66, deg: 270 },
      arm: { joint: [140, 76], len: 54, deg: 75 },
      leg: { joint: [140, 130], len: 66, deg: 0, shin: 50 },
    },
  },
}

function drawPart(part, color, w) {
  const tip = end(part.joint, part.len, part.deg)
  let svg = ""
  if (part.head) {
    svg += line(part.joint, tip, color, 10)
    svg += circle(end(part.joint, part.len + part.head, part.deg), part.head, color)
  } else {
    svg += line(part.joint, tip, color, w)
    if (part.shin) svg += line(tip, end(tip, part.shin, part.deg + 90), color, w)
  }
  return svg
}

function outlinePart(part) {
  // Kontur: gruba ciemna linia i węższa biała w środku.
  const tip = end(part.joint, part.len, part.deg)
  if (part.head) {
    const c = end(part.joint, part.len + part.head, part.deg)
    return line(part.joint, tip, INK, 12) + line(part.joint, tip, "#fff", 6) + circle(c, part.head, "#fff", INK, 3)
  }
  let svg = line(part.joint, tip, INK, 16) + line(part.joint, tip, "#fff", 10)
  if (part.shin) {
    const foot = end(tip, part.shin, part.deg + 90)
    svg += line(tip, foot, INK, 16) + line(tip, foot, "#fff", 10)
  }
  return svg
}

function arrow(part, deltaDeg) {
  const r = part.len * 0.75 + (part.head ? part.head : 0)
  const a0 = part.deg
  const a1 = part.deg + deltaDeg
  const p0 = end(part.joint, r, a0)
  const p1 = end(part.joint, r, a1)
  const sweep = deltaDeg > 0 ? 1 : 0
  const tangent = a1 + (deltaDeg > 0 ? 90 : -90)
  const h1 = end(p1, 10, tangent + 150)
  const h2 = end(p1, 10, tangent - 150)
  return `<path d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" fill="none" stroke="${PRIMARY}" stroke-width="3" stroke-dasharray="6 4"/>` +
    `<path d="M${h1[0].toFixed(1)} ${h1[1].toFixed(1)} L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}" fill="none" stroke="${PRIMARY}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
}

function chest(frame, template) {
  // Oddech: klatka piersiowa jako elipsa; na B większa i wypełniona.
  const t = TEMPLATES[template].parts.trunk
  const c = end(t.joint, t.len * 0.65, t.deg)
  const vertical = template === "siad"
  const [rx, ry] = frame === "a" ? [vertical ? 14 : 22, vertical ? 22 : 14] : [vertical ? 20 : 28, vertical ? 28 : 20]
  if (frame === "a") return `<ellipse cx="${c[0]}" cy="${c[1]}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="3"/>`
  const up = vertical ? [c[0] + 36, c[1]] : [c[0], c[1] - 36]
  const tip = vertical ? [c[0] + 52, c[1]] : [c[0], c[1] - 52]
  return `<ellipse cx="${c[0]}" cy="${c[1]}" rx="${rx}" ry="${ry}" fill="${PRIMARY}"/>` + line(up, tip, PRIMARY, 3) +
    (vertical
      ? `<path d="M${tip[0] - 8} ${tip[1] - 7} L${tip[0]} ${tip[1]} L${tip[0] - 8} ${tip[1] + 7}" fill="none" stroke="${PRIMARY}" stroke-width="3"/>`
      : `<path d="M${tip[0] - 7} ${tip[1] + 8} L${tip[0]} ${tip[1]} L${tip[0] + 7} ${tip[1] + 8}" fill="none" stroke="${PRIMARY}" stroke-width="3"/>`)
}

function figure(template, segment, delta, frame) {
  const t = TEMPLATES[template]
  let svg = t.support
  const highlighted = segment === "chest" ? null : t.parts[segment]
  const hidden = new Set(segment === "trunk" ? ["trunk", "head", "arm"] : [segment])
  for (const [name, part] of Object.entries(t.parts)) {
    if (!hidden.has(name)) svg += drawPart(part, BODY, 14)
  }
  if (segment === "chest") {
    svg += chest(frame, template)
  } else if (segment === "trunk") {
    // Tułów porusza się razem z głową.
    const trunk = highlighted
    const moved = frame === "a" ? trunk : { ...trunk, deg: trunk.deg + delta }
    const neck = end(moved.joint, moved.len, moved.deg)
    const head = { joint: neck, len: 6, deg: moved.deg, head: 15 }
    svg += frame === "a" ? outlinePart(moved) + outlinePart(head) : drawPart(moved, PRIMARY, 16) + drawPart(head, PRIMARY, 16) + arrow(trunk, delta)
  } else if (frame === "a") {
    svg += outlinePart(highlighted)
  } else {
    svg += drawPart({ ...highlighted, deg: highlighted.deg + delta }, PRIMARY, 16) + arrow(highlighted, delta)
  }
  return svg
}

function file(id, template, segment, delta, frame, mirrored) {
  const fig = figure(template, segment, delta, frame)
  const body = mirrored ? `<g transform="translate(${W} 0) scale(-1 1)">${fig}</g>` : fig
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Rysunek zastępczy ${id} ${frame.toUpperCase()}">
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#ffffff" stroke="#d4d4d4" stroke-width="2"/>
${body}
<text x="14" y="26" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#525252">Rysunek zastępczy</text>
<text x="${W - 14}" y="26" text-anchor="end" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="${frame === "b" ? PRIMARY : "#525252"}">${frame.toUpperCase()}${mirrored ? " · P" : ""}</text>
<text x="14" y="${H - 12}" font-family="system-ui, sans-serif" font-size="11" fill="#737373">${id}</text>
</svg>
`
}

// id: szablon, segment, kąt ruchu na B, czy strona prawa przez odbicie
const CARDS = {
  c001: ["plecy", "arm", -70, true],
  c002: ["plecy", "leg", -35, true],
  c003: ["plecy", "head", -35, false],
  c004: ["plecy", "chest", 0, false],
  c005: ["bok", "leg", -30, true],
  c006: ["bok", "trunk", 15, false],
  c007: ["siad", "arm", -80, true],
  c008: ["siad", "trunk", -20, false],
  c009: ["siad", "leg", -60, true],
  c010: ["siad", "head", 30, false],
}

const dir = new URL("../public/exercises/", import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [id, [template, segment, delta, mirror]] of Object.entries(CARDS)) {
  for (const frame of ["a", "b"]) {
    writeFileSync(new URL(`${id}-${frame}.svg`, dir), file(id, template, segment, delta, frame, false))
    if (mirror) writeFileSync(new URL(`${id}-${frame}-p.svg`, dir), file(id, template, segment, delta, frame, true))
  }
}
console.log("ok")
