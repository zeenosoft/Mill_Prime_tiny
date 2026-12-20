import { web, rs, find } from './ui'
import { workbook, escapeXML as esc } from './workbook.mjs'
import * as FS from 'expo-file-system/legacy'
import * as Share from 'expo-sharing'
import * as Print from 'expo-print'
import { Linking } from 'react-native'
function base64(bytes) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let result = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | (bytes[i + 2] || 0)
    result +=
      chars[n >> 18] +
      chars[(n >> 12) & 63] +
      (i + 1 < bytes.length ? chars[(n >> 6) & 63] : '=') +
      (i + 2 < bytes.length ? chars[n & 63] : '=')
  }
  return result
}
async function download(file, data, mime) {
  if (web) {
    const a = document.createElement('a')
    a.download = file
    a.href = URL.createObjectURL(new Blob([data], { type: mime }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  } else {
    const uri = FS.cacheDirectory + file
    if (typeof data === 'string') await FS.writeAsStringAsync(uri, data)
    else await FS.writeAsStringAsync(uri, base64(data), { encoding: FS.EncodingType.Base64 })
    await Share.shareAsync(uri, { mimeType: mime })
  }
}
export function invoice(b, d) {
  const hidden = new Set(b.hidden),
    items = []
  const push = (k, v) => {
    if (!hidden.has(k) && v) items.push([k, v])
  }
  push('Company', b.company)
  push('Reference', d.type + ' · ' + d.id)
  push('Date', d.date)
  push('Party', find(b.contact, d.party)?.name)
  if (d.lines.length)
    push(
      'Warehouse',
      [find(b.warehouse, d.warehouse)?.name, find(b.warehouse, d.destination)?.name]
        .filter(Boolean)
        .join(' → '),
    )
  if (!hidden.has('Items'))
    for (const l of d.lines)
      items.push([
        [l.name, l.variant].filter(Boolean).join(' · '),
        l.qty +
          (hidden.has('Prices') || !l.price ? '' : ' × ' + rs(l.price) + ' = ' + rs(l.price * l.qty)),
      ])
  push('Discount', d.discountAmount ? rs(d.discountAmount) : null)
  push('Tax', d.taxAmount ? rs(d.taxAmount) : null)
  push('Total', d.total ? rs(d.total) : null)
  push('Payment', d.lines.length && d.total ? d.payment : null)
  push('Notes', d.note)
  push('Operator', d.by)
  return { name: hidden.has('Reference') ? 'Invoice' : d.id, matrix: [['Details', 'Value'], ...items] }
}
export async function output(format, { name, matrix }) {
  if (matrix.length < 2) throw Error('No printable rows')
  if (format === 'WhatsApp') {
    const content = matrix
      .slice(1)
      .map((r) => r.join(' · '))
      .join('\n')
    const url = 'https://wa.me/?text=' + encodeURIComponent(content)
    if (web) window.open(url, '_blank', 'noopener,noreferrer')
    else await Linking.openURL(url)
    return
  }
  if (format === 'Excel')
    return download(
      name + '.xlsx',
      workbook(matrix),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
  if (format === 'CSV') {
    const formatCell = (v) => {
      const t = String(v ?? '')
      return '"' + (/^[\s]*[=+@-]/.test(t) && isNaN(t) ? "'" : '') + t.replaceAll('"', '""') + '"'
    }
    return download(
      name + '.csv',
      '\uFEFF' + matrix.map((row) => row.map(formatCell).join(',')).join('\r\n'),
      'text/csv;charset=utf-8;',
    )
  }
  const html =
    '<html><head><meta charset="utf-8"/><style>@page{margin:16mm;size:A4 ' +
    (matrix[0].length > 5 ? 'landscape' : 'portrait') +
    '}body{font:13px sans-serif;color:#202532}h3{color:#ef5c25}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{text-align:left;padding:10px 6px;overflow-wrap:anywhere;border-bottom:1px solid #eee}th{background:#fff1e9}tr{break-inside:avoid}</style></head><body><h3>◆ Ledgerly</h3><h1>' +
    esc(name) +
    '</h1><table><thead><tr>' +
    matrix[0].map((x) => '<th>' + esc(x) + '</th>').join('') +
    '</tr></thead><tbody>' +
    matrix
      .slice(1)
      .map((row) => '<tr>' + row.map((x) => '<td dir="auto">' + esc(x) + '</td>').join('') + '</tr>')
      .join('') +
    '</tbody></table></body></html>'
  if (!web) {
    if (format === 'Print') return Print.printAsync({ html })
    const { uri } = await Print.printToFileAsync({ html })
    return Share.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })
  }
  if (format === 'PDF') return require('./pdf').pdf(name, matrix)
  const w = window.open('', '_blank')
  if (!w) throw Error('Enable popups to print')
  w.document.write(html)
  w.document.close()
  w.focus()
  w.print()
}
