import { useEffect, useMemo, useRef, useState } from 'react'
import type { CityItem, GameItem } from '../game/types'

type Coord = [number, number]

type Props = {
  countriesGeo: any
  cities: CityItem[]
  activeItem?: GameItem
  showLabels: boolean
  onGlobeClick: (lat: number, lng: number) => void
  feedback?: { clicked?: Coord; correct?: Coord }
}

const toRad = (d: number) => (d * Math.PI) / 180
const toDeg = (r: number) => (r * 180) / Math.PI

const project = (lat: number, lng: number, rotLon: number, rotLat: number, radius: number) => {
  const λ = toRad(lng)
  const φ = toRad(lat)
  const λ0 = toRad(rotLon)
  const φ0 = toRad(rotLat)
  const cosc = Math.sin(φ0) * Math.sin(φ) + Math.cos(φ0) * Math.cos(φ) * Math.cos(λ - λ0)
  const x = radius * Math.cos(φ) * Math.sin(λ - λ0)
  const y = radius * (Math.cos(φ0) * Math.sin(φ) - Math.sin(φ0) * Math.cos(φ) * Math.cos(λ - λ0))
  return { x, y, visible: cosc > 0 }
}

const invert = (x: number, y: number, rotLon: number, rotLat: number, radius: number): Coord | null => {
  const rho = Math.sqrt(x * x + y * y)
  if (rho > radius) return null
  const c = Math.asin(Math.min(1, rho / radius))
  const φ0 = toRad(rotLat)
  const λ0 = toRad(rotLon)
  const φ = Math.asin(Math.cos(c) * Math.sin(φ0) + (y * Math.sin(c) * Math.cos(φ0)) / (rho || 1))
  const λ =
    λ0 +
    Math.atan2(x * Math.sin(c), rho * Math.cos(φ0) * Math.cos(c) - y * Math.sin(φ0) * Math.sin(c))
  return [toDeg(φ), ((toDeg(λ) + 540) % 360) - 180]
}

export const GlobeView = ({ countriesGeo, cities, activeItem, showLabels, onGlobeClick, feedback }: Props) => {
  const ref = useRef<HTMLCanvasElement>(null)
  const [rotation, setRotation] = useState({ lon: 0, lat: 15 })
  const [zoom, setZoom] = useState(1)

  const size = { w: 860, h: 520 }
  const radius = 200 * zoom

  const visibleCities = useMemo(() => {
    const tier = zoom < 0.9 ? 0 : zoom < 1.2 ? 1 : zoom < 1.6 ? 2 : 3
    const rankCap = tier === 1 ? 2 : tier === 2 ? 4 : 6
    return cities.filter((x) => x.rank <= rankCap)
  }, [cities, zoom])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, size.w, size.h)

    const cx = size.w / 2
    const cy = size.h / 2

    ctx.fillStyle = '#081a2f'
    ctx.fillRect(0, 0, size.w, size.h)
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#0f2f54'
    ctx.fill()

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.clip()

    for (const feature of countriesGeo.features) {
      const polys = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
      ctx.strokeStyle = '#4f7aa8'
      ctx.fillStyle = '#163e66'
      ctx.lineWidth = 1
      for (const poly of polys) {
        const ring = poly[0]
        let started = false
        ctx.beginPath()
        for (const [lng, lat] of ring) {
          const p = project(lat, lng, rotation.lon, rotation.lat, radius)
          if (!p.visible) continue
          const x = cx + p.x
          const y = cy - p.y
          if (!started) {
            ctx.moveTo(x, y)
            started = true
          } else {
            ctx.lineTo(x, y)
          }
        }
        if (started) {
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }
    }

    const labels: Coord[] = []
    const pushLabel = (x: number, y: number, text: string, color: string) => {
      if (labels.some(([lx, ly]) => Math.hypot(lx - x, ly - y) < 16) || labels.length > 150) return
      labels.push([x, y])
      ctx.fillStyle = color
      ctx.font = '12px sans-serif'
      ctx.fillText(text, x + 4, y - 4)
    }

    if (showLabels) {
      for (const feature of countriesGeo.features) {
        const ring = feature.geometry.coordinates[0][0]
        const avg = ring.reduce((acc: number[], v: number[]) => [acc[0] + v[0], acc[1] + v[1]], [0, 0])
        const lng = avg[0] / ring.length
        const lat = avg[1] / ring.length
        const p = project(lat, lng, rotation.lon, rotation.lat, radius)
        if (p.visible) pushLabel(cx + p.x, cy - p.y, feature.properties.iso2, '#c7def7')
      }
      for (const city of visibleCities) {
        const p = project(city.lat, city.lng, rotation.lon, rotation.lat, radius)
        if (p.visible) pushLabel(cx + p.x, cy - p.y, city.name, '#f6f7ad')
      }
    }

    if (feedback?.clicked) {
      const p = project(feedback.clicked[0], feedback.clicked[1], rotation.lon, rotation.lat, radius)
      if (p.visible) {
        ctx.fillStyle = '#ff5555'
        ctx.beginPath(); ctx.arc(cx + p.x, cy - p.y, 5, 0, Math.PI * 2); ctx.fill()
      }
    }

    if (feedback?.correct) {
      const p = project(feedback.correct[0], feedback.correct[1], rotation.lon, rotation.lat, radius)
      if (p.visible) {
        ctx.fillStyle = '#44ff88'
        ctx.beginPath(); ctx.arc(cx + p.x, cy - p.y, 5, 0, Math.PI * 2); ctx.fill()
      }
    }

    if (activeItem?.type === 'city') {
      const p = project(activeItem.lat, activeItem.lng, rotation.lon, rotation.lat, radius)
      if (p.visible) {
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(cx + p.x, cy - p.y, 7, 0, Math.PI * 2); ctx.stroke()
      }
    }

    ctx.restore()
  }, [countriesGeo, visibleCities, rotation, zoom, showLabels, radius, activeItem, feedback])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let dragging = false
    let lastX = 0
    let lastY = 0

    const onDown = (ev: PointerEvent) => {
      dragging = true
      lastX = ev.clientX
      lastY = ev.clientY
    }
    const onMove = (ev: PointerEvent) => {
      if (!dragging) return
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      setRotation((r) => ({ lon: r.lon - dx * 0.4, lat: Math.max(-85, Math.min(85, r.lat + dy * 0.3)) }))
      lastX = ev.clientX
      lastY = ev.clientY
    }
    const onUp = () => {
      dragging = false
    }
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault()
      setZoom((z) => Math.max(0.7, Math.min(2.2, z - ev.deltaY * 0.001)))
    }
    const onClick = (ev: MouseEvent) => {
      if (dragging) return
      const rect = canvas.getBoundingClientRect()
      const x = ev.clientX - rect.left - size.w / 2
      const y = -(ev.clientY - rect.top - size.h / 2)
      const ll = invert(x, y, rotation.lon, rotation.lat, radius)
      if (ll) onGlobeClick(ll[0], ll[1])
    }

    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('click', onClick)
    return () => {
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('click', onClick)
    }
  }, [rotation.lon, rotation.lat, radius, onGlobeClick])

  return <canvas ref={ref} width={size.w} height={size.h} style={{ width: '100%', borderRadius: 10 }} />
}

export const pointInPolygon = (point: Coord, ring: Coord[]) => {
  const [py, px] = point
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i]
    const [yj, xj] = ring[j]
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

export const centroid = (ring: number[][]): Coord => {
  const sum = ring.reduce((acc, [lng, lat]) => [acc[0] + lat, acc[1] + lng], [0, 0])
  return [sum[0] / ring.length, sum[1] / ring.length]
}
