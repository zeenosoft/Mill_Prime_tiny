let randomUUID = () => globalThis.crypto.randomUUID()
export function supplyUUID(fn) {
  randomUUID = fn
}
import { z } from 'zod'

export const today = () => new Date(Date.now() + 18000000).toISOString().slice(0, 10)
export function check(pass, message = 'Check the highlighted values') {
  if (!pass) throw Object.assign(new Error(message), { status: 400 })
}
const label = z.string().trim().min(1).max(100)
const num = z.coerce.number().finite().nonnegative().max(1e9)
const amount = num.transform((n) => Math.round(n * 100))
const ref = z.string().max(100).optional().default('')
const date = z.iso.date()
const units = z.coerce.number().int().positive().max(1e6)
const base = z.object({ name: label })
const categories = ['Asset', 'Liability', 'Equity', 'Income', 'Expense']
const schemas = {
  item: base.extend({
    sku: label,
    barcode: ref,
    category: label,
    variant: ref,
    price: amount,
    cost: amount,
    threshold: num.int(),
    photo: z
      .string()
      .max(1500000)
      .regex(/^(?:[a-z]*|data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+)$/),
  }),
  contact: base.extend({ kind: z.enum(['Customer', 'Supplier']), phone: ref, email: ref, address: ref }),
  account: base.extend({ code: label, kind: z.enum(categories) }),
  bank: base.extend({ number: label }),
  category: base,
  warehouse: base,
}
export const initial = () => ({
  company: 'My business',
  warehouse: [{ id: 'main', name: 'Main warehouse' }],
  features: {},
  hidden: [],
  matches: [],
  closed: '',
  columns: {},
  item: [],
  category: [],
  bank: [],
  contact: [],
  account: [
    ['Cash', '1000', 'Asset'],
    ['Receivables', '1100', 'Asset'],
    ['Inventory', '1200', 'Asset'],
    ['Payables', '2000', 'Liability'],
    ['Input tax', '1300', 'Asset'],
    ['Output tax', '2100', 'Liability'],
    ['Capital', '3000', 'Equity'],
    ['Retained earnings', '3100', 'Equity'],
    ['Sales', '4000', 'Income'],
    ['Cost of goods sold', '5000', 'Expense'],
    ['Operating expenses', '5100', 'Expense'],
    ['Purchase variance', '5200', 'Expense'],
  ].map(([name, code, kind]) => ({ id: code, name, kind, code, system: true })),
})
export function saveMaster(b, type, input) {
  check(Object.prototype.hasOwnProperty.call(schemas, type), 'Unknown module')
  const data = schemas[type].parse(input),
    list = b[type]
  const current = list.find((a) => a.id === input.id)
  check(!input.id || current, 'Record not found')
  check(!current?.system, 'Built-in account')
  const key = { item: 'sku', account: 'code', bank: 'number' }[type] || 'name'
  check(
    !list.some(
      (a) =>
        a !== current &&
        (type !== 'contact' || a.kind === data.kind) &&
        a[key].toLowerCase() === data[key].toLowerCase(),
    ),
    'Duplicate ' + key,
  )
  if (type === 'account') {
    check(!current || current.kind === data.kind, 'Account type is fixed')
    check(!b.bank.some((a) => a.id === data.code), 'Reserved code')
  }
  if (type === 'contact') check(!current || current.kind === data.kind, 'Contact type is fixed')
  if (type === 'item')
    check(
      b.category.some((c) => c.id === data.category),
      'Choose an item category',
    )
  if (type === 'item')
    check(
      !list.some(
        (a) =>
          a !== current &&
          [a.sku, a.barcode].filter(Boolean).some((k) => [data.sku, data.barcode].includes(k)),
      ),
      'Barcode or SKU already assigned',
    )
  if (current) {
    Object.assign(current, data)
    return current
  }
  const entry = { id: randomUUID(), ...data }
  if (type === 'item') Object.assign(entry, { stock: 0, value: 0 })
  list.push(entry)
  return entry
}
const docSchema = z.object({
  type: z.enum([
    'Sale',
    'Purchase',
    'Sales return',
    'Purchase return',
    'CPV',
    'CRV',
    'BPV',
    'BRV',
    'JV',
    'GRN',
    'Gate pass',
    'Closing',
    'Transfer',
  ]),
  warehouse: label.default('main'),
  destination: ref,
  discount: num.max(100).default(0),
  tax: num.max(100).default(0),
  pos: z.boolean().optional(),
  date,
  party: ref,
  note: z.string().max(500).optional().default(''),
  source: ref,
  bank: ref,
  debit: ref,
  credit: ref,
  amount: amount.optional(),
  lines: z
    .array(z.object({ item: label, qty: units, price: amount.optional() }))
    .max(100)
    .default([]),
  payment: z.enum(['Cash', 'Credit', 'Bank']).default('Cash'),
})
const prefixes = {
  Sale: 'INV',
  Purchase: 'PUR',
  'Sales return': 'SR',
  'Purchase return': 'PR',
  'Gate pass': 'GP',
  Closing: 'YE',
  Transfer: 'TR',
}
export const permitted = (user, type) =>
  user.role === 'Developer' ||
  (user.role === 'Accountant' && !['Closing', 'user', 'company', 'control', 'backup'].includes(type)) ||
  (user.role === 'Staff' && ['Sale', 'contact', 'GRN', 'Gate pass'].includes(type))
export function post(b, history, input, actor) {
  const data = docSchema.parse(input),
    { type, date, party, payment, bank, source } = data
  check(date > b.closed && date <= today(), 'Date is closed or in the future')
  check(permitted(actor, type), 'Access denied')
  checkFeature(b, type)
  if (data.pos) checkFeature(b, 'POS')
  if (data.tax || data.discount) checkFeature(b, 'Tax & discounts')
  if (data.warehouse !== 'main') checkFeature(b, 'Warehouses')
  check(
    b.warehouse.some((w) => w.id === data.warehouse),
    'Select a warehouse',
  )
  const account = (id) => b.account.find((a) => a.id === id) || b.bank.find((a) => a.id === id)
  const contact = b.contact.find((c) => c.id === party)
  check(!party || contact, 'Choose an existing contact')
  const d = {
    ...data,
    id: (prefixes[type] || type) + '-' + String(1001 + history.length),
    by: actor.name,
    journal: [],
    total: 0,
    created: new Date().toISOString(),
  }
  const add = (id, n) => {
    check(account(id) && Number.isSafeInteger(n) && Math.abs(n) < 1e14, 'Invalid account or amount')
    if (n) d.journal.push({ id, n })
  }
  const requireBank = () => {
    check(
      b.bank.some((a) => a.id === bank),
      'Select a bank',
    )
    return bank
  }
  const sale = type === 'Sale' || type === 'Sales return',
    reverse = type.endsWith('return'),
    movement = ['GRN', 'Gate pass'].includes(type)
  if (type === 'Transfer') {
    check(
      d.lines.length > 0 &&
        data.destination !== data.warehouse &&
        b.warehouse.some((w) => w.id === data.destination),
      'Choose a different warehouse',
    )
    for (const l of d.lines) {
      const item = b.item.find((i) => i.id === l.item)
      check(item && (!item.last || date >= item.last), 'Invalid transfer item or date')
      adjust(item, data.warehouse, -l.qty)
      adjust(item, data.destination, l.qty)
      item.last = date
      Object.assign(l, { name: item.name, sku: item.sku, price: 0 })
    }
  } else if (
    ['Sale', 'Purchase', 'Sales return', 'Purchase return', 'GRN', 'Gate pass'].includes(type)
  ) {
    check(
      contact?.kind === (sale || type === 'Gate pass' ? 'Customer' : 'Supplier'),
      'Choose a matching contact',
    )
    check(
      d.lines.length && new Set(d.lines.map((l) => l.item)).size === d.lines.length,
      'Add items once each',
    )
    const original = history.find((h) => h.id === source)
    if (reverse)
      check(
        original &&
          original.type === (sale ? 'Sale' : 'Purchase') &&
          original.party === party &&
          original.date <= date,
        'Choose the original invoice',
      )
    if (reverse) {
      d.discount = original.discount || 0
      d.tax = original.tax || 0
    }
    for (const l of d.lines) {
      const i = b.item.find((v) => v.id === l.item)
      check(i, 'Select an item')
      l.name = i.name
      l.variant = i.variant
      l.sku = i.sku
      if (movement) {
        l.price = 0
        continue
      }
      check(!i.last || date >= i.last, 'Stock movements must follow the latest entry on ' + i.last)
      if (reverse) {
        const old = original.lines.find((x) => x.item === l.item)
        const used = history
          .filter((h) => h.type === type && h.source === source)
          .flatMap((h) => h.lines)
          .filter((x) => x.item === i.id)
          .reduce((s, x) => s + x.qty, 0)
        check(old && used + l.qty <= old.qty, 'Return exceeds remaining quantity')
        l.price = old.price
        Object.assign(l, portion(old, used, l.qty))
        if (sale)
          l.basis =
            Math.round(old.basis * ((used + l.qty) / old.qty)) - Math.round(old.basis * (used / old.qty))
      }
      check(l.price > 0, 'Enter a positive unit price')
      if (!reverse) Object.assign(l, charges(l.price * l.qty, d.discount, d.tax))
      d.discountAmount = (d.discountAmount || 0) + l.saving
      d.taxAmount = (d.taxAmount || 0) + l.vat
      const gross = l.net,
        dir = (sale ? -1 : 1) * (reverse ? -1 : 1)
      check(i.stock + dir * l.qty >= 0, 'Insufficient stock · ' + i.name + ' (' + i.stock + ' left)')
      l.basis = dir < 0 ? Math.round(i.value * (l.qty / i.stock)) : (l.basis ?? gross)
      adjust(i, data.warehouse, dir * l.qty)
      i.value += dir * l.basis
      i.stock += dir * l.qty
      i.last = date
      check(Number.isSafeInteger(i.value) && Number.isSafeInteger(i.stock), 'Stock amount is too large')
      d.total += gross + l.vat
      if (l.vat) add(sale ? '2100' : '1300', dir * l.vat)
      add('1200', dir * l.basis)
      if (sale) {
        add('4000', dir * gross)
        add('5000', -dir * l.basis)
      } else add('5200', dir * (gross - l.basis))
    }
    if (!movement)
      add(
        payment === 'Bank' ? requireBank() : payment === 'Credit' ? (sale ? '1100' : '2000') : '1000',
        d.total * (sale ? 1 : -1) * (reverse ? -1 : 1),
      )
  } else if (type === 'Closing') {
    check(!d.lines.length && date.endsWith('-12-31'), 'Use 31 December of a completed year')
    for (const a of b.account.filter((a) => ['Income', 'Expense'].includes(a.kind))) {
      const n = history
        .filter((h) => h.date <= date)
        .flatMap((h) => h.journal)
        .filter((l) => l.id === a.id)
        .reduce((s, l) => s + l.n, 0)
      add(a.id, -n)
      d.total -= n
    }
    add('3100', -d.total)
    b.closed = date
  } else {
    check(!d.lines.length && data.amount > 0, 'Enter a positive amount')
    const crv = ['CRV', 'BRV'].includes(type)
    const settlement = type.startsWith('B') ? requireBank() : '1000'
    const dr = type === 'JV' ? data.debit : crv ? settlement : data.debit
    const cr = type === 'JV' ? data.credit : crv ? data.credit : settlement
    check(dr !== cr && ![dr, cr].includes('1200'), 'Choose distinct, non-inventory accounts')
    if ([dr, cr].includes('1100')) check(contact?.kind === 'Customer', 'Choose a customer')
    if ([dr, cr].includes('2000')) check(contact?.kind === 'Supplier', 'Choose a supplier')
    add(dr, data.amount)
    add(cr, -data.amount)
    d.total = data.amount
  }
  check(d.journal.reduce((s, l) => s + l.n, 0) === 0, 'Journal must balance')
  history.push(d)
  return d
}

export function charges(subtotal, discount = 0, tax = 0) {
  const saving = Math.round((subtotal * discount) / 100),
    net = subtotal - saving,
    vat = Math.round((net * tax) / 100)
  return { net, saving, vat }
}
export function portion(old, used, qty) {
  const part = (n) => Math.round(n * ((used + qty) / old.qty)) - Math.round(n * (used / old.qty))
  return {
    net: part(old.net ?? old.price * old.qty),
    saving: part(old.saving || 0),
    vat: part(old.vat || 0),
  }
}
export const inStock = (item, where = 'main') =>
  item.bins?.[where] ?? (!item.bins && where === 'main' ? item.stock : 0)
function adjust(i, where, delta) {
  i.bins ??= { main: i.stock }
  const v = inStock(i, where) + delta
  check(v >= 0, 'Insufficient stock at this warehouse · ' + i.name)
  i.bins[where] = v
}
export const modules = [
  'Sales',
  'Purchases',
  'Sales returns',
  'Purchase returns',
  'POS',
  'Barcode scanner',
  'Tax & discounts',
  'Inventory',
  'Contacts',
  'Warehouses',
  'Gate passes',
  'Goods received',
  'Vouchers',
  'Banking',
  'Reconciliation',
  'Chart of accounts',
  'Reports',
  'Custom columns',
  'Printing',
  'PDF',
  'Excel',
  'CSV',
  'WhatsApp',
  'Offline sync',
  'Automatic backups',
  'Year closing',
  'Stock alerts',
  'Animations',
  'User management',
]
export const printFields = [
  'Company',
  'Reference',
  'Date',
  'Party',
  'Items',
  'Prices',
  'Tax',
  'Discount',
  'Total',
  'Payment',
  'Notes',
  'Operator',
  'Warehouse',
]
export function upgrade(b) {
  const fresh = initial()
  for (const k of ['warehouse', 'features', 'matches', 'hidden']) b[k] ??= fresh[k]
  for (const a of fresh.account) if (!b.account.some((x) => x.id === a.id)) b.account.push(a)
  return b
}
export function enabled(b, type) {
  const key =
    {
      Sale: 'Sales',
      Purchase: 'Purchases',
      'Sales return': 'Sales returns',
      'Purchase return': 'Purchase returns',
      category: 'Inventory',
      item: 'Inventory',
      'Chart of items': 'Inventory',
      Customers: 'Contacts',
      Suppliers: 'Contacts',
      contact: 'Contacts',
      warehouse: 'Warehouses',
      Transfer: 'Warehouses',
      bank: 'Banking',
      account: 'Chart of accounts',
      GRN: 'Goods received',
      'Gate pass': 'Gate passes',
      CPV: 'Vouchers',
      CRV: 'Vouchers',
      BPV: 'Vouchers',
      BRV: 'Vouchers',
      JV: 'Vouchers',
      Closing: 'Year closing',
      columns: 'Custom columns',
      match: 'Reconciliation',
      user: 'User management',
      Users: 'User management',
    }[type] || type
  return (
    b?.features?.[key] !== false &&
    (key !== 'POS' || b?.features?.Sales !== false) &&
    (key !== 'Reconciliation' || b?.features?.Banking !== false)
  )
}
export function checkFeature(b, type) {
  check(enabled(b, type), 'Disabled by developer · ' + type)
}
export function control(b, data) {
  const v = z
    .object({
      features: z.partialRecord(z.enum(modules), z.boolean()),
      hidden: z.array(z.enum(printFields)),
      name: label.optional(),
    })
    .parse(data)
  b.features = v.features
  b.hidden = v.hidden
  if (v.name) b.company = v.name
}
export function reconcile(b, docs, input) {
  const r = z
    .object({
      bank: label,
      ref: label,
      date,
      amount: z.coerce.number().finite(),
      transaction: label,
      remove: z.boolean().optional(),
    })
    .parse(input)
  const d = docs.find((d) => d.id === r.transaction)
  const n = d?.journal.filter((l) => l.id === r.bank).reduce((v, l) => v + l.n, 0)
  check(
    b.bank.some((a) => a.id === r.bank) && n && Math.round(r.amount * 100) === n,
    'Amount must match the bank entry',
  )
  check(r.date > b.closed && d.date > b.closed && r.date <= today(), 'Date is closed or in the future')
  if (r.remove) {
    b.matches = b.matches.filter((x) => x.bank !== r.bank || x.transaction !== r.transaction)
    return
  }
  check(
    !b.matches.some((x) => x.bank === r.bank && (x.transaction === r.transaction || x.ref === r.ref)),
    'Already matched',
  )
  b.matches.push(r)
}
