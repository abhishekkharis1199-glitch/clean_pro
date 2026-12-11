import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import fs from 'node:fs'
import { requireAuth } from '../middleware/auth.js'
import { requireProvider } from '../middleware/providerAuth.js'
import { uploadProviderDocuments } from '../controllers/providerDocumentController.js'

export const providerDocumentRoutes = Router()

const uploadRoot = path.resolve(process.cwd(), 'uploads/providers')
fs.mkdirSync(uploadRoot, { recursive: true })

const storage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, uploadRoot)
  },
  filename(req, file, callback) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')
    callback(null, `${cryptoRandomId()}-${safeName}`)
  },
})

function cryptoRandomId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function fileFilter(req, file, callback) {
  const allowed = file.fieldname === 'kycDocument'
    ? ['application/pdf', 'image/jpeg', 'image/png']
    : ['image/jpeg', 'image/png', 'image/webp']

  callback(allowed.includes(file.mimetype) ? null : new Error('Unsupported file type'), allowed.includes(file.mimetype))
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 2 },
})

providerDocumentRoutes.post(
  '/documents',
  requireAuth,
  requireProvider,
  upload.fields([
    { name: 'kycDocument', maxCount: 1 },
    { name: 'profilePhoto', maxCount: 1 },
  ]),
  uploadProviderDocuments,
)
