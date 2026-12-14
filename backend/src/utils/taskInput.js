const allowedFields = new Set(['title', 'description', 'priority', 'dueDate', 'completed'])

export class InputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InputError'
    this.statusCode = 400
  }
}

/** Validate and normalize only the task fields that clients are allowed to set. */
export function validateTaskInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new InputError('Request body must be a JSON object')
  }

  const unknownFields = Object.keys(body).filter((field) => !allowedFields.has(field))
  if (unknownFields.length > 0) {
    throw new InputError(`Unknown field(s): ${unknownFields.join(', ')}`)
  }

  if (partial && Object.keys(body).length === 0) {
    throw new InputError('Provide at least one task field to update')
  }

  const taskData = {}

  if (!partial || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      throw new InputError('Title is required and must be a non-empty string')
    }
    if (body.title.trim().length > 120) {
      throw new InputError('Title cannot be longer than 120 characters')
    }
    taskData.title = body.title.trim()
  }

  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string') {
      throw new InputError('Description must be a string')
    }
    if (body.description.trim().length > 1000) {
      throw new InputError('Description cannot be longer than 1000 characters')
    }
    taskData.description = body.description.trim()
  } else if (!partial) {
    taskData.description = ''
  }

  if (Object.hasOwn(body, 'priority')) {
    if (typeof body.priority !== 'string') {
      throw new InputError('Priority must be low, medium, or high')
    }
    const priority = body.priority.trim().toLowerCase()
    if (!['low', 'medium', 'high'].includes(priority)) {
      throw new InputError('Priority must be low, medium, or high')
    }
    taskData.priority = priority
  } else if (!partial) {
    taskData.priority = 'medium'
  }

  if (Object.hasOwn(body, 'dueDate')) {
    if (body.dueDate === null || body.dueDate === '') {
      taskData.dueDate = null
    } else if (typeof body.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) {
      throw new InputError('Due date must be a date in YYYY-MM-DD format or null')
    } else {
      const dueDate = new Date(`${body.dueDate}T00:00:00.000Z`)
      if (Number.isNaN(dueDate.getTime()) || dueDate.toISOString().slice(0, 10) !== body.dueDate) {
        throw new InputError('Due date must be a valid calendar date')
      }
      taskData.dueDate = dueDate
    }
  } else if (!partial) {
    taskData.dueDate = null
  }

  if (Object.hasOwn(body, 'completed')) {
    if (typeof body.completed !== 'boolean') {
      throw new InputError('Completion status must be true or false')
    }
    taskData.completed = body.completed
  } else if (!partial) {
    taskData.completed = false
  }

  return taskData
}
