import React, { useState } from 'react'
import { View, ScrollView } from 'react-native'
import {
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Check,
  X,
  Plus,
  Search,
  Trash2,
  ImagePlus,
  ShoppingCart,
  ShoppingBag,
  ReceiptText,
  Truck,
  PackageCheck,
  RotateCcw,
  CheckSquare,
  Square,
  Printer,
  Settings,
  LogOut,
  TriangleAlert,
  Globe2,
  Edit3,
  Users,
} from 'lucide-react-native'
import * as Picker from 'expo-image-picker'
import {
  DateField,
  T,
  Tap,
  Btn,
  IconBtn,
  Field,
  Photo,
  Select,
  Intro,
  Row,
  Badge,
  useApp,
  edge,
  ink,
  dim,
  green,
  blue,
  orange,
  red,
  purple,
  bg,
  rs,
  day,
  find,
  total,
  vouchers,
} from './ui'
import { accounts } from './Tables'
import { invoice, output } from './export'
import { Controls, Profile, Backups, Connection, Transfer, Match, scanItem } from './Tools'
import Scanner from './Scanner'
import { enabled, inStock, charges, portion } from './books.mjs'
import {
  ScanBarcode,
  FileText,
  FileSpreadsheet,
  MessageCircle,
  Table,
  SlidersHorizontal,
  User,
  UserCog,
} from 'lucide-react-native'
import { pages } from './pages'
import { dict } from './urdu'

const titles = {
  new: 'New transaction',
  search: 'Search',
  alerts: 'Notifications',
  language: 'Language',
  profile: 'My account',
  vouchers: 'New voucher',
  company: 'Business details',
  stock: 'Item details',
  record: 'Details',
}
const docMenu = [
  ['Sale', ShoppingBag, orange],
  ['Purchase', ShoppingCart, purple],
  ['Sales return', RotateCcw, blue],
  ['Purchase return', RotateCcw, red],
  ['Vouchers', ReceiptText, green],
  ['Gate pass', Truck, orange],
  ['GRN', PackageCheck, blue],
]
const voucherNames = ['Cash payment', 'Cash receipt', 'Bank payment', 'Bank receipt', 'Journal voucher']
function Link({ title, text, Icon, color = orange, selected, onPress, photo }) {
  return (
    <Tap
      onPress={onPress}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 7,
        backgroundColor: selected ? '#fff4ef' : 'white',
      }}
    >
      <Row g={12}>
        {photo ? (
          <Photo item={photo} />
        ) : Icon ? (
          <View style={{ padding: 10, backgroundColor: color + '12', borderRadius: 10 }}>
            <Icon size={19} color={color} />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 4 }}>
          <T w={2}>{title}</T>
          {!!text && (
            <T s={12} c={dim}>
              {text}
            </T>
          )}
        </View>
        {selected ? <Check size={18} color={orange} /> : <ChevronRight size={17} color="#abb1bc" />}
      </Row>
    </Tap>
  )
}
export default function Sheets({ sheet: s, active }) {
  const {
    b,
    back,
    open,
    go,
    close,
    can,
    ur,
    language,
    logout,
    save,
    busy,
    err,
    error,
    low,
    allowed,
    flash,
    sync,
  } = useApp()
  const [text, set] = useState(
    s.name === 'cell' ? s.config.values[s.keyName] || '' : s.name === 'company' ? b.company : '',
  )
  const match = (v) =>
    String(v + ' ' + (ur ? dict[v] || '' : ''))
      .toLowerCase()
      .includes(text.toLowerCase())
  const title = s.title || titles[s.name] || s.type || s.d?.id
  let content
  if (s.name === 'new')
    content = docMenu
      .filter(([t]) => can(t))
      .map(([type, Icon, color]) => (
        <Link
          key={type}
          title={type}
          Icon={Icon}
          color={color}
          onPress={() => (type === 'Vouchers' ? open('vouchers') : open('form', { type }))}
        />
      ))
  if (s.name === 'vouchers')
    content = vouchers.map((type, i) => (
      <Link
        key={type}
        title={type}
        text={voucherNames[i]}
        Icon={ReceiptText}
        onPress={() => open('form', { type })}
      />
    ))
  if (s.name === 'language')
    content = ['English', 'اردو'].map((v, i) => (
      <Link key={v} title={v} selected={!!i === ur} Icon={Globe2} onPress={() => language(!!i)} />
    ))
  if (s.name === 'profile')
    content = (
      <>
        <Row>
          <Photo item={{ photo: b.demo ? 'avatar' : '' }} round size={48} />
          <View>
            <T w={3}>{b.me.name}</T>
            <T c={dim}>{b.me.role}</T>
          </View>
        </Row>
        {b.local && b.me.role !== 'Developer' && (
          <Btn
            primary
            title="Return to developer"
            onPress={() => save('previewRole', { id: 1 }, 'Developer', () => go('Dashboard'))}
          />
        )}
        {b.demo && <T c={dim}>Demo workspace · Sample records only</T>}
        <Link Icon={Globe2} title="Language" onPress={() => open('language')} />
        <Link Icon={User} title="My account" onPress={() => open('identity', { title: 'My account' })} />
        {b.me.role === 'Developer' && (
          <Link
            Icon={SlidersHorizontal}
            title="Developer controls"
            onPress={() => open('controls', { title: 'Developer controls' })}
          />
        )}
        {can('user') && <Link Icon={UserCog} title="Users" onPress={() => go('Users')} />}
        <Link Icon={Settings} title="Settings" onPress={() => go('Settings')} />
        <Link title="Sign out" Icon={LogOut} onPress={logout} />
      </>
    )
  if (s.name === 'company')
    content = (
      <>
        <Field label="Business name" value={text} set={set} editable={can('company')} />
        <T c={dim}>PKR · Asia/Karachi</T>
        {!!b.closed && <T>Closed through {b.closed}</T>}
        {can('company') && (
          <Btn primary title="Save" disabled={busy} onPress={() => save('company', { name: text })} />
        )}
      </>
    )
  if (s.name === 'alerts')
    content = (
      <>
        <Connection />
        {!low.length && <T>Stock levels are healthy</T>}
        {low.map((item) => (
          <Link
            key={item.id}
            title={item.name}
            photo={item}
            text={(ur ? 'باقی اسٹاک ' : 'Low stock · ') + item.stock + ' / ' + item.threshold}
            onPress={() => open('stock', { item })}
          />
        ))}
      </>
    )
  if (s.name === 'choose') {
    const opts = s.options.filter((o) => match(o.name) || match(o.text || ''))
    content = (
      <>
        {s.options.length > 6 && <Field placeholder="Search..." set={set} value={text} />}
        {opts.map((o) => (
          <Link
            key={o.id}
            title={o.name}
            text={o.text}
            photo={o.photoItem}
            selected={s.value === o.id}
            onPress={() => {
              s.set(o.id)
              back()
            }}
          />
        ))}
        {!opts.length && <T c={dim}>No matching records</T>}
      </>
    )
  }
  if (s.name === 'search')
    content = (
      <>
        <Field placeholder="Search..." value={text} set={set} autoFocus />
        {text &&
          b.item
            .filter((i) => match(i.name) || match(i.sku) || match(i.variant))
            .slice(0, 8)
            .map((item) => (
              <Link
                key={item.id}
                title={item.name}
                photo={item}
                text={item.sku}
                onPress={() => open('stock', { item })}
              />
            ))}
        {text &&
          b.contact
            .filter((c) => match(c.name) || match(c.phone))
            .map((c) => (
              <Link
                key={c.id}
                title={c.name}
                text={c.kind}
                Icon={Users}
                onPress={() => go(c.kind + ' ledger', c)}
              />
            ))}
        {text &&
          b.docs
            .filter((d) => match(d.id) || match(d.note))
            .reverse()
            .slice(0, 10)
            .map((d) => (
              <Link
                key={d.id}
                title={d.id}
                text={d.type}
                Icon={ReceiptText}
                onPress={() => open('receipt', { d })}
              />
            ))}
        {pages
          .filter((p) => allowed(p) && match(p) && (p !== 'Users' || can('user')))
          .map((p) => (
            <Link key={p} title={p} Icon={Search} onPress={() => go(p)} />
          ))}
      </>
    )
  if (s.name === 'stock') {
    const a = find(b.item, s.item.id)
    content = (
      <>
        <Row g={15}>
          <Photo item={a} size={78} />
          <View style={{ flex: 1, gap: 6 }}>
            <T s={17} w={3}>
              {a.name}
            </T>
            <T c={dim}>
              {a.sku} · {a.variant}
            </T>
            <T w={2}>{rs(a.price)}</T>
          </View>
        </Row>
        <Row between>
          <T>In stock</T>
          <Badge color={a.stock <= a.threshold ? red : green}>{a.stock}</Badge>
        </Row>
        <Row between>
          <T>Alert quantity</T>
          <T>{a.threshold}</T>
        </Row>
        <Row between>
          <T>Stock value</T>
          <T>{rs(a.value)}</T>
        </Row>
        {can('item') && (
          <Btn
            title="Edit item"
            Icon={Edit3}
            onPress={() => open('master', { type: 'item', entry: a })}
          />
        )}
        <Row>
          {['Sale', 'Purchase'].filter(can).map((type) => (
            <Btn
              key={type}
              style={{ flex: 1 }}
              title={type}
              primary={type === 'Purchase'}
              onPress={() => open('form', { type, item: a })}
            />
          ))}
        </Row>
      </>
    )
  }
  if (s.name === 'record') {
    const a = s.entry,
      acct = ['account', 'bank'].includes(s.master)
    content = (
      <>
        <T s={18} w={3}>
          {a.name}
        </T>
        {Object.entries(a)
          .filter(([k, v]) => !['id', 'system', 'name'].includes(k) && v)
          .map(([k, v]) => (
            <Row between key={k}>
              <T c={dim}>{k[0].toUpperCase() + k.slice(1)}</T>
              <T>{String(v)}</T>
            </Row>
          ))}
        {b.local && s.master === 'user' && a.role !== 'Developer' && a.active && (
          <Btn
            primary
            title="Preview as user"
            onPress={() => save('previewRole', { id: a.id }, a.role, () => go('Dashboard'))}
          />
        )}
        {s.master === 'user' && a.role !== 'Developer' && (
          <Select
            label="Role"
            options={['Staff', 'Accountant', 'Viewer']}
            value={a.role}
            set={(role) => save('user', { id: a.id, role })}
          />
        )}
        {s.master === 'user'
          ? a.role !== 'Developer' && (
              <Btn
                title={a.active ? 'Disable user' : 'Enable user'}
                onPress={() => save('user', { id: a.id })}
              />
            )
          : can(s.master) &&
            !a.system && (
              <Btn
                title="Edit"
                Icon={Edit3}
                onPress={() => open('master', { type: s.master, entry: a })}
              />
            )}
        {(acct || s.master === 'contact') && (
          <Btn
            primary
            title="Open ledger"
            onPress={() => go(acct ? 'Account ledger' : a.kind + ' ledger', a)}
          />
        )}
      </>
    )
  }
  if (s.name === 'identity') content = <Profile />
  if (s.name === 'scanner') content = <Scanner {...s} />
  if (s.name === 'match') content = <Match {...s} />
  if (s.name === 'transfer') content = <Transfer {...s} />
  if (s.name === 'controls' || s.name === 'printing')
    content = <Controls printing={s.name === 'printing'} />
  if (s.name === 'backups') content = <Backups />
  if (s.name === 'export') content = <ExportTools payload={s.payload} />
  if (s.name === 'calendar') content = <Calendar {...s} />
  if (s.name === 'info') content = <T style={{ lineHeight: 25 }}>{s.text}</T>
  if (s.name === 'master') content = <Master {...s} />
  if (s.name === 'form') content = <Document {...s} />
  if (s.name === 'receipt') content = <Receipt d={s.d} />
  if (s.name === 'columns') content = <Columns {...s} />
  if (s.name === 'cell')
    content = (
      <>
        <Field value={text} set={set} maxLength={300} />
        <Btn
          primary
          title="Save"
          onPress={() =>
            save('columns', {
              name: s.table,
              config: { ...s.config, values: { ...s.config.values, [s.keyName]: text } },
            })
          }
        />
      </>
    )
  return (
    <>
      <Row
        between
        style={{
          padding: 20,
          borderBottomWidth: 1,
          borderColor: edge,
          backgroundColor: s.name === 'alerts' ? '#17181c' : 'white',
        }}
      >
        <T w={3} s={19} c={s.name === 'alerts' ? 'white' : ink} style={{ flex: 1 }}>
          {title}
        </T>
        <IconBtn Icon={X} label="Close" onPress={back} style={{ backgroundColor: bg }} />
      </Row>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 21,
          gap: ['choose', 'search', 'new', 'alerts', 'vouchers'].includes(s.name) ? 3 : 15,
          paddingBottom: 28,
        }}
      >
        {content}
      </ScrollView>
      {!!error && active && (
        <Tap onPress={() => err('')} style={{ padding: 16, backgroundColor: '#fff0eb' }}>
          <T c={red}>{error}</T>
        </Tap>
      )}
    </>
  )
}
function Master({ type, entry, kind, after }) {
  const { b, save, busy, err, open, back } = useApp()
  const [data, update] = useState(
    entry
      ? { ...entry, ...(type === 'item' ? { price: entry.price / 100, cost: entry.cost / 100 } : {}) }
      : {
          kind: type === 'account' ? 'Asset' : kind,
          role: 'Staff',
          threshold: '5',
          photo: '',
          category: b.category[0]?.id,
          price: '',
          cost: '',
        },
  )
  const change = (k, v) => update((old) => ({ ...old, [k]: v }))
  const field = (k, label, num = false, props = {}) => (
    <Field key={k} label={label} numeric={num} value={data[k]} set={(v) => change(k, v)} {...props} />
  )
  const fieldSelect = (k, label, options) => (
    <Select label={label} value={data[k]} set={(v) => change(k, v)} options={options} />
  )
  async function photo() {
    try {
      const r = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        base64: true,
        quality: 0.55,
        allowsEditing: true,
        aspect: [1, 1],
      })
      if (r.canceled) return
      const a = r.assets[0]
      if (!a.base64 || a.base64.length > 1499900) throw Error('Choose a smaller image (under 1 MB)')
      change(
        'photo',
        'data:' + (a.mimeType === 'image/png' ? 'image/png' : 'image/jpeg') + ';base64,' + a.base64,
      )
    } catch (e) {
      err(e.message)
    }
  }
  return (
    <>
      {type === 'item' && (
        <Row>
          <Photo size={60} item={data} />
          <Btn title="Choose image" Icon={ImagePlus} onPress={photo} />
          {!!data.photo && <IconBtn Icon={Trash2} onPress={() => change('photo', '')} />}
        </Row>
      )}
      {field('name', 'Name')}
      {type === 'item' && (
        <>
          {field('sku', 'SKU')}
          {enabled(b, 'Barcode scanner') && (
            <Row>
              <Field
                style={{ flex: 1 }}
                label="Barcode"
                value={data.barcode}
                set={(v) => change('barcode', v)}
              />
              <Btn
                style={{ alignSelf: 'flex-end' }}
                Icon={ScanBarcode}
                title="Scan"
                onPress={() =>
                  open('scanner', { title: 'Barcode', onCode: (code) => change('barcode', code) })
                }
              />
            </Row>
          )}
          {field('variant', 'Variant')}
          {b.category.length ? (
            fieldSelect('category', 'Category', b.category)
          ) : (
            <Btn
              title="Add category"
              onPress={() => open('master', { type: 'category', after: (id) => change('category', id) })}
            />
          )}
          <Row>
            {field('price', 'Sale price', true, { style: { flex: 1 } })}
            {field('cost', 'Purchase price', true, { style: { flex: 1 } })}
          </Row>
          {field('threshold', 'Alert quantity', true)}
          <T c={dim} s={12}>
            Stock changes when you post a purchase, sale or return.
          </T>
        </>
      )}
      {type === 'contact' && (
        <>
          {!entry && fieldSelect('kind', 'Type', ['Customer', 'Supplier'])}
          {field('phone', 'Phone')}
          {field('email', 'Email')}
          {field('address', 'Address')}
        </>
      )}
      {type === 'account' && (
        <>
          {field('code', 'Code')}
          {!entry && fieldSelect('kind', 'Type', ['Asset', 'Liability', 'Income', 'Expense', 'Equity'])}
        </>
      )}
      {type === 'bank' && field('number', 'Account number')}
      {type === 'user' && (
        <>
          {field('login', 'Username', false, {
            autoCapitalize: 'none',
            placeholder: 'lowercase, 3+ characters',
          })}
          {b.local ? (
            <T c={dim} s={12}>
              Local demo users are sample profiles. Connect to the server for sign-in.
            </T>
          ) : (
            field('password', 'Password', false, {
              secureTextEntry: true,
              placeholder: '10+ characters',
            })
          )}
          {fieldSelect('role', 'Role', ['Staff', 'Accountant', 'Viewer'])}
        </>
      )}
      <Btn
        primary
        title="Save"
        disabled={busy}
        onPress={() =>
          save(
            type,
            data,
            'Saved successfully',
            after
              ? (r) => {
                  back()
                  after(r.ref)
                }
              : undefined,
          )
        }
      />
    </>
  )
}
function Document({ type, item, original, cartLines, location, done }) {
  const { b, can, err, busy, save, open, small, ur, flash, allowed, close } = useApp()
  const sale = ['Sale', 'Sales return', 'Gate pass'].includes(type),
    reverse = type.endsWith('return'),
    voucher = vouchers.includes(type),
    closing = type === 'Closing',
    movement = ['GRN', 'Gate pass'].includes(type)
  const kind = sale ? 'Customer' : 'Supplier',
    required = !voucher && !closing
  const make = (i) => ({ item: i.id, qty: '1', price: String((sale ? i.price : i.cost) / 100) })
  const [data, update] = useState({
    type,
    date: closing ? Number(b.today.slice(0, 4)) - 1 + '-12-31' : b.today,
    pos: !!cartLines,
    warehouse: location || original?.warehouse || 'main',
    tax: original?.tax || '',
    discount: original?.discount || '',
    party:
      original?.party ||
      (cartLines
        ? b.contact.find((c) => c.kind === 'Customer' && c.name === 'Walk-in customer')?.id
        : '') ||
      '',
    payment: original?.payment || 'Cash',
    bank: original?.bank || b.bank[0]?.id,
    lines:
      cartLines ||
      (original
        ? original.lines.map((l) => ({ ...l, price: l.price / 100 }))
        : item
          ? [make(item)]
          : []),
    source: original?.id,
    debit: type === 'JV' ? '1000' : '5100',
    credit: type === 'JV' ? '3000' : '1100',
  })
  const [confirm, ask] = useState(false)
  const change = (k, v) => {
    ask(false)
    update((old) => ({ ...old, [k]: v }))
  }
  const lines = data.lines
  const edit = (idx, k, v) =>
    change(
      'lines',
      lines.map((l, i) => (i === idx ? { ...l, [k]: v } : l)),
    )
  const select = (k, label, options) => (
    <Select label={label} options={options} value={data[k]} set={(v) => change(k, v)} />
  )
  const people = b.contact.filter((c) => !required || c.kind === kind)
  const bank = data.payment === 'Bank' || type.startsWith('B')
  const accountsList = accounts(b).filter((a) => a.id !== '1200')
  const stock = (i) => inStock(i, data.warehouse)
  const amounts = lines.map((l) => {
    if (reverse) {
      const src = find(b.docs, data.source)
      const old = src?.lines.find((o) => o.item === l.item)
      const used = total(
        b.docs.filter((d) => d.source === data.source && d.type === type),
        (d) => d.lines.find((x) => x.item === l.item)?.qty || 0,
      )
      if (old) return portion(old, used, Number(l.qty))
    }
    return charges(
      Math.round(Number(l.price) * 100) * Number(l.qty),
      Number(data.discount),
      Number(data.tax),
    )
  })
  const price = total(amounts, (a) => a.net + a.vat)
  const append = (i) => {
    const idx = lines.findIndex((l) => l.item === i.id)
    if (idx < 0) change('lines', [...lines, make(i)])
    else edit(idx, 'qty', String(Number(lines[idx].qty) + 1))
  }
  const bad = lines.some(
    (l) =>
      !Number.isInteger(Number(l.qty)) ||
      Number(l.qty) < 1 ||
      (['Sale', 'Purchase return'].includes(type) && Number(l.qty) > stock(find(b.item, l.item))) ||
      (!movement && !(Number(l.price) > 0)),
  )
  const submit = () => {
    if (closing && !confirm) {
      ask(true)
      return
    }
    if (required && (!data.party || !lines.length)) return err('Choose a contact and add an item')
    if (bad) return err('Check quantity, price and available stock')
    save(
      'document',
      data,
      closing ? 'Year closed' : 'Transaction posted',
      done
        ? () => {
            done()
            close()
          }
        : undefined,
    )
  }
  return (
    <>
      {voucher && <T c={dim}>{voucherNames[vouchers.indexOf(type)]}</T>}
      {closing && (
        <View style={{ gap: 8 }}>
          <T c={red}>
            Closing posts the net result to retained earnings and permanently locks entries through this
            date.
          </T>
          <T>Last closing · {b.closed || '—'}</T>
        </View>
      )}
      <DateField label="Date" value={data.date} set={(v) => change('date', v)} />
      {reverse && (
        <Select
          label="Original invoice"
          value={data.source}
          options={b.docs
            .filter((d) => d.type === (sale ? 'Sale' : 'Purchase'))
            .reverse()
            .map((d) => ({
              id: d.id,
              name: d.id + ' · ' + find(b.contact, d.party)?.name,
              text: d.date + ' · ' + rs(d.total),
            }))}
          set={(id) => {
            const orig = find(b.docs, id)
            update({
              ...data,
              party: orig.party,
              payment: orig.payment,
              bank: orig.bank,
              source: id,
              tax: orig.tax || 0,
              discount: orig.discount || 0,
              warehouse: orig.warehouse || 'main',
              lines: orig.lines.map((l) => ({ ...l, price: l.price / 100 })),
            })
          }}
        />
      )}
      {!closing &&
        !reverse &&
        select(
          'party',
          required ? kind : 'Party',
          required ? people : [{ id: '', name: 'None' }, ...people],
        )}
      {required && !reverse && can('contact') && (!people.length || cartLines) && (
        <Btn
          title={'Add ' + kind.toLowerCase()}
          onPress={() => open('master', { type: 'contact', kind, after: (id) => change('party', id) })}
        />
      )}
      {required && (
        <>
          {allowed('Warehouses') &&
            b.warehouse.length > 1 &&
            select('warehouse', 'Warehouse', b.warehouse)}
          {lines.map((l, index) => {
            const i = find(b.item, l.item),
              out = ['Sale', 'Purchase return'].includes(type),
              after = movement ? stock(i) : stock(i) + (out ? -1 : 1) * Number(l.qty),
              warn = after <= i.threshold
            return (
              <Intro
                key={l.item}
                style={{ borderWidth: 1, borderColor: edge, borderRadius: 13, padding: 13, gap: 11 }}
              >
                <Row>
                  <Photo item={i} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <T w={2}>{i.name}</T>
                    <T c={dim} s={12}>
                      {i.sku} · {i.variant}
                    </T>
                  </View>
                  <IconBtn
                    label="Remove"
                    Icon={Trash2}
                    onPress={() =>
                      change(
                        'lines',
                        lines.filter((x) => x !== l),
                      )
                    }
                  />
                </Row>
                <Row>
                  <Field
                    label="Quantity"
                    numeric
                    value={l.qty}
                    set={(v) => edit(index, 'qty', v)}
                    style={{ flex: 1 }}
                  />
                  {!movement && (
                    <Field
                      label="Unit price"
                      numeric
                      value={l.price}
                      set={(v) => edit(index, 'price', v)}
                      editable={!reverse}
                      style={{ flex: 1 }}
                    />
                  )}
                </Row>
                <Row g={6} style={{ flexWrap: 'wrap' }}>
                  {warn && <TriangleAlert color={red} size={16} />}
                  <T s={12} c={warn ? red : green}>
                    {(ur ? 'اسٹاک ' : 'Stock ') +
                      stock(i) +
                      (movement ? '' : ' → ' + after) +
                      (warn ? (ur ? ' · اسٹاک کم' : ' · Low stock') : '')}
                  </T>
                  {!movement && (
                    <T w={2} s={13}>
                      {rs(Math.round(Number(l.price) * 100) * Number(l.qty) || 0)}
                    </T>
                  )}
                </Row>
              </Intro>
            )
          })}
          {!reverse && !b.item.length && can('item') && (
            <Btn title="Create item" onPress={() => open('master', { type: 'item' })} />
          )}
          {!reverse && b.item.length > lines.length && (
            <Btn
              Icon={Plus}
              title="Add item"
              onPress={() =>
                open('choose', {
                  title: 'Select item',
                  options: b.item
                    .filter((i) => !lines.some((l) => l.item === i.id))
                    .map((i) => ({
                      ...i,
                      photoItem: i,
                      text: [
                        i.sku,
                        i.variant,
                        rs(sale ? i.price : i.cost),
                        (ur ? 'اسٹاک ' : 'Stock ') + stock(i) + (stock(i) <= i.threshold ? ' ⚠' : ''),
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    })),
                  set: (id) => change('lines', [...lines, make(find(b.item, id))]),
                })
              }
            />
          )}
          {!reverse && allowed('Barcode scanner') && (
            <Btn title="Scan item" Icon={ScanBarcode} onPress={() => scanItem(b, open, flash, append)} />
          )}
          {!movement && !reverse && allowed('Tax & discounts') && (
            <Row>
              <Field
                style={{ flex: 1 }}
                label="Discount %"
                numeric
                value={data.discount}
                set={(v) => change('discount', v)}
                placeholder="0"
              />
              <Field
                style={{ flex: 1 }}
                label="Tax %"
                numeric
                value={data.tax}
                set={(v) => change('tax', v)}
                placeholder="0"
              />
            </Row>
          )}
          {!movement && (!!Number(data.tax) || !!Number(data.discount)) && (
            <Row between>
              <T c={dim}>Discount · {rs(total(amounts, (a) => a.saving) || 0)}</T>
              <T c={dim}>Tax · {rs(total(amounts, (a) => a.vat) || 0)}</T>
            </Row>
          )}
          {!movement && select('payment', 'Payment', ['Cash', 'Bank', 'Credit'])}
          {movement && (
            <T c={dim} s={12}>
              This document tracks physical movement. Post the purchase or sale separately to update
              stock.
            </T>
          )}
        </>
      )}
      {bank && select('bank', 'Bank', b.bank)}
      {bank && !b.bank.length && can('bank') && (
        <Btn
          title="Add bank"
          onPress={() => open('master', { type: 'bank', after: (id) => change('bank', id) })}
        />
      )}
      {voucher && (
        <>
          {['JV', 'CPV', 'BPV'].includes(type) && select('debit', 'Debit', accountsList)}
          {['JV', 'CRV', 'BRV'].includes(type) && select('credit', 'Credit', accountsList)}
          <Field label="Amount" numeric value={data.amount} set={(v) => change('amount', v)} />
        </>
      )}
      <Field label="Notes" value={data.note} set={(v) => change('note', v)} />
      {required && !movement && (
        <Row between>
          <T w={2}>Total</T>
          <T s={20} w={3}>
            {rs(price || 0)}
          </T>
        </Row>
      )}
      <Btn
        primary
        disabled={busy}
        title={
          closing
            ? confirm
              ? 'Confirm permanent closing'
              : 'Close year'
            : movement
              ? 'Save'
              : 'Post transaction'
        }
        onPress={submit}
      />
    </>
  )
}
function Receipt({ d }) {
  const { b, open, can, err } = useApp()
  const party = find(b.contact, d.party)
  const details = invoice(b, d)
  return (
    <>
      <Row between>
        <T w={3} s={18}>
          {d.type}
        </T>
        <T c={dim}>{d.date}</T>
      </Row>
      {party && <T>{party.name}</T>}
      {d.lines.map((l) => (
        <Row key={l.item}>
          <Photo item={find(b.item, l.item)} />
          <T style={{ flex: 1 }}>
            {l.name} {l.variant} × {l.qty}
          </T>
          <T>{l.price ? rs(l.price * l.qty) : ''}</T>
        </Row>
      ))}
      {!!d.discountAmount && (
        <Row between>
          <T>Discount</T>
          <T>{rs(d.discountAmount)}</T>
        </Row>
      )}
      {!!d.taxAmount && (
        <Row between>
          <T>Tax</T>
          <T>{rs(d.taxAmount)}</T>
        </Row>
      )}
      {!!d.total && (
        <Row between>
          <T w={2}>Total</T>
          <T s={19} w={3}>
            {rs(d.total)}
          </T>
        </Row>
      )}
      {!!d.note && <T>{d.note}</T>}
      {d.journal.length > 0 && (
        <View style={{ gap: 9, backgroundColor: bg, borderRadius: 12, padding: 14 }}>
          {d.journal.map((l, i) => (
            <Row between key={i}>
              <T s={12} style={{ flex: 1 }}>
                {find(accounts(b), l.id).name}
              </T>
              <T s={12}>
                {l.n > 0 ? 'Dr' : 'Cr'} {rs(Math.abs(l.n))}
              </T>
            </Row>
          ))}
        </View>
      )}
      <T s={12} c={dim}>
        {d.by} · {d.created.slice(0, 10)}
      </T>
      <ExportTools payload={details} receipt />
      {can('control') && (
        <Btn title="Print settings" onPress={() => open('printing', { title: 'Print settings' })} />
      )}
      {['Sale', 'Purchase'].includes(d.type) &&
        can(d.type === 'Sale' ? 'Sales return' : 'Purchase return') && (
          <Btn
            title="Create return"
            primary
            onPress={() =>
              open('form', { type: d.type === 'Sale' ? 'Sales return' : 'Purchase return', original: d })
            }
          />
        )}
    </>
  )
}
function Columns({ config, cols, table }) {
  const { save, can, err, busy } = useApp()
  const [state, set] = useState(config),
    [name, rename] = useState('')
  const keys = [...new Set([...state.order, ...cols, ...state.extra])].filter(
    (k) => cols.includes(k) || state.extra.includes(k),
  )
  function move(i, n) {
    const next = [...keys]
    next.splice(i + n, 0, ...next.splice(i, 1))
    set({ ...state, order: next })
  }
  function add() {
    const k = name.trim()
    if (!k || keys.includes(k) || ['id', 'a', 'd', '__proto__', 'value', 'constructor'].includes(k))
      return err('Choose a unique column name')
    set({ ...state, extra: [...state.extra, k] })
    rename('')
  }
  return (
    <>
      {keys.map((k, i) => {
        const visible = !state.hidden.includes(k)
        return (
          <Row key={k}>
            <IconBtn
              label={'Toggle ' + k}
              Icon={visible ? CheckSquare : Square}
              color={visible ? orange : dim}
              onPress={() =>
                set({
                  ...state,
                  hidden: visible ? [...state.hidden, k] : state.hidden.filter((v) => v !== k),
                })
              }
            />
            <T style={{ flex: 1 }}>{k}</T>
            <IconBtn label="Up" Icon={ArrowUp} disabled={!i} onPress={() => move(i, -1)} />
            <IconBtn
              label="Down"
              Icon={ArrowDown}
              disabled={i === keys.length - 1}
              onPress={() => move(i, 1)}
            />
            {state.extra.includes(k) && (
              <IconBtn
                label="Remove"
                Icon={Trash2}
                color={red}
                onPress={() =>
                  set({
                    ...state,
                    hidden: state.hidden.filter((a) => a !== k),
                    extra: state.extra.filter((a) => a !== k),
                    values: Object.fromEntries(
                      Object.entries(state.values).filter(([key]) => !key.endsWith('|' + k)),
                    ),
                  })
                }
              />
            )}
          </Row>
        )
      })}
      {can('columns') ? (
        <>
          <Row>
            <Field
              style={{ flex: 1 }}
              placeholder="New column"
              maxLength={40}
              value={name}
              set={rename}
            />
            <Btn title="Add" Icon={Plus} onPress={add} />
          </Row>
          <Btn
            primary
            disabled={busy}
            title="Apply columns"
            onPress={() =>
              keys.every((k) => state.hidden.includes(k))
                ? err('Keep at least one column')
                : save('columns', { name: table, config: state })
            }
          />
        </>
      ) : (
        <T c={dim}>Read only</T>
      )}
    </>
  )
}
function Calendar({ value, set, title }) {
  const { b, back, ur } = useApp()
  const [month, change] = useState((value || b.today).slice(0, 7) + '-01')
  const offset = new Date(month).getUTCDay()
  const first = day(month, -offset)
  const dates = Array.from({ length: 42 }, (_, i) => day(first, i))
  const choose = (date) => {
    set(date)
    back()
  }
  const shift = (n) => {
    const d = new Date(month)
    d.setUTCMonth(d.getUTCMonth() + n)
    change(d.toISOString().slice(0, 10))
  }
  return (
    <>
      <Row between>
        <IconBtn label="Previous month" Icon={ChevronUp} onPress={() => shift(-1)} />
        <T s={17} w={3}>
          {new Date(month + 'T12:00:00').toLocaleDateString(ur ? 'ur-PK' : 'en-US', {
            month: 'long',
            year: 'numeric',
          })}
        </T>
        <IconBtn label="Next month" Icon={ChevronDown} onPress={() => shift(1)} />
      </Row>
      <Row g={0}>
        {(ur
          ? ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ']
          : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        ).map((name) => (
          <View key={name} style={{ alignItems: 'center', flex: 1 }}>
            <T s={12} c={dim}>
              {name}
            </T>
          </View>
        ))}
      </Row>
      <Intro key={month} style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {dates.map((d) => (
          <Tap
            key={d}
            label={d}
            disabled={d > b.today}
            onPress={() => choose(d)}
            style={{
              width: '14.28%',
              height: 40,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: d === value ? orange : 'white',
            }}
            hover={d === value ? orange : bg}
          >
            <T
              w={2}
              c={
                d === value
                  ? 'white'
                  : d === b.today
                    ? orange
                    : d.slice(0, 7) === month.slice(0, 7)
                      ? ink
                      : '#b7bbc3'
              }
            >
              {Number(d.slice(8))}
            </T>
          </Tap>
        ))}
      </Intro>
      <Row style={{ flexWrap: 'wrap' }}>
        <Btn small title="Today" onPress={() => choose(b.today)} />
        {title === 'From' && (
          <>
            <Btn small title="All dates" onPress={() => choose('')} />
            <Btn small title="Last 30 days" onPress={() => choose(day(b.today, -29))} />
          </>
        )}
        <Btn
          small
          title="Last year end"
          onPress={() => choose(Number(month.slice(0, 4)) - 1 + '-12-31')}
        />
      </Row>
    </>
  )
}

function ExportTools({ payload, receipt = false }) {
  const { allowed, err } = useApp()
  const [working, set] = useState(false)
  return (
    <Row style={{ flexWrap: 'wrap' }}>
      {[
        ['PDF', FileText],
        ['Excel', FileSpreadsheet],
        ['CSV', Table],
        ['Print', Printer],
        ['WhatsApp', MessageCircle],
      ]
        .filter(
          ([name]) => allowed(name === 'Print' ? 'Printing' : name) && (receipt || name !== 'WhatsApp'),
        )
        .map(([name, Icon]) => (
          <Btn
            key={name}
            primary={name === 'PDF'}
            title={name}
            Icon={Icon}
            disabled={working}
            onPress={async () => {
              try {
                set(true)
                await output(name, payload)
              } catch (e) {
                err(e.message)
              } finally {
                set(false)
              }
            }}
          />
        ))}
    </Row>
  )
}
