export interface Passenger {
  id: string
  name: string
}

export interface Stop {
  id: string
  address: string
  lat: number
  lng: number
  passengers: Passenger[]
  order: number
}

export interface Route {
  id: string
  name: string
  stops: Stop[]
  totalDistance: number
  totalDuration: number
  routeGeometry?: [number, number][]
}

export interface RouteStats {
  totalKm: string
  totalMinutes: number
  totalPassengers: number
  totalStops: number
}
