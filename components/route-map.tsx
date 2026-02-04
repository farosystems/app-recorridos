'use client'

import { useEffect, useRef, useState } from 'react'
import type { Stop } from '@/lib/types'
import type L from 'leaflet'

interface RouteMapProps {
  stops: Stop[]
  routeGeometry: [number, number][]
  onMapClick?: (lat: number, lng: number) => void
}

export function RouteMap({ stops, routeGeometry, onMapClick }: RouteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const leafletRef = useRef<typeof L | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.Marker[]>([])
  const polylineRef = useRef<L.Polyline | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || mapInstanceRef.current) return

    const loadLeaflet = async () => {
      if (!mapRef.current || mapInstanceRef.current) return

      const L = (await import('leaflet')).default
      await import('leaflet/dist/leaflet.css')
      leafletRef.current = L

      const map = L.map(mapRef.current).setView([-34.6037, -58.3816], 12)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map)

      if (onMapClick) {
        map.on('click', (e: L.LeafletMouseEvent) => {
          onMapClick(e.latlng.lat, e.latlng.lng)
        })
      }

      mapInstanceRef.current = map
      setIsLoaded(true)
    }

    loadLeaflet()

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
    }
  }, [onMapClick])

  useEffect(() => {
    const L = leafletRef.current
    if (!mapInstanceRef.current || !isLoaded || !L) return

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove())
    markersRef.current = []

    // Add new markers
    stops.forEach((stop, index) => {
      const markerIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="
          background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
          color: white;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.5);
          border: 3px solid white;
        ">${index + 1}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      })

      const marker = L.marker([stop.lat, stop.lng], { icon: markerIcon })
        .addTo(mapInstanceRef.current!)
        .bindPopup(`
          <div style="min-width: 200px;">
            <strong style="font-size: 14px;">Parada ${index + 1}</strong>
            <p style="margin: 8px 0 4px; color: #666; font-size: 12px;">${stop.address}</p>
            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #eee;">
              <strong style="font-size: 12px; color: #444;">Pasajeros (${stop.passengers.length}):</strong>
              <ul style="margin: 4px 0 0; padding-left: 16px; font-size: 12px;">
                ${stop.passengers.map(p => `<li>${p.name}</li>`).join('')}
              </ul>
            </div>
          </div>
        `)

      markersRef.current.push(marker)
    })

    // Fit bounds if there are stops
    if (stops.length > 0) {
      const bounds = L.latLngBounds(stops.map(s => [s.lat, s.lng]))
      mapInstanceRef.current?.fitBounds(bounds, { padding: [50, 50] })
    }
  }, [stops, isLoaded])

  useEffect(() => {
    const L = leafletRef.current
    if (!mapInstanceRef.current || !isLoaded || !L) return

    // Remove existing polyline
    if (polylineRef.current) {
      polylineRef.current.remove()
      polylineRef.current = null
    }

    // Draw new route
    if (routeGeometry.length > 0) {
      polylineRef.current = L.polyline(routeGeometry, {
        color: '#3b82f6',
        weight: 4,
        opacity: 0.8,
        smoothFactor: 1
      }).addTo(mapInstanceRef.current!)
    }
  }, [routeGeometry, isLoaded])

  return (
    <div className="relative h-full w-full rounded-xl overflow-hidden border border-border shadow-sm">
      <div ref={mapRef} className="h-full w-full" />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <span className="text-sm text-muted-foreground">Cargando mapa...</span>
          </div>
        </div>
      )}
    </div>
  )
}
