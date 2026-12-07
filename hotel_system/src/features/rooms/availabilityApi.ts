type AvailabilityResponse = {
  unavailableRoomIds: number[]
}

function isAvailabilityResponse(value: unknown): value is AvailabilityResponse {
  return typeof value === 'object'
    && value !== null
    && 'unavailableRoomIds' in value
    && Array.isArray(value.unavailableRoomIds)
    && value.unavailableRoomIds.every((id) => Number.isInteger(id))
}

export async function fetchUnavailableRoomIds(
  checkIn: string,
  checkOut: string,
): Promise<number[]> {
  const search = new URLSearchParams({ checkIn, checkOut })
  const response = await fetch(`/api/availability?${search.toString()}`, { cache: 'no-store' })

  let value: unknown
  try {
    value = await response.json()
  } catch {
    throw new Error(`Saatavuuden haku epäonnistui (${response.status}).`)
  }

  if (!response.ok) {
    const message = typeof value === 'object'
      && value !== null
      && 'error' in value
      && typeof value.error === 'string'
      ? value.error
      : `Saatavuuden haku epäonnistui (${response.status}).`
    throw new Error(message)
  }

  if (!isAvailabilityResponse(value)) {
    throw new Error('Palvelin palautti virheelliset saatavuustiedot.')
  }

  return value.unavailableRoomIds
}
