'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Stop } from '@/lib/types'
import { MapPin, Trash2, Users, GripVertical, ChevronUp, ChevronDown } from 'lucide-react'

interface StopsListProps {
  stops: Stop[]
  onRemoveStop: (id: string) => void
  onReorderStops: (fromIndex: number, toIndex: number) => void
}

export function StopsList({ stops, onRemoveStop, onReorderStops }: StopsListProps) {
  const moveStop = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex >= 0 && newIndex < stops.length) {
      onReorderStops(index, newIndex)
    }
  }

  if (stops.length === 0) {
    return (
      <Card className="border-0 shadow-lg bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            Recorrido
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <MapPin className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              No hay paradas en el recorrido
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              Agrega direcciones para comenzar
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-0 shadow-lg bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-lg">
            <MapPin className="h-5 w-5 text-primary" />
            Recorrido
          </span>
          <Badge variant="secondary" className="font-normal">
            {stops.length} {stops.length === 1 ? 'parada' : 'paradas'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px]">
          <div className="px-6 pb-6 space-y-3">
            {stops.map((stop, index) => (
              <div
                key={stop.id}
                className="group relative bg-secondary/50 rounded-xl p-4 transition-all hover:bg-secondary"
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-md">
                      {index + 1}
                    </div>
                    {index < stops.length - 1 && (
                      <div className="w-0.5 h-4 bg-border" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate pr-8">
                      {stop.address}
                    </p>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <div className="flex flex-wrap gap-1">
                        {stop.passengers.map((passenger) => (
                          <span
                            key={passenger.id}
                            className="text-xs bg-background px-2 py-0.5 rounded-full text-muted-foreground"
                          >
                            {passenger.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex flex-col">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => moveStop(index, 'up')}
                        disabled={index === 0}
                      >
                        <ChevronUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => moveStop(index, 'down')}
                        disabled={index === stops.length - 1}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => onRemoveStop(stop.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
