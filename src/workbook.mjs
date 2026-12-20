import { zipSync, strToU8 } from 'fflate'
export const escapeXML = (v) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export function workbook(matrix) {
  const root = 'http://schemas.openxmlformats.org/',
    main = root + 'spreadsheetml/2006/main',
    rels = root + 'officeDocument/2006/relationships',
    pkg = root + 'package/2006/',
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
  const relationships = (type, file) =>
    '<Relationships xmlns="' +
    pkg +
    'relationships"><Relationship Id="rId1" Target="' +
    file +
    '" Type="' +
    rels +
    '/' +
    type +
    '"/></Relationships>'
  const col = (i) => (i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + col(i % 26))
  const files = {
    '[Content_Types].xml':
      '<Types xmlns="' +
      pkg +
      'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' +
      mime +
      'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' +
      mime +
      'worksheet+xml"/></Types>',
    '_rels/.rels': relationships('officeDocument', 'xl/workbook.xml'),
    'xl/workbook.xml':
      '<workbook xmlns="' +
      main +
      '" xmlns:r="' +
      rels +
      '"><sheets><sheet name="Ledgerly" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': relationships('worksheet', 'worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':
      '<worksheet xmlns="' +
      main +
      '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="' +
      matrix[0].length +
      '" width="23" customWidth="1"/></cols><sheetData>' +
      matrix
        .map(
          (row, r) =>
            '<row r="' +
            (r + 1) +
            '">' +
            row
              .map((v, i) => {
                const cell = '<c r="' + col(i) + (r + 1) + '"'
                if (typeof v === 'string' && /^Rs -?[0-9,]+(\.\d+)?$/.test(v))
                  v = Number(v.slice(3).replaceAll(',', ''))
                return Number.isFinite(v)
                  ? cell + '><v>' + v + '</v></c>'
                  : cell + ' t="inlineStr"><is><t xml:space="preserve">' + escapeXML(v) + '</t></is></c>'
              })
              .join('') +
            '</row>',
        )
        .join('') +
      '</sheetData></worksheet>',
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))
}
