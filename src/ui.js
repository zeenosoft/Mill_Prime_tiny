import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { View, Text, Pressable, TextInput, Image, Platform, Animated, Easing } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Box, ChevronDown, CalendarDays } from 'lucide-react-native'
import { dict } from './urdu'
export const web = Platform.OS === 'web'
export const orange = '#F35D24',
  ink = '#191c24',
  dim = '#717784',
  edge = '#E6E8ED',
  bg = '#F8F9FB',
  green = '#10996b',
  red = '#e34d48',
  blue = '#4778ed',
  purple = '#8754E9'
export const ctx = createContext({}),
  useApp = () => useContext(ctx)
export const fonts = ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold']
export const card = {
  backgroundColor: 'white',
  borderRadius: 17,
  borderWidth: 1,
  borderColor: edge,
  ...(web ? { boxShadow: '0px 2px 4px rgba(23,32,52,0.025)' } : { elevation: 1 }),
}
export const row = { flexDirection: 'row', alignItems: 'center' }
export const photos = {
  sony: require('../assets/sony.jpg'),
  watch: require('../assets/watch.jpg'),
  mouse: require('../assets/mouse.jpg'),
  speaker: require('../assets/speaker.jpg'),
  keyboard: require('../assets/keyboard.jpg'),
  headphones: require('../assets/headphones.jpg'),
  buds: require('../assets/buds.jpg'),
  camera: require('../assets/camera.jpg'),
  laptop: require('../assets/laptop.jpg'),
  pad: require('../assets/pad.jpg'),
  avatar: require('../assets/avatar.jpg'),
}
export function Photo({ item, size = 42, round = false }) {
  const uri = item?.photo || '',
    source = photos[uri] || (uri.startsWith('data:') ? { uri } : null)
  const st = { width: size, height: size, borderRadius: round ? size : 10, backgroundColor: '#f2f4f7' }
  return source ? (
    <Image source={source} style={st} />
  ) : (
    <View style={[st, { alignItems: 'center', justifyContent: 'center' }]}>
      <Box size={19} color={dim} />
    </View>
  )
}
export function Logo({ size = 34 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Path
        d="M2 9Q0 7.5 3 6L16 0.7Q18 -0.1 20 0.7L33 6Q36 7.5 34 9L20 15.4Q18 16.3 16 15.4Z"
        fill={orange}
      />
      <Path
        d="M1.5 14L16 20.4Q18 21.3 20 20.4L34.5 14V20L20 26.4Q18 27.3 16 26.4L1.5 20Z"
        fill={orange}
      />
      <Path d="M1.5 24L16 30.4Q18 31.3 20 30.4L34.5 24V30L20 36Q18 36.7 16 36L1.5 30Z" fill={orange} />
    </Svg>
  )
}
export const money = (n) =>
  (Math.abs(n) < 0.5 ? '' : n < 0 ? '-' : '') +
  Math.abs(n / 100).toLocaleString('en-US', {
    maximumFractionDigits: 2,
    minimumFractionDigits: n % 100 ? 2 : 0,
  })
export const rs = (n) => 'Rs ' + money(n)
export const day = (s, n) => new Date(Date.parse(s) + 864e5 * n).toISOString().slice(0, 10)
export const pretty = (s, year = false) =>
  new Date(s + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year ? { year: 'numeric' } : {}),
  })
export const find = (list, id) => list?.find((a) => a.id === id)
export const total = (list, fn) => list.reduce((s, x) => s + fn(x), 0)
export function T({ children, s = 14, w = 1, c = ink, style, n, ...props }) {
  const { ur } = useApp(),
    label = ur && typeof children === 'string' ? dict[children] || children : children
  const arabic = typeof label === 'string' && /[\u0600-\u06FF]/.test(label)
  return (
    <Text
      numberOfLines={n}
      style={[
        {
          fontFamily: arabic ? 'Urdu' : fonts[w],
          fontSize: arabic ? s * 1.14 : s,
          color: c,
          letterSpacing: s >= 23 ? -0.85 : s >= 16 ? -0.45 : -0.13,
          ...(ur ? { textAlign: 'right' } : {}),
          ...(arabic ? { lineHeight: Math.ceil(s * 1.65), letterSpacing: 0 } : {}),
        },
        style,
      ]}
      {...props}
    >
      {label}
    </Text>
  )
}
export function Row({ style, g = 8, between, children, ...props }) {
  return (
    <View
      style={[row, { gap: g, justifyContent: between ? 'space-between' : 'flex-start' }, style]}
      {...props}
    >
      {children}
    </View>
  )
}
export function Tap({ onPress, children, style, hover = '#F6F7F9', label, disabled, ...props }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ hovered, pressed }) => [
        { borderRadius: 9 },
        style,
        hovered && hover && { backgroundColor: hover },
        pressed && { opacity: 0.76, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.5 },
        web && { transition: 'background-color .16s, transform .15s, opacity .15s' },
      ]}
      {...props}
    >
      {children}
    </Pressable>
  )
}
export function Btn({ title, Icon, after: After, primary, plain, small, danger, style, ...props }) {
  const color = primary ? 'white' : danger ? red : plain ? orange : '#343944'
  return (
    <Tap
      label={title}
      hover={primary ? '#e94f14' : plain ? '#fff3eb' : '#f5f6fa'}
      style={[
        row,
        {
          justifyContent: 'center',
          gap: 7,
          height: small ? 34 : 41,
          paddingHorizontal: small ? 10 : 14,
          borderRadius: 10,
          backgroundColor: primary ? orange : plain ? 'transparent' : 'white',
          borderWidth: plain ? 0 : 1,
          borderColor: primary ? orange : edge,
        },
        web && !plain ? { boxShadow: primary ? '0 2px 4px #eb581724' : '0 1px 2px #14213a06' } : {},
        style,
      ]}
      {...props}
    >
      {Icon && <Icon size={small ? 15 : 17} strokeWidth={2} color={color} />}
      {!!title && (
        <T n={1} style={{ flexShrink: 1 }} w={2} s={small ? 12 : 13} c={color}>
          {title}
        </T>
      )}
      {After && <After size={16} color={color} />}
    </Tap>
  )
}
export function IconBtn({ Icon, color = '#565d6a', size = 19, style, ...props }) {
  return (
    <Tap
      style={[{ width: 35, height: 35, alignItems: 'center', justifyContent: 'center' }, style]}
      {...props}
    >
      <Icon color={color} size={size} strokeWidth={1.85} />
    </Tap>
  )
}
export function Field({ label, value, set, style, placeholder, numeric, ...props }) {
  const [focused, focus] = useState(false),
    { ur } = useApp()
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && (
        <T s={13} w={2}>
          {label}
        </T>
      )}
      <TextInput
        value={String(value ?? '')}
        onChangeText={set}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        placeholder={(ur && dict[placeholder]) || placeholder}
        placeholderTextColor="#9198a4"
        style={{
          height: 44,
          color: ink,
          backgroundColor: 'white',
          paddingHorizontal: 12,
          fontSize: 14,
          fontFamily: 'Medium',
          borderWidth: 1,
          borderRadius: 10,
          borderColor: focused ? orange : '#dce0e6',
          textAlign: ur ? 'right' : 'left',
          ...(web ? { outlineStyle: 'none' } : {}),
        }}
        {...props}
      />
    </View>
  )
}
export function DateField({ label, value, set, style }) {
  const { open } = useApp()
  return (
    <View style={[style, { gap: 6 }]}>
      <T s={13} w={2}>
        {label}
      </T>
      <Btn
        title={value || 'All dates'}
        after={CalendarDays}
        style={{ height: 44, justifyContent: 'space-between', paddingHorizontal: 10 }}
        onPress={() => open('calendar', { value, set, title: label })}
      />
    </View>
  )
}
export function Select({ label, options, value, set, placeholder = 'Select', style }) {
  const { open } = useApp(),
    opts = options.map((a) => (typeof a === 'string' ? { id: a, name: a } : a))
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && (
        <T s={13} w={2}>
          {label}
        </T>
      )}
      <Btn
        title={find(opts, value)?.name || placeholder}
        after={ChevronDown}
        style={{ justifyContent: 'space-between', height: 44, overflow: 'hidden' }}
        onPress={() => open('choose', { title: label || placeholder, options: opts, set, value })}
      />
    </View>
  )
}
export function Badge({ children, color = green, dot = true }) {
  return (
    <Row
      g={5}
      style={{
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 20,
        backgroundColor: color + '13',
        alignSelf: 'flex-start',
      }}
    >
      {dot && <View style={{ width: 6, height: 6, backgroundColor: color, borderRadius: 5 }} />}
      <T s={11.5} w={2} c={color}>
        {children}
      </T>
    </Row>
  )
}
export function Intro({ children, delay = 0, style, up = 9, duration = 340 }) {
  const a = useRef(new Animated.Value(0)).current,
    { reduce } = useApp()
  useEffect(() => {
    if (reduce) {
      a.setValue(1)
      return
    }
    const transition = Animated.timing(a, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: !web,
    })
    transition.start()
    return () => transition.stop()
  }, [reduce])
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: a,
          transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [up, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  )
}
export const vouchers = ['CPV', 'CRV', 'BPV', 'BRV', 'JV'],
  trades = ['Sale', 'Purchase', 'Sales return', 'Purchase return']
export const blankConfig = () => ({ order: [], hidden: [], extra: [], values: {} })
