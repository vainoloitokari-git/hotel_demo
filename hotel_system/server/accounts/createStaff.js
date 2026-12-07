import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AccountStore, DuplicateEmailError } from './AccountStore.js'
import { hashPassword } from './passwords.js'
import { validateRegistration } from './validation.js'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const databasePath = process.env.DB_PATH || resolve(scriptDirectory, '../../data/hotel.sqlite')

async function createStaffAccount(emailInput) {
  if (!emailInput) {
    throw new Error('Käyttö: npm run create-staff -- henkilosto@example.com')
  }

  const password = randomBytes(24).toString('base64url')
  const validation = validateRegistration({ email: emailInput, password })
  if (validation.error) throw new Error(validation.error)

  mkdirSync(dirname(databasePath), { recursive: true })
  const accountStore = new AccountStore(databasePath)
  try {
    const { salt, hash } = await hashPassword(password)
    const account = accountStore.createStaff(validation.value.email, salt, hash)
    console.log(`Henkilökuntatili luotu: ${account.email}`)
    console.log(`Alkusalasana (näytetään vain kerran): ${password}`)
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      throw new Error('Tällä sähköpostiosoitteella on jo käyttäjätili.')
    }
    throw error
  } finally {
    accountStore.close()
  }
}

createStaffAccount(process.argv[2]).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
