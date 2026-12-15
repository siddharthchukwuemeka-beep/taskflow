import User from '../models/User.js'

export async function requireUser(request, _response, next) {
  const authorization = request.headers.authorization || ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token) {
    const error = new Error('Authentication is required')
    error.statusCode = 401
    throw error
  }

  const user = await User.findOne({ sessionToken: token })
  if (!user) {
    const error = new Error('Session is invalid or expired')
    error.statusCode = 401
    throw error
  }
  request.user = user
  next()
}
