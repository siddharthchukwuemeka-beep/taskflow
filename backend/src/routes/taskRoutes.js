import { Router } from 'express'
import { requireUser } from '../middleware/auth.js'
import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from '../controllers/taskController.js'

const router = Router()
router.use(requireUser)

router.route('/').get(listTasks).post(createTask)
router.route('/:id').get(getTask).put(updateTask).patch(updateTask).delete(deleteTask)

export default router
