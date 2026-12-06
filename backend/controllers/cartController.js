import mongoose from 'mongoose'
import Cart from '../models/Cart.js'
import Product from '../models/Product.js'

export async function getCart(req, res) {
  const cart = await Cart.findOne({ user: req.user.id }).populate('items.product')
  return res.json({ cart: cart ?? { items: [] } })
}

export async function addCartItem(req, res) {
  const { productId, quantity = 1 } = req.body

  if (
    typeof productId !== 'string' ||
    !mongoose.isValidObjectId(productId) ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return res.status(400).json({ message: 'Provide a valid product ID and positive quantity.' })
  }

  const product = await Product.findById(productId)

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' })
  }

  let cart = await Cart.findOne({ user: req.user.id })

  if (!cart) {
    cart = new Cart({ user: req.user.id, items: [] })
  }

  const item = cart.items.find((entry) => entry.product.toString() === productId)
  const nextQuantity = (item?.quantity ?? 0) + quantity

  if (nextQuantity > product.stock) {
    return res.status(400).json({ message: 'Requested quantity is not available in stock.' })
  }

  if (item) {
    item.quantity = nextQuantity
  } else {
    cart.items.push({ product: product._id, quantity })
  }

  await cart.save()
  await cart.populate('items.product')

  return res.json({ cart })
}

export async function removeCartItem(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId)) {
    return res.status(400).json({ message: 'Invalid product ID.' })
  }

  const cart = await Cart.findOne({ user: req.user.id })

  if (!cart) {
    return res.status(404).json({ message: 'Cart not found.' })
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== req.params.productId,
  )
  await cart.save()
  await cart.populate('items.product')

  return res.json({ cart })
}
