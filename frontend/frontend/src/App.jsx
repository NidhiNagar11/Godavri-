import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:5000/api'
const heroImage =
  'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=1400&q=90'

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve()

  return new Promise((resolve, reject) => {
    let script = document.querySelector('script[data-razorpay-checkout]')
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.dataset.razorpayCheckout = 'true'
      document.body.appendChild(script)
    }

    script.addEventListener('load', resolve, { once: true })
    script.addEventListener(
      'error',
      () => {
        script.remove()
        reject(new Error('Could not load Razorpay checkout. Check your internet connection and try again.'))
      },
      { once: true },
    )
  })
}

function getRoute() {
  const hash = window.location.hash.slice(1) || '/'
  return new URL(hash, window.location.origin)
}

function navigate(path) {
  window.location.hash = path
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function readSavedCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem('godavri-cart') || '[]')
    return Array.isArray(savedCart) ? savedCart : []
  } catch {
    return []
  }
}

function BrandLogo() {
  return (
    <svg
      className="brand-logo"
      viewBox="0 0 280 112"
      role="img"
      aria-label="Godavri Namkeen"
    >
      <path
        className="brand-logo-border"
        d="M140 5c10 0 17 8 27 10 10 2 19-5 28 0 9 5 9 15 17 21 8 6 20 5 25 14 5 9-1 17 2 26 3 8 13 14 10 23-3 9-14 10-20 16-6 7-6 17-15 21-9 4-17-2-27 0-10 2-17 10-27 8-10-2-13-10-23-10s-13 8-23 10c-10 2-17-6-27-8-10-2-18 4-27 0-9-4-9-14-15-21-6-6-17-7-20-16-3-9 7-15 10-23 3-9-3-17 2-26 5-9 17-8 25-14 8-6 8-16 17-21 9-5 18 2 28 0 10-2 17-10 27-10Z"
      />
      <path
        className="brand-logo-inner"
        d="M140 11c9 0 15 7 24 9 9 2 17-4 24 0 7 4 8 13 15 18 7 5 17 4 21 12 4 8-1 15 2 23 3 7 11 12 8 20-3 8-12 9-17 14-5 6-5 15-13 18-8 4-15-2-24 0-9 2-15 9-24 7-8-1-10-8-16-8s-8 7-16 8c-9 2-15-5-24-7-9-2-16 4-24 0-8-3-8-12-13-18-5-5-14-6-17-14-3-8 5-13 8-20 3-8-2-15 2-23 4-8 14-7 21-12 7-5 8-14 15-18 7-4 15 2 24 0 9-2 15-9 24-9Z"
      />
      <text className="brand-logo-name" x="140" y="58" textAnchor="middle">
        Godavri
      </text>
      <path className="brand-logo-rule" d="M87 72h35m36 0h35" />
      <text className="brand-logo-subtitle" x="140" y="78" textAnchor="middle">
        NAMKEEN
      </text>
      <path
        className="brand-logo-flourish"
        d="M140 18c-2 5-6 7-11 8 5 2 9 4 11 9 2-5 6-7 11-9-5-1-9-3-11-8Z"
      />
    </svg>
  )
}

function ProductCard({ product, index, onAdd }) {
  return (
    <article className="product-card">
      <a
        className="product-image"
        href={`#/product/${product._id}`}
        aria-label={`View ${product.name}`}
        onClick={(event) => {
          event.preventDefault()
          navigate(`/product/${product._id}`)
        }}
      >
        <span className="product-tag">{product.category || 'Namkeen'}</span>
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <span className="product-image-placeholder">Godavri Namkeen</span>
        )}
      </a>
      <button
        className="quick-add"
        type="button"
        aria-label={`Add ${product.name} to bag`}
        onClick={() => onAdd(product)}
      >
        +
      </button>
      <div className="product-info">
        <div>
          <span className="product-rating">
            ★ <small>{Number(product.rating ?? 0).toFixed(1)}</small>
          </span>
          <h3>
            <a
              href={`#/product/${product._id}`}
              onClick={(event) => {
                event.preventDefault()
                navigate(`/product/${product._id}`)
              }}
            >
              {product.name}
            </a>
          </h3>
          <p>
            {product.description}
            {product.weight ? ` · ${product.weight}` : ''}
          </p>
        </div>
        <strong className="product-price">
          ₹{Number(product.price).toLocaleString('en-IN')}
        </strong>
      </div>
      <span className="product-number">{String(index + 1).padStart(2, '0')}</span>
    </article>
  )
}

function ProductGrid({ products, onAdd }) {
  if (!products.length) {
    return <p className="product-message">No products found in this collection yet.</p>
  }

  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <ProductCard
          key={product._id}
          product={product}
          index={index}
          onAdd={onAdd}
        />
      ))}
    </div>
  )
}

function Newsletter() {
  const [submitted, setSubmitted] = useState(false)

  return (
    <section className="newsletter">
      <div>
        <p className="eyebrow">A little joy in your inbox</p>
        <h2>Good things, occasionally.</h2>
        <p>New batches, old favourites and a little Indore in your inbox.</p>
      </div>
      {submitted ? (
        <p className="newsletter-success" role="status">Thanks for joining us!</p>
      ) : (
        <form
          className="newsletter-form"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmitted(true)
          }}
        >
          <label className="visually-hidden" htmlFor="newsletter-email">Your email address</label>
          <input id="newsletter-email" type="email" placeholder="Your email address" required />
          <button className="button button-primary" type="submit">Count me in <span>→</span></button>
          <small>Only the good stuff. Unsubscribe anytime.</small>
        </form>
      )}
    </section>
  )
}

function ProductMessages({ loading, error, products, retry }) {
  if (loading) {
    return <p className="product-message" role="status">Loading products...</p>
  }

  if (error) {
    return (
      <div className="product-message product-error" role="alert">
        <p>{error}</p>
        <button className="retry-button" type="button" onClick={retry}>Try again</button>
      </div>
    )
  }

  if (!products.length) {
    return <p className="product-message">No products found yet.</p>
  }

  return null
}

function TextInput({ label, ...props }) {
  const { className, ...inputProps } = props
  return (
    <label className={className ? `field ${className}` : 'field'}>
      <span>{label}</span>
      <input {...inputProps} />
    </label>
  )
}

function App() {
  const [route, setRoute] = useState(getRoute)
  const [menuOpen, setMenuOpen] = useState(false)
  const [products, setProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productsError, setProductsError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [cart, setCart] = useState(readSavedCart)
  const [searchText, setSearchText] = useState('')
  const [notice, setNotice] = useState('')
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('godavri-token') || '')
  const [currentUser, setCurrentUser] = useState(null)
  const [accountLoading, setAccountLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [order, setOrder] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('godavri-last-order') || 'null')
    } catch {
      return null
    }
  })

  useEffect(() => {
    const syncRoute = () => {
      setRoute(getRoute())
      setMenuOpen(false)
      setFormError('')
    }

    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadProducts() {
      try {
        const response = await fetch(`${API_URL}/products`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'The server could not load products.')
        }

        if (!Array.isArray(data.products)) {
          throw new Error('The products API returned an unexpected response.')
        }

        if (!cancelled) setProducts(data.products)
      } catch (requestError) {
        if (!cancelled) {
          setProductsError(
            requestError instanceof TypeError
              ? 'Could not reach the backend. Check that it is running at http://localhost:5000.'
              : requestError.message,
          )
        }
      } finally {
        if (!cancelled) setLoadingProducts(false)
      }
    }

    loadProducts()
    return () => {
      cancelled = true
    }
  }, [retryCount])

  useEffect(() => {
    localStorage.setItem('godavri-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    if (!authToken) {
      return
    }

    let cancelled = false

    async function loadCurrentUser() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${authToken}` },
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Please sign in again.')
        if (!cancelled) setCurrentUser(data.user)
      } catch {
        if (!cancelled) {
          localStorage.removeItem('godavri-token')
          setAuthToken('')
          setCurrentUser(null)
        }
      }
    }

    loadCurrentUser()
    return () => {
      cancelled = true
    }
  }, [authToken])

  const path = route.pathname.replace(/\/+$/, '') || '/'
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.product.price) * item.quantity,
    0,
  )
  const productId = path.startsWith('/product/') ? path.split('/').pop() : ''
  const selectedProduct = products.find((item) => item._id === productId)
  const searchQuery = route.searchParams.get('q')?.trim() || ''

  let visibleProducts = products
  if (path === '/shop/namkeen') {
    visibleProducts = products.filter((product) => /sev|namkeen/i.test(product.category || ''))
  } else if (path === '/shop/mixtures') {
    visibleProducts = products.filter((product) => /mixture/i.test(product.category || ''))
  } else if (path === '/shop/gifts') {
    visibleProducts = products.filter((product) => /gift|combo|box/i.test(product.category || ''))
  } else if (path === '/search') {
    const query = searchQuery.toLowerCase()
    visibleProducts = products.filter((product) =>
      [product.name, product.description, product.category, product.weight]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    )
  }

  function addToCart(product) {
    setCart((items) => {
      const existing = items.find((item) => item.product._id === product._id)
      if (existing) {
        return items.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      }
      return [...items, { product, quantity: 1 }]
    })
    setNotice(`${product.name} added to your bag.`)
    window.setTimeout(() => setNotice(''), 2600)
  }

  function retryProducts() {
    setLoadingProducts(true)
    setProductsError('')
    setRetryCount((count) => count + 1)
  }

  function changeQuantity(productIdToChange, change) {
    setCart((items) =>
      items
        .map((item) =>
          item.product._id === productIdToChange
            ? { ...item, quantity: item.quantity + change }
            : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  async function submitAuth(event, mode) {
    event.preventDefault()
    setFormError('')
    const formData = new FormData(event.currentTarget)
    const body = Object.fromEntries(formData.entries())

    try {
      const response = await fetch(`${API_URL}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await response.json()

      if (!response.ok) throw new Error(data.message || 'Could not sign you in.')
      localStorage.setItem('godavri-token', data.token)
      setAuthToken(data.token)
      setCurrentUser(data.user)
      navigate(route.searchParams.get('next') === 'checkout' ? '/checkout' : '/account')
    } catch (requestError) {
      setFormError(
        requestError instanceof TypeError
          ? 'Could not reach the backend. Please check that it is running.'
          : requestError.message,
      )
    }
  }

  async function startRazorpayPayment(shippingAddress) {
    const response = await fetch(`${API_URL}/orders/razorpay/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        shippingAddress,
        items: cart.map(({ product, quantity }) => ({
          productId: product._id,
          quantity,
        })),
      }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Could not start Razorpay checkout.')

    await loadRazorpayCheckout()
    return new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'Godavri Namkeen',
        description: 'Your order',
        order_id: data.paymentOrderId,
        prefill: {
          name: shippingAddress.name,
          email: currentUser?.email || '',
          contact: shippingAddress.phone,
        },
        theme: { color: '#7d1822' },
        handler: async (paymentResponse) => {
          try {
            const verificationResponse = await fetch(`${API_URL}/orders/razorpay/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify(paymentResponse),
            })
            const verificationData = await verificationResponse.json()
            if (!verificationResponse.ok) {
              throw new Error(verificationData.message || 'Could not verify your payment.')
            }
            resolve(verificationData.order)
          } catch (verificationError) {
            reject(verificationError)
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment was cancelled. Your bag is still saved.')),
        },
      })
      checkout.on('payment.failed', (failure) => {
        reject(new Error(failure.error?.description || 'Razorpay could not complete the payment.'))
      })
      checkout.open()
    })
  }

  async function submitCheckout(event) {
    event.preventDefault()
    if (isPlacingOrder) return
    setFormError('')

    if (!authToken) {
      navigate('/sign-in?next=checkout')
      return
    }

    if (!cart.length) {
      setFormError('Your bag is empty. Add a snack before placing your order.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const shippingAddress = Object.fromEntries(formData.entries())

    try {
      setIsPlacingOrder(true)
      if (paymentMethod === 'razorpay') {
        const confirmedOrder = await startRazorpayPayment(shippingAddress)
        setOrder(confirmedOrder)
        sessionStorage.setItem('godavri-last-order', JSON.stringify(confirmedOrder))
        setCart([])
        navigate('/order-confirmation')
        return
      }

      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          shippingAddress,
          paymentMethod: 'cod',
          items: cart.map(({ product, quantity }) => ({
            productId: product._id,
            quantity,
          })),
        }),
      })
      const data = await response.json()

      if (!response.ok) throw new Error(data.message || 'Could not place your order.')
      setOrder(data.order)
      sessionStorage.setItem('godavri-last-order', JSON.stringify(data.order))
      setCart([])
      navigate('/order-confirmation')
    } catch (requestError) {
      setFormError(
        requestError instanceof TypeError
          ? 'Could not reach the backend. Please try again.'
          : requestError.message,
      )
    } finally {
      setIsPlacingOrder(false)
    }
  }

  const [accountOrders, setAccountOrders] = useState([])

  useEffect(() => {
    if (path !== '/account') return

    if (!authToken) {
      navigate('/signed-out')
      return
    }

    let cancelled = false

    async function loadAccount() {
      try {
        const [userResponse, orderResponse] = await Promise.all([
          fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${authToken}` } }),
          fetch(`${API_URL}/orders`, { headers: { Authorization: `Bearer ${authToken}` } }),
        ])
        const userData = await userResponse.json()
        const orderData = await orderResponse.json()
        if (!userResponse.ok) throw new Error(userData.message || 'Please sign in again.')
        if (!orderResponse.ok) throw new Error(orderData.message || 'Could not load orders.')
        if (!cancelled) {
          setCurrentUser(userData.user)
          setAccountOrders(orderData.orders)
          setFormError('')
        }
      } catch (requestError) {
        if (!cancelled) setFormError(requestError.message)
      } finally {
        if (!cancelled) setAccountLoading(false)
      }
    }

    loadAccount()
    return () => {
      cancelled = true
    }
  }, [path, authToken])

  const isShopPage = ['/shop', '/shop/namkeen', '/shop/mixtures', '/shop/gifts', '/search'].includes(path)
  const shopTitle = {
    '/shop': ['Find your kind of crunch.', 'Everything fresh from our Indore kitchen.'],
    '/shop/namkeen': ['The classics, with a crunch.', 'A little taste of Indore in every pack.'],
    '/shop/mixtures': ['A little bit of everything.', 'Sweet, spicy and always moreish.'],
    '/shop/gifts': ['A box full of good taste.', 'A thoughtful gift for every kind of snacker.'],
    '/search': [`Search results for “${searchQuery}”`, 'Find your next favourite snack.'],
  }[path]

  return (
    <div className="storefront">
      <div className="announcement">
        A little taste of Indore, delivered to your doorstep <span aria-hidden="true">✦</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#/" aria-label="Godavri Namkeen home" onClick={(event) => { event.preventDefault(); navigate('/') }}>
          <BrandLogo />
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span /><span />
        </button>
        <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'}>
          <a href="#/" onClick={(event) => { event.preventDefault(); navigate('/') }}>Home</a>
          <a href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop</a>
          <a href="#/shop/namkeen" onClick={(event) => { event.preventDefault(); navigate('/shop/namkeen') }}>Namkeen</a>
          <a href="#/shop/mixtures" onClick={(event) => { event.preventDefault(); navigate('/shop/mixtures') }}>Mixtures</a>
          <a href="#/shop/gifts" onClick={(event) => { event.preventDefault(); navigate('/shop/gifts') }}>Combos & gifts</a>
          <a href="#/story" onClick={(event) => { event.preventDefault(); navigate('/story') }}>Our story</a>
        </nav>
        <form
          className="header-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            navigate(`/search?q=${encodeURIComponent(searchText.trim())}`)
          }}
        >
          <label className="visually-hidden" htmlFor="site-search">Search products</label>
          <input
            id="site-search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search"
          />
          <button type="submit" aria-label="Search">⌕</button>
        </form>
        <a className="account-link" href="#/account" onClick={(event) => { event.preventDefault(); navigate(authToken ? '/account' : '/sign-in') }}>Account</a>
        <a className="cart-button" href="#/bag" aria-label={`Shopping bag, ${cartCount} items`} onClick={(event) => { event.preventDefault(); navigate('/bag') }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" />
          </svg>
          <span>Bag</span><span className="cart-count">{cartCount}</span>
        </a>
      </header>

      {notice && <div className="toast" role="status">{notice}</div>}

      <main>
        {path === '/' && (
          <>
            <section className="hero-section" id="home">
              <div className="hero-copy">
                <p className="eyebrow"><span /> Made with love in Indore</p>
                <h1>Authentic Indori<br />taste. <em>Every bite.</em></h1>
                <p className="hero-description">
                  From our family kitchen to yours — discover the flavours and crunch that make Indore snack time special.
                </p>
                <div className="hero-actions">
                  <a className="button button-primary" href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Find your favourite <span aria-hidden="true">↗</span></a>
                  <a className="text-link" href="#/story" onClick={(event) => { event.preventDefault(); navigate('/story') }}>Our little story <span>→</span></a>
                </div>
                <div className="hero-note">
                  <span className="note-stars" aria-label="5 out of 5 stars">★★★★★</span>
                  <span>Loved by snackers across India</span>
                </div>
              </div>
              <div className="hero-art">
                <div className="hero-image-frame"><img src={heroImage} alt="A table of Indian snacks and spices" /></div>
                <div className="hero-stamp"><span>Since</span><strong>1984</strong><span>Indore, India</span></div>
                <div className="hero-scribble" aria-hidden="true">good things<br />take a little<br /><em>crunch</em></div>
              </div>
            </section>
            <section className="promise-strip" aria-label="Our promises">
              <div><span className="promise-icon">✳</span><strong>Freshly made</strong><small>Small batches, always</small></div>
              <div><span className="promise-icon">♡</span><strong>Family recipes</strong><small>Passed down with love</small></div>
              <div><span className="promise-icon">⌁</span><strong>Real ingredients</strong><small>Nothing you don't need</small></div>
              <div><span className="promise-icon">☼</span><strong>Made in Indore</strong><small>Our home, our flavour</small></div>
            </section>
            <section className="shop-section section-wrap">
              <div className="section-heading">
                <div><p className="eyebrow">Good things to munch on</p><h2>What are you <em>craving?</em></h2></div>
                <a className="text-link shop-all" href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop all namkeen <span>→</span></a>
              </div>
              {loadingProducts || productsError || !products.length
                ? <ProductMessages loading={loadingProducts} error={productsError} products={products} retry={retryProducts} />
                : <ProductGrid products={products.slice(0, 4)} onAdd={addToCart} />}
            </section>
            <section className="story-section">
              <div className="story-image"><img src="https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=1200&q=85" alt="A meal made with Indian spices" loading="lazy" /><span className="story-image-label">A little piece of Indore</span></div>
              <div className="story-copy"><p className="eyebrow">Our story, served fresh</p><h2>Some flavours<br />feel like <em>home.</em></h2><p>It began in Indore, with a family recipe, a handful of spices and a belief that the best things are meant to be shared. That same care goes into every crunchy, delicious batch we make today.</p><a className="button button-outline" href="#/story" onClick={(event) => { event.preventDefault(); navigate('/story') }}>A little more about us <span>→</span></a></div>
            </section>
            <section className="review-section"><p className="eyebrow">A note from our snack-loving family</p><div className="review-stars" aria-label="5 out of 5 stars">★★★★★</div><blockquote>“The taste took me straight back to Indore. We finished the pack before the chai was even ready!”</blockquote><p className="review-author">— Meera S. <span>· Verified snack lover</span></p></section>
          </>
        )}

        {isShopPage && (
          <section className="listing-page section-wrap">
            <div className="listing-banner">
              <p className="eyebrow">From Indore, with love</p>
              <h1>{shopTitle[0]}</h1>
              <p>{shopTitle[1]}</p>
            </div>
            <div className="listing-toolbar">
              <div className="category-links">
                <a className={path === '/shop' ? 'active' : ''} href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>All snacks</a>
                <a className={path === '/shop/namkeen' ? 'active' : ''} href="#/shop/namkeen" onClick={(event) => { event.preventDefault(); navigate('/shop/namkeen') }}>Namkeen</a>
                <a className={path === '/shop/mixtures' ? 'active' : ''} href="#/shop/mixtures" onClick={(event) => { event.preventDefault(); navigate('/shop/mixtures') }}>Mixtures</a>
                <a className={path === '/shop/gifts' ? 'active' : ''} href="#/shop/gifts" onClick={(event) => { event.preventDefault(); navigate('/shop/gifts') }}>Combos & gifts</a>
              </div>
              <span>{visibleProducts.length} delicious things</span>
            </div>
            {loadingProducts || productsError
              ? <ProductMessages loading={loadingProducts} error={productsError} products={products} retry={retryProducts} />
              : <ProductGrid products={visibleProducts} onAdd={addToCart} />}
          </section>
        )}

        {path === '/story' && (
          <section className="story-page">
            <div className="story-page-hero">
              <img src="https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=1500&q=85" alt="An Indian meal shared at the table" />
              <div><p className="eyebrow">Our story</p><h1>A little joy.<br />A lot of <em>Indore.</em></h1></div>
            </div>
            <div className="story-page-copy"><p className="eyebrow">Since 1984</p><h2>Good food brings us <em>together.</em></h2><p>Our story started in a family kitchen in Indore, where every batch was mixed, tasted and shared with people we love. We still make our namkeen with that same care: honest ingredients, recipes worth keeping and a little extra crunch for the journey.</p><p>From our home to yours, thank you for making room at your table for Godavri.</p><a className="button button-primary" href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Find your favourite <span>→</span></a></div>
          </section>
        )}

        {path.startsWith('/product/') && (
          <section className="product-detail section-wrap">
            {loadingProducts ? <p className="product-message">Loading product...</p> : selectedProduct ? (
              <>
                <div className="breadcrumbs"><a href="#/" onClick={(event) => { event.preventDefault(); navigate('/') }}>Home</a><span> / </span><a href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop</a><span> / {selectedProduct.name}</span></div>
                <div className="detail-layout">
                  <div className="detail-photo">{selectedProduct.image ? <img src={selectedProduct.image} alt={selectedProduct.name} /> : <div className="product-image-placeholder">Godavri Namkeen</div>}</div>
                  <div className="detail-copy">
                    <p className="eyebrow">{selectedProduct.category || 'Made in Indore'}</p>
                    <h1>{selectedProduct.name}</h1>
                    <p className="detail-rating">★★★★★ <span>{Number(selectedProduct.rating ?? 0).toFixed(1)} · A snack-lover favourite</span></p>
                    <p className="detail-description">{selectedProduct.description}</p>
                    <p className="detail-weight">{selectedProduct.weight || 'Freshly packed'} · Made with care</p>
                    <strong className="detail-price">₹{Number(selectedProduct.price).toLocaleString('en-IN')}</strong>
                    <p className="stock-note">{selectedProduct.stock > 0 ? 'Freshly packed and ready to go.' : 'Currently out of stock.'}</p>
                    <button className="button button-primary add-detail" type="button" disabled={selectedProduct.stock < 1} onClick={() => addToCart(selectedProduct)}>Add to bag <span>→</span></button>
                    <p className="detail-footnote">A little Indore, delivered to your doorstep.</p>
                  </div>
                </div>
                <div className="detail-extra"><h2>A little more about the <em>crunch.</em></h2><p>{selectedProduct.description} Made in small batches and packed fresh, just for your snack breaks.</p></div>
                <section className="related-products"><div className="section-heading"><div><p className="eyebrow">You might also love</p><h2>More good things.</h2></div></div><ProductGrid products={products.filter((item) => item._id !== selectedProduct._id).slice(0, 4)} onAdd={addToCart} /></section>
              </>
            ) : <div className="empty-state"><p className="eyebrow">Couldn't find that snack</p><h1>That product isn't here.</h1><a className="button button-primary" href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Browse all snacks <span>→</span></a></div>}
          </section>
        )}

        {['/sign-in', '/create-account'].includes(path) && (
          <section className="auth-page">
            <div className="auth-photo" style={{ backgroundImage: `url("${heroImage}")` }}><div><p className="eyebrow">A seat at our table</p><h2>Good to have you<br />back at the table.</h2><p>Come on in. There's always room for one more.</p></div></div>
            <div className="auth-panel">
              <p className="eyebrow">{path === '/sign-in' ? 'Welcome back' : 'Join our snack-loving family'}</p>
              <h1>{path === '/sign-in' ? 'Sign in to Godavri.' : 'Create your account.'}</h1>
              <p className="auth-intro">{path === '/sign-in' ? 'Pick up right where your cravings left off.' : 'Your favourites, order updates and a little more Indore.'}</p>
              <form className="form-stack" onSubmit={(event) => submitAuth(event, path === '/sign-in' ? 'login' : 'register')}>
                {path === '/create-account' && <TextInput label="Your name" name="name" autoComplete="name" required maxLength={100} />}
                <TextInput label="Email address" name="email" type="email" autoComplete="email" required />
                <TextInput label="Password" name="password" type="password" autoComplete={path === '/sign-in' ? 'current-password' : 'new-password'} minLength={8} required />
                {formError && <p className="form-error" role="alert">{formError}</p>}
                <button className="button button-primary form-submit" type="submit">{path === '/sign-in' ? 'Sign in' : 'Create account'} <span>→</span></button>
              </form>
              <p className="auth-switch">{path === '/sign-in' ? 'New to Godavri?' : 'Already part of the family?'} <a href={path === '/sign-in' ? '#/create-account' : '#/sign-in'} onClick={(event) => { event.preventDefault(); navigate(path === '/sign-in' ? '/create-account' : '/sign-in') }}>{path === '/sign-in' ? 'Create an account' : 'Sign in'}</a></p>
            </div>
          </section>
        )}

        {path === '/signed-out' && (
          <section className="empty-state signed-out">
            <p className="eyebrow">Your table is waiting</p><h1>Sign in to see your account.</h1><p>Check your orders, save your details and get back to the good stuff.</p>
            <a className="button button-primary" href="#/sign-in" onClick={(event) => { event.preventDefault(); navigate('/sign-in') }}>Sign in <span>→</span></a>
            <p className="auth-switch">New here? <a href="#/create-account" onClick={(event) => { event.preventDefault(); navigate('/create-account') }}>Create an account</a></p>
          </section>
        )}

        {path === '/account' && (
          <section className="account-page section-wrap">
            <p className="eyebrow">Your Godavri</p><h1>My account</h1>
            {accountLoading ? <p className="product-message">Loading your account...</p> : !authToken ? (
              <div className="empty-state"><p>Please sign in to see your account and orders.</p><button className="button button-primary" type="button" onClick={() => navigate('/sign-in')}>Sign in <span>→</span></button></div>
            ) : (
              <>
                <div className="account-welcome"><div><span className="eyebrow">Welcome back</span><h2>{currentUser?.name || 'Snack lover'}</h2><p>{currentUser?.email}</p></div><button className="text-button" type="button" onClick={() => { localStorage.removeItem('godavri-token'); setAuthToken(''); setCurrentUser(null); navigate('/signed-out') }}>Sign out</button></div>
                {formError && <p className="form-error" role="alert">{formError}</p>}
                <div className="account-orders"><h2>Your orders</h2>{accountOrders.length ? accountOrders.map((entry) => <div className="order-list-item" key={entry._id}><span>Order {entry._id.slice(-6).toUpperCase()}</span><span>{new Date(entry.createdAt).toLocaleDateString('en-IN')}</span><strong>₹{Number(entry.total).toLocaleString('en-IN')}</strong><span className="order-status">{entry.status}</span></div>) : <div className="empty-inline"><p>No orders just yet. Your next favourite is waiting.</p><a className="text-link" href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop the snacks <span>→</span></a></div>}</div>
              </>
            )}
          </section>
        )}

        {path === '/bag' && (
          <section className="bag-page section-wrap">
            <p className="eyebrow">Almost snack time</p><h1>Your shopping bag.</h1>
            {!cart.length ? <div className="empty-state"><p>Your bag is taking a little break. Let's find it something delicious.</p><button className="button button-primary" type="button" onClick={() => navigate('/shop')}>Find your favourite <span>→</span></button></div> : (
              <div className="bag-layout">
                <div className="bag-items">
                  {cart.map(({ product, quantity }) => (
                    <article className="bag-item" key={product._id}>
                      <a className="bag-item-image" href={`#/product/${product._id}`} onClick={(event) => { event.preventDefault(); navigate(`/product/${product._id}`) }}>{product.image ? <img src={product.image} alt={product.name} /> : <span>Godavri</span>}</a>
                      <div className="bag-item-copy"><p className="eyebrow">{product.category || 'Namkeen'} · {product.weight || 'Freshly packed'}</p><h2>{product.name}</h2><p>{product.description}</p><button className="text-button" type="button" onClick={() => setCart((items) => items.filter((item) => item.product._id !== product._id))}>Remove</button></div>
                      <div className="quantity-control"><button type="button" aria-label="Decrease quantity" onClick={() => changeQuantity(product._id, -1)}>−</button><span>{quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => changeQuantity(product._id, 1)}>+</button></div>
                      <strong className="bag-item-price">₹{(Number(product.price) * quantity).toLocaleString('en-IN')}</strong>
                    </article>
                  ))}
                </div>
                <aside className="order-summary"><p className="eyebrow">A little order summary</p><h2>Your total</h2><div><span>Subtotal</span><strong>₹{cartTotal.toLocaleString('en-IN')}</strong></div><div><span>Shipping</span><strong>Calculated at checkout</strong></div><p className="summary-note">Shipping and delivery details are confirmed at checkout.</p><button className="button button-primary form-submit" type="button" onClick={() => navigate(authToken ? '/checkout' : '/sign-in?next=checkout')}>Continue to checkout <span>→</span></button><button className="text-button continue-shopping" type="button" onClick={() => navigate('/shop')}>Keep browsing</button></aside>
              </div>
            )}
          </section>
        )}

        {path === '/checkout' && (
          <section className="checkout-page section-wrap">
            <p className="eyebrow">One step closer to snack time</p><h1>Checkout.</h1>
            {!authToken ? <div className="empty-state"><p>Sign in to securely place your order.</p><button className="button button-primary" type="button" onClick={() => navigate('/sign-in?next=checkout')}>Sign in to continue <span>→</span></button></div> : !cart.length ? <div className="empty-state"><p>Your bag is empty. Add a snack before checkout.</p><button className="button button-primary" type="button" onClick={() => navigate('/shop')}>Browse snacks <span>→</span></button></div> : (
              <div className="checkout-layout">
                <form className="checkout-form" onSubmit={submitCheckout}>
                  <h2>Delivery details</h2>
                  <div className="form-grid">
                    <TextInput label="Full name" name="name" autoComplete="name" required />
                    <TextInput label="Phone number" name="phone" type="tel" autoComplete="tel" required />
                    <TextInput label="Address" name="addressLine" autoComplete="street-address" required className="field-wide" />
                    <TextInput label="City" name="city" autoComplete="address-level2" required />
                    <TextInput label="Postal code" name="postalCode" autoComplete="postal-code" required />
                  </div>
                  <h2 className="payment-title">Payment</h2>
                  <label className={`payment-option${paymentMethod === 'cod' ? ' is-selected' : ''}`}>
                    <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                    <span><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></span><span>Available</span>
                  </label>
                  <label className={`payment-option${paymentMethod === 'razorpay' ? ' is-selected' : ''}`}>
                    <input type="radio" name="payment" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} />
                    <span><strong>Pay online with Razorpay</strong><small>UPI, cards and net banking. Test keys required.</small></span><span>Online</span>
                  </label>
                  {paymentMethod === 'razorpay' && <p className="payment-note">Add Razorpay test keys to backend/.env to enable online payment. Never put the secret key in this frontend.</p>}
                  {formError && <p className="form-error" role="alert">{formError}</p>}
                  <button className="button button-primary form-submit" type="submit" disabled={isPlacingOrder}>{isPlacingOrder ? 'Placing your order…' : 'Place your order'} <span>→</span></button>
                </form>
                <aside className="order-summary"><p className="eyebrow">Your bag</p><h2>Order summary</h2>{cart.map(({ product, quantity }) => <div className="summary-item" key={product._id}><span>{quantity} × {product.name}</span><strong>₹{(Number(product.price) * quantity).toLocaleString('en-IN')}</strong></div>)}<div className="summary-total"><span>Total</span><strong>₹{cartTotal.toLocaleString('en-IN')}</strong></div><p className="summary-note">Packed with care in Indore.</p></aside>
              </div>
            )}
          </section>
        )}

        {path === '/order-confirmation' && (
          <section className="confirmation-page section-wrap">
            <p className="eyebrow">Thank you for choosing Godavri</p><div className="confirmation-mark">✓</div><h1>Good things are on their way{currentUser?.name ? `, ${currentUser.name.split(' ')[0]}` : ''}.</h1><p className="confirmation-intro">Your order is in. We'll take it from here and get your Indore favourites ready with care.</p>
            {order && <div className="confirmation-card"><div><span className="eyebrow">Order number</span><strong>#{order._id?.slice(-8).toUpperCase()}</strong></div><div>{order.items?.map((item) => <p key={item.product}>{item.quantity} × {item.name}<strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</strong></p>)}</div><div className="summary-total"><span>Total</span><strong>₹{Number(order.total).toLocaleString('en-IN')}</strong></div><p className="payment-note">Payment: {order.paymentMethod === 'razorpay' ? (order.paymentStatus === 'paid' ? 'Paid online via Razorpay' : 'Razorpay payment pending') : 'Cash on delivery'}</p></div>}
            <button className="button button-primary" type="button" onClick={() => navigate('/shop')}>Keep exploring <span>→</span></button>
          </section>
        )}
      </main>

      <Newsletter />
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-about">
            <a className="brand footer-brand" href="#/" onClick={(event) => { event.preventDefault(); navigate('/') }}><BrandLogo /></a>
            <p>Authentic Indori flavour, made with love and a little extra crunch.</p>
          </div>
          <nav className="footer-column" aria-label="Shop">
            <h2>Shop</h2>
            <a href="#/shop" onClick={(event) => { event.preventDefault(); navigate('/shop') }}>Shop all</a>
            <a href="#/shop/namkeen" onClick={(event) => { event.preventDefault(); navigate('/shop/namkeen') }}>Namkeen</a>
            <a href="#/shop/mixtures" onClick={(event) => { event.preventDefault(); navigate('/shop/mixtures') }}>Mixtures</a>
            <a href="#/shop/gifts" onClick={(event) => { event.preventDefault(); navigate('/shop/gifts') }}>Combos &amp; gifts</a>
          </nav>
          <nav className="footer-column" aria-label="Discover">
            <h2>Discover</h2>
            <a href="#/story" onClick={(event) => { event.preventDefault(); navigate('/story') }}>Our story</a>
            <a href="#/search" onClick={(event) => { event.preventDefault(); navigate('/search') }}>Search</a>
          </nav>
          <nav className="footer-column" aria-label="Your account">
            <h2>Your account</h2>
            <a href="#/account" onClick={(event) => { event.preventDefault(); navigate(authToken ? '/account' : '/sign-in') }}>My account</a>
            <a href="#/bag" onClick={(event) => { event.preventDefault(); navigate('/bag') }}>Shopping bag</a>
          </nav>
        </div>
        <div className="footer-bottom">
          <p>© Godavri Namkeen. Made with a little extra love (and a lot of crunch).</p>
          <a href="#/" className="back-top" onClick={(event) => { event.preventDefault(); navigate('/') }}>Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}

export default App
