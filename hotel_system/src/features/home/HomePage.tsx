import { useState, type FormEvent } from 'react'
import { rooms } from '../../data'
import AvailabilitySearch from '../rooms/AvailabilitySearch'
import {
  getDateOffsetFromToday,
  isValidDateRange,
} from '../rooms/availability'
import './HomePage.css'

function HomePage() {
  const [roomType, setRoomType] = useState('all')
  const [criteria, setCriteria] = useState(() => ({
    guestCount: 1,
    checkIn: getDateOffsetFromToday(1),
    checkOut: getDateOffsetFromToday(2),
  }))
  const dateRangeIsValid = isValidDateRange(criteria.checkIn, criteria.checkOut)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!dateRangeIsValid) return

    const search = new URLSearchParams({
      roomType,
      guestCount: String(criteria.guestCount),
      checkIn: criteria.checkIn,
      checkOut: criteria.checkOut,
    })
    window.location.href = `/rooms?${search.toString()}`
  }

  return (
    <main className="page home-page">
      <section className="intro" aria-labelledby="home-title">
        <p className="eyebrow">Majoitu ja nuku mukavasti</p>
        <h1 id="home-title">Tervetuloa Hotel Demoon</h1>
        <p className="intro-copy">
          Valitse ajankohta ja löydä vierailuusi sopiva huone.
        </p>
      </section>

      <section className="home-search-section" aria-labelledby="home-search-title">
        <div>
          <p className="eyebrow">Aloita tästä</p>
          <h2 id="home-search-title">Hae huonetta</h2>
        </div>
        <form className="home-search-form" onSubmit={handleSubmit}>
          <label className="availability-field">
            <span>Hae huonetyypillä</span>
            <select
              value={roomType}
              onChange={(event) => setRoomType(event.target.value)}
            >
              <option value="all">Kaikki huonetyypit</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>{room.name}</option>
              ))}
            </select>
          </label>
          <AvailabilitySearch criteria={criteria} onChange={setCriteria} />
          {!dateRangeIsValid && (
            <p className="home-search-error" role="alert">
              Uloskirjautumispäivän tulee olla sisäänkirjautumisen jälkeen.
            </p>
          )}
          <button
            className="reservation-button reservation-button--primary home-search-submit"
            type="submit"
            disabled={!dateRangeIsValid}
          >
            Hae vapaita huoneita
          </button>
        </form>
      </section>

      <section className="home-links" aria-label="Lisätietoja hotellista">
        <a href="/rooms">
          <span className="eyebrow">Tutustu valikoimaan</span>
          <strong>Katso huoneet</strong>
          <span>Vertaa huonetyyppejä ja niiden ominaisuuksia.</span>
        </a>
        <a href="/reservations">
          <span className="eyebrow">Oletko tehnyt varauksen?</span>
          <strong>Siirry varauksiin</strong>
          <span>Tarkastele, muokkaa tai peru varauksiasi.</span>
        </a>
      </section>
    </main>
  )
}

export default HomePage
