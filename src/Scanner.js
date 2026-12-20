import React, { useState, useRef } from 'react'
import { View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { T, Btn, Field, useApp, dim } from './ui'
export default function Scanner({ onCode }) {
  const [permission, request] = useCameraPermissions(),
    [text, set] = useState('')
  const { back } = useApp(),
    used = useRef(false)
  function scan(s) {
    if (!s.trim() || used.current) return
    used.current = true
    back()
    onCode(s.trim())
  }
  return (
    <>
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: '#1b1c21',
          height: 225,
          justifyContent: 'center',
        }}
      >
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            onBarcodeScanned={({ data }) => scan(data)}
            barcodeScannerSettings={{
              barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr', 'itf14'],
            }}
          />
        ) : (
          <Btn style={{ margin: 22 }} title="Allow camera" onPress={request} />
        )}
      </View>
      <T c={dim}>Scan a barcode or enter the SKU below.</T>
      <Field
        autoCapitalize="none"
        value={text}
        set={set}
        placeholder="Barcode or SKU"
        onSubmitEditing={() => scan(text)}
      />
      <Btn title="Use code" primary onPress={() => scan(text)} />
    </>
  )
}
