export type Room = {
  id: number
  name: string
  capacity: number
  pricePerNight: number
}

export type Reservation = {
  id: number
  roomId: number
  guestName: string
  checkIn: string
  checkOut: string
  guests: number
}

export type AccountRole = 'customer' | 'staff' | 'admin'

export type Account = {
  id: number
  email: string
  role: AccountRole
  canAccessStaff: boolean
}

