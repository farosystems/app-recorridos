'use client'

import { Card } from '@/components/ui/card'
import type { RouteStats } from '@/lib/types'
import { Route, Clock, Users, MapPin, Loader2 } from 'lucide-react'

interface RouteStatsDisplayProps {
  stats: RouteStats
  isCalculating?: boolean
}

export function RouteStatsDisplay({ stats, isCalculating }: RouteStatsDisplayProps) {
  const statItems = [
    {
      icon: Route,
      label: 'Distancia',
      value: `${stats.totalKm} km`,
      color: 'text-blue-600 bg-blue-100'
    },
    {
      icon: Clock,
      label: 'Tiempo estimado',
      value: `${stats.totalMinutes} min`,
      color: 'text-emerald-600 bg-emerald-100'
    },
    {
      icon: Users,
      label: 'Pasajeros',
      value: stats.totalPassengers.toString(),
      color: 'text-amber-600 bg-amber-100'
    },
    {
      icon: MapPin,
      label: 'Paradas',
      value: stats.totalStops.toString(),
      color: 'text-rose-600 bg-rose-100'
    }
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {statItems.map((item) => (
        <Card key={item.label} className="p-4 border-0 shadow-lg bg-card">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${item.color}`}>
              <item.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">{item.label}</p>
              <div className="flex items-center gap-2">
                <p className="text-xl font-bold text-foreground">{item.value}</p>
                {isCalculating && (item.label === 'Distancia' || item.label === 'Tiempo estimado') && (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
