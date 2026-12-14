export function notFoundHandler(_request, response) {
  response.status(404).json({ success: false, error: { message: 'Route not found' } })
}

// Express error middleware must keep all four parameters, including next's placeholder.
export function errorHandler(error, _request, response, _next) {
  let statusCode = error.statusCode || 500
  let message = error.message || 'An unexpected server error occurred'
  let details

  if (error.name === 'ValidationError') {
    statusCode = 400
    message = 'Task validation failed'
    details = Object.values(error.errors).map((item) => item.message)
  } else if (error.name === 'CastError') {
    statusCode = 400
    message = 'A supplied value is not valid'
  } else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400
    message = 'Request body contains invalid JSON'
  }

  if (statusCode >= 500) {
    console.error(error)
    message = 'An unexpected server error occurred'
  }

  const errorBody = { message }
  if (details) errorBody.details = details

  response.status(statusCode).json({ success: false, error: errorBody })
}
