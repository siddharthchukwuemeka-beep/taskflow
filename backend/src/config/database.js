import mongoose from 'mongoose'

export async function connectToDatabase() {
  const { MONGODB_URI } = process.env

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Add it to backend/.env before starting the API.')
  }

  if (mongoose.connection.readyState === 1) {
    return
  }

  await mongoose.connect(MONGODB_URI)
  console.log('Connected to MongoDB')
}
