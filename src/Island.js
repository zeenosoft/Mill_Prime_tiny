import React, { useEffect, useRef } from 'react'
import { View, Animated, Easing } from 'react-native'
import { Check, CloudOff, ChevronDown } from 'lucide-react-native'
import { T, Row, Tap, Intro, useApp, web } from './ui'
export default function Island({ toast }) {
  const { b, open, low, small, ur, reduce } = useApp()
  const a = useRef(new Animated.Value(0)).current
  const expand = useRef(new Animated.Value(reduce ? 1 : 0)).current
  useEffect(() => {
    if (reduce) {
      expand.setValue(1)
      return
    }
    Animated.spring(expand, { toValue: 1, speed: 18, bounciness: 7, useNativeDriver: !web }).start()
  }, [reduce])
  const offline = b.offline,
    count = offline ? b.pending : low.length
  const dot = offline ? '#ffc572' : toast ? '#61dfb6' : count ? '#ff7846' : '#61dfb6'
  useEffect(() => {
    if (reduce) return
    const pulse = Animated.loop(
      Animated.sequence(
        [1, 0].map((toValue) =>
          Animated.timing(a, {
            toValue,
            duration: 940,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: !web,
          }),
        ),
      ),
    )
    pulse.start()
    return () => pulse.stop()
  }, [reduce])
  const title =
    toast ||
    (offline
      ? count + ' pending'
      : count
        ? count + (ur ? ' کم اسٹاک' : ' low stock')
        : b.local
          ? 'On device'
          : 'Synced')
  return (
    <Animated.View
      style={{
        maxWidth: '98%',
        transform: [
          { scaleX: expand.interpolate({ inputRange: [0, 1], outputRange: [toast ? 0.62 : 0.85, 1] }) },
          { scaleY: expand.interpolate({ inputRange: [0, 1], outputRange: [0.83, 1] }) },
        ],
      }}
    >
      <Tap
        label="Notifications"
        hover="#272833"
        onPress={() => open('alerts')}
        style={[
          {
            backgroundColor: '#17181c',
            paddingHorizontal: small ? 9 : 14,
            height: small ? 35 : 38,
            borderRadius: 26,
            justifyContent: 'center',
            minWidth: small ? 112 : 145,
          },
          web && { boxShadow: '0 4px 9px #1416211a', transition: 'all .34s ease' },
        ]}
      >
        <Intro key={title} up={-6} duration={300}>
          <Row g={small ? 5 : 8} style={{ justifyContent: 'center' }}>
            {toast ? (
              <Check color={dot} size={17} />
            ) : offline ? (
              <CloudOff color={dot} size={14} />
            ) : (
              <View style={{ width: 13, height: 13, alignItems: 'center', justifyContent: 'center' }}>
                <Animated.View
                  style={{
                    position: 'absolute',
                    backgroundColor: dot,
                    width: 12,
                    height: 12,
                    borderRadius: 8,
                    opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.35] }),
                    transform: [
                      { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.4] }) },
                    ],
                  }}
                />
                <View style={{ width: 7, height: 7, borderRadius: 7, backgroundColor: dot }} />
              </View>
            )}
            <T s={small ? 10.5 : 12} w={2} n={1} style={{ flexShrink: 1 }} c="#fff">
              {title}
            </T>
            {!toast && <ChevronDown color="#b1b1b9" size={13} />}
          </Row>
        </Intro>
      </Tap>
    </Animated.View>
  )
}
