import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { connectDB } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import productRoutes from './routes/productRoutes.js'

const app = express()
const port = Number(process.env.PORT) || 5000
const jwtSecret = process.env.JWT_SECRET

if (!jwtSecret || jwtSecret === 'replace-this-with-a-long-random-secret') {
  throw new Error('Set JWT_SECRET to a unique, long random value in backend/.env.')
}

const allowedOrigins = (
  process.env.CLIENT_ORIGIN ??
  'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      const error = new Error('This origin is not allowed by the CORS policy.')
      error.statusCode = 403
      return callback(error)
    },
  }),
)
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

app.use((error, _req, res, _next) => {
  console.error(error)

  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message })
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'A record with that value already exists.' })
  }

  return res.status(error.statusCode ?? 500).json({
    message: error.statusCode ? error.message : 'An unexpected server error occurred.',
  })
})

try {
  await connectDB()
  app.listen(port, () => {
    console.log(`API server listening on port ${port}`)
  })
} catch (error) {
  console.error('Unable to start the API server:', error)
  process.exitCode = 1
}
