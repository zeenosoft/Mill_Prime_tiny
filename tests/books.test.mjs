import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, saveMaster, post, today } from '../server/books.mjs'
import { seed } from '../server/seed.mjs'
const user = { name: 'Testing', role: 'Developer' }
function shop() {
  const b = initial(),
    h = []
  const put = (type, data) => saveMaster(b, type, data).id
  const category = put('category', { name: 'Shoes' })
  const item = put('item', {
    name: 'Runner',
    sku: 'R9',
    variant: 'blue',
    category,
    price: 330,
    cost: 200,
    threshold: 2,
    photo: '',
  })
  const customer = put('contact', { kind: 'Customer', name: 'Buyer' })
  const supplier = put('contact', { kind: 'Supplier', name: 'Seller' })
  const bank = put('bank', { number: '1', name: 'Shop bank' })
  const write = (type, data = {}) => post(b, h, { date: '2022-03-11', type, ...data }, user)
  const lines = (qty, price) => [{ item, qty, price }]
  const buy = (qty, price) =>
    write('Purchase', { party: supplier, lines: lines(qty, price), payment: 'Credit' })
  const sell = (qty, price) =>
    write('Sale', { party: customer, lines: lines(qty, price), payment: 'Cash' })
  const balance = (id) =>
    h
      .flatMap((d) => d.journal)
      .filter((l) => l.id === id)
      .reduce((n, l) => n + l.n, 0)
  return { b, h, customer, supplier, bank, lines, write, buy, sell, balance }
}
test('Inventory reconciles after moving average costing, partial returns and variance', () => {
  const { b, h, buy, sell, write, lines, customer, supplier, balance } = shop()
  const purchase = buy(5, 100)
  buy(5, 200)
  const sale = sell(2, 300)
  assert.equal(balance('5000'), 30000)
  write('Sales return', { source: sale.id, party: customer, lines: lines(1, 1) })
  assert.equal(balance('5000'), 15000)
  write('Purchase return', {
    payment: 'Credit',
    source: purchase.id,
    party: supplier,
    lines: lines(2, 500),
  })
  assert.equal(balance('2000'), -130000)
  assert.equal(balance('5200'), 10000)
  assert.equal(b.item[0].stock, 7)
  assert.equal(balance('1200'), b.item[0].value)
  assert.throws(
    () => write('Sales return', { source: sale.id, party: customer, lines: lines(2) }),
    /exceeds/,
  )
  assert.throws(() => sell(8, 200), /Insufficient/)
  assert.throws(() => sell(1, 0), /positive/)
  assert.equal(
    h.flatMap((d) => d.journal).reduce((s, l) => s + l.n, 0),
    0,
  )
})
test('Voucher cash, bank and journal flows and year end lock', () => {
  const { write, balance, buy, sell, bank, customer, supplier } = shop()
  buy(2, 100)
  sell(1, 200)
  write('CPV', { amount: 25, debit: '5100' })
  write('CRV', { amount: 10, credit: '1100', party: customer })
  write('BPV', { amount: 50, debit: '2000', party: supplier, bank })
  write('BRV', { amount: 100, credit: '3000', bank })
  write('JV', { amount: 55, debit: '1000', credit: '3000' })
  assert.equal(balance('1000'), 24000)
  assert.equal(balance(bank), 5000)
  assert.throws(() => write('JV', { amount: 100, debit: '1000', credit: '1000' }))
  assert.throws(() => write('JV', { amount: 100, debit: '1200', credit: '3000' }))
  write('Closing', { date: '2022-12-31' })
  assert.equal(balance('3100'), -7500)
  assert.equal(balance('5000'), 0)
  assert.equal(balance('4000'), 0)
  assert.throws(() => buy(1, 10), /closed/)
})
test('Gate passes and goods receipts document movement without double accounting', () => {
  const { b, write, lines, supplier, customer } = shop()
  write('GRN', { party: supplier, lines: lines(2) })
  write('Gate pass', { party: customer, lines: lines(1) })
  assert.equal(b.item[0].stock, 0)
})
test('Demo books balance, all amounts are whole paisas', () => {
  const b = initial(),
    h = []
  seed(b, h)
  for (const d of h) {
    assert.ok(d.journal.every((l) => Number.isSafeInteger(l.n)))
    assert.equal(
      d.journal.reduce((s, l) => s + l.n, 0),
      0,
    )
  }
  assert.equal(
    h
      .flatMap((d) => d.journal)
      .filter((l) => l.id === '1200')
      .reduce((n, l) => n + l.n, 0),
    b.item.reduce((n, i) => n + i.value, 0),
  )
  assert.throws(() => post(b, h, { type: 'Closing', date: today() }, { role: 'Staff' }), /Access denied/)
})

import { reconcile, control, enabled, inStock, charges } from '../src/books.mjs'
test('Tax and discount flow through inventory, tax balances and exact partial returns', () => {
  const { b, balance, write, lines, supplier, customer } = shop()
  write('Purchase', { party: supplier, lines: lines(4, 100), discount: 10, tax: 10 })
  assert.equal(balance('1200'), 36000)
  assert.equal(balance('1300'), 3600)
  const sale = write('Sale', { party: customer, lines: lines(3, 139.51), tax: 17, discount: 15 })
  assert.equal(balance('2100'), -sale.taxAmount)
  assert.equal(sale.total, sale.lines[0].net + sale.taxAmount)
  assert.equal(-balance('4000'), sale.lines[0].net)
  for (let i = 0; i < 3; i++)
    write('Sales return', { source: sale.id, party: customer, lines: lines(1) })
  for (const id of ['2100', '4000', '5000']) assert.equal(balance(id), 0)
  assert.equal(b.item[0].stock, 4)
  assert.equal(b.item[0].value, 36000)
})
test('Transfer controls preserve aggregate quantity and reject location overselling', () => {
  const { b, write, buy, lines, customer, balance } = shop()
  const dest = saveMaster(b, 'warehouse', { name: 'Shop B' }).id
  buy(10, 100)
  write('Transfer', { lines: lines(4), destination: dest })
  assert.equal(inStock(b.item[0], dest), 4)
  assert.equal(inStock(b.item[0], 'main'), 6)
  assert.equal(balance('1200'), 100000)
  assert.throws(
    () => write('Sale', { lines: lines(5, 120), party: customer, warehouse: dest }),
    /Insufficient/,
  )
  write('Sale', { lines: lines(2, 120), party: customer, warehouse: dest })
  assert.equal(inStock(b.item[0], dest), 2)
  assert.equal(b.item[0].stock, 8)
  control(b, { features: { Sales: false, Warehouses: false }, hidden: ['Party', 'Operator'] })
  assert.throws(() => write('Sale', { lines: lines(1, 100), party: customer }), /Disabled/)
  assert.equal(enabled(b, 'POS'), false)
  assert.throws(() => write('Transfer', { lines: lines(1), destination: dest }), /Disabled/)
})
test('Reconciliation requires exact signed amounts and unique references', () => {
  const { b, h, write, bank } = shop()
  const ref = write('BRV', { bank, amount: 150.75, credit: '3000' })
  const row = { bank, ref: 'BANK-01', amount: 150.75, date: ref.date, transaction: ref.id }
  assert.throws(() => reconcile(b, h, { ...row, amount: -150.75 }))
  reconcile(b, h, row)
  assert.throws(() => reconcile(b, h, row))
  reconcile(b, h, { ...row, remove: true })
  assert.equal(b.matches.length, 0)
})
