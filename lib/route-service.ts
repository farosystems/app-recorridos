import type { Stop } from './types'

export async function geocodeAddress(query: string): Promise<{ lat: number; lng: number } | null> {
  if (!query || query.length < 3) return null
  
  try {
    const searchQuery = query.toLowerCase().includes('argentina') 
      ? query 
      : `${query}, Argentina`
    
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=ar`,
      { 
        headers: { 
          'Accept': 'application/json',
          'User-Agent': 'MunicipalidadTransporte/1.0'
        } 
      }
    )
    
    if (!response.ok) return null
    
    const data = await response.json()
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      }
    }
    return null
  } catch (error) {
    console.error('Geocoding error:', error)
    return null
  }
}

export async function calculateRoute(stops: Stop[]): Promise<{
  distance: number
  duration: number
  geometry: [number, number][]
} | null> {
  if (stops.length < 2) return null
  
  try {
    const coordinates = stops.map(stop => [stop.lng, stop.lat])
    
    const response = await fetch('/api/calculate-route', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ coordinates })
    })
    
    const data = await response.json()

    if (!response.ok || data.error) {
      throw new Error(data.error || 'Route calculation failed')
    }
    
    return {
      distance: data.distance,
      duration: data.duration,
      geometry: data.geometry
    }
  } catch (error) {
    console.error('Route calculation error:', error)
    return null
  }
}

export async function searchAddress(query: string): Promise<Array<{ address: string; lat: number; lng: number }>> {
  if (!query || query.length < 3) return []
  
  // Usamos Nominatim (OpenStreetMap) que funciona mejor para Argentina
  try {
    const searchQuery = query.toLowerCase().includes('argentina') 
      ? query 
      : `${query}, Argentina`
    
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=6&addressdetails=1&countrycodes=ar`,
      { 
        headers: { 
          'Accept': 'application/json',
          'User-Agent': 'MunicipalidadTransporte/1.0'
        } 
      }
    )
    
    if (!response.ok) return []
    
    const data = await response.json()
    
    if (data && data.length > 0) {
      return data.map((item: { display_name: string; lat: string; lon: string }) => ({
        address: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon)
      }))
    }
    return []
  } catch {
    return []
  }
}
