import { Router } from 'express'
import {
  createOrder,
  createRazorpayOrder,
  getOrder,
  listMyOrders,
  verifyRazorpayPayment,
} from '../controllers/orderController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAuth)
router.get('/', listMyOrders)
router.post('/razorpay/order', createRazorpayOrder)
router.post('/razorpay/verify', verifyRazorpayPayment)
router.post('/', createOrder)
router.get('/:id', getOrder)

export default router
