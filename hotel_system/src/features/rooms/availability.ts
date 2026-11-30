import type { Reservation } from '../../types'

function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getDateOffsetFromToday(offsetDays: number): string {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + offsetDays)
  return formatLocalDate(date)
}

export function getDateOffset(dateValue: string, offsetDays: number): string {
  const [year, month, day] = dateValue.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() + offsetDays)
  return formatLocalDate(date)
}

export function isValidDateRange(checkIn: string, checkOut: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(checkIn)
    && /^\d{4}-\d{2}-\d{2}$/.test(checkOut)
    && checkOut > checkIn
}

export function isRoomAvailable(
  roomId: number,
  checkIn: string,
  checkOut: string,
  existingReservations: Reservation[],
): boolean {
  return !existingReservations.some((reservation) =>
    reservation.roomId === roomId
      && checkIn < reservation.checkOut
      && checkOut > reservation.checkIn,
  )
}
