import React, { useEffect, useState, useRef } from 'react'
import { T, Btn, Field, useApp, dim } from './ui'
import { BrowserMultiFormatReader } from '@zxing/browser'
export default function Scanner({ onCode }) {
  const [text, set] = useState(''),
    [message, show] = useState('Scan a barcode or enter the SKU below.')
  const { back } = useApp(),
    video = useRef(null),
    used = useRef(false)
  function scan(s) {
    if (!s.trim() || used.current) return
    used.current = true
    back()
    onCode(s.trim())
  }
  useEffect(() => {
    let active = true,
      stream
    const reader = new BrowserMultiFormatReader()
    reader
      .decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video.current, (r) => {
        if (active && r) scan(r.getText())
      })
      .then((s) => {
        stream = s
        if (!active) s.stop()
      })
      .catch(() => {
        if (active) show('Camera unavailable. Enter the barcode or SKU.')
      })
    return () => {
      active = false
      stream?.stop()
    }
  }, [])
  return (
    <>
      <video
        muted
        playsInline
        ref={video}
        style={{
          background: '#17191e',
          objectFit: 'cover',
          width: '100%',
          height: 215,
          borderRadius: 14,
        }}
      />
      <T c={dim}>{message}</T>
      <Field
        value={text}
        set={set}
        autoFocus
        placeholder="Barcode or SKU"
        onSubmitEditing={() => scan(text)}
      />
      <Btn title="Use code" primary onPress={() => scan(text)} />
    </>
  )
}
