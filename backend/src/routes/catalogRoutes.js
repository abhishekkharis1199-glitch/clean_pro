import { Router } from 'express'
import { getLocations, getServices } from '../controllers/catalogController.js'

export const catalogRoutes = Router()

catalogRoutes.get('/services', getServices)
catalogRoutes.get('/locations', getLocations)
