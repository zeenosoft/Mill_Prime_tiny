import { post, saveMaster, today } from './books.mjs'
export function seed(b, docs) {
  const actor = { name: 'Hamza Ali', role: 'Developer' }
  b.company = 'Apex Traders'
  const put = (type, props) => saveMaster(b, type, props).id
  const buyers = [
    'Hassan Electronics',
    'Bilal Traders',
    'Al Noor Store',
    'Usman & Co.',
    'Ayesha Khan',
    'City Mobiles',
  ].map((name) => put('contact', { name, kind: 'Customer' }))
  const vendors = ['Tech Supply Co.', 'TechZone Pakistan', 'Metro Distributors', 'Global Imports'].map(
    (name) => put('contact', { name, kind: 'Supplier' }),
  )
  const bank = put('bank', { name: 'Meezan Bank', number: '0012-438872' })
  put('bank', { name: 'HBL', number: '0033-984322' })
  const groups = ['Audio', 'Wearables', 'Accessories', 'Computers', 'Cameras'].map((name) =>
    put('category', { name }),
  )
  const items = [
    ['Sony WH-1000XM5', 'Black', 'sony', 0, 46500, 2],
    ['Apple Watch SE', 'Midnight', 'watch', 1, 38500, 3],
    ['Logitech G Pro', 'White', 'mouse', 2, 14800, 4],
    ['JBL Flip 6', 'Black', 'speaker', 0, 26200, 5],
    ['Magic Keyboard', 'Silver', 'keyboard', 2, 21200, 6],
    ['Studio Headphones', 'Yellow', 'headphones', 0, 15800, 23],
    ['Wireless Earbuds', 'Pro', 'buds', 0, 7200, 58],
    ['iPad Air', '64 GB', 'pad', 3, 98600, 18],
    ['Canon EOS', 'Black', 'camera', 4, 85400, 22],
    ['MacBook Air', '13 inch', 'laptop', 3, 165000, 12],
  ].map(([name, variant, photo, group, price, stock], i) => ({
    id: put('item', {
      name,
      sku: 'APX-' + (1032 + i * 13),
      variant,
      photo,
      category: groups[group],
      price,
      cost: price * 0.6,
      threshold: 8,
    }),
    stock,
    price,
  }))
  const sales = [
    32, 46, 40, 54, 67, 52, 49, 63, 58, 75, 87, 71, 60, 68, 56, 59, 74, 95, 86, 75, 82, 71, 64, 74, 89,
    104, 92, 84, 94, 112,
  ]
  const buys = [
    15, 21, 18, 25, 32, 27, 35, 30, 21, 30, 44, 39, 29, 35, 24, 31, 45, 49, 43, 35, 41, 32, 27, 33, 48,
    56, 45, 38, 49, 57,
  ]
  const day = (n) => new Date(Date.parse(today()) + n * 864e5).toISOString().slice(0, 10)
  const add = (n, type, props) => post(b, docs, { date: day(n), type, ...props }, actor)
  add(-65, 'JV', { debit: '1000', credit: '3000', amount: 5000000, note: 'Capital introduced' })
  add(-64, 'Purchase', {
    party: vendors[0],
    lines: items.map((i) => ({ item: i.id, qty: i.stock, price: i.price * 0.6 })),
  })
  for (let i = 0; i < 60; i++) {
    const j = i % 30,
      idx = i === 59 ? 0 : i % 7,
      item = items[idx].id
    const price = (i < 30 ? Math.round(sales[(j + 4) % 30] * 0.86) : sales[j]) * 1000
    const cost = (i < 30 ? Math.round(buys[(j + 4) % 30] * 0.91) : buys[j]) * 1000
    const n = i - 59,
      qty = Math.max(1, Math.round(price / items[idx].price))
    const deal = (v) => [{ item, qty, price: Math.round(v / qty) }]
    if (i % 7 === 3) add(n, 'CPV', { amount: 12000, debit: '5100', note: 'Delivery expenses' })
    if (i % 6 === 5)
      add(n, 'CRV', { party: buyers[2], amount: 18000, credit: '1100', note: 'Customer payment' })
    add(n, 'Purchase', {
      party: vendors[i % 4],
      payment: i % 3 === 2 ? 'Credit' : 'Cash',
      lines: deal(cost),
    })
    add(n, 'Sale', {
      party: buyers[i % 6],
      payment: i % 3 === 2 ? 'Credit' : i % 5 ? 'Cash' : 'Bank',
      bank,
      lines: deal(price),
    })
  }
}
