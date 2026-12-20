import React, { useState } from 'react'
import { View, ScrollView } from 'react-native'
import {
  List,
  Table2,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Columns3,
  Download,
  Plus,
  Ellipsis,
  ArrowRightLeft,
  ChevronLeft,
  UserCog,
  LogOut,
  History,
  CalendarCheck,
  Store,
  Globe,
  BookOpen,
  ChartColumn,
  Scale,
  Wallet,
  Boxes,
  ChartNoAxesCombined,
  Contact,
  Landmark,
  Truck,
  FileText,
} from 'lucide-react-native'
import {
  DateField,
  useApp,
  T,
  Tap,
  Btn,
  Row,
  Photo,
  IconBtn,
  Select,
  Field,
  Badge,
  Intro,
  card,
  orange,
  dim,
  ink,
  edge,
  blue,
  red,
  green,
  purple,
  pretty,
  rs,
  money,
  find,
  total,
  vouchers,
  blankConfig,
} from './ui'
import { POS, Warehouses, Reconciliation } from './Tools'
import { SlidersHorizontal, Printer, DatabaseBackup, User } from 'lucide-react-native'
export function Grid({ name, cols, rows, select, render, recent = false, children }) {
  const { b, open, small, go, can, flash, ur, allowed } = useApp()
  const [term, query] = useState(''),
    [index, move] = useState(0),
    [width, size] = useState(0)
  const cfg = b.columns[name] || blankConfig(),
    all = [...cols, ...cfg.extra]
  const columns = [...new Set([...cfg.order, ...all])].filter(
    (k) => all.includes(k) && !cfg.hidden.includes(k),
  )
  const data = rows
    .map((r) => ({
      ...r,
      ...Object.fromEntries(cfg.extra.map((k) => [k, cfg.values[r.id + '|' + k] || ''])),
    }))
    .filter((r) =>
      columns.some((k) =>
        String(r[k] ?? '')
          .toLowerCase()
          .includes(term.toLowerCase()),
      ),
    )
  const page = Math.min(index, Math.max(0, Math.ceil(data.length / 20) - 1))
  const cell = (k) => ({
    minWidth:
      {
        Party: 155,
        Item: 180,
        Date: 112,
        Type: 120,
        Status: 96,
        Amount: 128,
        Name: 160,
        Account: 160,
        Reference: 110,
      }[k] || 100,
    flex: ['Party', 'Item', 'Account', 'Name'].includes(k) ? 1.4 : 1,
    paddingEnd: 6,
  })
  const min = columns.reduce((s, k) => s + cell(k).minWidth, 0) + 80
  const action = (r) => select?.(r)
  const mobileList =
    small &&
    ((cols.includes('Reference') && cols.includes('Party') && cols.includes('Status')) ||
      cols.includes('Stock'))
  const [tableMode, table] = useState(false)
  const compactRows =
    mobileList &&
    (recent || (!tableMode && !cfg.extra.length && !cfg.hidden.length && !cfg.order.length))
  const switchable = mobileList && !cfg.extra.length && !cfg.hidden.length && !cfg.order.length
  return (
    <View style={[card, { overflow: 'hidden' }]} onLayout={(e) => size(e.nativeEvent.layout.width)}>
      {recent ? (
        <Row between style={{ paddingHorizontal: small ? 16 : 22, paddingVertical: 18 }}>
          <T w={3} s={small ? 15 : 18}>
            Recent transactions
          </T>
          <Tap onPress={() => go('Transactions')}>
            <Row g={5}>
              <T w={2} s={12.5} c={orange}>
                View all
              </T>
              <ArrowRight color={orange} size={15} />
            </Row>
          </Tap>
        </Row>
      ) : (
        <View style={{ padding: 15, gap: 12 }}>
          {children}
          <Row>
            <Field
              value={term}
              set={(v) => {
                query(v)
                move(0)
              }}
              style={{ flex: 1, maxWidth: 400 }}
              placeholder="Search..."
            />
            <View style={{ flex: small ? 0 : 1 }} />
            {switchable && (
              <Btn
                Icon={tableMode ? List : Table2}
                label="Toggle table"
                onPress={() => table(!tableMode)}
              />
            )}
            {allowed('Custom columns') && (
              <Btn
                Icon={Columns3}
                title={small ? '' : 'Columns'}
                label="Columns"
                onPress={() => open('columns', { title: 'Columns', cols, config: cfg, table: name })}
              />
            )}
            {['Printing', 'PDF', 'CSV', 'Excel'].some(allowed) && (
              <Btn
                Icon={Download}
                label="Export"
                title={small ? '' : 'Export'}
                onPress={() =>
                  open('export', {
                    title: 'Export',
                    payload: { name, matrix: [columns, ...data.map((r) => columns.map((k) => r[k]))] },
                  })
                }
              />
            )}
          </Row>
        </View>
      )}
      {compactRows ? (
        data.slice(page * 20, page * 20 + 20).map((r) => (
          <Tap
            key={r.id}
            onPress={() => action(r)}
            style={{ padding: 14, borderTopWidth: 1, borderColor: edge }}
          >
            {r.d ? (
              <Row>
                <View style={{ flex: 1, gap: 5 }}>
                  <T n={1} w={2}>
                    {r.Party}
                  </T>
                  <T c={dim} n={1} s={11.5}>
                    {r.Reference} · {r.Date}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <T w={2} s={13}>
                    {r.Amount}
                  </T>
                  <T s={11.5} c={dim}>
                    {r.Type}
                  </T>
                </View>
              </Row>
            ) : (
              <Row>
                <Photo item={r.a} />
                <View style={{ flex: 1, gap: 5 }}>
                  <T n={1} w={2}>
                    {r.Item}
                  </T>
                  <T s={12} n={1} c={dim}>
                    {r.SKU} · {r.Variant}
                  </T>
                </View>
                <View style={{ gap: 4 }}>
                  <T w={2} s={12}>
                    {r.Price}
                  </T>
                  <Badge color={r.Stock <= r.Alert ? red : green}>{r.Stock}</Badge>
                </View>
              </Row>
            )}
          </Tap>
        ))
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={min > width}>
          <View style={{ width: Math.max(min, width - 2) }}>
            <Row
              g={0}
              style={{
                backgroundColor: '#f8f9fb',
                paddingHorizontal: 21,
                minHeight: 41,
                borderColor: '#eef0f4',
                borderTopWidth: 1,
              }}
            >
              {columns.map((k) => (
                <View key={k} style={cell(k)}>
                  <T s={12} c={dim} w={2}>
                    {k}
                  </T>
                </View>
              ))}
              <View style={{ width: 34 }} />
            </Row>
            {data.slice(page * 20, page * 20 + 20).map((r) => (
              <Tap
                key={r.id}
                onPress={() => action(r)}
                disabled={!select}
                style={{
                  borderColor: '#eff0f3',
                  borderTopWidth: 1,
                  paddingHorizontal: 21,
                  minHeight: 59,
                  borderRadius: 0,
                  justifyContent: 'center',
                }}
              >
                <Row g={0}>
                  {columns.map((k) => {
                    const custom = cfg.extra.includes(k)
                    return (
                      <View key={k} style={cell(k)}>
                        {custom && can('columns') ? (
                          <Tap
                            onPress={(e) => {
                              e.stopPropagation()
                              open('cell', {
                                table: name,
                                title: k,
                                config: cfg,
                                keyName: r.id + '|' + k,
                              })
                            }}
                            style={{ paddingVertical: 10 }}
                          >
                            <T c={blue} s={13} n={2}>
                              {r[k] || '+ Add'}
                            </T>
                          </Tap>
                        ) : (
                          (render?.(r, k) ?? (
                            <T
                              s={13}
                              n={2}
                              w={['Amount', 'Reference', 'Name'].includes(k) ? 2 : 1}
                              c={['Date', 'SKU'].includes(k) ? dim : ink}
                            >
                              {String(r[k] ?? '—')}
                            </T>
                          ))
                        )}
                      </View>
                    )
                  })}
                  <View style={{ width: 34, alignItems: 'flex-end' }}>
                    {select && <Ellipsis size={19} color={dim} />}
                  </View>
                </Row>
              </Tap>
            ))}
          </View>
        </ScrollView>
      )}
      {!data.length && (
        <T style={{ textAlign: 'center', padding: 40 }} c={dim}>
          No matching records
        </T>
      )}
      {!recent && (
        <Row
          between
          style={{ paddingHorizontal: 17, paddingVertical: 10, borderTopWidth: 1, borderColor: edge }}
        >
          <T c={dim} s={12}>
            {data.length} {ur ? 'ریکارڈز' : 'records'}
          </T>
          <Row>
            <IconBtn
              label="Previous"
              Icon={ChevronLeft}
              disabled={!page}
              onPress={() => move(page - 1)}
            />
            <T>{page + 1}</T>
            <IconBtn
              label="Next"
              Icon={ChevronRight}
              disabled={(page + 1) * 20 >= data.length}
              onPress={() => move(page + 1)}
            />
          </Row>
        </Row>
      )}
    </View>
  )
}
export function Transactions({ list, recent = false, children }) {
  const { b, open, page } = useApp()
  const rows = list.map((d) => ({
    id: d.id,
    Reference: d.id,
    Type: d.type,
    Party: find(b.contact, d.party)?.name || d.note || b.company,
    Date: pretty(d.date, true),
    Amount: ['GRN', 'Gate pass', 'Transfer'].includes(d.type) ? '—' : rs(d.total),
    Status:
      d.payment === 'Credit' && d.lines.length
        ? 'Credit'
        : !d.lines.length || !d.journal.length
          ? 'Posted'
          : 'Paid',
    d,
  }))
  return (
    <Grid
      name={recent ? 'Transactions' : page}
      recent={recent}
      rows={rows}
      cols={['Reference', 'Type', 'Party', 'Date', 'Amount', 'Status']}
      select={(r) => open('receipt', { d: r.d })}
      render={(r, k) => {
        if (k === 'Status')
          return (
            <Badge color={r.Status === 'Credit' ? '#cf8106' : r.Status === 'Posted' ? blue : green}>
              {r.Status}
            </Badge>
          )
        if (k === 'Type') {
          const incoming = ['Sale', 'CRV', 'BRV'].includes(r.Type),
            other = ['JV', 'GRN', 'Gate pass', 'Closing'].includes(r.Type),
            Icon = other ? ArrowRightLeft : incoming ? ArrowDownLeft : ArrowUpRight,
            c = other ? blue : incoming ? green : purple
          return (
            <Row g={7}>
              <View style={{ padding: 5, borderRadius: 8, backgroundColor: c + '13' }}>
                <Icon size={15} color={c} />
              </View>
              <T s={12.5} style={{ flexShrink: 1 }}>
                {r.Type}
              </T>
            </Row>
          )
        }
      }}
    >
      {children}
    </Grid>
  )
}
const reports = [
  ['Customer ledger', Contact],
  ['Supplier ledger', Truck],
  ['Trial balance', Scale],
  ['Balance sheet', Landmark],
  ['Profit & loss', ChartNoAxesCombined],
  ['Stock valuation', Boxes],
  ['Cash flow', Wallet],
  ['Top items', ChartColumn],
  ['Account ledger', BookOpen],
  ['Day book', FileText],
]
const types = {
  Sales: 'Sale',
  Purchases: 'Purchase',
  'Sales returns': 'Sales return',
  'Purchase returns': 'Purchase return',
  'Gate passes': 'Gate pass',
  'Goods received': 'GRN',
}
const masters = {
  Inventory: 'item',
  'Stock alerts': 'item',
  'Chart of items': 'category',
  Customers: 'contact',
  Suppliers: 'contact',
  Banking: 'bank',
  'Chart of accounts': 'account',
  Users: 'user',
}
export function Screen() {
  const { page, b, go, open, small, can, logout, low, target } = useApp()
  const [type, setType] = useState('All')
  if (page === 'Point of sale') return <POS />
  if (page === 'Warehouses') return <Warehouses />
  if (page === 'Reconciliation') return <Reconciliation />
  const master = masters[page],
    doc = types[page],
    voucher = page === 'Vouchers',
    all = page === 'Transactions'
  const report = reports.some(([name]) => name === page)
  const button = master
    ? 'Add ' + master
    : doc
      ? 'New ' + doc.toLowerCase()
      : voucher
        ? 'New voucher'
        : all
          ? 'New transaction'
          : ''
  const add = () =>
    master
      ? open('master', {
          type: master,
          title: button,
          kind: page === 'Suppliers' ? 'Supplier' : 'Customer',
        })
      : voucher
        ? open('vouchers')
        : all
          ? open('new')
          : open('form', { type: doc })
  const settings = [
    ['My account', User, () => open('identity', { title: 'My account' })],
    ...(b.me.role === 'Developer'
      ? [
          [
            'Developer controls',
            SlidersHorizontal,
            () => open('controls', { title: 'Developer controls' }),
          ],
          ['Print settings', Printer, () => open('printing', { title: 'Print settings' })],
          ['Backups', DatabaseBackup, () => open('backups', { title: 'Backups' })],
        ]
      : []),
    ['Business details', Store, () => open('company')],
    ['Language', Globe, () => open('language')],
    ...(can('user') ? [['Users', UserCog, () => go('Users')]] : []),
    ...(b.me.role === 'Developer'
      ? [
          ['Audit log', History, () => go('Audit log')],
          ...(can('Closing')
            ? [['Year closing', CalendarCheck, () => open('form', { type: 'Closing' })]]
            : []),
        ]
      : []),
    ['Sign out', LogOut, logout],
  ]
  const filters = voucher
    ? vouchers
    : [
        'Sale',
        'Purchase',
        'Sales return',
        'Purchase return',
        ...vouchers,
        'Gate pass',
        'GRN',
        'Closing',
        'Transfer',
      ]
  const list = b.docs
    .filter((d) => all || (voucher && vouchers.includes(d.type)) || doc === d.type)
    .filter((d) => type === 'All' || type === d.type)
    .reverse()
  return (
    <View style={{ gap: 18 }}>
      <Row between style={{ flexWrap: 'wrap' }}>
        <T s={small ? 23 : 28} w={3}>
          {page}
        </T>
        {report ? (
          <Btn title="All reports" onPress={() => go('Reports')} />
        ) : (
          !!button &&
          can(master || doc || (voucher ? 'JV' : 'Sale')) && (
            <Btn small={small} title={button} primary Icon={Plus} onPress={add} />
          )
        )}
      </Row>
      {page === 'Reports' || page === 'Settings' ? (
        <Row g={13} style={{ flexWrap: 'wrap' }}>
          {(page === 'Reports' ? reports : settings).map(([name, Icon, fn], i) => (
            <Intro key={name} delay={i * 25} style={{ width: small ? '100%' : '48%' }}>
              <Tap style={[card, { padding: 18 }]} onPress={fn || (() => go(name))}>
                <Row g={15}>
                  <View style={{ padding: 12, backgroundColor: '#fff0e9', borderRadius: 12 }}>
                    <Icon color={orange} size={22} />
                  </View>
                  <T w={2} style={{ flex: 1 }}>
                    {name}
                  </T>
                  <ChevronRight color={dim} size={18} />
                </Row>
              </Tap>
            </Intro>
          ))}
        </Row>
      ) : report ? (
        <Report />
      ) : master ? (
        <MasterGrid master={master} />
      ) : page === 'Audit log' ? (
        <Grid
          name={page}
          cols={['User', 'Action', 'Time']}
          rows={b.audit.map((r) => ({
            id: r.id,
            User: r.actor,
            Action: r.action,
            Time: new Date(r.stamp).toLocaleString(),
          }))}
          select={(r) => open('info', { title: r.User, text: r.Action + ' · ' + r.Time })}
        />
      ) : (
        <Transactions list={list}>
          {(all || voucher) && (
            <Select label="Type" options={['All', ...filters]} value={type} set={setType} />
          )}
        </Transactions>
      )}
    </View>
  )
}
export const accounts = (b) => [
  ...b.account,
  ...b.bank.map((a) => ({ ...a, code: a.number, kind: 'Asset' })),
]
const amount = (docs, id) => total(docs, (d) => total(d.journal, (l) => (l.id === id ? l.n : 0)))
function MasterGrid({ master }) {
  const { b, page, open, go, low, can } = useApp()
  const [category, group] = useState('All')
  const kind = page === 'Customers' ? 'Customer' : 'Supplier',
    isItem = master === 'item'
  const entries =
    page === 'Users'
      ? b.users
      : page === 'Stock alerts'
        ? low
        : master === 'account'
          ? accounts(b)
          : b[master]
  const rows = entries
    .filter((a) => master !== 'contact' || a.kind === kind)
    .filter((a) => !isItem || category === 'All' || a.category === category)
    .map((a) => ({
      id: a.id,
      a,
      Name: a.name,
      Type: a.kind,
      Code: a.code,
      Phone: a.phone,
      Email: a.email,
      Item: a.name,
      SKU: a.sku,
      Variant: a.variant,
      Category: find(b.category, a.category)?.name,
      Price: rs(a.price || 0),
      Stock: a.stock,
      Alert: a.threshold,
      Account: a.number,
      Role: a.role,
      Login: a.login,
      Status: a.active ? 'Active' : 'Disabled',
      Items: b.item.filter((i) => i.category === a.id).length,
      Balance: rs(
        master === 'contact'
          ? amount(
              b.docs.filter((d) => d.party === a.id),
              kind === 'Customer' ? '1100' : '2000',
            ) * (kind === 'Customer' ? 1 : -1)
          : amount(b.docs, a.id),
      ),
    }))
  const cols = {
    item: ['Item', 'SKU', 'Category', 'Variant', 'Price', 'Stock', 'Alert'],
    contact: ['Name', 'Phone', 'Email', 'Balance'],
    category: ['Name', 'Items'],
    account: ['Name', 'Code', 'Type', 'Balance'],
    bank: ['Name', 'Account', 'Balance'],
    user: ['Name', 'Login', 'Role', 'Status'],
  }[master]
  return (
    <Grid
      name={page}
      cols={cols}
      rows={rows}
      select={(r) =>
        isItem
          ? open('stock', { item: r.a })
          : open('record', { entry: r.a, master: master === 'account' && r.a.number ? 'bank' : master })
      }
      render={(r, k) =>
        k === 'Item' ? (
          <Row>
            <Photo size={35} item={r.a} />
            <T s={13} style={{ flex: 1 }}>
              {r.Item}
            </T>
          </Row>
        ) : k === 'Stock' ? (
          <Badge color={r.Stock <= r.Alert ? red : green}>{r.Stock}</Badge>
        ) : null
      }
    >
      {isItem && (
        <Row>
          <Select style={{ flex: 1 }} options={['All', ...b.category]} value={category} set={group} />
          <Btn title="Chart of items" onPress={() => go('Chart of items')} />
        </Row>
      )}
    </Grid>
  )
}
function Report() {
  const { page, b, target, open, small } = useApp()
  const party = page === 'Customer ledger' || page === 'Supplier ledger',
    ledger = party || page === 'Account ledger',
    trial = page === 'Trial balance',
    balance = page === 'Balance sheet',
    profit = page === 'Profit & loss'
  const [start, from] = useState(''),
    [end, to] = useState(b.today),
    [format, setFormat] = useState('6 columns'),
    [who, choose] = useState(target?.id || (party ? 'All' : '1000')),
    [item, pick] = useState('All'),
    [variant, variantSet] = useState('All')
  const acc = accounts(b),
    customer = page === 'Customer ledger',
    people = b.contact.filter((c) => c.kind === (customer ? 'Customer' : 'Supplier'))
  const docs = b.docs.filter((d) => d.date <= end).sort((a, b) => a.date.localeCompare(b.date))
  const range = docs.filter((d) => d.date >= start)
  const match = (l) =>
    (item === 'All' || l.item === item) && (variant === 'All' || l.variant === variant)
  const filters = (
    <View style={{ gap: 11 }}>
      <Row>
        {!balance && page !== 'Stock valuation' && (
          <DateField style={{ flex: 1 }} label="From" value={start} set={from} />
        )}
        <DateField style={{ flex: 1 }} label="Through" value={end} set={to} />
        {trial && !small && (
          <Select
            options={['4 columns', '6 columns']}
            value={format}
            set={setFormat}
            label="Format"
            style={{ flex: 1 }}
          />
        )}
      </Row>
      {trial && small && (
        <Select options={['4 columns', '6 columns']} value={format} set={setFormat} label="Format" />
      )}
      {ledger && (
        <View style={{ flexDirection: small ? 'column' : 'row', gap: 10 }}>
          <Select
            label={party ? 'Party' : 'Account'}
            options={party ? ['All', ...people] : acc}
            value={who}
            set={choose}
            style={{ flexGrow: 1, flexShrink: 1 }}
          />
          {party && (
            <>
              <Select
                label="Item"
                options={['All', ...b.item]}
                value={item}
                set={pick}
                style={{ flexGrow: 1, flexShrink: 1 }}
              />
              <Select
                label="Variant"
                options={['All', ...new Set(b.item.map((a) => a.variant).filter(Boolean))]}
                value={variant}
                set={variantSet}
                style={{ flexGrow: 1, flexShrink: 1 }}
              />
            </>
          )}
        </View>
      )}
      {!/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      (start && (!/^\d{4}-\d{2}-\d{2}$/.test(start) || start > end)) ? (
        <T c={red}>Check the date range</T>
      ) : null}
    </View>
  )
  let rows = [],
    cols = [],
    select = (r) => open('info', { title: page, text: cols.map((k) => k + ' · ' + r[k]).join('\n') })
  const split = (n) => [Math.max(0, n), Math.max(0, -n)]
  if (trial) {
    const six = format === '6 columns'
    cols = [
      'Account',
      ...(six ? ['Opening Dr', 'Opening Cr'] : []),
      'Debit',
      'Credit',
      'Closing Dr',
      'Closing Cr',
    ]
    const sums = cols.slice(1).map(() => 0)
    rows = acc.map((a) => {
      const opening = amount(
        docs.filter((d) => d.date < start),
        a.id,
      )
      const entries = range.flatMap((d) => d.journal).filter((l) => l.id === a.id)
      const dr = total(entries, (l) => Math.max(0, l.n)),
        cr = total(entries, (l) => Math.max(0, -l.n))
      const nums = [...(six ? split(opening) : []), dr, cr, ...split(opening + dr - cr)]
      const r = { id: a.id, Account: a.name }
      nums.forEach((n, i) => {
        sums[i] += n
        r[cols[i + 1]] = money(n)
      })
      return r
    })
    rows.push({
      id: 'total',
      Account: 'Total',
      ...Object.fromEntries(cols.slice(1).map((k, i) => [k, money(sums[i])])),
    })
  } else if (balance || profit) {
    cols = ['Account', 'Type', 'Amount']
    const period = profit ? range.filter((d) => d.type !== 'Closing') : docs
    const active = acc.filter((a) => ['Expense', 'Income'].includes(a.kind) === profit)
    rows = active.map((a) => ({
      id: a.id,
      Account: a.name,
      Type: a.kind,
      Amount: rs(amount(period, a.id) * (['Expense', 'Asset'].includes(a.kind) ? 1 : -1)),
    }))
    const earnings = -total(
      acc.filter((a) => ['Income', 'Expense'].includes(a.kind)),
      (a) => amount(period, a.id),
    )
    const assets = total(
      acc.filter((a) => a.kind === 'Asset'),
      (a) => amount(period, a.id),
    )
    const funding = -total(
      acc.filter((a) => ['Equity', 'Liability'].includes(a.kind)),
      (a) => amount(period, a.id),
    )
    if (balance)
      rows.push(
        { id: 'earn', Account: 'Unclosed profit', Type: 'Equity', Amount: rs(earnings) },
        { id: 'assets', Account: 'Total assets', Type: 'Total', Amount: rs(assets) },
        {
          id: 'funding',
          Account: 'Liabilities + equity',
          Type: 'Total',
          Amount: rs(funding + earnings),
        },
      )
    else rows.push({ id: 'profit', Account: 'Net profit', Type: 'Total', Amount: rs(earnings) })
  } else if (ledger) {
    cols = ['Date', 'Reference', 'Party', 'Item', 'Debit', 'Credit', 'Balance']
    const id = party ? (customer ? '1100' : '2000') : who
    let running = 0,
      opening = 0
    for (const d of docs) {
      if (party && who !== 'All' && d.party !== who) continue
      const relevant = party ? d.lines.filter(match) : d.lines
      const filtered = party && (item !== 'All' || variant !== 'All')
      if (filtered && !relevant.length) continue
      if (party && !people.some((c) => c.id === d.party)) continue
      let n = amount([d], id)
      if (filtered) n = Math.sign(n) * total(relevant, (l) => (l.net ?? l.price * l.qty) + (l.vat || 0))
      if (!n && (!party || !d.journal.length || !d.lines.length)) continue
      running += n
      if (d.date < start) {
        opening = running
        continue
      }
      rows.push({
        id: d.id,
        Date: d.date,
        Reference: d.id,
        Party: find(b.contact, d.party)?.name || '—',
        Item:
          relevant.map((l) => [l.name, l.variant, '×' + l.qty].join(' ')).join(', ') || d.note || '—',
        Debit: money(Math.max(n, 0)),
        Credit: money(Math.max(-n, 0)),
        Balance: money(running),
        d,
      })
    }
    if (start) rows.unshift({ id: 'open', Date: start, Reference: 'Opening', Balance: money(opening) })
    select = (r) =>
      r.d ? open('receipt', { d: r.d }) : open('info', { title: 'Opening', text: r.Balance })
  } else if (page === 'Stock valuation' || page === 'Top items') {
    const stock = page === 'Stock valuation'
    cols = ['Item', 'SKU', 'Variant', stock ? 'Quantity' : 'Sold', stock ? 'Value' : 'Revenue']
    rows = b.item
      .map((a) => {
        let qty = 0,
          value = 0
        for (const d of stock ? docs : range) {
          const l = d.lines.find((l) => l.item === a.id)
          if (!l) continue
          const sign =
            (stock
              ? { Purchase: 1, Sale: -1, 'Sales return': 1, 'Purchase return': -1 }
              : { Sale: 1, 'Sales return': -1 })[d.type] || 0
          qty += l.qty * sign
          value += sign * (stock ? l.basis || 0 : (l.net ?? l.qty * l.price))
        }
        return {
          id: a.id,
          Item: a.name,
          SKU: a.sku,
          Variant: a.variant,
          Quantity: qty,
          Sold: qty,
          Value: rs(value),
          Revenue: rs(value),
          value,
        }
      })
      .sort((a, b) => b.value - a.value)
    if (stock)
      rows.push({
        id: 'total',
        Item: 'Total',
        Value: rs(total(rows, (r) => r.value)),
        Quantity: total(rows, (r) => r.Quantity),
      })
  } else if (page === 'Cash flow') {
    cols = ['Account', 'Opening', 'Inflow', 'Outflow', 'Closing']
    rows = [b.account[0], ...b.bank].map((a) => {
      const before = amount(
          docs.filter((d) => d.date < start),
          a.id,
        ),
        values = range.map((d) => amount([d], a.id))
      return {
        id: a.id,
        Account: a.name,
        Opening: rs(before),
        Inflow: rs(total(values, (n) => Math.max(0, n))),
        Outflow: rs(total(values, (n) => Math.max(0, -n))),
        Closing: rs(before + total(values, (n) => n)),
      }
    })
  } else return <Transactions list={[...range].reverse()}>{filters}</Transactions>
  return (
    <Grid name={page} cols={cols} rows={rows} select={select}>
      {filters}
      {party && (
        <T s={12} c={dim}>
          Balances use debit minus credit. Item filters exclude unallocated payments.
        </T>
      )}
    </Grid>
  )
}
