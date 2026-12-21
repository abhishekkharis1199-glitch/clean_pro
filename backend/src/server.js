import 'dotenv/config'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { authRoutes } from './routes/authRoutes.js'
import { providerRoutes } from './routes/providerRoutes.js'
import { providerDocumentRoutes } from './routes/providerDocumentRoutes.js'
import { catalogRoutes } from './routes/catalogRoutes.js'
import { customerRoutes } from './routes/customerRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'
import { checkDatabase } from './config/database.js'

const app = express()
const port = Number(process.env.PORT || 4000)

app.use(helmet())
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = new Set([
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ])
    callback(null, !origin || allowedOrigins.has(origin))
  },
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/provider', providerRoutes)
app.use('/api/provider/documents', providerDocumentRoutes)
app.use('/api/catalog', catalogRoutes)
app.use('/api/customer', customerRoutes)
app.use(errorHandler)

checkDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`CleanPro API listening on http://localhost:${port}`)
    })
  })
  .catch((error) => {
    console.error('Database connection failed:', error.message)
    process.exit(1)
  })
