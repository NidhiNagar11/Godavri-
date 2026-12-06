import { Router } from 'express'
import {
  addCartItem,
  getCart,
  removeCartItem,
} from '../controllers/cartController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAuth)
router.get('/', getCart)
router.post('/items', addCartItem)
router.delete('/items/:productId', removeCartItem)

export default router
