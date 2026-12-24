import 'dotenv/config'
import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import net from 'node:net'
import { execFileSync } from 'node:child_process'
import { PrismaClient } from '../node_modules/.kapsi-client/index.js'

function localSecret(key) {
  fs.mkdirSync('.local', { recursive: true })
  const file = '.local/' + key
  if (!fs.existsSync(file))
    fs.writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' })
  return fs.readFileSync(file, 'utf8').trim()
}

export const secret = process.env.JWT_SECRET || localSecret('jwt')
export async function openDatabase() {
  let pg
  if (!process.env.DATABASE_URL) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres')
    const databaseDir = path.resolve('.local/postgres')
    const password = localSecret('password')
    const port = 55439
    pg = new EmbeddedPostgres({
      databaseDir,
      user: 'kapsi',
      password,
      port,
      persistent: true,
      authMethod: 'scram-sha-256',
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      postgresFlags: ['-h', '127.0.0.1'],
      autoRehydrateSymlinks: true,
      onLog: (message) => {
        if (/ERROR|FATAL/.test(message)) console.error(message)
      },
    })
    if (!fs.existsSync(path.join(databaseDir, 'PG_VERSION'))) await pg.initialise()
    const running = await new Promise((resolve) => {
      const probe = net.connect(port, '127.0.0.1')
      probe.once('connect', () => {
        probe.destroy()
        resolve(true)
      })
      probe.once('error', () => resolve(false))
    })
    if (!running) await pg.start()
    else {
      if (!fs.existsSync(path.join(databaseDir, 'postmaster.pid')))
        throw new Error('Порт PostgreSQL уже занят')
      pg = null
    }
    process.env.DATABASE_URL = 'postgresql://kapsi:' + password + '@127.0.0.1:' + port + '/postgres'
    execFileSync(
      process.execPath,
      ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'],
      { stdio: 'inherit' },
    )
  }
  const db = new PrismaClient()
  await db.$connect()
  return {
    db,
    async close() {
      await db.$disconnect()
      await pg?.stop()
    },
  }
}
