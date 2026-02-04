import { NextResponse } from 'next/server'

function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = []
  let index = 0
  let lat = 0
  let lng = 0

  while (index < encoded.length) {
    let shift = 0
    let result = 0
    let byte: number

    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)

    const dlat = result & 1 ? ~(result >> 1) : result >> 1
    lat += dlat

    shift = 0
    result = 0

    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)

    const dlng = result & 1 ? ~(result >> 1) : result >> 1
    lng += dlng

    points.push([lat / 1e5, lng / 1e5])
  }

  return points
}

async function fetchSegment(origin: number[], destination: number[], apiKey: string): Promise<{ distance: number; duration: number; geometry: [number, number][] }> {
  const response = await fetch(
    'https://api.openrouteservice.org/v2/directions/driving-car',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        coordinates: [origin, destination]
      })
    }
  )

  if (!response.ok) {
    const errorText = await response.text()
    console.error('OpenRouteService error:', errorText)
    throw new Error('Error al calcular la ruta')
  }

  const data = await response.json()

  if (!data.routes || data.routes.length === 0) {
    throw new Error('No se pudo calcular la ruta')
  }

  const route = data.routes[0]
  const { distance, duration } = route.summary
  const geometry = decodePolyline(route.geometry)

  return { distance, duration, geometry }
}

export async function POST(request: Request) {
  try {
    const { coordinates } = await request.json()

    if (!coordinates || coordinates.length < 2) {
      return NextResponse.json(
        { error: 'Se necesitan al menos 2 coordenadas' },
        { status: 400 }
      )
    }

    const apiKey = process.env.OPENROUTE_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key no configurada' },
        { status: 500 }
      )
    }

    let totalDistance = 0
    let totalDuration = 0
    let fullGeometry: [number, number][] = []

    for (let i = 0; i < coordinates.length - 1; i++) {
      const segment = await fetchSegment(coordinates[i], coordinates[i + 1], apiKey)
      totalDistance += segment.distance
      totalDuration += segment.duration
      fullGeometry = fullGeometry.concat(i === 0 ? segment.geometry : segment.geometry.slice(1))
    }

    return NextResponse.json({
      distance: totalDistance / 1000,
      duration: totalDuration / 60,
      geometry: fullGeometry
    })
  } catch (error) {
    console.error('Route calculation error:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
