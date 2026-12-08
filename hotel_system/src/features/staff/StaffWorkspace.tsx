import { useState, type FormEvent } from 'react'
import type { Account, AccountRole } from '../../types'
import { rooms } from '../../data'
import type { ReservationDraft } from '../booking/useReservations'
import ReservationList from '../booking/ReservationList'
import { useReservations } from '../booking/useReservations'
import { getDateOffset, getDateOffsetFromToday, isValidDateRange } from '../rooms/availability'
import './StaffPage.css'

const roleLabels: Record<AccountRole, string> = {
  customer: 'Asiakas',
  staff: 'Henkilökunta',
  admin: 'Ylläpitäjä',
}

type StaffWorkspaceProps = {
  account: Account
  onLogout: () => Promise<void>
}

function StaffWorkspace({ account, onLogout }: StaffWorkspaceProps) {
  const {
    reservations,
    status,
    loadError,
    reload,
    createReservation,
    updateReservation,
    cancelReservation,
  } = useReservations()
  const [roomId, setRoomId] = useState(1)
  const [guestName, setGuestName] = useState('')
  const [guests, setGuests] = useState(1)
  const [checkIn, setCheckIn] = useState(() => getDateOffsetFromToday(1))
  const [checkOut, setCheckOut] = useState(() => getDateOffsetFromToday(2))
  const [formError, setFormError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const selectedRoom = rooms.find((room) => room.id === roomId) || rooms[0]
  const dateRangeIsValid = isValidDateRange(checkIn, checkOut)

  const handleCreateReservation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setMessage('')
    setIsSubmitting(true)

    const draft: ReservationDraft = { roomId, guestName, checkIn, checkOut, guests }
    const result = await createReservation(draft)
    if (result.ok) {
      setGuestName('')
      setMessage('Varaus luotiin.')
      await reload()
    } else {
      setFormError(result.message)
    }

    setIsSubmitting(false)
  }

  const handleLogout = async () => {
    setLogoutError('')
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Uloskirjautuminen epäonnistui.')
    }
  }

  return (
    <main className="page staff-page">
      <section className="staff-heading">
        <div>
          <p className="eyebrow">Henkilökunnan työtila</p>
          <h1>Varausten hallinta</h1>
          <p>
            {account.email} · {account.role === 'customer' && account.canAccessStaff
              ? 'Asiakas (esittelytila)'
              : roleLabels[account.role]}
          </p>
        </div>
        <button className="reservation-button" type="button" onClick={() => void handleLogout()}>
          Kirjaudu ulos
        </button>
      </section>

      {account.role === 'customer' && account.canAccessStaff && (
        <p className="staff-demo-notice" role="note">
          Esittelytila on käytössä: asiakastilillä on henkilökunnan käyttöoikeudet.
        </p>
      )}

      {logoutError && <p className="staff-error" role="alert">{logoutError}</p>}

      <section className="staff-create-section" aria-labelledby="staff-create-title">
        <h2 id="staff-create-title">Luo varaus</h2>
        <form className="staff-create-form" onSubmit={handleCreateReservation}>
          <label className="reservation-field">
            <span>Huonetyyppi</span>
            <select
              value={roomId}
              onChange={(event) => {
                const nextRoomId = Number(event.target.value)
                const nextRoom = rooms.find((room) => room.id === nextRoomId)
                setRoomId(nextRoomId)
                if (nextRoom && guests > nextRoom.capacity) setGuests(nextRoom.capacity)
              }}
            >
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </label>
          <label className="reservation-field">
            <span>Varaajan nimi</span>
            <input
              autoComplete="name"
              maxLength={120}
              required
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
            />
          </label>
          <label className="reservation-field">
            <span>Vieraita</span>
            <select value={guests} onChange={(event) => setGuests(Number(event.target.value))}>
              {Array.from({ length: selectedRoom.capacity }, (_, index) => index + 1).map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'henkilö' : 'henkilöä'}
                </option>
              ))}
            </select>
          </label>
          <label className="reservation-field">
            <span>Sisäänkirjautuminen</span>
            <input
              type="date"
              min={getDateOffsetFromToday(0)}
              value={checkIn}
              onChange={(event) => {
                const nextCheckIn = event.target.value
                setCheckIn(nextCheckIn)
                if (nextCheckIn && nextCheckIn >= checkOut) {
                  setCheckOut(getDateOffset(nextCheckIn, 1))
                }
              }}
              required
            />
          </label>
          <label className="reservation-field">
            <span>Uloskirjautuminen</span>
            <input
              type="date"
              min={checkIn ? getDateOffset(checkIn, 1) : getDateOffsetFromToday(1)}
              value={checkOut}
              onChange={(event) => setCheckOut(event.target.value)}
              required
            />
          </label>
          {formError && <p className="staff-error" role="alert">{formError}</p>}
          {message && <p className="staff-message" role="status">{message}</p>}
          {!dateRangeIsValid && (
            <p className="staff-error" role="alert">
              Uloskirjautumisen tulee olla sisäänkirjautumisen jälkeen.
            </p>
          )}
          <button
            className="reservation-button reservation-button--primary"
            type="submit"
            disabled={isSubmitting || !dateRangeIsValid}
          >
            {isSubmitting ? 'Tallennetaan…' : 'Luo varaus'}
          </button>
        </form>
      </section>

      {status === 'error' && (
        <div className="empty-state" role="alert">
          <p>{loadError}</p>
          <button
            className="reservation-button reservation-button--primary"
            type="button"
            onClick={() => void reload()}
          >
            Yritä uudelleen
          </button>
        </div>
      )}
      <ReservationList
        reservations={reservations}
        status={status}
        onUpdate={updateReservation}
        onCancel={cancelReservation}
      />
    </main>
  )
}

export default StaffWorkspace
