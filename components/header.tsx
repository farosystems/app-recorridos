'use client'

import { Button } from '@/components/ui/button'
import { Bus, RotateCcw, Printer } from 'lucide-react'

interface HeaderProps {
  onClearRoute: () => void
  onPrint: () => void
  hasStops: boolean
}

export function Header({ onClearRoute, onPrint, hasStops }: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="max-w-[1800px] mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary text-primary-foreground">
            <Bus className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              Rutas Municipales
            </h1>
            <p className="text-sm text-muted-foreground">
              Gestión de transporte escolar
            </p>
          </div>
        </div>

        {hasStops && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onPrint} className="gap-2 bg-transparent">
              <Printer className="h-4 w-4" />
              Imprimir PDF
            </Button>
            <Button variant="outline" onClick={onClearRoute} className="gap-2 bg-transparent">
              <RotateCcw className="h-4 w-4" />
              Limpiar Recorrido
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
