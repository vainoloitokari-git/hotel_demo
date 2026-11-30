import { getDateOffset, getDateOffsetFromToday } from './availability'
import './AvailabilitySearch.css'

type AvailabilityCriteria = {
  guestCount: number
  checkIn: string
  checkOut: string
}

type AvailabilitySearchProps = {
  criteria: AvailabilityCriteria
  onChange: (criteria: AvailabilityCriteria) => void
}

function AvailabilitySearch({ criteria, onChange }: AvailabilitySearchProps) {
  const handleCheckInChange = (value: string) => {
    const checkOut = value && value >= criteria.checkOut
      ? getDateOffset(value, 1)
      : criteria.checkOut

    onChange({ ...criteria, checkIn: value, checkOut })
  }

  return (
    <>
      <label className="availability-field availability-field--guests">
        <span>Vieraita</span>
        <select
          value={criteria.guestCount}
          onChange={(event) =>
            onChange({ ...criteria, guestCount: Number(event.target.value) })
          }
        >
          {[1, 2, 3, 4].map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'henkilö' : 'henkilöä'}
            </option>
          ))}
        </select>
      </label>
      <label className="availability-field">
        <span>Sisäänkirjautuminen</span>
        <input
          type="date"
          min={getDateOffsetFromToday(0)}
          value={criteria.checkIn}
          onChange={(event) => handleCheckInChange(event.target.value)}
        />
      </label>
      <label className="availability-field">
        <span>Uloskirjautuminen</span>
        <input
          type="date"
          min={criteria.checkIn
            ? getDateOffset(criteria.checkIn, 1)
            : getDateOffsetFromToday(1)}
          value={criteria.checkOut}
          onChange={(event) =>
            onChange({ ...criteria, checkOut: event.target.value })
          }
        />
      </label>
    </>
  )
}

export default AvailabilitySearch