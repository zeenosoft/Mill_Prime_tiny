import { jsPDF } from 'jspdf'
export function pdf(name, matrix) {
  const doc = new jsPDF({ orientation: matrix[0].length > 5 ? 'landscape' : 'portrait', unit: 'pt' })
  const W = Math.round(doc.internal.pageSize.width),
    H = Math.round(doc.internal.pageSize.height)
  const c = document.createElement('canvas')
  c.width = W * 2
  c.height = H * 2
  const ctx = c.getContext('2d')
  ctx.scale(2, 2)
  let y = 0
  const finish = () => doc.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, W, H)
  function start() {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#f35d24'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText('◆  Ledgerly', 28, 39)
    ctx.fillStyle = '#17191d'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText(name, 28, 71)
    y = 92
  }
  const chunk = 8
  for (let offset = 0; offset < matrix[0].length; offset += chunk) {
    if (offset) {
      finish()
      doc.addPage()
    }
    const w = (W - 56) / Math.min(chunk, matrix[0].length - offset)
    start()
    const draw = (row, header) => {
      ctx.font = (header ? 'bold ' : '') + '10px sans-serif'
      const cells = row.slice(offset, offset + chunk).map((v) => {
        const lines = ['']
        for (const ch of String(v ?? '')) {
          const last = lines.length - 1
          if (ch === '\n' || ctx.measureText(lines[last] + ch).width > w - 14)
            lines.push(ch === '\n' ? '' : ch)
          else lines[last] += ch
        }
        return lines
      })
      const h = 14 + Math.max(...cells.map((r) => r.length)) * 14
      if (y + h > H - 26 && !header) {
        finish()
        doc.addPage()
        start()
        draw(matrix[0], true)
        ctx.font = '10px sans-serif'
      }
      ctx.fillStyle = header ? '#fff0e8' : '#e7e9ed'
      ctx.fillRect(28, y, W - 56, header ? h : 1)
      ctx.fillStyle = '#272931'
      cells.forEach((lines, i) =>
        lines.forEach((line, j) => ctx.fillText(line, 35 + i * w, y + 17 + j * 14)),
      )
      y += h
    }
    matrix.forEach((row, i) => draw(row, !i))
  }
  finish()
  doc.save(name + '.pdf')
}
