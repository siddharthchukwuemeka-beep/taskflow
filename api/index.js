import app from '../backend/src/app.js'
import { connectToDatabase } from '../backend/src/config/database.js'

let databaseReady = false

export default async function handler(request, response) {
  if (!databaseReady) {
    await connectToDatabase()
    databaseReady = true
  }

  return app(request, response)
}
