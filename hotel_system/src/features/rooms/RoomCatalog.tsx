import { useMemo, useState } from 'react'
import { rooms } from '../../data'
import './RoomCatalog.css'

function RoomCatalog() {
  const [query, setQuery] = useState('')
  const [guestCount, setGuestCount] = useState(1)

  const filteredRooms = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()

    return rooms.filter((room) => {
      const matchesName = room.name.toLocaleLowerCase().includes(normalizedQuery)
      return matchesName && room.capacity >= guestCount
    })
  }, [guestCount, query])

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
          <label className="filter-field guest-filter">
            <span>Vieraita</span>
            <select
              value={guestCount}
              onChange={(event) => setGuestCount(Number(event.target.value))}
            >
              {[1, 2, 3, 4].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'henkilö' : 'henkilöä'}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filteredRooms.length > 0 ? (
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
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Huoneita ei löytynyt</h3>
            <p>Kokeile toista hakusanaa tai valitse pienempi seurue.</p>
          </div>
        )}
      </section>
      <footer className="site-footer">Hotel Demo <span>·</span> Huonevalikoima</footer>
    </main>
  )
}

export default RoomCatalog
