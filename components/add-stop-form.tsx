'use client'

import React from "react"
import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { searchAddress } from '@/lib/route-service'
import type { Passenger } from '@/lib/types'
import { MapPin, UserPlus, X, Search, Loader2 } from 'lucide-react'

interface AddStopFormProps {
  onAddStop: (address: string, passengers: Passenger[], coords?: { lat: number; lng: number }) => Promise<void>
  isLoading?: boolean
}

export function AddStopForm({ onAddStop, isLoading }: AddStopFormProps) {
  const [address, setAddress] = useState('')
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [passengers, setPassengers] = useState<Passenger[]>([])
  const [newPassengerName, setNewPassengerName] = useState('')
  const [suggestions, setSuggestions] = useState<Array<{ address: string; lat: number; lng: number }>>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState('')
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleAddressChange = (value: string) => {
    setAddress(value)
    setSelectedCoords(null)
    setError('')

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (value.length >= 3) {
      setIsSearching(true)
      searchTimeoutRef.current = setTimeout(async () => {
        const results = await searchAddress(value)
        setSuggestions(results)
        setShowSuggestions(true)
        setIsSearching(false)
      }, 300)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }

  const handleSelectSuggestion = (suggestion: { address: string; lat: number; lng: number }) => {
    setAddress(suggestion.address)
    setSelectedCoords({ lat: suggestion.lat, lng: suggestion.lng })
    setShowSuggestions(false)
    setSuggestions([])
  }

  const handleAddPassenger = () => {
    if (!newPassengerName.trim()) return

    const newPassenger: Passenger = {
      id: crypto.randomUUID(),
      name: newPassengerName.trim()
    }

    setPassengers([...passengers, newPassenger])
    setNewPassengerName('')
  }

  const handleRemovePassenger = (id: string) => {
    setPassengers(passengers.filter(p => p.id !== id))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!address.trim()) {
      setError('Ingresa una dirección')
      return
    }

    if (passengers.length === 0) {
      setError('Agrega al menos un pasajero')
      return
    }

    try {
      await onAddStop(address, passengers, selectedCoords || undefined)
      setAddress('')
      setSelectedCoords(null)
      setPassengers([])
      setSuggestions([])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al agregar parada')
    }
  }

  return (
    <Card className="border-0 shadow-lg bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MapPin className="h-5 w-5 text-primary" />
          Agregar Parada
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="address" className="text-sm font-medium">
              Dirección
            </Label>
            <div className="relative" ref={suggestionsRef}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="address"
                  value={address}
                  onChange={(e) => handleAddressChange(e.target.value)}
                  placeholder="Buscar dirección..."
                  className="pl-10 pr-10"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
              
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-popover border rounded-lg shadow-lg overflow-hidden">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectSuggestion(suggestion)}
                      className="w-full px-4 py-3 text-left text-sm hover:bg-accent transition-colors flex items-start gap-3"
                    >
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-foreground">{suggestion.address}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {selectedCoords && (
              <p className="text-xs text-accent-foreground bg-accent/20 px-2 py-1 rounded inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Ubicación confirmada
              </p>
            )}
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Pasajeros</Label>
            
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  value={newPassengerName}
                  onChange={(e) => setNewPassengerName(e.target.value)}
                  placeholder="Nombre del niño/a"
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddPassenger())}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={handleAddPassenger}
                disabled={!newPassengerName.trim()}
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            </div>

            {passengers.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {passengers.map((passenger) => (
                  <Badge
                    key={passenger.id}
                    variant="secondary"
                    className="pl-3 pr-1 py-1.5 flex items-center gap-2 bg-secondary"
                  >
                    <span>{passenger.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePassenger(passenger.id)}
                      className="ml-1 p-1 rounded-full hover:bg-destructive/20 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={isLoading || !address.trim() || passengers.length === 0}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Agregando...
              </>
            ) : (
              <>
                <MapPin className="mr-2 h-4 w-4" />
                Agregar Parada
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
