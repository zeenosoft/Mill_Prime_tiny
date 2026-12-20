import React, { useMemo, useState, useEffect, useRef } from 'react'
import { View, Animated, Easing } from 'react-native'
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle } from 'react-native-svg'
import {
  ScanBarcode,
  ArrowUpRight,
  ArrowDownRight,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  ChartNoAxesCombined,
  ChevronDown,
  ArrowRight,
  PackageCheck,
  CalendarDays,
  Plus,
} from 'lucide-react-native'
import {
  web,
  useApp,
  T,
  Btn,
  Tap,
  Row,
  Badge,
  Intro,
  Photo,
  dim,
  ink,
  orange,
  green,
  purple,
  red,
  blue,
  card,
  rs,
  day,
  pretty,
  total,
} from './ui'
import { Transactions } from './Tables'

function metrics(b, list) {
  const pnl = b.account.filter((a) => ['Expense', 'Income'].includes(a.kind)).map((a) => a.id)
  return [
    total(list, (d) =>
      d.type === 'Sale'
        ? d.total - (d.taxAmount || 0)
        : d.type === 'Sales return'
          ? -d.total + (d.taxAmount || 0)
          : 0,
    ),
    total(list, (d) =>
      d.type === 'Purchase'
        ? d.total - (d.taxAmount || 0)
        : d.type === 'Purchase return'
          ? -d.total + (d.taxAmount || 0)
          : 0,
    ),
    -total(list, (d) =>
      d.type === 'Closing' ? 0 : total(d.journal, (l) => (pnl.includes(l.id) ? l.n : 0)),
    ),
    total(list, (d) => total(d.journal, (l) => (l.id === '1100' ? l.n : 0))),
  ]
}
function curve(points) {
  if (!points.length) return ''
  let path = 'M' + points[0]
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1],
      [x, y] = points[i],
      h = (x - x0) / 3
    const slope = (j) => {
      const a = points[j - 1],
        b = points[j],
        c = points[j + 1]
      if (!a) return (c[1] - b[1]) / 3
      if (!c) return (b[1] - a[1]) / 3
      const m = b[1] - a[1],
        n = c[1] - b[1]
      return m * n <= 0 ? 0 : (2 * m * n) / (m + n) / 3
    }
    path += ' C' + [x0 + h, y0 + slope(i - 1), x - h, y - slope(i), x, y].join(' ')
  }
  return path
}
function Spark({ data, color, id }) {
  const lo = Math.min(...data),
    hi = Math.max(...data)
  const points = data.map((v, i) => [
    (i * 92) / (data.length - 1),
    34 - ((v - lo) / (hi - lo || 1)) * 29,
  ])
  const line = curve(points)
  return (
    <Svg width="100%" height="100%" viewBox="0 0 92 42" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={'area' + id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity=".28" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={line + ' L92,42 L0,42Z'} fill={'url(#area' + id + ')'} />
      <Path d={line} stroke={color} fill="none" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  )
}
const kpis = [
  ['Total sales', ShoppingBag, orange, 'Sales'],
  ['Purchases', ShoppingCart, purple, 'Purchases'],
  ['Net profit', ChartNoAxesCombined, green, 'Profit & loss'],
  ['Receivables', Wallet, blue, 'Customer ledger'],
]
function Stats({ b, start, days, daily }) {
  const { go, small, mid, compact, ur } = useApp()
  const previous = day(start, -days)
  const current = metrics(
      b,
      b.docs.filter((d) => d.date >= start),
    ),
    past = metrics(
      b,
      b.docs.filter((d) => d.date >= previous && d.date < start),
    )
  current[3] = metrics(b, b.docs)[3]
  past[3] = metrics(
    b,
    b.docs.filter((d) => d.date < start),
  )[3]
  const gap = small ? 10 : 16
  return (
    <Row g={gap} style={{ flexWrap: 'wrap' }}>
      {kpis.map(([name, Icon, color, target], i) => {
        const pct = past[i] ? Math.round(((current[i] - past[i]) * 1000) / Math.abs(past[i])) / 10 : 0
        const good = i === 1 || i === 3 ? pct <= 0 : pct >= 0,
          Trend = pct < 0 ? ArrowDownRight : ArrowUpRight
        const trend = good ? green : red
        const values = daily.slice(-14).map((x) => x.values[i])
        if (i === 3) for (let j = 1; j < values.length; j++) values[j] += values[j - 1]
        return (
          <Intro key={name} delay={i * 55} style={compact ? { width: '48%', flexGrow: 1 } : { flex: 1 }}>
            <Tap
              onPress={() => go(target)}
              hover="#fffdfb"
              style={[
                card,
                { padding: small ? 13 : mid ? 15 : 19, gap: small ? 11 : 14, overflow: 'hidden' },
              ]}
            >
              <Row g={small ? 7 : 10}>
                <View
                  style={{
                    width: small ? 28 : 34,
                    height: small ? 28 : 34,
                    borderRadius: 10,
                    backgroundColor: color + '17',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={small ? 16 : 19} color={color} strokeWidth={2} />
                </View>
                <T s={small ? 12 : 14} w={2} c="#505765">
                  {name}
                </T>
              </Row>
              <T
                s={
                  small
                    ? rs(current[i]).length > 12
                      ? 15
                      : 17
                    : mid
                      ? rs(current[i]).length > 13
                        ? 18
                        : 21
                      : rs(current[i]).length > 13
                        ? 23
                        : 26
                }
                w={3}
                n={1}
                adjustsFontSizeToFit
              >
                {rs(current[i])}
              </T>
              <Row
                g={3}
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: trend + '12',
                  borderRadius: 7,
                  paddingHorizontal: 6,
                  paddingVertical: 3,
                }}
              >
                <Trend size={14} strokeWidth={2.4} color={trend} />
                <T s={small ? 10.5 : 12} w={2} c={trend}>
                  {past[i] ? Math.abs(pct) + '%' : '—'}
                </T>
              </Row>
              <View
                style={{
                  position: 'absolute',
                  ...(ur ? { left: small ? 11 : 17 } : { right: small ? 11 : 17 }),
                  bottom: small ? 10 : 14,
                  width: small ? '36%' : '40%',
                  height: small ? 28 : 42,
                }}
              >
                <Spark data={values} id={i} color={color} />
              </View>
            </Tap>
          </Intro>
        )
      })}
    </Row>
  )
}
function Chart({ daily }) {
  const { small, open, reduce, ur } = useApp()
  const [width, resize] = useState(0),
    [hover, show] = useState(null),
    [mode, change] = useState('Daily'),
    [hidden, hide] = useState(-1)
  const interval = mode === 'Weekly' ? 7 : 1
  const groups = daily
    .filter((_, i) => i % interval === 0)
    .map((d, i) => ({
      date: d.date,
      values: [0, 1].map((j) =>
        total(daily.slice(i * interval, i * interval + interval), (v) => v.values[j]),
      ),
    }))
  const W = Math.max(1, width - 12),
    H = small ? 165 : 198
  const visible = groups.flatMap((x) => x.values.filter((_, i) => hidden !== i))
  const step = Math.max(1, 10 ** Math.floor(Math.log10(Math.max(1, ...visible.map(Math.abs)) / 4)))
  const tick = Math.ceil(Math.max(1, ...visible.map(Math.abs)) / 4 / step) * step
  const min = Math.floor(Math.min(0, ...visible) / tick) * tick,
    max = tick * 4
  const x = (i) => (groups.length === 1 ? W / 2 : (i * W) / (groups.length - 1))
  const y = (v) => H - ((v - min) * H) / (max - min)
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    show(null)
    progress.setValue(reduce ? 1 : 0)
    Animated.timing(progress, {
      toValue: 1,
      duration: reduce ? 0 : 780,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [daily.length, mode, reduce])
  const nearest = (pt) =>
    show(Math.min(groups.length - 1, Math.max(0, Math.round(((groups.length - 1) * pt) / W))))
  const idx = hover !== null && groups[hover] ? hover : null
  const events = web
    ? {
        onMouseMove: (e) => nearest(e.clientX - e.currentTarget.getBoundingClientRect().left),
        onMouseLeave: () => show(null),
      }
    : {
        onStartShouldSetResponder: () => true,
        onResponderGrant: (e) => nearest(e.nativeEvent.locationX),
        onResponderMove: (e) => nearest(e.nativeEvent.locationX),
        onResponderRelease: () => show(null),
      }
  const labels = small ? 4 : 7
  return (
    <View style={[card, { padding: small ? 16 : 21, flexGrow: 1 }]}>
      <Row between>
        <T s={small ? 16 : 18} w={3}>
          Sales overview
        </T>
        <Btn
          small
          title={mode}
          after={ChevronDown}
          onPress={() =>
            open('choose', {
              title: 'Group by',
              options: ['Daily', 'Weekly'].map((name) => ({ name, id: name })),
              value: mode,
              set: change,
            })
          }
        />
      </Row>
      <Row g={18} style={{ marginTop: 9, marginBottom: 25 }}>
        {['Sales', 'Purchases'].map((title, i) => (
          <Tap
            key={title}
            onPress={() => hide(hidden === i ? -1 : i)}
            style={{ opacity: hidden === i ? 0.4 : 1 }}
          >
            <Row g={7}>
              <View
                style={{ height: 9, width: 9, borderRadius: 8, backgroundColor: i ? purple : orange }}
              />
              <T s={12} c="#535966">
                {title}
              </T>
            </Row>
          </Tap>
        ))}
      </Row>
      <View
        style={{ height: H + 31, direction: 'ltr', marginLeft: small ? 38 : 49 }}
        onLayout={(e) => resize(e.nativeEvent.layout.width)}
      >
        {Array.from({ length: 5 - min / tick }, (_, i) => max - i * tick).map((v) => (
          <View key={v} style={{ position: 'absolute', top: y(v) - 8, left: small ? -38 : -49 }}>
            <T s={11.5} c={dim}>
              {Math.abs(v) >= 1e8 ? v / 1e8 + 'M' : Math.abs(v) >= 1e5 ? v / 1e5 + 'k' : String(v / 100)}
            </T>
          </View>
        ))}
        {width > 0 && (
          <>
            <Svg width={width} height={H + 2}>
              {Array.from({ length: 5 - min / tick }, (_, i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={W}
                  y1={y(max - i * tick)}
                  y2={y(max - i * tick)}
                  stroke="#e6e9ef"
                  strokeDasharray={i === 4 ? '' : '4 4'}
                />
              ))}
            </Svg>
            <Animated.View
              style={{
                position: 'absolute',
                top: -6,
                left: -3,
                width: progress.interpolate({ inputRange: [0, 1], outputRange: [0, width + 4] }),
                height: H + 13,
                overflow: 'hidden',
              }}
            >
              <Svg width={width + 4} height={H + 13}>
                {[1, 0]
                  .filter((i) => i !== hidden)
                  .map((i) => {
                    const color = i ? purple : orange,
                      points = groups.map((g, j) => [x(j) + 3, y(g.values[i]) + 6])
                    const line =
                        points.length === 1
                          ? 'M3,' + points[0][1] + ' L' + (W + 3) + ',' + points[0][1]
                          : curve(points),
                      j = idx ?? groups.length - 1
                    return (
                      <React.Fragment key={i}>
                        <Defs>
                          <LinearGradient id={'main' + i} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={color} stopOpacity={i ? 0.14 : 0.24} />
                            <Stop offset="1" stopColor={color} stopOpacity=".01" />
                          </LinearGradient>
                        </Defs>
                        <Path
                          d={line + ' L' + (W + 3) + ',' + (H + 6) + ' L3,' + (H + 6) + 'Z'}
                          fill={'url(#main' + i + ')'}
                        />
                        <Path
                          d={line}
                          stroke={color}
                          strokeWidth={2.8}
                          strokeLinecap="round"
                          fill="none"
                        />
                        {idx !== null && (
                          <Line
                            x1={x(idx) + 3}
                            x2={x(idx) + 3}
                            y1={6}
                            y2={H + 6}
                            stroke="#aab0ba"
                            strokeDasharray="4 4"
                          />
                        )}
                        <Circle
                          cx={points[j][0]}
                          cy={points[j][1]}
                          r={5}
                          stroke="white"
                          strokeWidth={2}
                          fill={color}
                        />
                      </React.Fragment>
                    )
                  })}
              </Svg>
            </Animated.View>
            {groups.map(
              (p, i) =>
                Array.from({ length: Math.min(labels, groups.length) }, (_, j) =>
                  Math.round(
                    ((groups.length - 1) * j) / Math.max(1, Math.min(labels, groups.length) - 1),
                  ),
                ).includes(i) && (
                  <View
                    key={i}
                    style={{
                      position: 'absolute',
                      top: H + 12,
                      left: x(i) - 26 - (i === groups.length - 1 ? 10 : 0),
                      width: 53,
                    }}
                  >
                    <T s={11.5} c={dim} n={1} style={{ textAlign: 'center' }}>
                      {pretty(p.date)}
                    </T>
                  </View>
                ),
            )}
            <View {...events} style={{ position: 'absolute', left: 0, top: 0, right: 0, height: H }} />
            {idx !== null && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 12,
                  left: Math.max(-16, Math.min(W - 138, x(idx) + (x(idx) > W / 2 ? -156 : 12))),
                  backgroundColor: ink,
                  borderRadius: 12,
                  padding: 12,
                  gap: 6,
                }}
              >
                <T c="white" w={2} s={12}>
                  {pretty(groups[idx].date, true)}
                </T>
                {groups[idx].values.map((v, i) => (
                  <Row key={i}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: i ? purple : orange,
                      }}
                    />
                    <T s={12} c="white">
                      {rs(v)}
                    </T>
                  </Row>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </View>
  )
}
function LowStock() {
  const { low, open, go, small, ur } = useApp()
  return (
    <View
      style={[
        card,
        { flexGrow: 1, paddingHorizontal: small ? 16 : 20, paddingTop: 20, paddingBottom: 10 },
      ]}
    >
      <Row between style={{ marginBottom: 10 }}>
        <Row>
          <T w={3} s={17}>
            Low stock
          </T>
          <View
            style={{
              borderRadius: 7,
              backgroundColor: '#fff0e8',
              paddingHorizontal: 7,
              paddingVertical: 2,
            }}
          >
            <T c={orange} s={12} w={3}>
              {low.length}
            </T>
          </View>
        </Row>
        <Tap onPress={() => go('Stock alerts')}>
          <Row g={4}>
            <T s={12.5} c={orange} w={2}>
              View all
            </T>
            <ArrowRight color={orange} size={15} />
          </Row>
        </Tap>
      </Row>
      {!low.length && (
        <Row style={{ flex: 1, justifyContent: 'center', paddingVertical: 25 }}>
          <PackageCheck color={green} />
          <T>Stock levels are healthy</T>
        </Row>
      )}
      {low.slice(0, 5).map((item, i) => (
        <Tap
          key={item.id}
          onPress={() => open('stock', { item })}
          style={{
            flex: 1,
            minHeight: 59,
            justifyContent: 'center',
            borderRadius: 0,
            borderTopWidth: i ? 1 : 0,
            borderColor: '#eff0f3',
          }}
        >
          <Row g={11}>
            <Photo item={item} size={40} />
            <View style={{ flex: 1, gap: 4 }}>
              <T s={13} w={2} n={1}>
                {item.name}
              </T>
              <T s={11.5} c={dim}>
                {item.sku}
              </T>
            </View>
            <View>
              <Badge color={item.stock < 4 ? red : '#d8860c'} dot={false}>
                {item.stock + ' ' + (ur ? 'باقی' : 'left')}
              </Badge>
            </View>
          </Row>
        </Tap>
      ))}
    </View>
  )
}
export default function Dashboard() {
  const { b, compact, small, open, days, setDays, go, can, allowed } = useApp()
  const start = day(b.today, 1 - days)
  const daily = useMemo(() => {
    const grouped = new Map()
    for (const d of b.docs) {
      if (!grouped.has(d.date)) grouped.set(d.date, [])
      grouped.get(d.date).push(d)
    }
    return Array.from({ length: days }, (_, i) => {
      const date = day(start, i)
      return {
        date,
        values: metrics(b, grouped.get(date) || []),
      }
    })
  }, [b, days, start])
  return (
    <View style={{ gap: small ? 14 : 20 }}>
      <Row between style={{ marginBottom: small ? 0 : 3 }}>
        <T w={3} s={small ? 23 : 29}>
          {small ? 'Overview' : 'Business overview'}
        </T>
        <Row g={11}>
          <Btn
            small={small}
            Icon={CalendarDays}
            title={'Last ' + days + ' days'}
            after={ChevronDown}
            onPress={() =>
              open('choose', {
                title: 'Date range',
                options: [7, 14, 30, 60, 90].map((id) => ({ id, name: 'Last ' + id + ' days' })),
                set: setDays,
                value: days,
              })
            }
          />
          {!small && allowed('Point of sale') && (
            <Btn Icon={ScanBarcode} title="POS" onPress={() => go('Point of sale')} />
          )}
          {!small &&
            ['Sale', 'Purchase', 'Sales return', 'Purchase return', 'Vouchers', 'Gate pass', 'GRN'].some(
              can,
            ) && (
              <Btn
                primary
                title="New transaction"
                Icon={Plus}
                after={ChevronDown}
                onPress={() => open('new')}
              />
            )}
        </Row>
      </Row>
      <Stats {...{ b, start, days, daily }} />
      <View style={{ flexDirection: compact ? 'column' : 'row', gap: small ? 14 : 20 }}>
        <Intro delay={120} style={compact ? null : { flex: 1.95 }}>
          <Chart daily={daily} />
        </Intro>
        {allowed('Stock alerts') && (
          <Intro delay={170} style={compact ? null : { flex: 1, minWidth: 310 }}>
            <LowStock />
          </Intro>
        )}
      </View>
      <Intro delay={210}>
        <Transactions recent list={b.docs.slice(-6).reverse()} />
      </Intro>
    </View>
  )
}
