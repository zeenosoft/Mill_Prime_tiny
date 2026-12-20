import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  ScrollView,
  StatusBar,
  Modal,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  KeyboardAvoidingView,
  AccessibilityInfo,
  Platform,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import * as SecureStore from 'expo-secure-store'
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  Package,
  Users,
  Landmark,
  BookOpen,
  ReceiptText,
  ChartColumn,
  Truck,
  PackageCheck,
  Settings,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Store,
  Search,
  Globe2,
  Plus,
  Menu,
  Command,
} from 'lucide-react-native'
import {
  ctx,
  useApp,
  web,
  T,
  Tap,
  Row,
  Btn,
  Logo,
  IconBtn,
  Photo,
  Field,
  orange,
  edge,
  dim,
  bg,
  card,
  Intro,
  red,
} from './ui'
import { enabled, permitted, today } from './books.mjs'
import { cached, remember, forget, uuid, enqueue, replay, localApi } from './offline'
import Island from './Island'
import { Warehouse, ScanBarcode, Scale, MonitorSmartphone } from 'lucide-react-native'
import Dashboard from './Dashboard'
import { Screen } from './Tables'
import Sheets from './Sheets'
import { dict } from './urdu'

const navigation = [
  [
    'Overview',
    [
      ['Dashboard', LayoutDashboard],
      ['Point of sale', ScanBarcode],
      ['Sales', ShoppingBag, ['Sales', 'Sales returns']],
      ['Purchases', ShoppingCart, ['Purchases', 'Purchase returns']],
      ['Inventory', Package, ['Inventory', 'Chart of items', 'Stock alerts']],
      ['Contacts', Users, ['Customers', 'Suppliers']],
    ],
  ],
  [
    'Finance',
    [
      ['Vouchers', ReceiptText],
      ['Banking', Landmark],
      ['Reconciliation', Scale],
      ['Chart of accounts', BookOpen],
      ['Reports', ChartColumn],
    ],
  ],
  [
    'Operations',
    [
      ['Warehouses', Warehouse],
      ['Gate passes', Truck],
      ['Goods received', PackageCheck],
    ],
  ],
]
const reports = [
  'Profit & loss',
  'Balance sheet',
  'Trial balance',
  'Customer ledger',
  'Supplier ledger',
  'Stock valuation',
  'Cash flow',
  'Top items',
  'Account ledger',
  'Day book',
]
function Sidebar({ mini = false }) {
  const { go, b, page, open, ur, small, low, allowed } = useApp()
  const drawerMode = useWindowDimensions().width < 980
  const [expanded, expand] = useState('')
  const activeName = reports.includes(page) ? 'Reports' : page
  const link = (title, Icon, sub) => {
    if (!allowed(title)) return null
    if (sub) sub = sub.filter(allowed)
    const active = activeName === title || sub?.includes(activeName),
      opened = expanded === title
    const color = active ? orange : '#555c69'
    return (
      <View key={title}>
        <Tap
          label={title}
          onPress={() => {
            if (sub && !mini) {
              expand(opened ? '' : title)
              if (!opened && !small && !drawerMode) go(sub[0])
            } else go(sub?.[0] || title)
          }}
          style={{
            minHeight: 39,
            justifyContent: 'center',
            paddingHorizontal: 12,
            borderRadius: 10,
            backgroundColor: active ? '#FFF0E9' : undefined,
          }}
          hover={active ? '#ffebe0' : '#f6f7f9'}
        >
          <Row g={12}>
            <Icon size={19} strokeWidth={active ? 2.15 : 1.85} color={color} />
            {!mini && (
              <>
                <T c={color} s={13.6} w={active ? 2 : 1} style={{ flex: 1 }}>
                  {title}
                </T>
                {sub &&
                  (opened ? (
                    <ChevronDown size={15} color={dim} />
                  ) : (
                    <ChevronRight size={15} color="#9298a5" />
                  ))}
              </>
            )}
          </Row>
        </Tap>
        {!mini &&
          opened &&
          sub?.map((name) => (
            <Tap key={name} onPress={() => go(name)} style={{ paddingVertical: 9, paddingStart: 43 }}>
              <T s={13} c={name === page ? orange : dim}>
                {name}
              </T>
            </Tap>
          ))}
      </View>
    )
  }
  return (
    <View
      style={{
        backgroundColor: 'white',
        width: mini ? 74 : small ? 265 : 228,
        height: '100%',
        borderEndWidth: 1,
        borderColor: edge,
      }}
    >
      <Tap
        onPress={() => go('Dashboard')}
        hover={false}
        style={{ height: 76, paddingStart: mini ? 19 : 26, justifyContent: 'center' }}
      >
        <Row g={10}>
          <Logo size={32} />
          {!mini && (
            <T s={24} w={4} style={{ letterSpacing: -1.1 }}>
              Ledgerly
            </T>
          )}
        </Row>
      </Tap>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: mini ? 14 : 15, paddingBottom: 16 }}
      >
        {!mini && (
          <Tap
            onPress={() => open('company')}
            style={{
              borderWidth: 1,
              borderColor: edge,
              padding: 10,
              borderRadius: 12,
              marginTop: 8,
              marginBottom: 5,
            }}
          >
            <Row g={10}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  backgroundColor: '#f1f3f7',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Store size={18} color="#515767" />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <T n={1} s={13} w={3}>
                  {b.company}
                </T>
                <T s={11} c={dim}>
                  Business account
                </T>
              </View>
              <ChevronsUpDown size={15} color={dim} />
            </Row>
          </Tap>
        )}
        {navigation.map(([name, items]) => (
          <View key={name} style={{ gap: 3, marginTop: mini ? 14 : 17 }}>
            {!mini && (
              <T
                s={10.5}
                c="#959ca9"
                w={2}
                style={{ letterSpacing: 1.05, paddingStart: 12, marginBottom: 6 }}
              >
                {name.toUpperCase()}
              </T>
            )}
            {items.map((a) => link(...a))}
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderColor: edge, padding: 14 }}>
        {link('Settings', Settings)}
      </View>
    </View>
  )
}
function Header({ toggle, toast }) {
  const narrow = useWindowDimensions().width < 375
  const { b, page, small, open, ur, low, mid } = useApp()
  return (
    <Row
      between
      style={{
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderColor: edge,
        paddingHorizontal: small ? 12 : 26,
        height: small ? 61 : 69,
      }}
    >
      <Row g={small ? 8 : 15} style={{ flex: 1 }}>
        <IconBtn label="Menu" Icon={small ? Menu : PanelLeft} color="#525966" onPress={toggle} />
        {small ? (
          <Row>
            <Logo size={25} />
          </Row>
        ) : (
          <>
            <View style={{ height: 21, width: 1, backgroundColor: edge, marginEnd: 3 }} />
            {!mid && (
              <>
                <T c={dim} s={13}>
                  Workspace
                </T>
                <ChevronRight size={14} color="#a4a9b3" />
              </>
            )}
            <T s={13} w={2} n={1} style={{ flexShrink: 1 }}>
              {page}
            </T>
          </>
        )}
      </Row>
      <View
        style={{
          position: 'absolute',
          left: '50%',
          transform: [{ translateX: small ? -62 : -72 }],
          width: small ? 124 : 144,
        }}
      >
        {!toast && <Island />}
      </View>
      <Row g={small ? 3 : 16}>
        {small || mid ? (
          <IconBtn label="Search" Icon={Search} onPress={() => open('search')} />
        ) : (
          <Tap
            onPress={() => open('search')}
            style={{
              borderWidth: 1,
              borderColor: '#e9ebef',
              borderRadius: 10,
              backgroundColor: bg,
              paddingHorizontal: 11,
              minWidth: 212,
              height: 37,
              justifyContent: 'center',
            }}
          >
            <Row>
              <Search size={16} color="#8a919e" />
              <T s={12.5} c="#878e9b" style={{ flex: 1 }}>
                Search...
              </T>
              <Row
                g={2}
                style={{
                  backgroundColor: 'white',
                  paddingVertical: 2,
                  paddingHorizontal: 5,
                  borderRadius: 5,
                  borderWidth: 1,
                  borderColor: edge,
                }}
              >
                <Command size={11} color={dim} />
                <T s={10.5} c={dim}>
                  K
                </T>
              </Row>
            </Row>
          </Tap>
        )}
        {!narrow && (
          <Tap
            label="Language"
            onPress={() => open('language')}
            style={{ paddingVertical: 9, paddingHorizontal: 4 }}
          >
            <Row g={6}>
              <Globe2 color="#535967" size={17} />
              {!small && (
                <>
                  <T s={13} w={2}>
                    {ur ? 'اردو' : 'EN'}
                  </T>
                  <ChevronDown color={dim} size={13} />
                </>
              )}
            </Row>
          </Tap>
        )}
        {!small && <View style={{ height: 25, width: 1, backgroundColor: edge }} />}
        <Tap label="Profile" onPress={() => open('profile')}>
          <Row>
            <Photo item={{ photo: b.demo ? 'avatar' : '' }} round size={small ? 31 : 35} />
            {!small && <ChevronDown size={14} color={dim} />}
          </Row>
        </Tap>
      </Row>
    </Row>
  )
}
function Dock({ toggle }) {
  const { go, page, open, can, allowed } = useApp()
  return (
    <Row style={{ height: 67, backgroundColor: 'white', borderTopWidth: 1, borderColor: edge }}>
      {[
        [LayoutDashboard, 'Home', 'Dashboard'],
        allowed('Point of sale') ? [ScanBarcode, 'POS', 'Point of sale'] : [ShoppingBag, 'Sales'],
        [Plus, 'New'],
        [Package, 'Inventory'],
        [Menu, 'More'],
      ]
        .filter(([_, name]) => allowed(name))
        .map(([Icon, label, target]) => {
          const c = (target || label) === page ? orange : dim
          return (
            <Tap
              key={label}
              label={label}
              style={{ flex: 1, alignItems: 'center', gap: 4 }}
              onPress={() =>
                label === 'More'
                  ? toggle()
                  : label === 'New'
                    ? open(
                        [
                          'Sale',
                          'Purchase',
                          'Sales return',
                          'Purchase return',
                          'Vouchers',
                          'Gate pass',
                          'GRN',
                        ].some(can)
                          ? 'new'
                          : 'search',
                      )
                    : go(target || label)
              }
            >
              {label === 'New' ? (
                <View
                  style={{
                    marginTop: -28,
                    width: 60,
                    height: 60,
                    borderRadius: 40,
                    borderWidth: 5,
                    borderColor: bg,
                    backgroundColor: orange,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Plus color="white" size={26} />
                </View>
              ) : (
                <>
                  <Icon size={21} color={c} />
                  <T s={10.5} c={c}>
                    {label}
                  </T>
                </>
              )}
            </Tap>
          )
        })}
    </Row>
  )
}
let session = '',
  base = web ? '' : process.env.EXPO_PUBLIC_API_URL || ''
async function api(path, body) {
  if (session === 'on-device' && path !== 'login') return localApi(path, body)
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 12000)
  const response = await fetch(base + '/api/' + path, {
    signal: ctrl.signal,
    headers: { 'Content-Type': 'application/json', Authorization: session },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
  })
    .catch((e) => {
      throw Object.assign(new Error('Connection unavailable'), { network: true })
    })
    .finally(() => clearTimeout(timer))
  const data = await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status })
  return data
}
const storage = {
  load: (key) => (web ? localStorage.getItem(key) : SecureStore.getItemAsync(key)),
  save: (key, val) => (web ? localStorage.setItem(key, val) : SecureStore.setItemAsync(key, val)),
}
function Main() {
  const { width, height } = useWindowDimensions(),
    insets = useSafeAreaInsets()
  const [page, setPage] = useState('Dashboard'),
    [b, set] = useState(),
    [stack, push] = useState([]),
    [toast, notify] = useState(''),
    [mini, collapse] = useState(false),
    [drawer, display] = useState(false),
    [ur, lang] = useState(false),
    [days, setDays] = useState(30),
    [reduce, motion] = useState(false)
  const [error, err] = useState(''),
    [busy, wait] = useState(false),
    [ready, readySet] = useState(false),
    [login, user] = useState(''),
    [password, pw] = useState(''),
    [url, urlSet] = useState(base),
    [demo, demoSet] = useState(false),
    [target, focus] = useState(null)
  useEffect(() => {
    if (web && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('/offline-worker.js').catch(() => {})
  }, [])
  const timer = useRef(),
    lock = useRef(false),
    scroll = useRef()
  const mobile = width < 980,
    small = width < 760,
    available = width - (mobile ? 0 : mini ? 74 : 228),
    compact = available < 847,
    mid = available < 1080
  const open = (name, args = {}) => {
    err('')
    display(false)
    push((old) => [...old, { name, ...args }])
  }
  const back = () => {
    err('')
    push((old) => old.slice(0, -1))
  }
  const close = () => {
    err('')
    push([])
  }
  const allowed = (name) =>
    (!(name === 'Users' || name === 'Audit log') || b?.me.role === 'Developer') &&
    enabled(b, reports.includes(name) ? 'Reports' : name === 'Point of sale' ? 'POS' : name) &&
    (!(name === 'Point of sale' || name === 'POS') || permitted(b.me, 'Sale'))
  const go = (name, params = null) => {
    if (!allowed(name)) {
      flash('Module unavailable')
      return
    }
    display(false)
    close()
    focus(params)
    setPage(name)
    scroll.current?.scrollTo({ y: 0, animated: false })
  }
  const flash = (t) => {
    notify(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => notify(''), 3000)
  }
  async function refresh() {
    const current = session
    try {
      if (current !== 'on-device') await replay(api, base)
      const result = await api('state')
      if (session === current) {
        set(result)
        if (!result.local) await remember(result, base)
      }
      return result
    } catch (e) {
      const local = await cached()
      if (
        current !== 'on-device' &&
        current &&
        local &&
        local.base === base &&
        (e.network || local.queue.length) &&
        e.status !== 401 &&
        e.status !== 403 &&
        e.message !== 'Sign in as the original user to sync'
      ) {
        const state = {
          ...local.state,
          today: today(),
          offline: true,
          pending: local.queue.length,
          conflict: e.network ? '' : e.message,
        }
        if (session === current) set(state)
        return state
      }
      throw e
    }
  }
  async function demoLocal() {
    try {
      session = 'on-device'
      await storage.save('session', session)
      await refresh()
    } catch (e) {
      err(e.message)
    }
  }
  async function signIn(useDemo = false) {
    wait(true)
    err('')
    try {
      if (!web) {
        base = url.trim().replace(/\/+$/, '')
        if (!/^https:\/\/[^/?#]+$/.test(base)) throw Error('Enter the HTTPS address of your server')
      }
      session = ''
      await storage.save('session', '')
      const old = await cached()
      if (old?.queue.length) {
        if (old.base !== base || old.state.me.login !== (useDemo ? 'developer' : login))
          throw Error('Sign in with the original account to sync pending transactions.')
      } else if (old) await forget()
      const res = await api('login', useDemo ? { demo: true } : { login, password })
      session = res.session
      if (!web) await storage.save('server', base)
      await storage.save('session', session)
      pw('')
      await refresh()
    } catch (e) {
      err(e.message)
    } finally {
      wait(false)
    }
  }
  async function logout() {
    if (b.pending) {
      flash('Sync pending records before signing out')
      close()
      return
    }
    if (!b.local) await forget()
    try {
      await api('logout', {})
    } catch {}
    session = ''
    await storage.save('session', '')
    go('Dashboard')
    set(null)
    user('')
  }
  useEffect(() => {
    ;(async () => {
      try {
        motion(await AccessibilityInfo.isReduceMotionEnabled())
        lang((await storage.load('lang')) === 'ur')
        session = (await storage.load('session')) || ''
        if (session === 'on-device') {
          await refresh()
          return
        }
        if (!web) {
          base = (await storage.load('server')) || base
          urlSet(base)
          if (!base) return
        }
        if (web && session)
          api('config')
            .then((c) => demoSet(c.demo))
            .catch(() => {})
        if (session) {
          try {
            await refresh()
            return
          } catch (e) {
            if (e.status !== 401) throw e
          }
        }
        if (web) {
          const config = await api('config')
          demoSet(config.demo)
          if (config.demo) await signIn(true)
        }
      } catch (e) {
        err(e.message)
      } finally {
        readySet(true)
      }
    })()
  }, [])
  useEffect(() => {
    if (!b || b.local) return
    const interval = setInterval(
      () =>
        !lock.current &&
        refresh().catch((e) => {
          if (e.status === 401) {
            set(null)
            close()
            err(e.message)
          }
        }),
      b.offline ? 12000 : 60000,
    )
    return () => clearInterval(interval)
  }, [!!b, b?.offline, b?.local])
  useEffect(() => {
    if (!web || !b) return
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [!!b, b?.offline, b?.local])
  const save = async (scope, data, message = 'Saved successfully', after) => {
    if (lock.current) return
    lock.current = true
    wait(true)
    err('')
    try {
      const request = { scope, data, requestId: uuid() }
      let result
      try {
        if (b.pending) throw Object.assign(Error('Offline'), { network: true })
        result = await api('save', request)
      } catch (e) {
        if (!e.network || b.local) throw e
        result = await enqueue(request, base)
      }
      if (result.queued) {
        const local = await cached()
        set({ ...local.state, offline: true, pending: local.queue.length })
        close()
        flash('Saved offline · Sync pending')
        return
      }
      let state
      try {
        state = await refresh()
      } catch {
        close()
        flash('Saved. Reload to refresh.')
        return
      }
      if (after) after(result)
      else close()
      const warning =
        data.type === 'Sale' &&
        data.lines.find((line) => {
          const item = state.item.find((i) => i.id === line.item)
          return item && item.stock <= item.threshold
        })
      flash(
        ((ur ? dict[message] : null) || message) +
          (warning ? ' · ' + (ur ? dict['Low stock'] : 'Low stock') : ''),
      )
    } catch (e) {
      err(e.message)
    } finally {
      lock.current = false
      wait(false)
    }
  }
  const can = (type) => b && enabled(b, type) && permitted(b.me, type)
  const sync = async (discard = false) => {
    if (lock.current) return
    lock.current = true
    try {
      if (discard) {
        const clean = await api('state')
        await forget()
        await remember(clean, base)
        set(clean)
      } else await refresh()
      close()
    } catch (e) {
      err(e.message)
    } finally {
      lock.current = false
    }
  }
  const low = !enabled(b, 'Stock alerts')
    ? []
    : b?.item.filter((i) => i.stock <= i.threshold).sort((a, c) => a.stock - c.stock) || []
  const value = {
    page,
    allowed,
    sync,
    b,
    target,
    can,
    days,
    setDays,
    open,
    go,
    back,
    close,
    small,
    compact,
    mid,
    ur,
    language: (v) => {
      lang(v)
      storage.save('lang', v ? 'ur' : 'en')
      close()
    },
    save,
    busy,
    error,
    err,
    flash,
    logout,
    low,
    reduce: reduce || !enabled(b, 'Animations'),
    refresh,
  }
  const toggle = () => (mobile ? display(!drawer) : collapse(!mini))
  return (
    <ctx.Provider value={value}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'white', direction: ur ? 'rtl' : 'ltr' }}>
        <StatusBar barStyle="dark-content" />
        {!b ? (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: bg,
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
              }}
            >
              {!ready ? (
                <ActivityIndicator color={orange} />
              ) : (
                <View style={[card, { padding: 25, width: '100%', maxWidth: 400, gap: 16 }]}>
                  <Row>
                    <Logo />
                    <T w={4} s={24}>
                      Ledgerly
                    </T>
                  </Row>
                  {!web && (
                    <>
                      <T c={dim}>
                        Test the app with sample data on this phone, or connect to your business server.
                      </T>
                      <Btn
                        primary
                        title="Try on this phone"
                        Icon={MonitorSmartphone}
                        onPress={demoLocal}
                      />
                    </>
                  )}
                  {!web && (
                    <Field
                      label="Server URL"
                      value={url}
                      set={urlSet}
                      placeholder="https://..."
                      autoCapitalize="none"
                    />
                  )}
                  <Field label="Username" value={login} set={user} autoCapitalize="none" />
                  <Field label="Password" value={password} set={pw} secureTextEntry />
                  {!!error && <T c={red}>{error}</T>}
                  <Btn primary={web} title="Sign in" disabled={busy} onPress={() => signIn()} />
                  {demo && web && <Btn title="Explore demo" onPress={() => signIn(true)} />}
                </View>
              )}
            </View>
          </ScrollView>
        ) : (
          <Row g={0} style={{ flex: 1 }}>
            {!mobile && <Sidebar mini={mini} />}
            <View style={{ flex: 1, height: '100%', backgroundColor: bg }}>
              <Header toggle={toggle} toast={toast} />
              <ScrollView
                ref={scroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  padding: small ? 14 : mid ? 22 : 30,
                  paddingBottom: 50,
                  maxWidth: 1660,
                  width: '100%',
                  alignSelf: 'center',
                }}
              >
                <Intro key={page + (target?.id || '')}>
                  {page === 'Dashboard' || !allowed(page) ? <Dashboard /> : <Screen />}
                </Intro>
              </ScrollView>
              {mobile && <Dock toggle={toggle} />}
            </View>
            {drawer && (
              <Modal transparent animationType="fade" onRequestClose={() => display(false)}>
                <Row
                  g={0}
                  style={{
                    flex: 1,
                    backgroundColor: '#11182755',
                    paddingTop: insets.top,
                    direction: ur ? 'rtl' : 'ltr',
                  }}
                >
                  <Sidebar />
                  <Pressable style={{ flex: 1, height: '100%' }} onPress={() => display(false)} />
                </Row>
              </Modal>
            )}
            {stack.length > 0 && (
              <Modal transparent animationType="fade" onRequestClose={back}>
                <KeyboardAvoidingView
                  behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                  style={{
                    flex: 1,
                    backgroundColor: '#11182760',
                    justifyContent:
                      stack[stack.length - 1]?.name === 'alerts'
                        ? 'flex-start'
                        : small
                          ? 'flex-end'
                          : 'center',
                    paddingTop: stack[stack.length - 1]?.name === 'alerts' ? insets.top + 12 : 0,
                    alignItems: 'center',
                    direction: ur ? 'rtl' : 'ltr',
                  }}
                >
                  <Pressable
                    style={{ position: 'absolute', width: '100%', height: '100%' }}
                    onPress={back}
                  />
                  {stack.map((sheet, i) => (
                    <Intro
                      key={i + sheet.name}
                      up={sheet.name === 'alerts' ? -28 : 25}
                      duration={230}
                      style={{
                        display: i === stack.length - 1 ? 'flex' : 'none',
                        width:
                          sheet.name === 'alerts'
                            ? Math.min(width - 26, 410)
                            : small
                              ? '100%'
                              : sheet.name === 'form'
                                ? 580
                                : 490,
                        maxHeight: height - insets.top - 38,
                        backgroundColor: 'white',
                        borderRadius: 21,
                        paddingBottom: insets.bottom,
                        overflow: 'hidden',
                      }}
                    >
                      <Sheets sheet={sheet} active={i === stack.length - 1} />
                    </Intro>
                  ))}
                </KeyboardAvoidingView>
              </Modal>
            )}
            {!!toast && (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: small ? 12 : 15,
                  alignItems: 'center',
                }}
                pointerEvents="box-none"
              >
                <Island toast={toast} />
              </View>
            )}
          </Row>
        )}
      </SafeAreaView>
    </ctx.Provider>
  )
}
export default function App() {
  const [ready] = useFonts({
    Urdu: require('@expo-google-fonts/noto-naskh-arabic/500Medium/NotoNaskhArabic_500Medium.ttf'),
    Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
    Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
    ExtraBold: require('@expo-google-fonts/inter/800ExtraBold/Inter_800ExtraBold.ttf'),
  })
  return ready ? (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  ) : null
}
