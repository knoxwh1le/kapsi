import { openDatabase } from './db.js'
import { createApp } from './app.js'
import express from 'express'
import { createServer } from 'node:http'
import path from 'node:path'
const { db, close } = await openDatabase()
const app = await createApp(db)
const server = createServer(app)
const port = Number(process.env.PORT || 5188)
let vite
if (process.argv.includes('--dev')) {
  vite = await (
    await import('vite')
  ).createServer({ server: { middlewareMode: true, hmr: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*splat}', (req, res) => res.sendFile(path.resolve('dist/index.html')))
}
server.listen(port, '127.0.0.1', () => console.log('Kapsi → http://127.0.0.1:' + port))
async function shutdown() {
  server.close()
  await vite?.close()
  await close()
  process.exit()
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
