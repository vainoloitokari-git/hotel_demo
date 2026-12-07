import { DatabaseSync } from 'node:sqlite'

function mapAccount(row) {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
  }
}

export class DuplicateEmailError extends Error {
  constructor() {
    super('Tällä sähköpostiosoitteella on jo käyttäjätili.')
    this.name = 'DuplicateEmailError'
  }
}

export class AccountStore {
  constructor(databasePath) {
    this.database = new DatabaseSync(databasePath)
    this.database.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_salt BLOB NOT NULL,
        password_hash BLOB NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer'
          CHECK (role IN ('customer', 'staff', 'admin')),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions (expires_at);
    `)
  }

  createCustomer(email, passwordSalt, passwordHash) {
    return this.createAccount(email, passwordSalt, passwordHash, 'customer')
  }

  createStaff(email, passwordSalt, passwordHash) {
    return this.createAccount(email, passwordSalt, passwordHash, 'staff')
  }

  createAccount(email, passwordSalt, passwordHash, role) {
    try {
      const result = this.database.prepare(`
        INSERT INTO users (email, password_salt, password_hash, role)
        VALUES (?, ?, ?, ?)
      `).run(email, passwordSalt, passwordHash, role)

      return this.getById(Number(result.lastInsertRowid))
    } catch (error) {
      if (error.errcode === 2067 || error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
        throw new DuplicateEmailError()
      }
      throw error
    }
  }

  findCredentialsByEmail(email) {
    const row = this.database.prepare(`
      SELECT id, email, password_salt, password_hash, role
      FROM users
      WHERE email = ? COLLATE NOCASE
    `).get(email)

    if (!row) return null
    return {
      ...mapAccount(row),
      passwordSalt: row.password_salt,
      passwordHash: row.password_hash,
    }
  }

  getById(id) {
    const row = this.database.prepare(`
      SELECT id, email, role FROM users WHERE id = ?
    `).get(id)

    return row ? mapAccount(row) : null
  }

  createSession(tokenHash, userId, expiresAt) {
    this.database.prepare(`
      DELETE FROM sessions WHERE expires_at <= ?
    `).run(Date.now())
    this.database.prepare(`
      INSERT INTO sessions (token_hash, user_id, expires_at)
      VALUES (?, ?, ?)
    `).run(tokenHash, userId, expiresAt)
  }

  findAccountBySession(tokenHash) {
    const row = this.database.prepare(`
      SELECT users.id, users.email, users.role
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash, Date.now())

    return row ? mapAccount(row) : null
  }

  deleteSession(tokenHash) {
    this.database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
  }

  close() {
    this.database.close()
  }
}
