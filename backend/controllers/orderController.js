import { createHmac, timingSafeEqual } from 'node:crypto'
import mongoose from 'mongoose'
import Razorpay from 'razorpay'
import Cart from '../models/Cart.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'

function hasValidShippingAddress(shippingAddress) {
  const requiredAddressFields = ['name', 'addressLine', 'city', 'postalCode', 'phone']
  if (
    !shippingAddress ||
    typeof shippingAddress !== 'object' ||
    requiredAddressFields.some(
      (field) =>
        typeof shippingAddress[field] !== 'string' ||
        !shippingAddress[field].trim(),
    )
  ) {
    return false
  }

  return true
}

async function getOrderItems(userId, submittedItems) {
  const cart = submittedItems === undefined
    ? await Cart.findOne({ user: userId }).populate('items.product')
    : null
  const requestedItems = submittedItems ?? cart?.items.map((item) => ({
    productId: item.product?._id?.toString(),
    quantity: item.quantity,
  }))

  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    return { error: 'Your cart is empty.' }
  }

  const quantitiesByProduct = new Map()
  for (const item of requestedItems) {
    if (
      !item ||
      typeof item.productId !== 'string' ||
      !mongoose.isValidObjectId(item.productId) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      return { error: 'Your cart contains an invalid product or quantity.' }
    }

    const productId = item.productId
    quantitiesByProduct.set(
      productId,
      (quantitiesByProduct.get(productId) || 0) + item.quantity,
    )
  }

  const products = await Product.find({
    _id: { $in: [...quantitiesByProduct.keys()] },
  })

  if (products.length !== quantitiesByProduct.size) {
    return { error: 'One or more products are no longer available.' }
  }

  const items = []
  for (const product of products) {
    const quantity = quantitiesByProduct.get(product.id)
    if (quantity > product.stock) {
      return { error: `${product.name} does not have enough stock for that quantity.` }
    }

    items.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity,
    })
  }

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return { items, total, cart }
}

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  if (!keyId || !keySecret) return null

  return {
    keyId,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
  }
}

export async function createOrder(req, res) {
  const { shippingAddress, items: submittedItems, paymentMethod = 'cod' } = req.body

  if (!hasValidShippingAddress(shippingAddress)) {
    return res.status(400).json({
      message: 'Shipping address must include name, addressLine, city, postalCode, and phone.',
    })
  }

  if (paymentMethod !== 'cod') {
    return res.status(400).json({ message: 'Choose a supported payment method.' })
  }

  const orderData = await getOrderItems(req.user.id, submittedItems)
  if (orderData.error) return res.status(400).json({ message: orderData.error })

  const order = await Order.create({
    user: req.user.id,
    items: orderData.items,
    shippingAddress,
    total: orderData.total,
    paymentMethod: 'cod',
  })

  if (orderData.cart) {
    orderData.cart.items = []
    await orderData.cart.save()
  }

  return res.status(201).json({ order })
}

export async function createRazorpayOrder(req, res) {
  const { shippingAddress, items: submittedItems } = req.body

  if (!hasValidShippingAddress(shippingAddress)) {
    return res.status(400).json({
      message: 'Shipping address must include name, addressLine, city, postalCode, and phone.',
    })
  }

  const razorpay = getRazorpayClient()
  if (!razorpay) {
    return res.status(503).json({
      message: 'Online payments are not configured. Add Razorpay test keys to backend/.env.',
    })
  }

  const orderData = await getOrderItems(req.user.id, submittedItems)
  if (orderData.error) return res.status(400).json({ message: orderData.error })

  const amount = Math.round(orderData.total * 100)
  if (!Number.isSafeInteger(amount) || amount < 1) {
    return res.status(400).json({ message: 'The order total is invalid for online payment.' })
  }

  const localOrderId = new mongoose.Types.ObjectId()
  const gatewayOrder = await razorpay.client.orders.create({
    amount,
    currency: 'INR',
    receipt: localOrderId.toString(),
  })

  const order = await Order.create({
    _id: localOrderId,
    user: req.user.id,
    items: orderData.items,
    shippingAddress,
    total: orderData.total,
    paymentMethod: 'razorpay',
    paymentStatus: 'pending',
    razorpayOrderId: gatewayOrder.id,
  })

  if (orderData.cart) {
    orderData.cart.items = []
    await orderData.cart.save()
  }

  return res.status(201).json({
    orderId: order.id,
    keyId: razorpay.keyId,
    paymentOrderId: gatewayOrder.id,
    amount: gatewayOrder.amount,
    currency: gatewayOrder.currency,
  })
}

export async function verifyRazorpayPayment(req, res) {
  const {
    razorpay_order_id: paymentOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body

  if (
    typeof paymentOrderId !== 'string' ||
    typeof paymentId !== 'string' ||
    typeof signature !== 'string' ||
    !/^[a-f\d]{64}$/i.test(signature)
  ) {
    return res.status(400).json({ message: 'Razorpay returned invalid payment details.' })
  }

  const razorpay = getRazorpayClient()
  if (!razorpay) {
    return res.status(503).json({
      message: 'Online payments are not configured. Add Razorpay test keys to backend/.env.',
    })
  }

  const order = await Order.findOne({
    user: req.user.id,
    paymentMethod: 'razorpay',
    razorpayOrderId: paymentOrderId,
  })

  if (!order) {
    return res.status(404).json({ message: 'The payment order was not found.' })
  }

  const expectedSignature = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${paymentOrderId}|${paymentId}`)
    .digest()
  const receivedSignature = Buffer.from(signature, 'hex')

  if (
    expectedSignature.length !== receivedSignature.length ||
    !timingSafeEqual(expectedSignature, receivedSignature)
  ) {
    return res.status(400).json({ message: 'Payment verification failed.' })
  }

  if (order.paymentStatus === 'paid' && order.razorpayPaymentId === paymentId) {
    return res.json({ order })
  }
  if (order.paymentStatus === 'paid') {
    return res.status(409).json({ message: 'This order has already been paid.' })
  }

  let payment = await razorpay.client.payments.fetch(paymentId)
  const expectedAmount = Math.round(order.total * 100)

  if (
    payment.order_id !== paymentOrderId ||
    payment.amount !== expectedAmount ||
    payment.currency !== 'INR'
  ) {
    return res.status(400).json({ message: 'Payment details do not match this order.' })
  }

  if (payment.status === 'authorized') {
    payment = await razorpay.client.payments.capture(paymentId, expectedAmount, 'INR')
  }
  if (payment.status !== 'captured') {
    return res.status(400).json({ message: 'Razorpay has not captured this payment.' })
  }

  order.paymentStatus = 'paid'
  order.razorpayPaymentId = paymentId
  order.status = 'confirmed'
  await order.save()

  return res.json({ order })
}

export async function listMyOrders(req, res) {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(100)
  return res.json({ orders })
}

export async function getOrder(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid order ID.' })
  }

  const order = await Order.findOne({ _id: req.params.id, user: req.user.id })

  if (!order) {
    return res.status(404).json({ message: 'Order not found.' })
  }

  return res.json({ order })
}
