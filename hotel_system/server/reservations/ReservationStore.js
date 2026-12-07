import { DatabaseSync } from 'node:sqlite'

export class ReservationConflictError extends Error {
  constructor() {
    super('Huone on jo varattu valitulle ajalle.')
    this.name = 'ReservationConflictError'
  }
}

function mapReservation(row) {
  return {
    id: row.id,
    roomId: row.room_id,
    guestName: row.guest_name,
    checkIn: row.check_in,
    checkOut: row.check_out,
    guests: row.guests,
  }
}

export class ReservationStore {
  constructor(databasePath) {
    this.database = new DatabaseSync(databasePath)
    this.database.exec('PRAGMA foreign_keys = ON')
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS reservations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER NOT NULL,
        guest_name TEXT NOT NULL,
        check_in TEXT NOT NULL,
        check_out TEXT NOT NULL,
        guests INTEGER NOT NULL CHECK (guests > 0),
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        CHECK (check_in < check_out)
      );
      CREATE INDEX IF NOT EXISTS reservations_room_dates
        ON reservations (room_id, check_in, check_out);
    `)

    const columns = this.database.prepare('PRAGMA table_info(reservations)').all()
    if (!columns.some((column) => column.name === 'user_id')) {
      this.database.exec(`
        ALTER TABLE reservations
        ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
      `)
    }
    this.database.exec(`
      CREATE INDEX IF NOT EXISTS reservations_user_id ON reservations (user_id)
    `)
  }

  list() {
    const rows = this.database.prepare(`
      SELECT id, room_id, guest_name, check_in, check_out, guests
      FROM reservations
      ORDER BY check_in, id
    `).all()

    return rows.map(mapReservation)
  }

  listForUser(userId) {
    const rows = this.database.prepare(`
      SELECT id, room_id, guest_name, check_in, check_out, guests
      FROM reservations
      WHERE user_id = ?
      ORDER BY check_in, id
    `).all(userId)

    return rows.map(mapReservation)
  }

  listUnavailableRoomIds(checkIn, checkOut) {
    const rows = this.database.prepare(`
      SELECT DISTINCT room_id
      FROM reservations
      WHERE check_in < ? AND check_out > ?
    `).all(checkOut, checkIn)

    return rows.map((row) => row.room_id)
  }

  create(draft, userId = null) {
    this.database.exec('BEGIN IMMEDIATE')
    try {
      this.assertRoomAvailable(draft.roomId, draft.checkIn, draft.checkOut)
      const result = this.database.prepare(`
        INSERT INTO reservations (room_id, guest_name, check_in, check_out, guests, user_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(draft.roomId, draft.guestName, draft.checkIn, draft.checkOut, draft.guests, userId)
      const reservation = this.getById(Number(result.lastInsertRowid))
      this.database.exec('COMMIT')
      return reservation
    } catch (error) {
      this.database.exec('ROLLBACK')
      throw error
    }
  }

  update(id, draft, userId) {
    this.database.exec('BEGIN IMMEDIATE')
    try {
      const currentReservation = userId === undefined
        ? this.getById(id)
        : this.getByIdForUser(id, userId)
      if (!currentReservation) {
        this.database.exec('COMMIT')
        return null
      }

      this.assertRoomAvailable(draft.roomId, draft.checkIn, draft.checkOut, id)
      this.database.prepare(`
        UPDATE reservations
        SET room_id = ?, guest_name = ?, check_in = ?, check_out = ?, guests = ?
        WHERE id = ?
      `).run(draft.roomId, draft.guestName, draft.checkIn, draft.checkOut, draft.guests, id)
      const reservation = this.getById(id)
      this.database.exec('COMMIT')
      return reservation
    } catch (error) {
      this.database.exec('ROLLBACK')
      throw error
    }
  }

  delete(id, userId) {
    const result = userId === undefined
      ? this.database.prepare('DELETE FROM reservations WHERE id = ?').run(id)
      : this.database.prepare(`
        DELETE FROM reservations WHERE id = ? AND user_id = ?
      `).run(id, userId)
    return result.changes > 0
  }

  close() {
    this.database.close()
  }

  getById(id) {
    const row = this.database.prepare(`
      SELECT id, room_id, guest_name, check_in, check_out, guests
      FROM reservations
      WHERE id = ?
    `).get(id)

    return row ? mapReservation(row) : null
  }

  getByIdForUser(id, userId) {
    const row = this.database.prepare(`
      SELECT id, room_id, guest_name, check_in, check_out, guests
      FROM reservations
      WHERE id = ? AND user_id = ?
    `).get(id, userId)

    return row ? mapReservation(row) : null
  }

  assertRoomAvailable(roomId, checkIn, checkOut, exceptId) {
    const overlap = this.database.prepare(`
      SELECT 1
      FROM reservations
      WHERE room_id = ?
        AND check_in < ?
        AND check_out > ?
        AND (? IS NULL OR id != ?)
      LIMIT 1
    `).get(roomId, checkOut, checkIn, exceptId ?? null, exceptId ?? null)

    if (overlap) throw new ReservationConflictError()
  }
}
