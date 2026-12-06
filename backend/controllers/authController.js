import jwt from 'jsonwebtoken'
import User from '../models/User.js'

function createToken(userId) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: '7d',
  })
}

export async function register(req, res) {
  const { name, email, password } = req.body

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      message: 'Provide a name, valid email, and password with 8-72 UTF-8 bytes.',
    })
  }

  const normalizedEmail = email.trim().toLowerCase()
  const existingUser = await User.exists({ email: normalizedEmail })

  if (existingUser) {
    return res.status(409).json({ message: 'An account with this email already exists.' })
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  })

  return res.status(201).json({
    token: createToken(user._id),
    user: { id: user.id, name: user.name, email: user.email },
  })
}

export async function login(req, res) {
  const { email, password } = req.body

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required.' })
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
  const passwordMatches = user ? await user.comparePassword(password) : false

  if (!user || !passwordMatches) {
    return res.status(401).json({ message: 'Email or password is incorrect.' })
  }

  return res.json({
    token: createToken(user._id),
    user: { id: user.id, name: user.name, email: user.email },
  })
}

export function getCurrentUser(req, res) {
  return res.json({ user: req.user })
}
