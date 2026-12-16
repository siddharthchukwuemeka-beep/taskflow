import crypto from 'node:crypto'
import User from '../models/User.js'
import Task from '../models/Task.js'

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, settings: user.settings, profilePhoto: user.profilePhoto || '', avatar: user.avatar || 'avatar-sunrise' }
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

async function sendPasswordResetEmail(email, resetToken) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return false

  const from = process.env.RESEND_FROM_EMAIL || 'TaskFlow <onboarding@resend.dev>'
  const appUrl = process.env.APP_RESET_URL || 'https://siddharthchukwuemeka-beep.github.io/taskflow/'
  const resetUrl = `${appUrl}${appUrl.includes('?') ? '&' : '?'}resetToken=${encodeURIComponent(resetToken)}&reset=1`

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Reset your TaskFlow password',
      html: `<p>You requested a TaskFlow password reset.</p><p><a href="${resetUrl}">Reset your password</a></p><p>This link expires in 30 minutes.</p><p>If you did not request it, ignore this email.</p>`,
    }),
  })

  return response.ok
}

export async function signup(request, response) {
  const name = String(request.body.name || '').trim()
  const email = String(request.body.email || '').trim().toLowerCase()
  const password = String(request.body.password || '')
  if (!name || !email || password.length < 6) {
    return response.status(400).json({ success: false, error: { message: 'Name, email, and a 6-character password are required' } })
  }
  if (await User.findOne({ email })) {
    return response.status(409).json({ success: false, error: { message: 'An account already exists with this email' } })
  }

  const passwordSalt = crypto.randomBytes(16).toString('hex')
  const passwordHash = hashPassword(password, passwordSalt)
  const sessionToken = crypto.randomBytes(32).toString('hex')
  const user = await User.create({ name, email, passwordSalt, passwordHash, sessionToken })
  response.status(201).json({ success: true, data: { token: sessionToken, user: publicUser(user) } })
}

export async function login(request, response) {
  const email = String(request.body.email || '').trim().toLowerCase()
  const password = String(request.body.password || '')
  const user = await User.findOne({ email })
  if (!user) {
    return response.status(404).json({ success: false, error: { message: 'No account was found with this email address' } })
  }
  const candidate = hashPassword(password, user.passwordSalt)
  const valid = crypto.timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(user.passwordHash, 'hex'))
  if (!valid) {
    return response.status(401).json({ success: false, error: { message: 'The password you entered is incorrect' } })
  }

  const sessionToken = crypto.randomBytes(32).toString('hex')
  user.sessionToken = sessionToken
  await user.save()
  response.json({ success: true, data: { token: sessionToken, user: publicUser(user) } })
}

export async function me(request, response) {
  response.json({ success: true, data: publicUser(request.user) })
}

export async function logout(request, response) {
  request.user.sessionToken = null
  await request.user.save()
  response.json({ success: true, data: { signedOut: true } })
}

export async function updateProfile(request, response) {
  if (request.body.name !== undefined) {
    const name = String(request.body.name).trim()
    if (!name || name.length > 80) {
      return response.status(400).json({ success: false, error: { message: 'Name must be between 1 and 80 characters' } })
    }
    request.user.name = name
  }
  if (request.body.profilePhoto !== undefined) request.user.profilePhoto = String(request.body.profilePhoto)
  if (request.body.avatar !== undefined) request.user.avatar = String(request.body.avatar)
  await request.user.save()
  response.json({ success: true, data: publicUser(request.user) })
}

export async function updateSettings(request, response) {
  const allowed = ['emailAlerts', 'pushAlerts', 'showCompleted', 'compactList', 'theme']
  for (const key of allowed) {
    if (request.body[key] !== undefined) request.user.settings[key] = request.body[key]
  }
  await request.user.save()
  response.json({ success: true, data: publicUser(request.user) })
}

export async function forgotPassword(request, response) {
  const email = String(request.body.email || '').trim().toLowerCase()
  const user = email ? await User.findOne({ email }) : null

  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex')
    user.passwordResetTokenHash = hashResetToken(resetToken)
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000)
    await user.save()

    const emailSent = await sendPasswordResetEmail(email, resetToken)
    const data = { message: 'If an account exists for that email, password reset instructions were sent.' }
    if (!emailSent) data.resetToken = resetToken
    if (process.env.NODE_ENV !== 'production') data.resetToken = resetToken
    return response.json({ success: true, data })
  }

  response.json({ success: true, data: { message: 'If an account exists for that email, password reset instructions were sent.' } })
}

export async function resetPassword(request, response) {
  const token = String(request.body.token || '')
  const password = String(request.body.password || '')
  if (!token || password.length < 6) {
    return response.status(400).json({ success: false, error: { message: 'A reset token and a 6-character password are required' } })
  }

  const tokenHash = hashResetToken(token)
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  })
  if (!user) {
    return response.status(400).json({ success: false, error: { message: 'The password reset token is invalid or expired' } })
  }

  user.passwordSalt = crypto.randomBytes(16).toString('hex')
  user.passwordHash = hashPassword(password, user.passwordSalt)
  user.passwordResetTokenHash = null
  user.passwordResetExpires = null
  user.sessionToken = null
  await user.save()

  response.json({ success: true, data: { message: 'Password updated successfully. Please sign in again.' } })
}

export async function migrateLegacyAccount(request, response) {
  const name = String(request.body.name || '').trim()
  const email = String(request.body.email || '').trim().toLowerCase()
  const password = String(request.body.password || '')
  const settings = request.body.settings
  const profilePhoto = String(request.body.profilePhoto || '')
  const avatar = String(request.body.avatar || '')
  const tasks = Array.isArray(request.body.tasks) ? request.body.tasks : []

  if (!name || !email || password.length < 6) {
    return response.status(400).json({ success: false, error: { message: 'Legacy account details are required' } })
  }

  let user = await User.findOne({ email })
  let migrated = false

  if (!user) {
    const passwordSalt = crypto.randomBytes(16).toString('hex')
    const passwordHash = hashPassword(password, passwordSalt)
    const sessionToken = crypto.randomBytes(32).toString('hex')
    user = await User.create({
      name,
      email,
      passwordSalt,
      passwordHash,
      sessionToken,
      settings: settings || undefined,
      profilePhoto,
      avatar: avatar || 'avatar-sunrise',
    })
    migrated = true

    if (tasks.length) {
      const migratedTasks = tasks.map((task) => ({
        owner: user._id,
        title: String(task.title || '').trim().slice(0, 120),
        description: String(task.description || '').slice(0, 1000),
        priority: ['low', 'medium', 'high'].includes(String(task.priority || '').toLowerCase())
          ? String(task.priority).toLowerCase()
          : 'medium',
        dueDate: task.dueDate ? new Date(`${String(task.dueDate).slice(0, 10)}T00:00:00.000Z`) : null,
        completed: Boolean(task.completed),
      })).filter((task) => task.title)
      if (migratedTasks.length) await Task.insertMany(migratedTasks)
    }
  } else {
    const passwordSalt = crypto.randomBytes(16).toString('hex')
    user.passwordSalt = passwordSalt
    user.passwordHash = hashPassword(password, passwordSalt)
    user.name = name || user.name
    if (profilePhoto) user.profilePhoto = profilePhoto
    if (avatar) user.avatar = avatar
    if (settings) {
      user.settings = { ...user.settings?.toObject?.() || {}, ...settings }
    }
    await user.save()
  }

  response.json({ success: true, data: { migrated, user: publicUser(user) } })
}
