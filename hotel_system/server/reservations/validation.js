const roomCapacities = new Map([
  [1, 2],
  [2, 4],
  [3, 1],
  [4, 4],
])

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}

function getLocalToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function validateAvailabilityRange(checkIn, checkOut) {
  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut) || checkOut <= checkIn) {
    return { error: 'Valitse kelvollinen sisään- ja uloskirjautumispäivä.' }
  }

  return { value: { checkIn, checkOut } }
}

export function validateReservationDraft(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { error: 'Varauksen tiedot puuttuvat.' }
  }

  const { roomId, guestName, checkIn, checkOut, guests } = value
  const roomCapacity = roomCapacities.get(roomId)

  if (!roomCapacity) return { error: 'Valittua huonetta ei löytynyt.' }
  if (typeof guestName !== 'string' || !guestName.trim()) {
    return { error: 'Anna varaajan nimi.' }
  }
  if (guestName.trim().length > 120) {
    return { error: 'Varaajan nimi voi olla enintään 120 merkkiä.' }
  }
  if (!Number.isInteger(guests) || guests < 1) {
    return { error: 'Vierasmäärän tulee olla vähintään yksi.' }
  }
  if (guests > roomCapacity) {
    return { error: `Huoneeseen mahtuu enintään ${roomCapacity} henkilöä.` }
  }
  if (!isCalendarDate(checkIn) || !isCalendarDate(checkOut) || checkOut <= checkIn) {
    return { error: 'Valitse kelvollinen sisään- ja uloskirjautumispäivä.' }
  }
  if (checkIn < getLocalToday()) {
    return { error: 'Varausta ei voi tehdä menneille päiville.' }
  }

  return {
    value: {
      roomId,
      guestName: guestName.trim(),
      checkIn,
      checkOut,
      guests,
    },
  }
}
