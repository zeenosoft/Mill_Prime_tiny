import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { workbook } from '../src/workbook.mjs'
test('Excel keeps rupee totals numeric and customer text literal, with Unicode and wide tables', () => {
 const matrix=[Array.from({length:27},(_,i)=>'Header '+i),['Rs 3,570.80','=1+2','گاہک & partners']]
 const content=unzipSync(workbook(matrix))
 const sheet=strFromU8(content['xl/worksheets/sheet1.xml'])
 assert.match(sheet,/AA1/)
 assert.match(sheet,/<v>3570.8<\/v>/)
 assert.match(sheet,/گاہک &amp; partners/)
 assert.ok(sheet.includes('=1+2'))
 assert.ok(!sheet.includes('<f>'))
})
