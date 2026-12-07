import { useEffect, useState } from 'react'
import { rooms } from '../../data'
import {
  getDateOffsetFromToday,
  isValidDateRange,
} from './availability'
import AvailabilitySearch from './AvailabilitySearch'
import { fetchUnavailableRoomIds } from './availabilityApi'
import CreateReservationForm from '../booking/CreateReservationForm'
import type {
  ReservationDraft,
  ReservationMutationResult,
} from '../booking/useReservations'
import './RoomCatalog.css'

type RoomCatalogProps = {
  isAuthenticated: boolean
  onCreateReservation: (draft: ReservationDraft) => Promise<ReservationMutationResult>
}

function getInitialAvailabilityCriteria() {
  const params = new URLSearchParams(window.location.search)
  const defaultCheckIn = getDateOffsetFromToday(1)
  const defaultCheckOut = getDateOffsetFromToday(2)
  const checkIn = params.get('checkIn') || defaultCheckIn
  const checkOut = params.get('checkOut') || defaultCheckOut
  const requestedGuestCount = Number(params.get('guestCount'))
  const guestCount = Number.isInteger(requestedGuestCount)
    && requestedGuestCount >= 1
    && requestedGuestCount <= 4
    ? requestedGuestCount
    : 1

  return {
    guestCount,
    checkIn,
    checkOut: isValidDateRange(checkIn, checkOut) ? checkOut : defaultCheckOut,
  }
}

function RoomCatalog({
  isAuthenticated,
  onCreateReservation,
}: RoomCatalogProps) {
  const [roomType, setRoomType] = useState(() => {
    const requestedRoomType = new URLSearchParams(window.location.search).get('roomType')
    return requestedRoomType && rooms.some((room) => String(room.id) === requestedRoomType)
      ? requestedRoomType
      : 'all'
  })
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null)
  const [availabilityCriteria, setAvailabilityCriteria] = useState(getInitialAvailabilityCriteria)
  const [availabilityResult, setAvailabilityResult] = useState<{
    key: string
    roomIds: number[]
    error: string
  } | null>(null)
  const [availabilityReloadKey, setAvailabilityReloadKey] = useState(0)
  const dateRangeIsValid = isValidDateRange(
    availabilityCriteria.checkIn,
    availabilityCriteria.checkOut,
  )
  const availabilityRequestKey = [
    availabilityCriteria.checkIn,
    availabilityCriteria.checkOut,
    availabilityReloadKey,
  ].join(':')
  const availabilityStatus = availabilityResult?.key !== availabilityRequestKey
    ? 'loading'
    : availabilityResult.error
      ? 'error'
      : 'ready'
  const unavailableRoomIds = availabilityResult?.key === availabilityRequestKey
    ? availabilityResult.roomIds
    : []
  const availabilityError = availabilityResult?.key === availabilityRequestKey
    ? availabilityResult.error
    : ''

  useEffect(() => {
    if (!dateRangeIsValid) return undefined

    let active = true
    fetchUnavailableRoomIds(
      availabilityCriteria.checkIn,
      availabilityCriteria.checkOut,
    ).then((roomIds) => {
      if (!active) return
      setAvailabilityResult({ key: availabilityRequestKey, roomIds, error: '' })
    }).catch((error: unknown) => {
      if (!active) return
      setAvailabilityResult({
        key: availabilityRequestKey,
        roomIds: [],
        error: error instanceof Error ? error.message : 'Saatavuuden haku epäonnistui.',
      })
    })

    return () => {
      active = false
    }
  }, [
    availabilityCriteria.checkIn,
    availabilityCriteria.checkOut,
    availabilityRequestKey,
    dateRangeIsValid,
  ])

  const filteredRooms = !dateRangeIsValid || availabilityStatus !== 'ready'
    ? []
    : rooms.filter((room) => {
      const matchesRoomType = roomType === 'all' || String(room.id) === roomType
      const hasCapacity = room.capacity >= availabilityCriteria.guestCount
      const isAvailable = !unavailableRoomIds.includes(room.id)
      return matchesRoomType && hasCapacity && isAvailable
    })

  return (
    <main className="page">
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">Majoitu ja nuku mukavasti</p>
        <h1 id="page-title">Huoneet</h1>
        <p className="intro-copy">
          Tutustu huonevaihtoehtoihin ja löydä seurueellesi sopiva majoitus.
        </p>
      </section>

      <section className="room-section" id="rooms" aria-labelledby="rooms-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Saatavuushaku</p>
            <h2 id="rooms-title">Vapaat huoneet</h2>
          </div>
          <p className="room-count" aria-live="polite">
            {filteredRooms.length} {filteredRooms.length === 1 ? 'huone' : 'huonetta'}
          </p>
        </div>

        <div className="filters" role="search">
          <label className="filter-field">
            <span>Hae huonetyypillä</span>
            <select value={roomType} onChange={(event) => setRoomType(event.target.value)}>
              <option value="all">Kaikki huonetyypit</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </label>
          <AvailabilitySearch
            criteria={availabilityCriteria}
            onChange={setAvailabilityCriteria}
          />
        </div>

        {!dateRangeIsValid ? (
          <div className="empty-state" role="alert">
            <h3>Valitse kelvollinen ajankohta</h3>
            <p>Uloskirjautumispäivän tulee olla sisäänkirjautumisen jälkeen.</p>
          </div>
        ) : availabilityStatus === 'loading' ? (
          <div className="empty-state" role="status">
            <h3>Ladataan varaustilannetta…</h3>
          </div>
        ) : availabilityStatus === 'error' ? (
          <div className="empty-state" role="alert">
            <h3>Varaustilannetta ei saatu ladattua</h3>
            <p>{availabilityError}</p>
            <button
              className="reservation-button reservation-button--primary"
              type="button"
              onClick={() => setAvailabilityReloadKey((key) => key + 1)}
            >
              Yritä uudelleen
            </button>
          </div>
        ) : filteredRooms.length > 0 ? (
          <div className="room-grid">
            {filteredRooms.map((room, index) => (
              <article className="room-card" key={room.id}>
                <div className={`room-art room-art-${index % 2}`} aria-hidden="true">
                  <span className="room-art-label">HOTEL DEMO</span>
                  <span className="room-art-number">{String(room.id).padStart(2, '0')}</span>
                </div>
                <div className="room-info">
                  <div className="room-title-row">
                    <h3>{room.name}</h3>
                    <span className="capacity">
                      <span aria-hidden="true">♙</span> {room.capacity}
                    </span>
                  </div>
                  <p className="capacity-copy">
                    Enintään {room.capacity} {room.capacity === 1 ? 'henkilö' : 'henkilöä'}
                  </p>
                  <div className="room-price">
                    <strong>{room.pricePerNight} €</strong>
                    <span>/ yö</span>
                  </div>
                  <a className="room-detail-link" href={`/rooms/${room.id}`}>
                    Tutustu huoneeseen
                  </a>
                  <div className="reservation-actions">
                    {isAuthenticated ? (
                      <button
                        className="reservation-button reservation-button--primary"
                        type="button"
                        onClick={() => setSelectedRoomId((current) =>
                          current === room.id ? null : room.id,
                        )}
                      >
                        Varaa huone
                      </button>
                    ) : (
                      <a
                        className="reservation-button reservation-button--primary"
                        href="/account?returnTo=%2Frooms"
                      >
                        Kirjaudu varataksesi
                      </a>
                    )}
                  </div>
                  {selectedRoomId === room.id && (
                    <CreateReservationForm
                      room={room}
                      checkIn={availabilityCriteria.checkIn}
                      checkOut={availabilityCriteria.checkOut}
                      guests={availabilityCriteria.guestCount}
                      onSubmit={async (draft) => {
                        const result = await onCreateReservation(draft)
                        if (result.ok) {
                          setSelectedRoomId(null)
                          setAvailabilityReloadKey((key) => key + 1)
                        }
                        return result
                      }}
                      onCancel={() => setSelectedRoomId(null)}
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Vapaita huoneita ei löytynyt</h3>
            <p>Kokeile toista ajankohtaa, huonetyyppiä tai vierasmäärää.</p>
          </div>
        )}
      </section>
    </main>
  )
}

export default RoomCatalog
