import { useMemo, useState } from 'react'
import { rooms } from '../../data'
import type { Reservation } from '../../types'
import {
  getDateOffsetFromToday,
  isRoomAvailable,
  isValidDateRange,
} from './availability'
import AvailabilitySearch from './AvailabilitySearch'
import CreateReservationForm from '../booking/CreateReservationForm'
import type {
  ReservationDraft,
  ReservationMutationResult,
  ReservationStatus,
} from '../booking/useReservations'
import './RoomCatalog.css'

type RoomCatalogProps = {
  reservations: Reservation[]
  reservationStatus: ReservationStatus
  reservationError: string
  onRetryReservations: () => void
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
  reservations,
  reservationStatus,
  reservationError,
  onRetryReservations,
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
  const dateRangeIsValid = isValidDateRange(
    availabilityCriteria.checkIn,
    availabilityCriteria.checkOut,
  )

  const filteredRooms = useMemo(() => {
    if (!dateRangeIsValid || reservationStatus !== 'ready') return []

    return rooms.filter((room) => {
      const matchesRoomType = roomType === 'all' || String(room.id) === roomType
      const hasCapacity = room.capacity >= availabilityCriteria.guestCount
      const isAvailable = isRoomAvailable(
        room.id,
        availabilityCriteria.checkIn,
        availabilityCriteria.checkOut,
        reservations,
      )
      return matchesRoomType && hasCapacity && isAvailable
    })
  }, [availabilityCriteria, dateRangeIsValid, reservationStatus, reservations, roomType])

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
        ) : reservationStatus === 'loading' ? (
          <div className="empty-state" role="status">
            <h3>Ladataan varaustilannetta…</h3>
          </div>
        ) : reservationStatus === 'error' ? (
          <div className="empty-state" role="alert">
            <h3>Varaustilannetta ei saatu ladattua</h3>
            <p>{reservationError}</p>
            <button
              className="reservation-button reservation-button--primary"
              type="button"
              onClick={onRetryReservations}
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
                    <button
                      className="reservation-button reservation-button--primary"
                      type="button"
                      onClick={() => setSelectedRoomId((current) =>
                        current === room.id ? null : room.id,
                      )}
                    >
                      Varaa huone
                    </button>
                  </div>
                  {selectedRoomId === room.id && (
                    <CreateReservationForm
                      room={room}
                      checkIn={availabilityCriteria.checkIn}
                      checkOut={availabilityCriteria.checkOut}
                      guests={availabilityCriteria.guestCount}
                      onSubmit={async (draft) => {
                        const result = await onCreateReservation(draft)
                        if (result.ok) setSelectedRoomId(null)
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
