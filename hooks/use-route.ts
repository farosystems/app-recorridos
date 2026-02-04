'use client'

import { useState, useCallback, useEffect } from 'react'
import type { Stop, Passenger, RouteStats } from '@/lib/types'
import { calculateRoute, geocodeAddress } from '@/lib/route-service'

export function useRoute() {
  const [stops, setStops] = useState<Stop[]>([])
  const [routeGeometry, setRouteGeometry] = useState<[number, number][]>([])
  const [stats, setStats] = useState<RouteStats>({
    totalKm: '0',
    totalMinutes: 0,
    totalPassengers: 0,
    totalStops: 0
  })
  const [isCalculating, setIsCalculating] = useState(false)

  const updateStats = useCallback(async (currentStops: Stop[]) => {
    const totalPassengers = currentStops.reduce((sum, stop) => sum + stop.passengers.length, 0)
    
    setStats(prev => ({
      ...prev,
      totalPassengers,
      totalStops: currentStops.length
    }))

    if (currentStops.length >= 2) {
      setIsCalculating(true)
      const result = await calculateRoute(currentStops)
      if (result) {
        setRouteGeometry(result.geometry)
        setStats(prev => ({
          ...prev,
          totalKm: result.distance.toFixed(2),
          totalMinutes: Math.round(result.duration)
        }))
      }
      setIsCalculating(false)
    } else {
      setRouteGeometry([])
      setStats(prev => ({
        ...prev,
        totalKm: '0',
        totalMinutes: 0
      }))
    }
  }, [])

  const addStop = useCallback(async (address: string, passengers: Passenger[], coords?: { lat: number; lng: number }) => {
    let location = coords
    
    if (!location) {
      location = await geocodeAddress(address)
    }
    
    if (!location) {
      throw new Error('No se pudo encontrar la dirección')
    }

    const newStop: Stop = {
      id: crypto.randomUUID(),
      address,
      lat: location.lat,
      lng: location.lng,
      passengers,
      order: stops.length
    }

    const newStops = [...stops, newStop]
    setStops(newStops)
    await updateStats(newStops)
    
    return newStop
  }, [stops, updateStats])

  const removeStop = useCallback(async (stopId: string) => {
    const newStops = stops
      .filter(s => s.id !== stopId)
      .map((s, index) => ({ ...s, order: index }))
    
    setStops(newStops)
    await updateStats(newStops)
  }, [stops, updateStats])

  const updateStop = useCallback(async (stopId: string, updates: Partial<Stop>) => {
    const newStops = stops.map(s => 
      s.id === stopId ? { ...s, ...updates } : s
    )
    setStops(newStops)
    await updateStats(newStops)
  }, [stops, updateStats])

  const reorderStops = useCallback(async (fromIndex: number, toIndex: number) => {
    const newStops = [...stops]
    const [movedItem] = newStops.splice(fromIndex, 1)
    newStops.splice(toIndex, 0, movedItem)
    
    const reorderedStops = newStops.map((s, index) => ({ ...s, order: index }))
    setStops(reorderedStops)
    await updateStats(reorderedStops)
  }, [stops, updateStats])

  const clearRoute = useCallback(() => {
    setStops([])
    setRouteGeometry([])
    setStats({
      totalKm: '0',
      totalMinutes: 0,
      totalPassengers: 0,
      totalStops: 0
    })
  }, [])

  return {
    stops,
    routeGeometry,
    stats,
    isCalculating,
    addStop,
    removeStop,
    updateStop,
    reorderStops,
    clearRoute
  }
}
