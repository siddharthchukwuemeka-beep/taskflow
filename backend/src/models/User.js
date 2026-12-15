import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordSalt: { type: String, required: true },
    passwordHash: { type: String, required: true },
    sessionToken: { type: String, default: null },
    passwordResetTokenHash: { type: String, default: null },
    passwordResetExpires: { type: Date, default: null },
    settings: {
      emailAlerts: { type: Boolean, default: true },
      pushAlerts: { type: Boolean, default: false },
      showCompleted: { type: Boolean, default: true },
      compactList: { type: Boolean, default: false },
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    },
    profilePhoto: { type: String, default: '' },
    avatar: { type: String, default: 'avatar-sunrise' },
  },
  { timestamps: true, versionKey: false },
)

export default mongoose.model('User', userSchema)
