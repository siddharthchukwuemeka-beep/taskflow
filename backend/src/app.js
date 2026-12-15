import cors from 'cors'
import express from 'express'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import taskRoutes from './routes/taskRoutes.js'
import authRoutes from './routes/authRoutes.js'

function getAllowedOrigins() {
  const configuredOrigins = process.env.CORS_ORIGIN
    ?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  return configuredOrigins?.length
    ? configuredOrigins
    : ['http://localhost:5173', 'http://127.0.0.1:5173']
}

const app = express()
const allowedOrigins = getAllowedOrigins()

app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header (for example curl) are not browser CORS requests.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }

    // Vercel deployments are same-origin with the API, but allow their origins
    // when a preview or production URL is used as an explicit browser origin.
    try {
      const hostname = new URL(origin).hostname
      if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.vercel.app') || hostname.endsWith('.github.io')) {
        return callback(null, true)
      }
    } catch {
      // Invalid origins are handled below.
    }

    const error = new Error(`Origin ${origin} is not allowed by CORS`)
    error.statusCode = 403
    return callback(error)
  },
}))
app.use(express.json({ limit: '10mb' }))

app.get('/api/health', (_request, response) => {
  response.json({ success: true, data: { status: 'ok' } })
})
app.use('/api/tasks', taskRoutes)
app.use('/api/auth', authRoutes)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
