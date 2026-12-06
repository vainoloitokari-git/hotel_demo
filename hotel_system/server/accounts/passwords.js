import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const saltLength = 16
const keyLength = 64

export async function hashPassword(password) {
  const salt = randomBytes(saltLength)
  const hash = await scrypt(password, salt, keyLength, {
    N: 16_384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  })

  return { salt, hash }
}

export async function verifyPassword(password, salt, expectedHash) {
  const actualHash = await scrypt(password, salt, expectedHash.length, {
    N: 16_384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  })

  return timingSafeEqual(actualHash, expectedHash)
}
