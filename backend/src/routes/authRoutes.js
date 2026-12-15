import { Router } from 'express'
import { forgotPassword, login, logout, me, resetPassword, signup, updateProfile, updateSettings } from '../controllers/authController.js'
import { requireUser } from '../middleware/auth.js'

const router = Router()
router.post('/signup', signup)
router.post('/login', login)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.get('/me', requireUser, me)
router.post('/logout', requireUser, logout)
router.patch('/settings', requireUser, updateSettings)
router.patch('/profile', requireUser, updateProfile)

export default router
