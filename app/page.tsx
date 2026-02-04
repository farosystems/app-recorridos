'use client'

import { useState } from 'react'
import { Header } from '@/components/header'
import { RouteMap } from '@/components/route-map'
import { AddStopForm } from '@/components/add-stop-form'
import { StopsList } from '@/components/stops-list'
import { RouteStatsDisplay } from '@/components/route-stats'
import { useRoute } from '@/hooks/use-route'
import { printRoute } from '@/lib/print-route'
import type { Passenger } from '@/lib/types'

export default function Home() {
  const {
    stops,
    routeGeometry,
    stats,
    isCalculating,
    addStop,
    removeStop,
    reorderStops,
    clearRoute
  } = useRoute()

  const [isAddingStop, setIsAddingStop] = useState(false)

  const handleAddStop = async (address: string, passengers: Passenger[], coords?: { lat: number; lng: number }) => {
    setIsAddingStop(true)
    try {
      await addStop(address, passengers, coords)
    } finally {
      setIsAddingStop(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header onClearRoute={clearRoute} onPrint={() => printRoute(stops, stats, routeGeometry)} hasStops={stops.length > 0} />

      <main className="flex-1 p-4 lg:p-6">
        <div className="max-w-[1800px] mx-auto space-y-6">
          {/* Stats Section */}
          <RouteStatsDisplay stats={stats} isCalculating={isCalculating} />

          {/* Main Content */}
          <div className="grid lg:grid-cols-[400px,1fr] gap-6">
            {/* Sidebar */}
            <div className="space-y-6 order-2 lg:order-1">
              <AddStopForm onAddStop={handleAddStop} isLoading={isAddingStop} />
              <StopsList
                stops={stops}
                onRemoveStop={removeStop}
                onReorderStops={reorderStops}
              />
            </div>

            {/* Map */}
            <div className="h-[500px] lg:h-[calc(100vh-280px)] min-h-[400px] order-1 lg:order-2">
              <RouteMap stops={stops} routeGeometry={routeGeometry} />
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-3 px-6 mt-auto">
        <div className="max-w-[1800px] mx-auto flex items-center justify-center gap-1 text-xs text-muted-foreground">
          <span>Desarrollado por</span>
          <a
            href="https://www.linkedin.com/in/facundo-diaz-1a23282b6/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-medium"
          >
            Facundo Díaz
          </a>
          <span>·</span>
          <a
            href="mailto:facundodiaz2727@gmail.com"
            className="text-primary hover:underline"
          >
            facundodiaz2727@gmail.com
          </a>
        </div>
      </footer>
    </div>
  )
}
