import path from 'node:path'
import { pool } from '../config/database.js'

export async function uploadProviderDocuments(req, res, next) {
  try {
    const kycDocument = req.files?.kycDocument?.[0]
    const profilePhoto = req.files?.profilePhoto?.[0]

    if (!kycDocument) {
      return res.status(400).json({ message: 'A KYC document is required' })
    }
    if (!profilePhoto) {
      return res.status(400).json({ message: 'A profile photo is required' })
    }

    const providerProfileId = req.provider.id

    await pool.query(
      `INSERT INTO cleanpro.provider_documents
       (provider_profile_id, document_type, storage_key, content_type, file_size_bytes)
       VALUES ($1, 'identity', $2, $3, $4)
       ON CONFLICT (storage_key) DO NOTHING`,
      [
        providerProfileId,
        path.relative(process.cwd(), kycDocument.path).replaceAll(path.sep, '/'),
        kycDocument.mimetype,
        kycDocument.size,
      ],
    )

    if (profilePhoto) {
      await pool.query(
        `UPDATE cleanpro.provider_profiles
         SET profile_photo_key=$1, updated_at=now()
         WHERE id=$2`,
        [
          path.relative(process.cwd(), profilePhoto.path).replaceAll(path.sep, '/'),
          providerProfileId,
        ],
      )
    }

    res.status(201).json({
      message: 'Provider documents uploaded',
      kycUploaded: true,
      profilePhotoUploaded: Boolean(profilePhoto),
    })
  } catch (error) {
    next(error)
  }
}
