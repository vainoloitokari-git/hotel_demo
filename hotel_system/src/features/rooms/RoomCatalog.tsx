import { useMemo, useState, type ReactNode } from 'react'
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
  children: ReactNode
}

function RoomCatalog({
  reservations,
  reservationStatus,
  reservationError,
  onRetryReservations,
  onCreateReservation,
  children,
}: RoomCatalogProps) {
  const [query, setQuery] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null)
  const [availabilityCriteria, setAvailabilityCriteria] = useState(() => ({
    guestCount: 1,
    checkIn: getDateOffsetFromToday(1),
    checkOut: getDateOffsetFromToday(2),
  }))
  const dateRangeIsValid = isValidDateRange(
    availabilityCriteria.checkIn,
    availabilityCriteria.checkOut,
  )

  const filteredRooms = useMemo(() => {
    if (!dateRangeIsValid || reservationStatus !== 'ready') return []

    const normalizedQuery = query.trim().toLocaleLowerCase()

    return rooms.filter((room) => {
      const matchesName = room.name.toLocaleLowerCase().includes(normalizedQuery)
      const hasCapacity = room.capacity >= availabilityCriteria.guestCount
      const isAvailable = isRoomAvailable(
        room.id,
        availabilityCriteria.checkIn,
        availabilityCriteria.checkOut,
        reservations,
      )
      return matchesName && hasCapacity && isAvailable
    })
  }, [availabilityCriteria, dateRangeIsValid, query, reservationStatus, reservations])

  return (
    <main className="page">
      <header className="site-header">
        <a className="brand" href="#" aria-label="Hotel Demo etusivu">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span>HOTEL DEMO</span>
        </a>
        <a className="header-link" href="#rooms">Tutustu huoneisiin</a>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">Majoitu ja nuku mukavasti</p>
        <h1 id="page-title">Löydä sopiva huone juuri sinulle!</h1>
        <p className="intro-copy">
          Tutustu huoneisiin ja valitse itsellesi tai seurueellesi sopivin vaihtoehto.
        </p>
      </section>

      <section className="room-section" id="rooms" aria-labelledby="rooms-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Huonevalikoima</p>
            <h2 id="rooms-title">Huoneevaihtoehdot</h2>
          </div>
          <p className="room-count" aria-live="polite">
            {filteredRooms.length} {filteredRooms.length === 1 ? 'huone' : 'huonetta'}
          </p>
        </div>

        <div className="filters" role="search">
          <label className="filter-field">
            <span>Hae huonetyypillä</span>
            <input
              type="search"
              placeholder="Esim. Standard"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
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
                  <p className="capacity-copy">Enintään {room.capacity} henkilöä</p>
                  <div className="room-price">
                    <strong>{room.pricePerNight} €</strong>
                    <span>/ yö</span>
                  </div>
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
            <p>Kokeile toista ajankohtaa, hakusanaa tai vierasmäärää.</p>
          </div>
        )}
      </section>
      {children}
      <footer className="site-footer">Hotel Demo <span>·</span> Huonevalikoima</footer>
    </main>
  )
}

export default RoomCatalog
