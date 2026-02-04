'use client'

import type { Stop, RouteStats } from './types'

// --- Mapa estático usando tiles de OpenStreetMap ---

function lng2tile(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * Math.pow(2, zoom)
}

function lat2tile(lat: number, zoom: number): number {
  const latRad = (lat * Math.PI) / 180
  return (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * Math.pow(2, zoom)
}

function latlngToPixel(lat: number, lng: number, minTileX: number, minTileY: number, zoom: number): { x: number; y: number } {
  const x = (lng2tile(lng, zoom) - minTileX) * 256
  const y = (lat2tile(lat, zoom) - minTileY) * 256
  return { x, y }
}

function chooseBestZoom(stops: Stop[], mapWidth: number, mapHeight: number): number {
  if (stops.length === 0) return 12
  const lats = stops.map(s => s.lat)
  const lngs = stops.map(s => s.lng)
  const minLat = Math.min(...lats), maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs)

  for (let zoom = 16; zoom >= 4; zoom--) {
    const tileMinX = Math.floor(lng2tile(minLng, zoom))
    const tileMaxX = Math.ceil(lng2tile(maxLng, zoom))
    const tileMinY = Math.floor(lat2tile(maxLat, zoom)) // lat invertido
    const tileMaxY = Math.ceil(lat2tile(minLat, zoom))

    const tilesW = tileMaxX - tileMinX
    const tilesH = tileMaxY - tileMinY

    if (tilesW * 256 <= mapWidth && tilesH * 256 <= mapHeight) {
      return zoom
    }
  }
  return 4
}

async function renderStaticMap(stops: Stop[], routeGeometry: [number, number][], width: number, height: number): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  if (stops.length === 0) {
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(0, 0, width, height)
    return canvas.toDataURL()
  }

  const zoom = chooseBestZoom(stops, width, height)

  const lats = stops.map(s => s.lat)
  const lngs = stops.map(s => s.lng)
  const minLat = Math.min(...lats), maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs)

  // Centrar el mapa añadiendo un poco de márgenes en tiles
  const tileMinX = Math.floor(lng2tile(minLng, zoom)) - 1
  const tileMaxX = Math.ceil(lng2tile(maxLng, zoom)) + 1
  const tileMinY = Math.floor(lat2tile(maxLat, zoom)) - 1
  const tileMaxY = Math.ceil(lat2tile(minLat, zoom)) + 1

  const totalTilesW = tileMaxX - tileMinX
  const totalTilesH = tileMaxY - tileMinY
  const mapPixelW = totalTilesW * 256
  const mapPixelH = totalTilesH * 256

  // Offset para centrar el mapa en el canvas
  const offsetX = (width - mapPixelW) / 2
  const offsetY = (height - mapPixelH) / 2

  // Cargar tiles en paralelo
  const tilePromises: Promise<void>[] = []
  for (let tx = tileMinX; tx < tileMaxX; tx++) {
    for (let ty = tileMinY; ty < tileMaxY; ty++) {
      tilePromises.push(new Promise<void>((resolve) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        // Usar subdominio s para distribuir carga
        const s = ['a', 'b', 'c'][(tx + ty) % 3]
        img.src = `https://${s}.tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`
        img.onload = () => {
          ctx.drawImage(img, offsetX + (tx - tileMinX) * 256, offsetY + (ty - tileMinY) * 256, 256, 256)
          resolve()
        }
        img.onerror = () => resolve()
      }))
    }
  }
  await Promise.all(tilePromises)

  // Helper para convertir lat/lng a pixel en el canvas
  const toPixel = (lat: number, lng: number) => {
    const p = latlngToPixel(lat, lng, tileMinX, tileMinY, zoom)
    return { x: p.x + offsetX, y: p.y + offsetY }
  }

  // Dibujar línea de ruta
  if (routeGeometry.length > 1) {
    ctx.beginPath()
    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const first = toPixel(routeGeometry[0][0], routeGeometry[0][1])
    ctx.moveTo(first.x, first.y)
    for (let i = 1; i < routeGeometry.length; i++) {
      const p = toPixel(routeGeometry[i][0], routeGeometry[i][1])
      ctx.lineTo(p.x, p.y)
    }
    ctx.stroke()
  }

  // Dibujar marcadores
  stops.forEach((stop, index) => {
    const p = toPixel(stop.lat, stop.lng)

    // Sombra
    ctx.beginPath()
    ctx.arc(p.x, p.y + 3, 14, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(59, 130, 246, 0.3)'
    ctx.fill()

    // Círculo principal
    ctx.beginPath()
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2)
    const grad = ctx.createRadialGradient(p.x - 3, p.y - 3, 2, p.x, p.y, 14)
    grad.addColorStop(0, '#60a5fa')
    grad.addColorStop(1, '#1d4ed8')
    ctx.fillStyle = grad
    ctx.fill()

    // Borde blanco
    ctx.beginPath()
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2)
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 3
    ctx.stroke()

    // Número
    ctx.fillStyle = 'white'
    ctx.font = 'bold 12px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((index + 1).toString(), p.x, p.y)
  })

  // Atribución de OSM
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillRect(0, height - 22, width, 22)
  ctx.fillStyle = '#666'
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('© OpenStreetMap contributors', 4, height - 11)

  return canvas.toDataURL('image/png')
}

// --- Generación del HTML de impresión ---

function buildPrintHTML(stops: Stop[], stats: RouteStats, mapDataUrl: string): string {
  const fecha = new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  const stopsRows = stops.map((stop, index) => `
    <tr>
      <td style="text-align:center; font-weight:700; color:#1d4ed8;">${index + 1}</td>
      <td>${stop.address}</td>
      <td>${stop.passengers.map(p => p.name).join(', ')}</td>
      <td style="text-align:center;">${stop.passengers.length}</td>
    </tr>
  `).join('')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Recorrido - Rutas Municipales</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #1e293b;
      padding: 32px 40px;
      background: #fff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #1d4ed8;
      padding-bottom: 12px;
      margin-bottom: 24px;
    }
    .header-left h1 {
      font-size: 22px;
      color: #1d4ed8;
      margin-bottom: 2px;
    }
    .header-left p { font-size: 13px; color: #64748b; }
    .header-right { font-size: 13px; color: #64748b; text-align: right; }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .stat-card {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      text-align: center;
    }
    .stat-card .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .stat-card .value { font-size: 20px; font-weight: 700; }
    .stat-card.dist .value { color: #2563eb; }
    .stat-card.time .value { color: #16a34a; }
    .stat-card.pass .value { color: #d97706; }
    .stat-card.stops .value { color: #dc2626; }
    .map-container {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      margin-bottom: 24px;
    }
    .map-container img { width: 100%; display: block; }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      color: #1d4ed8;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th {
      background: #1d4ed8;
      color: white;
      padding: 10px 12px;
      text-align: left;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    th:first-child, td:first-child { text-align: center; width: 48px; }
    th:last-child, td:last-child { text-align: center; width: 80px; }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .footer {
      margin-top: 32px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #94a3b8;
    }
    @media print {
      body { padding: 20px 28px; }
      @page { margin: 12mm; size: A4; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-left">
      <h1>&#x1F68C; Rutas Municipales</h1>
      <p>Gestión de transporte escolar</p>
    </div>
    <div class="header-right">
      <strong>Fecha:</strong> ${fecha}<br/>
      <strong>Hora de generación:</strong> ${new Date().toLocaleTimeString('es-AR')}
    </div>
  </div>

  <div class="stats-row">
    <div class="stat-card dist">
      <div class="label">Distancia</div>
      <div class="value">${stats.totalKm} km</div>
    </div>
    <div class="stat-card time">
      <div class="label">Tiempo est.</div>
      <div class="value">${stats.totalMinutes} min</div>
    </div>
    <div class="stat-card pass">
      <div class="label">Pasajeros</div>
      <div class="value">${stats.totalPassengers}</div>
    </div>
    <div class="stat-card stops">
      <div class="label">Paradas</div>
      <div class="value">${stats.totalStops}</div>
    </div>
  </div>

  <div class="map-container">
    <img src="${mapDataUrl}" alt="Mapa del recorrido" />
  </div>

  <div class="section-title">Detalle de paradas</div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Dirección</th>
        <th>Pasajeros</th>
        <th>Cantidad</th>
      </tr>
    </thead>
    <tbody>
      ${stopsRows}
    </tbody>
  </table>

  <div class="footer">
    <span>Desarrollado por <a href="https://www.linkedin.com/in/facundo-diaz-1a23282b6/" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;">Facundo Díaz</a> · <a href="mailto:facundodiaz2727@gmail.com" style="color:#1d4ed8;">facundodiaz2727@gmail.com</a></span>
    <span>Rutas Municipales — Gestión de transporte escolar</span>
  </div>
</body>
</html>`
}

// --- Función principal exportada ---

export async function printRoute(stops: Stop[], stats: RouteStats, routeGeometry: [number, number][]): Promise<void> {
  if (stops.length === 0) return

  const mapDataUrl = await renderStaticMap(stops, routeGeometry, 680, 360)
  const html = buildPrintHTML(stops, stats, mapDataUrl)

  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const printWindow = window.open(url, '_blank')
  if (!printWindow) {
    URL.revokeObjectURL(url)
    return
  }

  printWindow.onload = () => {
    printWindow.print()
    printWindow.close()
    URL.revokeObjectURL(url)
  }
}
