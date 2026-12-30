import {
  createBrowserRouter,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from './router'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react'

type Product = {
  id: string
  name: string
  price: number
  grams: number
  unit: string
  category: string
  blibli?: boolean
  imageClass: string
}

type Cart = Record<string, number>
type PaymentMethod = 'qris' | 'debit' | 'ewallet'
type PointEntry = {
  orderId: string
  points: number
  createdAt: number
}
type Profile = {
  name: string
  avatar?: string
  cover?: string
}
type Order = {
  id: string
  createdAt: number
  storedAt?: number
  reminderShown: boolean
  completed: boolean
  pointsAwarded?: number
  tierUp?: string
  lockerId: string
  paymentMethod: PaymentMethod
  cart: Cart
  iceForFreshFood?: boolean
  /** Kept for orders saved before meat became eligible for the ice add-on. */
  iceForFish?: boolean
}

type Store = {
  cart: Cart
  lockerSelected: boolean
  selectedLockerId: string
  paymentMethod: PaymentMethod
  order: Order | null
  orders: Order[]
  category: string
  iceForFreshFood: boolean
  memberPoints: number
  pointHistory: PointEntry[]
  profile: Profile
  setCategory: (value: string) => void
  setIceForFreshFood: (value: boolean) => void
  setProfile: (value: Profile) => void
  setLockerSelected: (value: boolean) => void
  setSelectedLockerId: (value: string) => void
  setPaymentMethod: (value: PaymentMethod) => void
  add: (id: string) => void
  change: (id: string, amount: number) => void
  remove: (id: string) => void
  createOrder: () => Order
  updateOrder: (patch: Partial<Order>) => void
  completeOrder: () => void
  reset: () => void
}

const products: Product[] = [
  {
    id: 'phone',
    name: 'HP 128 GB',
    price: 2799000,
    grams: 200,
    unit: '200 g/unit',
    category: 'Gadget',
    blibli: true,
    imageClass: 'product-phone',
  },
  {
    id: 'carrot',
    name: 'Wortel',
    price: 12000,
    grams: 100,
    unit: '100 g/bungkus',
    category: 'Sayuran',
    imageClass: 'product-carrot',
  },
  {
    id: 'rice',
    name: 'Beras kemasan',
    price: 150000,
    grams: 10000,
    unit: '10 kg/karung',
    category: 'Makanan',
    imageClass: 'product-rice',
  },
  {
    id: 'water',
    name: 'Air mineral',
    price: 5000,
    grams: 600,
    unit: '600 g/botol',
    category: 'Minuman',
    imageClass: 'product-water',
  },
  {
    id: 'bread',
    name: 'Roti tawar',
    price: 18000,
    grams: 400,
    unit: '400 g/bungkus',
    category: 'Makanan',
    imageClass: 'product-bread',
  },
  {
    id: 'cabbage',
    name: 'Kubis segar',
    price: 16000,
    grams: 500,
    unit: '500 g/buah',
    category: 'Sayuran',
    imageClass: 'product-cabbage',
  },
  {
    id: 'beef',
    name: 'Daging sapi',
    price: 95000,
    grams: 500,
    unit: '500 g/tray',
    category: 'Makanan',
    imageClass: 'product-beef',
  },
  {
    id: 'milk',
    name: 'Susu UHT',
    price: 22000,
    grams: 1000,
    unit: '1 kg/kotak',
    category: 'Minuman',
    imageClass: 'product-milk',
  },
  {
    id: 'fish',
    name: 'Ikan segar',
    price: 65000,
    grams: 500,
    unit: '500 g/ekor',
    category: 'Makanan',
    imageClass: 'product-fish',
  },
]

const ICE_ADDON_PRICE = 5000

function hasFreshFood(cart: Cart) {
  return Boolean(cart.fish || cart.beef)
}

function orderHasIce(order: Order) {
  return order.iceForFreshFood ?? order.iceForFish ?? false
}

const lockers = [
  {
    id: 'bintaro',
    name: 'Locker Bintaro',
    landmark: 'Dekat pos satpam',
    area: 'Sektor 7',
    available: 6,
    pinClass: 'pin-bintaro',
  },
  {
    id: 'menteng',
    name: 'Locker Menteng',
    landmark: 'Samping Taman Menteng',
    area: 'Bintaro Jaya',
    available: 4,
    pinClass: 'pin-menteng',
  },
  {
    id: 'emerald',
    name: 'Locker Emerald',
    landmark: 'Depan minimarket cluster',
    area: 'Emerald Residence',
    available: 2,
    pinClass: 'pin-emerald',
  },
] as const

function getLocker(id?: string) {
  return lockers.find((locker) => locker.id === id) || lockers[0]
}

const tiers = [
  {
    id: 'basic',
    name: 'Basic',
    min: 0,
    max: 100,
    range: '0–100 poin',
    symbol: 'line',
    benefit: 'Voucher sambutan Rp5.000 untuk pengiriman pertama, minimum belanja produk Rp100.000.',
    subsidy: 'Rp5.000 sekali',
  },
  {
    id: 'silver',
    name: 'Silver Chariot',
    min: 101,
    max: 10000,
    range: '101–10.000 poin',
    symbol: 'double',
    benefit: '1 voucher Rp5.000 per bulan, minimum belanja produk Rp125.000.',
    subsidy: 'Rp5.000/bulan',
  },
  {
    id: 'gold',
    name: 'Gold Experience',
    min: 10001,
    max: 50000,
    range: '10.001–50.000 poin',
    symbol: 'circle',
    benefit: '2 voucher Rp7.500 per bulan, minimum belanja produk Rp150.000.',
    subsidy: 'Rp15.000/bulan',
  },
  {
    id: 'platinum',
    name: 'Star Platinum',
    min: 50001,
    max: 100000,
    range: '50.001–100.000 poin',
    symbol: 'star',
    benefit: '2 voucher Rp10.000 per bulan, minimum belanja produk Rp175.000, plus akses awal promo produk terpilih.',
    subsidy: 'Rp20.000/bulan',
  },
  {
    id: 'diamond',
    name: 'Crazy Diamond',
    min: 100001,
    max: Infinity,
    range: '100.001+ poin',
    symbol: 'diamond',
    benefit: '3 voucher Rp10.000 per bulan, minimum belanja produk Rp175.000, akses awal promo, dan layanan prioritas untuk kendala pesanan.',
    subsidy: 'Rp30.000/bulan',
  },
] as const

function getTier(points: number) {
  return tiers.find((tier) => points >= tier.min && points <= tier.max) || tiers[0]
}

const StoreContext = createContext<Store | null>(null)

function loadState() {
  try {
    return JSON.parse(localStorage.getItem('skymarket-demo') || '{}')
  } catch {
    return {}
  }
}

function StoreProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(loadState, [])
  const initialOrders: Order[] = initial.orders || (initial.order ? [initial.order] : [])
  const initialPointHistory: PointEntry[] = initial.pointHistory || initialOrders
    .filter((item) => item.completed)
    .map((item) => ({
      orderId: item.id,
      points: Math.floor(totals(item.cart, orderHasIce(item)).subtotal / 10000),
      createdAt: item.createdAt,
    }))
  const [cart, setCart] = useState<Cart>(initial.cart || {})
  const [lockerSelected, setLockerSelected] = useState(Boolean(initial.lockerSelected))
  const [selectedLockerId, setSelectedLockerId] = useState(initial.selectedLockerId || 'bintaro')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial.paymentMethod || 'qris')
  const [order, setOrder] = useState<Order | null>(initial.order || null)
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [category, setCategory] = useState(initial.category || 'Semua')
  const [iceForFreshFood, setIceForFreshFood] = useState(
    Boolean(initial.iceForFreshFood ?? initial.iceForFish),
  )
  const [memberPoints, setMemberPoints] = useState(
    initialPointHistory.reduce((sum, entry) => sum + entry.points, 0),
  )
  const [pointHistory, setPointHistory] = useState<PointEntry[]>(initialPointHistory)
  const [profile, setProfile] = useState<Profile>(
    initial.profile || { name: 'Warga Bintaro' },
  )

  useEffect(() => {
    localStorage.setItem(
      'skymarket-demo',
      JSON.stringify({ cart, lockerSelected, selectedLockerId, paymentMethod, order, orders, category, iceForFreshFood, memberPoints, pointHistory, profile }),
    )
  }, [cart, lockerSelected, selectedLockerId, paymentMethod, order, orders, category, iceForFreshFood, memberPoints, pointHistory, profile])

  useEffect(() => {
    if (!hasFreshFood(cart) && iceForFreshFood) setIceForFreshFood(false)
  }, [cart.fish, cart.beef, iceForFreshFood])

  const add = (id: string) =>
    setCart((current) => ({ ...current, [id]: (current[id] || 0) + 1 }))
  const change = (id: string, amount: number) =>
    setCart((current) => {
      const next = Math.max(0, (current[id] || 0) + amount)
      const copy = { ...current }
      if (next === 0) delete copy[id]
      else copy[id] = next
      return copy
    })
  const remove = (id: string) =>
    setCart((current) => {
      const copy = { ...current }
      delete copy[id]
      return copy
    })
  const createOrder = () => {
    if (order && !order.completed) return order
    const next: Order = {
      id: `SM-${Date.now().toString().slice(-6)}`,
      createdAt: Date.now(),
      reminderShown: false,
      completed: false,
      lockerId: selectedLockerId,
      paymentMethod,
      cart: { ...cart },
      iceForFreshFood: Boolean(hasFreshFood(cart) && iceForFreshFood),
    }
    setOrder(next)
    setOrders((current) => [next, ...current.filter((item) => item.id !== next.id)])
    return next
  }
  const updateOrder = (patch: Partial<Order>) =>
    setOrder((current) => {
      if (!current) return current
      const next = { ...current, ...patch }
      setOrders((items) => items.map((item) => (item.id === next.id ? next : item)))
      return next
    })
  const completeOrder = () => {
    if (!order || order.completed || pointHistory.some((entry) => entry.orderId === order.id)) return
    const earned = Math.floor(totals(order.cart, orderHasIce(order)).subtotal / 10000)
    const previousTier = getTier(memberPoints)
    const nextTier = getTier(memberPoints + earned)
    updateOrder({
      completed: true,
      reminderShown: false,
      pointsAwarded: earned,
      tierUp: previousTier.id !== nextTier.id ? nextTier.name : undefined,
    })
    setMemberPoints((current) => current + earned)
    setPointHistory((current) => [
      { orderId: order.id, points: earned, createdAt: Date.now() },
      ...current,
    ])
  }
  const reset = () => {
    setCart({})
    setIceForFreshFood(false)
    setLockerSelected(false)
  }

  return (
    <StoreContext.Provider
      value={{
        cart,
        lockerSelected,
        selectedLockerId,
        paymentMethod,
        order,
        orders,
        category,
        iceForFreshFood,
        memberPoints,
        pointHistory,
        profile,
        setCategory,
        setIceForFreshFood,
        setProfile,
        setLockerSelected,
        setSelectedLockerId,
        setPaymentMethod,
        add,
        change,
        remove,
        createOrder,
        updateOrder,
        completeOrder,
        reset,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

function useStore() {
  const value = useContext(StoreContext)
  if (!value) throw new Error('StoreProvider is missing')
  return value
}

const rupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)

function formatWeight(grams: number) {
  if (grams < 1000) return `${grams} g`
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(grams / 1000)} kg`
}

function totals(cart: Cart, iceForFreshFood = false) {
  const entries = products.filter((product) => cart[product.id])
  const units = entries.reduce((sum, product) => sum + cart[product.id], 0)
  const productSubtotal = entries.reduce(
    (sum, product) => sum + product.price * cart[product.id],
    0,
  )
  const iceAddon = hasFreshFood(cart) && iceForFreshFood ? ICE_ADDON_PRICE : 0
  const subtotal = productSubtotal + iceAddon
  const itemWeight = entries.reduce(
    (sum, product) => sum + product.grams * cart[product.id],
    0,
  )
  const packaging = units > 0 ? 100 : 0
  const shippingWeight = itemWeight + packaging
  const overLimit = shippingWeight > 25000
  const cargo = shippingWeight > 10000 && !overLimit
  const shipping = units === 0 || overLimit ? 0 : cargo ? 40000 : 25000
  return {
    entries,
    units,
    productSubtotal,
    iceAddon,
    subtotal,
    itemWeight,
    packaging,
    shippingWeight,
    overLimit,
    drone: cargo ? 'Drone Kargo' : 'Drone Standar',
    shipping,
    total: subtotal + shipping,
  }
}

function Icon({
  name,
  size = 22,
}: {
  name: 'back' | 'cart' | 'search' | 'trash' | 'pin' | 'check' | 'package' | 'bell' | 'home' | 'orders' | 'user' | 'points'
  size?: number
}) {
  const paths: Record<string, ReactNode> = {
    back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h10" /></>,
    cart: <><path d="M3 4h2l2.2 10h9.7l2-7H6" /><circle cx="9" cy="19" r="1.3" /><circle cx="17" cy="19" r="1.3" /></>,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
    trash: <><path d="M5 7h14M9 7V4h6v3M8 10v8m4-8v8m4-8v8M7 7l1 14h8l1-14" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    check: <path d="m5 12 4.5 4.5L19 7" />,
    package: <><path d="m4 8 8-4 8 4-8 4-8-4Z" /><path d="M4 8v9l8 4 8-4V8M12 12v9" /></>,
    bell: <><path d="M6 9a6 6 0 0 1 12 0c0 7 3 7 3 7H3s3 0 3-7" /><path d="M10 20h4" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    orders: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    points: <><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" /></>,
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="logo" aria-label="SkyMarket">
      <svg viewBox="0 0 76 45" className={compact ? 'logo-mark compact' : 'logo-mark'}>
        <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12h32M28 8l-6 4 6 4M48 8l6 4-6 4" />
          <path d="M38 12v8m-9 0h18l-3 15H32l-3-15Z" />
          <path d="M31 20 23 17m24 3 8-3" />
          <path d="m34 18 2-7m5 7 3-8" />
          <circle cx="29" cy="37" r="2" fill="currentColor" />
          <circle cx="47" cy="37" r="2" fill="currentColor" />
        </g>
        <path d="M37 27c-2-5 3-7 4-2 4-3 6 1 2 4" fill="#FFB56B" />
        <rect x="34" y="24" width="6" height="8" rx="1.3" fill="#f6f4ec" />
      </svg>
      {!compact && (
        <div className="wordmark">
          <span>Sky</span>Market
        </div>
      )}
    </div>
  )
}

function Header({
  title,
  back,
  cart,
}: {
  title?: string
  back?: string
  cart?: boolean
}) {
  const navigate = useNavigate()
  const { cart: cartState } = useStore()
  const count = totals(cartState).units
  return (
    <header className="topbar">
      {back ? (
        <button className="icon-button" onClick={() => navigate(back)} aria-label="Kembali">
          <Icon name="back" />
        </button>
      ) : title ? (
        <Logo compact />
      ) : (
        <Logo />
      )}
      {title && <h1>{title}</h1>}
      {cart ? (
        <Link className="cart-button" to="/keranjang" aria-label={`Keranjang, ${count} barang`}>
          <Icon name="cart" size={25} />
          {count > 0 && <span>{count}</span>}
        </Link>
      ) : (
        back && <span className="header-spacer" />
      )}
    </header>
  )
}

function BottomNavigation() {
  const location = useLocation()
  const items = [
    { to: '/', label: 'Belanja', icon: 'home' as const },
    { to: '/pesanan', label: 'Pesanan', icon: 'orders' as const },
    { to: '/profil', label: 'Profil', icon: 'user' as const },
  ]
  return (
    <nav className="bottom-navigation" aria-label="Navigasi utama">
      {items.map((item) => {
        const active = location.pathname === item.to
        return (
          <Link key={item.to} to={item.to} className={active ? 'active' : ''}>
            <Icon name={item.icon} size={22} />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function ProductImage({ product, small = false }: { product: Product; small?: boolean }) {
  return (
    <div className={`product-image ${product.imageClass} ${small ? 'small' : ''}`} role="img" aria-label={`Foto ${product.name}`}>
      {product.id === 'fish' && (
        <svg viewBox="0 0 120 100" aria-hidden="true">
          <path d="M23 50 7 33v34l16-17Z" fill="#ff9f55" stroke="#0b5d50" strokeWidth="3" strokeLinejoin="round" />
          <path d="M20 50c17-25 56-26 82 0-26 26-65 25-82 0Z" fill="#88d0d0" stroke="#0b5d50" strokeWidth="3" />
          <path d="M58 29 46 15c17 0 28 6 34 14M59 71 47 84c17 0 28-5 34-13" fill="#ffb56b" stroke="#0b5d50" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="83" cy="43" r="4" fill="#16352f" />
          <path d="M33 44c8 5 8 8 0 13M68 34c-7 10-7 22 0 32" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
    </div>
  )
}

const promotions = [
  {
    id: 'delivery',
    eyebrow: 'KHUSUS MEMBER',
    title: 'Belanja makin hemat',
    copy: 'Nikmati voucher subsidi ongkir sesuai tier SkyMember kamu.',
    action: 'Lihat benefit',
    to: '/profil',
  },
  {
    id: 'drone',
    eyebrow: 'PENGIRIMAN SKYMARKET',
    title: 'Cepat sampai ke locker',
    copy: 'Drone mengantar paketmu ke locker pilihan di Bintaro.',
    action: 'Lihat locker',
    to: '/locker',
  },
  {
    id: 'points',
    eyebrow: 'POIN LOYALITAS',
    title: 'Belanja, ambil, dapat poin',
    copy: 'Dapatkan 1 poin untuk setiap Rp10.000 nilai produk.',
    action: 'Cek poinmu',
    to: '/profil',
  },
] as const

function PromoVisual({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 130 120" aria-hidden="true">
      {type === 'delivery' && (
        <>
          <path d="M19 83h92l-9 25H28l-9-25Z" fill="#FFF6E6" stroke="currentColor" strokeWidth="4" />
          <path d="M34 83c0-21 14-39 31-39s31 18 31 39" fill="#FFB56B" />
          <path d="M65 28v18M49 31l7 17M81 31l-7 17" stroke="#FFF6E6" strokeWidth="6" strokeLinecap="round" />
          <circle cx="65" cy="68" r="13" fill="#FFF" />
          <path d="m59 68 4 4 8-9" fill="none" stroke="#0B5D50" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {type === 'drone' && (
        <>
          <path d="M16 35h98M31 23 16 35l15 12M99 23l15 12-15 12M65 35v27" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M41 60h48l-7 38H48l-7-38Z" fill="#FFF6E6" stroke="currentColor" strokeWidth="4" />
          <path d="M47 60h36" stroke="#FFB56B" strokeWidth="7" />
          <path d="M7 70h23M2 87h20M99 75h25" stroke="#FFF" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {type === 'points' && (
        <>
          <circle cx="65" cy="62" r="42" fill="#FFF6E6" stroke="currentColor" strokeWidth="5" />
          <path d="m65 32 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3 9-19Z" fill="#FFB56B" />
          <circle cx="65" cy="62" r="9" fill="#0B5D50" />
        </>
      )}
    </svg>
  )
}

function PromoBillboard() {
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % promotions.length),
      4500,
    )
    return () => window.clearInterval(timer)
  }, [])
  const promotion = promotions[active]
  return (
    <section className={`promo-billboard promo-${promotion.id}`} aria-label="Promo SkyMarket">
      <div className="promo-copy">
        <p>{promotion.eyebrow}</p>
        <h2>{promotion.title}</h2>
        <span>{promotion.copy}</span>
        <Link to={promotion.to}>{promotion.action}</Link>
      </div>
      <div className="promo-visual"><PromoVisual type={promotion.id} /></div>
      <div className="promo-dots" aria-label="Pilih promo">
        {promotions.map((item, index) => (
          <button
            key={item.id}
            className={index === active ? 'active' : ''}
            onClick={() => setActive(index)}
            aria-label={`Tampilkan promo ${index + 1}: ${item.title}`}
            aria-current={index === active}
          />
        ))}
      </div>
    </section>
  )
}

function Catalog() {
  const { add, cart, category, setCategory, memberPoints } = useStore()
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const categories = ['Semua', 'Makanan', 'Minuman', 'Sayuran', 'Gadget']
  const visible = products.filter(
    (product) =>
      (category === 'Semua' || product.category === category) &&
      product.name.toLowerCase().includes(query.toLowerCase()),
  )

  const handleAdd = (product: Product) => {
    add(product.id)
    setToast(`${product.name} ditambahkan`)
    window.setTimeout(() => setToast(''), 1800)
  }

  return (
    <main className="screen catalog-screen">
      <Header cart />
      <section className="catalog-intro">
        <div><p>Selamat datang</p><h1>Belanja kebutuhanmu</h1></div>
        <Link to="/profil" className="points-pill"><Icon name="points" size={15} />{memberPoints.toLocaleString('id-ID')} poin</Link>
      </section>
      <PromoBillboard />
      <div className="search-wrap">
        <Icon name="search" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari produk"
          aria-label="Cari produk"
        />
      </div>
      <div className="filters" aria-label="Filter kategori">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? 'active' : ''}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="section-heading">
        <h2>Pilihan hari ini</h2>
        <span>{visible.length} produk</span>
      </div>
      <div className="product-grid">
        {visible.map((product) => (
          <article className="product-card" key={product.id}>
            <div className="image-wrap">
              <ProductImage product={product} />
              {product.blibli && <span className="blibli-badge">Blibli</span>}
            </div>
            <div className="product-info">
              <p className="product-category">{product.category}</p>
              <h3>{product.name}</h3>
              <strong>{rupiah(product.price)}</strong>
              <span>{product.unit}</span>
              <button className="add-button" onClick={() => handleAdd(product)} aria-label={`Tambah ${product.name}`}>
                <span>Tambah</span><b>+</b>
              </button>
            </div>
          </article>
        ))}
      </div>
      {visible.length === 0 && <div className="empty-search">Produk tidak ditemukan.</div>}
      {totals(cart).units > 0 && (
        <Link to="/keranjang" className="floating-cart">
          <span><Icon name="cart" /><b>{totals(cart).units} barang</b></span>
          <strong>Lihat keranjang</strong>
        </Link>
      )}
      {toast && <div className="toast"><Icon name="check" size={18} />{toast}</div>}
      <BottomNavigation />
    </main>
  )
}

function Quantity({ id, quantity }: { id: string; quantity: number }) {
  const { change } = useStore()
  return (
    <div className="quantity">
      <button onClick={() => change(id, -1)} aria-label="Kurangi">−</button>
      <span>{quantity}</span>
      <button onClick={() => change(id, 1)} aria-label="Tambah">+</button>
    </div>
  )
}

function SummaryCard({ cart }: { cart: Cart }) {
  const info = totals(cart)
  return (
    <section className="summary-card">
      <div className="summary-title">
        <span><Icon name="package" /></span>
        <div><p>Ringkasan pengiriman</p><small>Dihitung otomatis dari keranjang</small></div>
      </div>
      <dl>
        <div><dt>Berat barang</dt><dd>{formatWeight(info.itemWeight)}</dd></div>
        <div><dt>Kemasan</dt><dd>{formatWeight(info.packaging)}</dd></div>
        <div className="weight-total"><dt>Berat kirim</dt><dd>{formatWeight(info.shippingWeight)}</dd></div>
        <div><dt>Estimasi ongkir</dt><dd>{rupiah(info.shipping)}</dd></div>
      </dl>
      {info.units > 0 && !info.overLimit && (
        <div className={`drone-recommendation ${info.drone === 'Drone Kargo' ? 'changed' : ''}`}>
          <div>
            <small>Rekomendasi drone</small>
            <strong>{info.drone}</strong>
          </div>
          <span>{info.drone === 'Drone Kargo' ? '10–25 kg' : 'Hingga 10 kg'}</span>
          {info.drone === 'Drone Kargo' && <p>Berat kirim melewati 10 kg, jadi kami beralih ke drone kargo.</p>}
        </div>
      )}
      {info.overLimit && (
        <div className="limit-warning">
          <strong>Melebihi batas pengiriman</strong>
          <p>Berat kirim melebihi 25 kg. Kurangi barang atau bagi menjadi dua pesanan.</p>
        </div>
      )}
    </section>
  )
}

function CartScreen() {
  const { cart, remove, iceForFreshFood, setIceForFreshFood } = useStore()
  const info = totals(cart, iceForFreshFood)
  return (
    <main className="screen page-with-action">
      <Header title="Keranjang" back="/" />
      <div className="page-content">
        {info.units === 0 ? (
          <section className="empty-cart">
            <div className="empty-illustration"><Icon name="cart" size={50} /></div>
            <h2>Keranjangmu masih kosong</h2>
            <p>Yuk, pilih kebutuhan harian untuk dikirim ke locker terdekat.</p>
          </section>
        ) : (
          <>
            <p className="eyebrow">{info.units} barang dipilih</p>
            <section className="cart-list">
              {info.entries.map((product) => (
                <article className="cart-item" key={product.id}>
                  <ProductImage product={product} small />
                  <div className="cart-item-copy">
                    <h3>{product.name}</h3>
                    <p>{product.unit}</p>
                    <strong>{rupiah(product.price)}</strong>
                    <Quantity id={product.id} quantity={cart[product.id]} />
                  </div>
                  <button className="delete-button" onClick={() => remove(product.id)} aria-label={`Hapus ${product.name}`}>
                    <Icon name="trash" size={19} />
                  </button>
                </article>
              ))}
            </section>
            {hasFreshFood(cart) && (
              <section className={`fish-addon ${iceForFreshFood ? 'selected' : ''}`}>
                <div className="ice-illustration" aria-hidden="true">
                  <i /><i /><i />
                </div>
                <div>
                  <span>TAMBAHAN PRODUK SEGAR</span>
                  <h3>Es batu agar tetap segar</h3>
                  <p>Dikemas terpisah untuk menjaga suhu ikan dan daging.</p>
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={iceForFreshFood}
                    onChange={(event) => setIceForFreshFood(event.target.checked)}
                  />
                  <span aria-hidden="true">{iceForFreshFood && <Icon name="check" size={14} />}</span>
                  <strong>+{rupiah(ICE_ADDON_PRICE)}</strong>
                </label>
              </section>
            )}
            <SummaryCard cart={cart} />
            <div className="price-row"><span>Subtotal barang</span><strong>{rupiah(info.productSubtotal)}</strong></div>
            {info.iceAddon > 0 && <div className="price-row addon-price"><span>Tambahan es batu</span><strong>{rupiah(info.iceAddon)}</strong></div>}
            <div className="price-row total-row"><span>Total termasuk ongkir</span><strong>{rupiah(info.total)}</strong></div>
          </>
        )}
      </div>
      <div className="bottom-action">
        {info.units === 0 ? (
          <Link className="primary-button" to="/">Mulai belanja</Link>
        ) : (
          <Link className={`primary-button ${info.overLimit ? 'disabled' : ''}`} to={info.overLimit ? '#' : '/locker'} aria-disabled={info.overLimit}>
            Pilih locker
          </Link>
        )}
      </div>
    </main>
  )
}

function LockerIllustration() {
  return (
    <svg className="locker-illustration" viewBox="0 0 280 180" role="img" aria-label="Locker Bintaro">
      <path d="M30 52h220l-18-27H49L30 52Z" fill="#FFF0D3" stroke="#16352F" strokeWidth="3" />
      <path d="M48 52h184v118H48z" fill="#0B5D50" />
      <path d="M130 52h20v118h-20z" fill="#FFB56B" />
      <g fill="none" stroke="#E5F0EC" strokeWidth="2">
        <path d="M58 66h61v27H58zM58 101h61v27H58zM58 136h61v24H58z" />
        <path d="M161 66h61v27h-61zM161 101h61v27h-61zM161 136h61v24h-61z" />
      </g>
      <rect x="133" y="76" width="14" height="18" rx="2" fill="#fff" />
      <path d="M136 81h8m-8 4h8m-8 4h5" stroke="#16352F" strokeWidth="1.5" />
      <path d="M41 170h198" stroke="#16352F" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

function LockerScreen() {
  const {
    setLockerSelected,
    lockerSelected,
    selectedLockerId,
    setSelectedLockerId,
  } = useStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(lockerSelected)
  const [activeLockerId, setActiveLockerId] = useState(selectedLockerId)
  const activeLocker = getLocker(activeLockerId)
  const openLocker = (id: string) => {
    setActiveLockerId(id)
    setOpen(true)
  }
  const select = () => {
    setSelectedLockerId(activeLockerId)
    setLockerSelected(true)
    navigate('/checkout')
  }
  return (
    <main className="screen map-screen">
      <Header title="Pilih locker" back="/keranjang" />
      <div className="map">
        <div className="map-label label-one">Jl. Bintaro Utama</div>
        <div className="map-label label-two">Sektor 7</div>
        <div className="map-park"><span>Taman Menteng</span></div>
        <div className="map-water" />
        {lockers.map((locker) => (
          <button
            key={locker.id}
            className={`map-pin ${locker.pinClass} ${open && activeLockerId === locker.id ? 'selected' : ''}`}
            onClick={() => openLocker(locker.id)}
            aria-label={`Pilih ${locker.name}`}
          >
            <Icon name="pin" size={24} />
            <span>{locker.name.replace('Locker ', '')}</span>
          </button>
        ))}
        <div className="map-compass">U</div>
      </div>
      <div className={`locker-sheet ${open ? 'open' : ''}`}>
        <div className="sheet-handle" />
        {!open ? (
          <div className="tap-hint"><Icon name="pin" /><span>Pilih salah satu dari {lockers.length} locker</span></div>
        ) : (
          <>
            <LockerIllustration />
            <div className="locker-heading">
              <div>
                <p>STATION PILOT</p>
                <h2>{activeLocker.name}</h2>
                <span>{activeLocker.landmark} · {activeLocker.area}</span>
              </div>
              <span className="availability"><i />Tersedia</span>
            </div>
            <div className="location-note">
              <Icon name="check" size={18} />
              <span><strong>{activeLocker.available} kompartemen tersedia</strong><small>Siap menerima pesananmu</small></span>
            </div>
            <button className="primary-button" onClick={select}>Pilih lokasi ini</button>
          </>
        )}
      </div>
    </main>
  )
}

function OrderItems({ cart, iceForFreshFood = false }: { cart: Cart; iceForFreshFood?: boolean }) {
  return (
    <section className="checkout-card">
      <h2>Barang pesanan</h2>
      {products.filter((product) => cart[product.id]).map((product) => (
        <div className="checkout-item" key={product.id}>
          <ProductImage product={product} small />
          <div><p>{product.name}</p><span>{cart[product.id]} × {rupiah(product.price)}</span></div>
          <strong>{rupiah(product.price * cart[product.id])}</strong>
        </div>
      ))}
      {hasFreshFood(cart) && iceForFreshFood && (
        <div className="checkout-addon">
          <span>Es batu untuk produk segar</span>
          <strong>{rupiah(ICE_ADDON_PRICE)}</strong>
        </div>
      )}
      <Link to="/keranjang" className="text-link">Ubah keranjang</Link>
    </section>
  )
}

const paymentMethods: Array<{
  id: PaymentMethod
  name: string
  detail: string
}> = [
  { id: 'qris', name: 'QRIS', detail: 'Scan dengan aplikasi bank' },
  { id: 'debit', name: 'Debit', detail: 'Kartu debit tersimpan' },
  { id: 'ewallet', name: 'E-Wallet', detail: 'GoPay, OVO, atau DANA' },
]

function PaymentMark({ method }: { method: PaymentMethod }) {
  if (method === 'qris') {
    return (
      <span className="payment-mark qris-mark" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </span>
    )
  }
  if (method === 'debit') {
    return (
      <span className="payment-mark card-mark" aria-hidden="true">
        <i /><b />
      </span>
    )
  }
  return (
    <span className="payment-mark wallet-mark" aria-hidden="true">
      <i /><b />
    </span>
  )
}

function Checkout() {
  const {
    cart,
    iceForFreshFood,
    lockerSelected,
    selectedLockerId,
    paymentMethod,
    setPaymentMethod,
    createOrder,
    order,
  } = useStore()
  const navigate = useNavigate()
  const locked = useRef(false)
  const info = totals(cart, iceForFreshFood)
  const selectedLocker = getLocker(selectedLockerId)
  useEffect(() => {
    if (!lockerSelected) navigate('/locker')
  }, [lockerSelected, navigate])
  const pay = () => {
    if (locked.current || info.overLimit || info.units === 0) return
    locked.current = true
    if (order && !order.completed) navigate('/pelacakan')
    else {
      createOrder()
      navigate('/pelacakan')
    }
  }
  return (
    <main className="screen page-with-action checkout-screen">
      <Header title="Checkout" back="/locker" />
      <div className="page-content">
        <OrderItems cart={cart} iceForFreshFood={iceForFreshFood} />
        <section className="checkout-card destination-card">
          <div className="mini-pin"><Icon name="pin" /></div>
          <div><p>{selectedLocker.name}</p><span>{selectedLocker.landmark}</span></div>
          <Link to="/locker">Ubah</Link>
        </section>
        <section className="checkout-card payment-method-section">
          <div className="payment-section-heading">
            <div><h2>Metode pembayaran</h2><p>Pilih cara pembayaran simulasi</p></div>
            <span>Aman</span>
          </div>
          <div className="payment-options" role="radiogroup" aria-label="Metode pembayaran">
            {paymentMethods.map((method) => (
              <button
                key={method.id}
                className={paymentMethod === method.id ? 'selected' : ''}
                onClick={() => setPaymentMethod(method.id)}
                role="radio"
                aria-checked={paymentMethod === method.id}
              >
                <PaymentMark method={method.id} />
                <span><strong>{method.name}</strong><small>{method.detail}</small></span>
                <i className="payment-radio">{paymentMethod === method.id && <b />}</i>
              </button>
            ))}
          </div>
        </section>
        <section className="checkout-card cost-card">
          <h2>Ringkasan pembayaran</h2>
          <dl>
            <div><dt>Subtotal barang</dt><dd>{rupiah(info.productSubtotal)}</dd></div>
            {info.iceAddon > 0 && <div><dt>Es batu produk segar</dt><dd>{rupiah(info.iceAddon)}</dd></div>}
            <div><dt>Berat kirim</dt><dd>{formatWeight(info.shippingWeight)}</dd></div>
            <div><dt>{info.drone}</dt><dd>{rupiah(info.shipping)}</dd></div>
            <div className="grand-total"><dt>Total bayar</dt><dd>{rupiah(info.total)}</dd></div>
          </dl>
          <div className="points-estimate"><Icon name="points" size={17} /><span>Estimasi <strong>+{Math.floor(info.subtotal / 10000)} poin</strong></span></div>
        </section>
      </div>
      <div className="bottom-action payment-action">
        <button className="primary-button" onClick={pay}>Bayar {rupiah(info.total)}</button>
        <small>{paymentMethods.find((method) => method.id === paymentMethod)?.name} · Pembayaran simulasi · Tidak ada biaya nyata</small>
      </div>
    </main>
  )
}

const trackingLabels = ['Inventory', 'Dalam perjalanan', 'Sudah sampai']

function getTrackingState(order: Order, now = Date.now()) {
  const elapsed = now - order.createdAt
  const phase = elapsed < 4000 ? 0 : elapsed < 8000 ? 1 : 2
  const ready = Boolean(order.storedAt) || elapsed >= 12000
  return { phase, ready }
}

function TrackingIllustration({ phase, ready }: { phase: number; ready: boolean }) {
  return (
    <div className={`tracking-scene scene-${phase}`}>
      <svg viewBox="0 0 350 190" role="img" aria-label={phase === 0 ? 'Pesanan disiapkan di gudang' : phase === 1 ? 'Drone terbang menuju locker' : 'Drone tiba di Locker Bintaro'}>
        {phase === 0 && (
          <>
            <rect className="inventory-rack" x="28" y="35" width="112" height="125" rx="8" fill="#B7C5CE" />
            <path d="M42 68h84M42 111h84" stroke="#71808E" strokeWidth="7" />
            <rect x="48" y="44" width="31" height="23" rx="3" fill="#FFF6E6" />
            <rect x="87" y="78" width="34" height="31" rx="3" fill="#FFB56B" />
            <rect x="49" y="119" width="43" height="39" rx="4" fill="#D8A769" />
            <path d="m50 119 21 13 21-13M71 132v26" fill="none" stroke="#9B7345" strokeWidth="3" />
            <g className="packing-box">
              <rect x="184" y="91" width="105" height="67" rx="7" fill="#FFF" stroke="#0B5D50" strokeWidth="4" />
              <path d="m184 104 52 28 53-28M236 132v26" fill="none" stroke="#0B5D50" strokeWidth="4" />
              <path d="M217 78h38" stroke="#FFB56B" strokeWidth="8" strokeLinecap="round" />
            </g>
          </>
        )}
        {phase === 1 && (
          <>
            <path className="scene-clouds" d="M42 58c8-23 42-22 49 0 18-7 32 20 10 27H42c-23-3-18-28 0-27ZM247 38c6-17 30-16 35 0 14-5 23 15 7 20h-43c-16-2-12-21 1-20Z" fill="#FFF" />
            <g className="scene-drone">
              <path d="M104 78h142M128 63l-24 15 24 15M222 63l24 15-24 15" fill="none" stroke="#0B5D50" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M175 78v30" stroke="#0B5D50" strokeWidth="8" />
              <path d="M145 106h60l-9 42h-42l-9-42Z" fill="#FFF6E6" stroke="#0B5D50" strokeWidth="5" />
              <path d="M154 106h42" stroke="#FFB56B" strokeWidth="7" />
            </g>
            <path className="scene-wind" d="M44 116h42M28 134h55M263 111h48" stroke="#7FC4E3" strokeWidth="6" strokeLinecap="round" />
          </>
        )}
        {phase === 2 && (
          <>
            <g className="arrival-locker">
            <circle cx="55" cy="61" r="30" fill="#A8D2A9" />
            <circle cx="82" cy="69" r="23" fill="#83BC89" />
            <path d="M68 82v76" stroke="#6A8D62" strokeWidth="9" />
            <path d="M18 160h316" stroke="#9CCC9F" strokeWidth="10" strokeLinecap="round" />
            <path d="M116 53h184l-15-26H132l-16 26Z" fill="#FFF6E6" stroke="#16352F" strokeWidth="4" />
            <path d="M130 53h156v107H130z" fill="#0B5D50" />
            <path d="M199 53h18v107h-18z" fill="#FFB56B" />
            <g fill="none" stroke="#D9EBE6" strokeWidth="3">
              <path d="M140 67h48v25h-48zM140 101h48v24h-48zM140 134h48v19h-48z" />
              <path d="M228 67h48v25h-48zM228 101h48v24h-48zM228 134h48v19h-48z" />
            </g>
            <rect x="201" y="77" width="14" height="19" rx="2" fill="#FFF" />
            <path d="M204 82h8m-8 4h8m-8 4h5" stroke="#16352F" strokeWidth="1.5" />
            {ready && <circle cx="208" cy="117" r="12" fill="#FFF"><title>Paket tersimpan</title></circle>}
            {ready && <path d="m201 117 5 5 9-11" fill="none" stroke="#0B5D50" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          </>
        )}
      </svg>
    </div>
  )
}

function Tracking() {
  const { order, updateOrder } = useStore()
  const navigate = useNavigate()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!order) navigate('/')
  }, [order, navigate])
  if (!order) return null
  const orderLocker = getLocker(order.lockerId)
  const { phase, ready } = getTrackingState(order, now)
  if (ready && !order.storedAt) {
    window.setTimeout(() => updateOrder({ storedAt: Date.now() }), 0)
  }
  const title = phase === 0
    ? 'Pesanan sedang disiapkan'
    : phase === 1
      ? 'Pesanan sedang dalam perjalanan'
      : ready ? 'Paket siap diambil' : 'Drone sudah sampai'
  const description = phase === 0
    ? 'Ranch Market sedang memeriksa dan mengemas barangmu.'
    : phase === 1
      ? 'Drone menuju locker pilihanmu di Bintaro.'
      : ready ? `Paket sudah aman di kompartemen ${orderLocker.name}.` : 'Paket sedang dimasukkan ke locker.'
  const advance = () => {
    const elapsed = Date.now() - order.createdAt
    const targetElapsed = phase === 0 ? 4500 : phase === 1 ? 8500 : 12500
    updateOrder({ createdAt: Date.now() - Math.max(elapsed, targetElapsed) })
  }
  return (
    <main className="screen tracking-screen page-with-action">
      <Header title="Lacak pesanan" back="/pesanan" />
      <div className="tracking-hero">
        <TrackingIllustration phase={phase} ready={ready} />
        <p>Pesanan #{order.id}</p>
        <h2>{title}</h2>
        <span>{description}</span>
      </div>
      <section className={`three-step-progress phase-${phase}`}>
        <div className="progress-track"><span /><b className="progress-drone"><Logo compact /></b></div>
        {trackingLabels.map((label, index) => (
          <div key={label} className={`progress-step ${index < phase || (index === 2 && ready) ? 'done' : ''} ${index === phase && !(index === 2 && ready) ? 'active' : ''}`}>
            <i>{index < phase || (index === 2 && ready) ? <Icon name="check" size={13} /> : index + 1}</i>
            <span>{label}</span>
          </div>
        ))}
      </section>
      <section className="tracking-destination">
        <div className="mini-pin"><Icon name="pin" /></div>
        <div><small>TUJUAN</small><strong>{orderLocker.name}</strong><span>{orderLocker.landmark}</span></div>
      </section>
      <section className="tracking-demo">
        <p>KONTROL DEMO</p>
        <button onClick={advance} disabled={ready}>Percepat ke tahap berikutnya</button>
      </section>
      {ready && (
        <div className="ready-inline"><Icon name="bell" /><span><strong>Pesanan siap diambil di {orderLocker.name}</strong><small>QR pengambilan sudah tersedia.</small></span></div>
      )}
      <div className="bottom-action">
        <button className="primary-button" onClick={() => navigate('/ambil')} disabled={!ready}>
          {ready ? 'Tampilkan QR' : 'QR tersedia setelah paket tersimpan'}
        </button>
      </div>
    </main>
  )
}

function DemoQR({ disabled }: { disabled?: boolean }) {
  const cells = Array.from({ length: 21 * 21 }, (_, index) => {
    const row = Math.floor(index / 21)
    const col = index % 21
    const finder =
      ((row < 7 && col < 7) || (row < 7 && col > 13) || (row > 13 && col < 7)) &&
      (row % 6 === 0 || col % 6 === 0 || (row % 6 > 1 && row % 6 < 5 && col % 6 > 1 && col % 6 < 5))
    const data = ((row * 7 + col * 11 + row * col) % 5) < 2
    return <i key={index} className={finder || data ? 'black' : ''} />
  })
  return <div className={`qr-code ${disabled ? 'disabled' : ''}`} aria-label={disabled ? 'QR tidak aktif' : 'QR pengambilan aktif'}>{cells}</div>
}

function Pickup() {
  const { order, updateOrder, completeOrder } = useStore()
  const navigate = useNavigate()
  const [scanning, setScanning] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!order) navigate('/')
  }, [order, navigate])
  if (!order) return null
  const orderLocker = getLocker(order.lockerId)
  if (!order.storedAt) {
    return (
      <main className="screen pickup-screen">
        <Header title="Kode pengambilan" back="/pelacakan" />
        <div className="not-ready"><Icon name="package" size={48} /><h2>QR belum tersedia</h2><p>Tunggu hingga paket tersimpan di kompartemen.</p><Link to="/pelacakan" className="primary-button">Kembali ke pelacakan</Link></div>
      </main>
    )
  }
  if (!order.reminderShown && now - order.storedAt >= 15 * 60 * 1000) {
    window.setTimeout(() => updateOrder({ reminderShown: true }), 0)
  }
  const scan = () => {
    if (order.completed || scanning) return
    setScanning(true)
    window.setTimeout(() => {
      completeOrder()
      navigate('/selesai')
    }, 900)
  }
  return (
    <main className="screen pickup-screen">
      <Header title="Siap diambil" back="/pelacakan" />
      {order.reminderShown && (
        <div className="reminder-banner"><Icon name="bell" /><div><strong>Jangan lupa ambil paketmu</strong><p>Paketmu sudah menunggu di {orderLocker.name}.</p></div></div>
      )}
      <div className="pickup-content">
        <p className="ready-label"><i /> PAKET SIAP DIAMBIL</p>
        <h2>Tunjukkan QR ini ke<br />pemindai locker</h2>
        <div className="qr-panel">
          <DemoQR disabled={order.completed} />
          <span>#{order.id}</span>
        </div>
        <div className="pickup-location">
          <div className="mini-pin"><Icon name="pin" /></div>
          <div><strong>{orderLocker.name}</strong><span>{orderLocker.landmark}</span></div>
        </div>
        <p className="pickup-help">Buka QR di depan pemindai, lalu tunggu pintu kompartemen terbuka.</p>
        <section className="demo-controls">
          <p>KONTROL DEMO</p>
          <button onClick={() => updateOrder({ reminderShown: true })} disabled={order.reminderShown}>
            <Icon name="bell" size={17} /> Simulasikan 15 menit
          </button>
          <button className="demo-scan" onClick={scan} disabled={scanning || order.completed}>
            <Icon name="check" size={17} /> {scanning ? 'Memindai…' : 'Simulasikan pemindaian'}
          </button>
        </section>
      </div>
    </main>
  )
}

function Complete() {
  const { order, reset } = useStore()
  const navigate = useNavigate()
  useEffect(() => {
    if (!order?.completed) navigate('/')
  }, [order, navigate])
  if (!order?.completed) return null
  const orderLocker = getLocker(order.lockerId)
  return (
    <main className="screen complete-screen">
      <div className="complete-content">
        <Logo />
        <div className="success-icon"><Icon name="check" size={58} /></div>
        <p>PESANAN SELESAI</p>
        <h1>Pesanan selesai</h1>
        <span>Terima kasih sudah berbelanja di SkyMarket.</span>
        <div className="points-earned"><Icon name="points" size={18} /><strong>+{order.pointsAwarded?.toLocaleString('id-ID') || 0} poin masuk ke akunmu</strong></div>
        {order.tierUp && <div className="tier-up-toast">Kamu naik ke {order.tierUp}</div>}
        <div className="completion-card">
          <Icon name="package" />
          <div><small>DIAMBIL DARI</small><strong>{orderLocker.name}</strong><span>{orderLocker.landmark}</span></div>
        </div>
      </div>
      <div className="bottom-action">
        <button className="primary-button" onClick={() => { reset(); navigate('/') }}>Kembali belanja</button>
      </div>
    </main>
  )
}

function OrdersScreen() {
  const { orders } = useStore()
  const [, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <main className="screen main-tab-screen">
      <Header title="Pesanan" />
      <div className="tab-page-content">
        <div className="tab-heading"><p>Riwayat belanjamu</p><h1>Pesanan</h1></div>
        {orders.length === 0 ? (
          <section className="empty-orders">
            <div><Icon name="orders" size={42} /></div>
            <h2>Belum ada pesanan</h2>
            <p>Pesanan aktif dan selesai akan tampil di sini.</p>
            <Link to="/" className="primary-button">Mulai belanja</Link>
          </section>
        ) : (
          <section className="orders-list">
            {orders.map((item) => {
              const info = totals(item.cart, orderHasIce(item))
              const itemLocker = getLocker(item.lockerId)
              const status = item.completed
                ? 'Selesai'
                : getTrackingState(item).ready ? 'Siap diambil' : trackingLabels[getTrackingState(item).phase]
              return (
                <Link key={item.id} to={item.completed ? '/selesai' : '/pelacakan'} className="order-card">
                  <div className="order-card-top">
                    <span className={item.completed ? 'complete' : ''}>{status}</span>
                    <small>#{item.id}</small>
                  </div>
                  <div className="order-card-body">
                    <div className="order-package"><Icon name="package" /></div>
                    <div><strong>{info.units} barang</strong><p>{itemLocker.name} · {formatWeight(info.shippingWeight)}</p></div>
                    <b>{rupiah(info.total)}</b>
                  </div>
                  {item.completed && <div className="order-points">+{item.pointsAwarded || 0} poin member</div>}
                </Link>
              )
            })}
          </section>
        )}
      </div>
      <BottomNavigation />
    </main>
  )
}

function TierSymbol({ symbol }: { symbol: string }) {
  return <span className={`tier-symbol symbol-${symbol}`} aria-hidden="true" />
}

function profileInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'SM'
}

function ProfileScreen() {
  const { memberPoints, orders, pointHistory, profile, selectedLockerId } = useStore()
  const completed = orders.filter((item) => item.completed)
  const favoriteLocker = getLocker(selectedLockerId)
  const activeTier = getTier(memberPoints)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [previewTier, setPreviewTier] = useState(activeTier.id)
  const selectedTier = tiers.find((tier) => tier.id === previewTier) || activeTier
  const nextTier = tiers.find((tier) => tier.min > memberPoints)
  const progress = nextTier
    ? Math.max(0, Math.min(100, ((memberPoints - activeTier.min) / (nextTier.min - activeTier.min)) * 100))
    : 100
  return (
    <main className="screen main-tab-screen profile-screen">
      <Header title="Profil" />
      <div className="profile-content">
        <section
          className={`member-hero ${profile.cover ? 'has-cover' : ''}`}
          style={profile.cover ? { backgroundImage: `linear-gradient(90deg, rgba(11,93,80,.88), rgba(11,93,80,.62)), url("${profile.cover}")` } : undefined}
        >
          <div className={`avatar ${profile.avatar ? 'has-photo' : ''}`}>
            {profile.avatar ? <img src={profile.avatar} alt={`Foto profil ${profile.name}`} /> : profileInitials(profile.name)}
          </div>
          <div><p>PROFIL PEMBELI</p><h1>{profile.name}</h1><span>Member SkyMarket</span></div>
          <Link className="edit-profile-link" to="/edit-profil">Edit</Link>
        </section>
        <section className={`member-card tier-${activeTier.id}`}>
          <div className="member-card-top"><span>SKYMARKET MEMBER</span><TierSymbol symbol={activeTier.symbol} /></div>
          <p>{activeTier.name}</p>
          <strong>{memberPoints.toLocaleString('id-ID')}<small> poin</small></strong>
          <div className="tier-progress"><i style={{ width: `${progress}%` }} /></div>
          <div className="tier-progress-copy">
            <span>{nextTier ? `${(nextTier.min - memberPoints).toLocaleString('id-ID')} poin lagi ke ${nextTier.name}` : 'Tier tertinggi tercapai'}</span>
            {nextTier && <small>{nextTier.min.toLocaleString('id-ID')} poin</small>}
          </div>
          <div className="active-tier-benefit">
            <small>BENEFIT AKTIF</small>
            <p>{activeTier.benefit}</p>
            <strong>Subsidi ongkir: {activeTier.subsidy}</strong>
          </div>
        </section>
        <button className="all-tiers-button" onClick={() => setSheetOpen(true)}>Lihat semua tier</button>
        <section className="profile-stats">
          <div><strong>{completed.length}</strong><span>Pesanan selesai</span></div>
          <div><strong>{completed.reduce((sum, item) => sum + totals(item.cart).units, 0)}</strong><span>Barang diterima</span></div>
        </section>
        <section className="favorite-locker">
          <span><Icon name="pin" /></span>
          <div><small>LOCKER TERPILIH</small><strong>{favoriteLocker.name}</strong><p>{favoriteLocker.landmark}</p></div>
          <Link to="/locker">Ubah</Link>
        </section>
        <section className="point-history">
          <h2>Riwayat poin</h2>
          {pointHistory.length === 0 ? (
            <div className="empty-points"><Icon name="points" /><p>Poin pertamamu akan masuk setelah pesanan selesai.</p></div>
          ) : pointHistory.map((entry) => (
            <div className="point-entry" key={entry.orderId}>
              <span><Icon name="points" size={18} /></span>
              <div><strong>Pesanan {entry.orderId} selesai</strong><small>{new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(entry.createdAt)}</small></div>
              <b>+{entry.points}</b>
            </div>
          ))}
        </section>
      </div>
      <BottomNavigation />
      {sheetOpen && (
        <div className="tier-sheet-backdrop" onClick={() => setSheetOpen(false)}>
          <section className="tier-sheet" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="tier-sheet-heading"><div><p>SKYMARKET MEMBER</p><h2>Semua tier</h2></div><button onClick={() => setSheetOpen(false)} aria-label="Tutup">×</button></div>
            <div className="tier-mini-list">
              {tiers.map((tier) => (
                <button key={tier.id} className={`tier-mini tier-${tier.id} ${previewTier === tier.id ? 'selected' : ''}`} onClick={() => setPreviewTier(tier.id)}>
                  <TierSymbol symbol={tier.symbol} />
                  <span><strong>{tier.name}</strong><small>{tier.range}</small></span>
                  {tier.id === activeTier.id && <b>AKTIF</b>}
                </button>
              ))}
            </div>
            <div className={`tier-benefit-preview tier-${selectedTier.id}`}>
              <div><TierSymbol symbol={selectedTier.symbol} /><span><small>BENEFIT {selectedTier.name.toUpperCase()}</small><strong>{selectedTier.range}</strong></span></div>
              <p>{selectedTier.benefit}</p>
              <b>Batas subsidi ongkir: {selectedTier.subsidy}</b>
            </div>
            <p className="tier-preview-note">Preview tier tidak mengubah poin atau tier akunmu.</p>
          </section>
        </div>
      )}
    </main>
  )
}

function compressImage(file: File, maxWidth: number, maxHeight: number) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gambar tidak dapat dibaca'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Format gambar tidak didukung'))
      image.onload = () => {
        const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        const context = canvas.getContext('2d')
        if (!context) return reject(new Error('Gambar tidak dapat diproses'))
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

function EditProfileScreen() {
  const { profile, setProfile } = useStore()
  const navigate = useNavigate()
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [cover, setCover] = useState(profile.cover)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const chooseImage = async (
    event: ChangeEvent<HTMLInputElement>,
    kind: 'avatar' | 'cover',
  ) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Pilih file gambar JPG, PNG, atau WebP.')
      return
    }
    setProcessing(true)
    setError('')
    try {
      const value = await compressImage(file, kind === 'avatar' ? 320 : 1000, kind === 'avatar' ? 320 : 500)
      if (kind === 'avatar') setAvatar(value)
      else setCover(value)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Gambar tidak dapat diproses')
    } finally {
      setProcessing(false)
      event.target.value = ''
    }
  }

  const save = () => {
    const cleanName = name.trim()
    if (cleanName.length < 2) {
      setError('Nama minimal 2 karakter.')
      return
    }
    setProfile({ name: cleanName, avatar, cover })
    navigate('/profil')
  }

  return (
    <main className="screen page-with-action edit-profile-screen">
      <Header title="Edit profil" back="/profil" />
      <div className="edit-profile-content">
        <section className="cover-editor">
          <div
            className={`cover-preview ${cover ? 'has-photo' : ''}`}
            style={cover ? { backgroundImage: `url("${cover}")` } : undefined}
          >
            {!cover && <span>Latar profil</span>}
            <label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseImage(event, 'cover')} />
              Ganti latar
            </label>
          </div>
          <div className={`avatar-editor ${avatar ? 'has-photo' : ''}`}>
            {avatar ? <img src={avatar} alt="Preview foto profil" /> : profileInitials(name)}
            <label aria-label="Ganti foto profil">
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => chooseImage(event, 'avatar')} />
              <span>+</span>
            </label>
          </div>
        </section>
        <section className="edit-profile-form">
          <label htmlFor="profile-name">Nama pengguna</label>
          <input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
            placeholder="Masukkan nama"
          />
          <small>{name.length}/32 karakter</small>
        </section>
        {(avatar || cover) && (
          <section className="photo-actions">
            {avatar && <button onClick={() => setAvatar(undefined)}>Hapus foto profil</button>}
            {cover && <button onClick={() => setCover(undefined)}>Hapus latar profil</button>}
          </section>
        )}
        <div className="image-note">
          <Icon name="check" size={18} />
          <p><strong>Tersimpan di perangkat ini</strong><span>Foto diperkecil otomatis agar aplikasi tetap ringan.</span></p>
        </div>
        {error && <p className="profile-error" role="alert">{error}</p>}
      </div>
      <div className="bottom-action">
        <button className="primary-button" onClick={save} disabled={processing}>
          {processing ? 'Memproses gambar…' : 'Simpan perubahan'}
        </button>
      </div>
    </main>
  )
}

function Root() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return <StoreProvider><Outlet /></StoreProvider>
}

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Root,
    children: [
      { index: true, Component: Catalog },
      { path: 'keranjang', Component: CartScreen },
      { path: 'locker', Component: LockerScreen },
      { path: 'checkout', Component: Checkout },
      { path: 'pelacakan', Component: Tracking },
      { path: 'ambil', Component: Pickup },
      { path: 'selesai', Component: Complete },
      { path: 'pesanan', Component: OrdersScreen },
      { path: 'profil', Component: ProfileScreen },
      { path: 'edit-profil', Component: EditProfileScreen },
      { path: '*', Component: Catalog },
    ],
  },
])
