import mongoose from 'mongoose'
import Task from '../models/Task.js'
import { validateTaskInput } from '../utils/taskInput.js'

function ensureValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error('Task id is not valid')
    error.statusCode = 400
    throw error
  }
}

export async function listTasks(request, response) {
  const tasks = await Task.find({ owner: request.user._id }).sort({ createdAt: -1 })
  response.json({ success: true, data: tasks })
}

export async function getTask(request, response) {
  ensureValidId(request.params.id)
  const task = await Task.findOne({ _id: request.params.id, owner: request.user._id })

  if (!task) {
    return response.status(404).json({ success: false, error: { message: 'Task not found' } })
  }

  return response.json({ success: true, data: task })
}

export async function createTask(request, response) {
  const taskData = validateTaskInput(request.body)
  const task = await Task.create({ ...taskData, owner: request.user._id })
  response.status(201).json({ success: true, data: task })
}

export async function updateTask(request, response) {
  ensureValidId(request.params.id)
  const taskData = validateTaskInput(request.body, { partial: request.method === 'PATCH' })
  const task = await Task.findOneAndUpdate({ _id: request.params.id, owner: request.user._id }, taskData, {
    returnDocument: 'after',
    runValidators: true,
  })

  if (!task) {
    return response.status(404).json({ success: false, error: { message: 'Task not found' } })
  }

  return response.json({ success: true, data: task })
}

export async function deleteTask(request, response) {
  ensureValidId(request.params.id)
  const task = await Task.findOneAndDelete({ _id: request.params.id, owner: request.user._id })

  if (!task) {
    return response.status(404).json({ success: false, error: { message: 'Task not found' } })
  }

  return response.json({ success: true, data: task, message: 'Task deleted' })
}
