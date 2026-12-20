import React, { useState } from 'react'
import { View, Switch, ScrollView } from 'react-native'
import {
  ArrowRightLeft,
  ScanBarcode,
  Plus,
  Minus,
  Warehouse,
  ShoppingCart,
  ChevronRight,
  DatabaseBackup,
  CloudCheck,
  CloudOff,
  RefreshCcw,
} from 'lucide-react-native'
import {
  T,
  Row,
  Btn,
  Tap,
  Intro,
  IconBtn,
  Field,
  Select,
  DateField,
  Badge,
  card,
  orange,
  dim,
  edge,
  green,
  red,
  blue,
  bg,
  rs,
  total,
  find,
  Photo,
  useApp,
} from './ui'
import { modules, printFields, enabled, inStock } from './books.mjs'
export const scanItem = (b, open, flash, add) =>
  open('scanner', {
    title: 'Scan item',
    onCode: (code) => {
      const item = b.item.find((i) =>
        [i.sku, i.barcode].filter(Boolean).some((x) => x.toLowerCase() === code.toLowerCase()),
      )
      if (item) add(item)
      else flash('No matching item · ' + code)
    },
  })
export function POS() {
  const { b, open, small, compact, flash, allowed } = useApp()
  const [query, search] = useState(''),
    [cart, set] = useState({}),
    [warehouse, change] = useState('main'),
    [group, filter] = useState('All')
  const items = b.item.filter(
    (i) =>
      (group === 'All' || i.category === group) &&
      [i.name, i.sku, i.barcode, i.variant].join(' ').toLowerCase().includes(query.toLowerCase()),
  )
  const lines = b.item
    .filter((i) => cart[i.id])
    .map((i) => ({ item: i.id, qty: cart[i.id], price: i.price / 100 }))
  const add = (i, delta = 1) => {
    const n = (cart[i.id] || 0) + delta
    if (n > inStock(i, warehouse)) return flash('Insufficient stock')
    set({ ...cart, [i.id]: Math.max(n, 0) })
  }
  const amount = total(lines, (l) => find(b.item, l.item).price * l.qty)
  const checkout = () =>
    open('form', {
      title: 'Checkout',
      type: 'Sale',
      cartLines: lines,
      location: warehouse,
      done: () => set({}),
    })
  const basket = (
    <View style={[card, { gap: 12, padding: 16 }]}>
      <Row between>
        <Row>
          <ShoppingCart size={20} color={orange} />
          <T w={3} s={17}>
            Current sale
          </T>
        </Row>
        <Badge>{total(lines, (l) => l.qty)}</Badge>
      </Row>
      {!lines.length && (
        <T s={13} c={dim}>
          Tap an item to add it to your sale.
        </T>
      )}
      {lines.map((l) => {
        const i = find(b.item, l.item)
        return (
          <Intro key={i.id}>
            <Row>
              <View style={{ flex: 1 }}>
                <T w={2} s={13} n={1}>
                  {i.name}
                </T>
                <T c={dim} s={12}>
                  {rs(i.price * l.qty)}
                </T>
              </View>
              <IconBtn
                Icon={Minus}
                label={'Remove ' + i.name}
                size={15}
                style={{ backgroundColor: bg }}
                onPress={() => add(i, -1)}
              />
              <T>{l.qty}</T>
              <IconBtn
                Icon={Plus}
                label={'Add ' + i.name}
                size={15}
                style={{ backgroundColor: bg }}
                onPress={() => add(i)}
              />
            </Row>
          </Intro>
        )
      })}
      <Row between>
        <T c={dim}>Subtotal</T>
        <T w={3} s={19}>
          {rs(amount)}
        </T>
      </Row>
      <Btn title="Checkout" primary disabled={!lines.length} after={ChevronRight} onPress={checkout} />
    </View>
  )
  return (
    <View style={{ gap: 15 }}>
      <Row between>
        <T s={small ? 22 : 28} w={3}>
          Point of sale
        </T>
        {allowed('Barcode scanner') && (
          <Btn Icon={ScanBarcode} title="Scan" primary onPress={() => scanItem(b, open, flash, add)} />
        )}
      </Row>
      <View style={{ flexDirection: compact ? 'column' : 'row', gap: 16, alignItems: 'stretch' }}>
        <View style={{ gap: 13, flex: compact ? undefined : 1 }}>
          <Row>
            <Field
              style={{ flex: 1 }}
              placeholder="Search..."
              value={query}
              set={search}
              onSubmitEditing={() => {
                if (items.length === 1) {
                  add(items[0])
                  search('')
                }
              }}
            />
            {allowed('Warehouses') && b.warehouse.length > 1 && (
              <Select
                style={{ width: '44%' }}
                options={b.warehouse}
                value={warehouse}
                set={(v) => {
                  set({})
                  change(v)
                }}
              />
            )}
          </Row>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {[{ id: 'All', name: 'All' }, ...b.category].map((g) => (
              <Btn
                key={g.id}
                title={g.name}
                small
                primary={group === g.id}
                onPress={() => filter(g.id)}
              />
            ))}
          </ScrollView>
          {compact && basket}
          <Row style={{ flexWrap: 'wrap', alignItems: 'stretch' }} g={10}>
            {items.map((i, index) => {
              const count = inStock(i, warehouse)
              return (
                <Intro
                  key={i.id}
                  delay={Math.min(index, 6) * 25}
                  style={{ width: small ? '48%' : '31.7%', flexGrow: 0 }}
                >
                  <Tap
                    label={i.name}
                    style={[card, { padding: 12, gap: 8, flex: 1 }]}
                    onPress={() => add(i)}
                  >
                    <Row between>
                      <Photo item={i} size={small ? 62 : 76} />
                      <View style={{ alignSelf: 'flex-start' }}>
                        <Badge color={count <= i.threshold ? red : green}>{count}</Badge>
                      </View>
                    </Row>
                    <T n={1} w={2} s={13}>
                      {i.name}
                    </T>
                    <T n={1} c={dim} s={11}>
                      {i.variant || i.sku}
                    </T>
                    <Row between>
                      <T s={14} w={3}>
                        {rs(i.price)}
                      </T>
                      <View style={{ backgroundColor: '#fff0e7', borderRadius: 9, padding: 5 }}>
                        <Plus size={15} color={orange} />
                      </View>
                    </Row>
                  </Tap>
                </Intro>
              )
            })}
          </Row>
          {!items.length && <T c={dim}>No matching records</T>}
        </View>
        {!compact && <View style={{ width: 290 }}>{basket}</View>}
      </View>
    </View>
  )
}
export function Warehouses() {
  const { b, can, open, small } = useApp()
  const [where, choose] = useState('main')
  return (
    <View style={{ gap: 16 }}>
      <Row between style={{ flexWrap: 'wrap' }}>
        <T s={25} w={3}>
          Warehouses
        </T>
        {can('warehouse') && (
          <Row>
            <Btn
              title="Add warehouse"
              Icon={Plus}
              onPress={() => open('master', { title: 'Add warehouse', type: 'warehouse' })}
            />
            <Btn
              primary
              title="Transfer"
              disabled={b.warehouse.length < 2 || !b.item.length}
              Icon={ArrowRightLeft}
              onPress={() => open('transfer', { title: 'Stock transfer', where })}
            />
          </Row>
        )}
      </Row>
      <Row style={{ flexWrap: 'wrap' }}>
        {b.warehouse.map((w) => (
          <Tap
            key={w.id}
            onPress={() => choose(w.id)}
            style={[card, { padding: 14, borderColor: w.id === where ? orange : edge }]}
          >
            <Row>
              <Warehouse size={18} color={orange} />
              <T w={2}>{w.name}</T>
              <Badge color={blue}>{total(b.item, (i) => inStock(i, w.id))}</Badge>
            </Row>
          </Tap>
        ))}
      </Row>
      <View style={[card, { padding: 16, gap: 14 }]}>
        {b.item.map((i) => (
          <Row key={i.id}>
            <Photo item={i} size={38} />
            <View style={{ flex: 1 }}>
              <T w={2}>{i.name}</T>
              <T s={12} c={dim}>
                {i.sku}
              </T>
            </View>
            <T>
              {inStock(i, where)} / {i.stock}
            </T>
          </Row>
        ))}
      </View>
      <T w={3} s={17}>
        Transfer history
      </T>
      {b.docs
        .filter((d) => d.type === 'Transfer')
        .reverse()
        .map((d) => (
          <Tap style={[card, { padding: 14 }]} key={d.id} onPress={() => open('receipt', { d })}>
            <Row between>
              <T>{d.date}</T>
              <T s={12}>
                {find(b.warehouse, d.warehouse)?.name} → {find(b.warehouse, d.destination)?.name}
              </T>
            </Row>
            <T>
              {d.lines[0].name} × {d.lines[0].qty}
            </T>
          </Tap>
        ))}
    </View>
  )
}
export function Transfer({ where }) {
  const { b, save, busy } = useApp(),
    [source, set] = useState(where),
    [dest, to] = useState(''),
    [item, pick] = useState(''),
    [qty, count] = useState('1')
  const available = item ? inStock(find(b.item, item), source) : 0
  return (
    <>
      <Select
        label="From"
        value={source}
        options={b.warehouse}
        set={(v) => {
          set(v)
          to('')
        }}
      />
      <Select
        label="Destination"
        value={dest}
        options={b.warehouse.filter((w) => w.id !== source)}
        set={to}
      />
      <Select
        label="Item"
        value={item}
        options={b.item.map((i) => ({ ...i, text: i.sku + ' · ' + inStock(i, source) }))}
        set={pick}
      />
      <Field label="Quantity" numeric value={qty} set={count} />
      <T c={dim}>Available · {available}</T>
      <Btn
        primary
        title="Transfer"
        disabled={!item || !dest || busy || qty > available || qty < 1}
        onPress={() =>
          save('document', {
            type: 'Transfer',
            warehouse: source,
            destination: dest,
            date: b.today,
            lines: [{ item, qty }],
          })
        }
      />
    </>
  )
}
export function Reconciliation() {
  const { b, open, can, save, flash } = useApp()
  const [bank, set] = useState(b.bank[0]?.id),
    [date, choose] = useState(b.today),
    [balance, change] = useState('')
  if (!b.bank.length)
    return (
      <Btn title="Add bank" disabled={!can('bank')} onPress={() => open('master', { type: 'bank' })} />
    )
  const entries = b.docs
    .map((d) => ({
      ...d,
      n: total(d.journal, (l) => (l.id === bank ? l.n : 0)),
      match: b.matches.find((m) => m.bank === bank && m.transaction === d.id && m.date <= date),
    }))
    .filter((d) => d.n && d.date <= date)
    .reverse()
  const cleared = total(entries, (d) => (d.match ? d.n : 0))
  return (
    <View style={{ gap: 16 }}>
      <T w={3} s={24}>
        Bank reconciliation
      </T>
      <View style={[card, { gap: 10, padding: 16 }]}>
        <Row>
          <Select
            label="Bank"
            options={b.bank}
            value={bank}
            style={{ flex: 1 }}
            set={(v) => {
              set(v)
              change('')
            }}
          />
          <DateField style={{ flex: 1 }} label="Through" value={date} set={choose} />
        </Row>
        <Field label="Statement ending balance" value={balance} set={change} placeholder="0.00" />
        {[
          ['Book balance', rs(total(entries, (d) => d.n))],
          ['Cleared balance', rs(cleared)],
          [
            'Difference',
            balance && isFinite(balance) ? rs(Math.round(Number(balance) * 100) - cleared) : '—',
          ],
        ].map(([k, v]) => (
          <Row between key={k}>
            <T c={dim}>{k}</T>
            <T w={3}>{v}</T>
          </Row>
        ))}
      </View>
      <T s={13} c={dim}>
        Match each entry to the signed amount and reference on your statement.
      </T>
      {entries.map((d) => (
        <Tap
          key={d.id}
          disabled={!can('match')}
          style={[card, { padding: 14 }]}
          onPress={() => open('match', { title: d.id, d, bank, date })}
        >
          <Row between>
            <View>
              <T w={2}>{d.id}</T>
              <T s={12} c={dim}>
                {d.date}
              </T>
            </View>
            <T w={2}>{rs(d.n)}</T>
            <Badge color={d.match ? green : orange}>{d.match ? 'Matched' : 'Match'}</Badge>
          </Row>
        </Tap>
      ))}
      {!entries.length && <T>No matching records</T>}
    </View>
  )
}
export function Match({ d, bank, date }) {
  const { save, busy } = useApp(),
    [ref, enter] = useState(''),
    [amount, set] = useState(''),
    [posted, choose] = useState(date)
  return (
    <>
      <T s={20} w={3}>
        {rs(d.n)}
      </T>
      {d.match ? (
        <>
          <T>
            {d.match.ref} · {d.match.date}
          </T>
          <Btn title="Remove match" danger onPress={() => save('match', { ...d.match, remove: true })} />
        </>
      ) : (
        <>
          <Field label="Statement reference" value={ref} set={enter} />
          <Field label="Signed amount" value={amount} set={set} placeholder="-1200.00" />
          <DateField label="Date" value={posted} set={choose} />
          <Btn
            primary
            title="Match"
            disabled={busy || !ref || !amount}
            onPress={() => save('match', { ref, amount, date: posted, bank, transaction: d.id })}
          />
        </>
      )}
    </>
  )
}
export function Controls({ printing = false }) {
  const { b, save, busy } = useApp()
  const [features, set] = useState(b.features),
    [hidden, hide] = useState(b.hidden)
  return (
    <>
      <T c={dim} s={13}>
        {printing
          ? 'Choose the fields included on receipts and shared invoices.'
          : 'Changes apply to everyone in this workspace. Existing entries stay in the books.'}
      </T>
      {(printing ? printFields : modules).map((k) => {
        const on = printing ? !hidden.includes(k) : features[k] !== false
        return (
          <Row key={k} between>
            <T style={{ flex: 1 }}>{k}</T>
            <Switch
              accessibilityLabel={k}
              trackColor={{ true: orange, false: '#c8cdd5' }}
              value={on}
              onValueChange={(v) =>
                printing
                  ? hide(v ? hidden.filter((x) => x !== k) : [...hidden, k])
                  : set({ ...features, [k]: v })
              }
            />
          </Row>
        )
      })}
      <Btn
        primary
        title="Apply changes"
        disabled={busy}
        onPress={() => save('control', { features, hidden })}
      />
    </>
  )
}
export function Profile() {
  const { b, save, busy } = useApp(),
    [name, set] = useState(b.me.name),
    [password, pw] = useState(''),
    [current, old] = useState('')
  return (
    <>
      <Field label="Name" value={name} set={set} />
      <T c={dim}>
        {b.me.login} · {b.me.role}
      </T>
      {!b.local && (!b.demo || b.me.role !== 'Developer') && (
        <>
          <Field label="Current password" value={current} set={old} secureTextEntry />
          <Field
            label="New password"
            placeholder="12+ characters"
            value={password}
            set={pw}
            secureTextEntry
          />
        </>
      )}
      <Btn
        primary
        title="Save"
        disabled={busy || !name.trim()}
        onPress={() => save('profile', { name, password, current })}
      />
    </>
  )
}
export function Backups() {
  const { b, busy, save } = useApp()
  return (
    <>
      <Row>
        <DatabaseBackup color={orange} />
        <T w={2}>{enabled(b, 'Automatic backups') ? 'Daily backups on' : 'Automatic backups off'}</T>
      </Row>
      <T c={dim}>
        {b.local
          ? 'One snapshot is kept on this device. It refreshes on the first change after 24 hours.'
          : 'The server keeps up to 30 encrypted snapshots. Store a separate copy of the recovery key.'}
      </T>
      <Btn
        primary
        title="Back up now"
        disabled={busy}
        onPress={() => save('backup', {}, 'Backup created')}
      />
      {b.backups.map((n) => (
        <T key={n} s={13}>
          {new Date(Number(n.slice(7, -4))).toLocaleString()}
        </T>
      ))}
      {b.local && !!b.backups.length && <Restore />}
    </>
  )
}
function Restore() {
  const { save } = useApp(),
    [confirm, set] = useState(false)
  return (
    <Btn
      danger
      title={confirm ? 'Replace local sample data' : 'Restore snapshot'}
      onPress={() => (confirm ? save('restoreSample', {}) : set(true))}
    />
  )
}
export function Connection() {
  const { b, sync } = useApp(),
    [confirm, set] = useState(false)
  return (
    <View style={{ gap: 11, padding: 14, borderRadius: 12, backgroundColor: bg, marginBottom: 10 }}>
      <Row>
        {b.offline ? <CloudOff color={orange} /> : <CloudCheck color={green} />}
        <T w={2}>
          {b.local
            ? 'On-device demo'
            : b.offline
              ? 'Offline · ' + b.pending + ' pending'
              : 'Connected · PostgreSQL'}
        </T>
      </Row>
      {!!b.conflict && <T c={red}>{b.conflict}</T>}
      {!b.local && <Btn title="Sync now" Icon={RefreshCcw} onPress={() => sync()} />}
      {!!b.pending && (
        <Btn
          danger
          title={confirm ? 'Confirm discard all pending entries' : 'Discard pending changes'}
          onPress={() => (confirm ? sync(true) : set(true))}
        />
      )}
    </View>
  )
}
