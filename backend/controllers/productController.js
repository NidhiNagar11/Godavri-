import mongoose from 'mongoose'
import Product from '../models/Product.js'

export async function listProducts(req, res) {
  const filter = {}

  if (typeof req.query.category === 'string' && req.query.category.trim()) {
    filter.category = req.query.category.trim()
  }

  if (req.query.featured === 'true') {
    filter.featured = true
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escapedSearch = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.name = { $regex: escapedSearch, $options: 'i' }
  }

  const products = await Product.find(filter).sort({ createdAt: -1 }).limit(100)
  return res.json({ products })
}

export async function getProduct(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID.' })
  }

  const product = await Product.findById(req.params.id)

  if (!product) {
    return res.status(404).json({ message: 'Product not found.' })
  }

  return res.json({ product })
}
