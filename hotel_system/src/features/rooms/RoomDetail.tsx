import { rooms } from '../../data'
import './RoomDetail.css'

const roomDescriptions: Record<number, { description: string; features: string[] }> = {
  1: {
    description: 'Mukava ja toimiva huone rentouttavaan hotelliyöpymiseen.',
    features: ['Kahden hengen vuode', 'Oma kylpyhuone', 'Työskentelytila'],
  },
  2: {
    description: 'Tilava huone, jossa koko perhe mahtuu viihtymään yhdessä.',
    features: ['Tilaa enintään neljälle', 'Oma kylpyhuone', 'Oleskelualue'],
  },
  3: {
    description: 'Kompakti ja viihtyisä huone yhden matkustajan tarpeisiin.',
    features: ['Yhden hengen vuode', 'Oma kylpyhuone', 'Työskentelytila'],
  },
  4: {
    description: 'Tilava huone, jonka oma sauna tarjoaa rentouttavan hetken päivän päätteeksi.',
    features: ['Oma sauna', 'Tilaa enintään neljälle', 'Oma kylpyhuone'],
  },
}

type RoomDetailProps = {
  roomId: number
}

function RoomDetail({ roomId }: RoomDetailProps) {
  const room = rooms.find((item) => item.id === roomId)
  const details = roomDescriptions[roomId]

  if (!room || !details) {
    return (
      <main className="page room-detail-page">
        <p className="eyebrow">Huonevalikoima</p>
        <h1>Huonetta ei löytynyt</h1>
        <a className="room-detail-back" href="/rooms">Takaisin huoneisiin</a>
      </main>
    )
  }

  return (
    <main className="page room-detail-page">
      <a className="room-detail-back" href="/rooms">← Takaisin huoneisiin</a>
      <div className="room-detail-art" aria-hidden="true">
        <span>HOTEL DEMO</span>
        <span>{String(room.id).padStart(2, '0')}</span>
      </div>
      <section className="room-detail-content" aria-labelledby="room-detail-title">
        <p className="eyebrow">Tutustu huoneeseen</p>
        <h1 id="room-detail-title">{room.name}</h1>
        <p className="room-detail-description">{details.description}</p>
        <p className="room-detail-capacity">Enintään {room.capacity} henkilöä</p>
        <h2>Huoneen ominaisuudet</h2>
        <ul className="room-detail-features">
          {details.features.map((feature) => <li key={feature}>{feature}</li>)}
        </ul>
        <p className="room-detail-price">
          {room.pricePerNight} € <span>/ yö</span>
        </p>
        <a className="room-detail-book" href={`/rooms?roomType=${room.id}`}>
          Tarkista saatavuus ja varaa
        </a>
      </section>
    </main>
  )
}

export default RoomDetail
