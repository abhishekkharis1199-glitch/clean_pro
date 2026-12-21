import { Router } from 'express'
import { getLocations, getServices, getProviders, getCleaningPackages } from '../controllers/catalogController.js'

export const catalogRoutes = Router()

catalogRoutes.get('/services', getServices)
catalogRoutes.get('/locations', getLocations)
catalogRoutes.get('/providers', getProviders)
catalogRoutes.get('/cleaning-packages', getCleaningPackages)
