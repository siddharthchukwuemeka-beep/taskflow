import 'dotenv/config'
import app from './app.js'
import { connectToDatabase } from './config/database.js'

const port = Number(process.env.PORT) || 5000
let server

try {
  await connectToDatabase()
  server = app.listen(port, () => {
    console.log(`TaskFlow API listening on port ${port}`)
  })
} catch (error) {
  console.error(`Could not start TaskFlow API: ${error.message}`)
  process.exitCode = 1
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!server) return
    server.close(() => {
      console.log('TaskFlow API stopped')
      process.exit(0)
    })
  })
}
