import { addrFromRC } from './formula.js'

export function toCSV({ rows, cols, getValue }) {
  const lines = []
  for (let r = 0; r < rows; r++) {
    const row = []
    for (let c = 0; c < cols; c++) {
      let v = getValue(addrFromRC(r, c))
      if (v === undefined || v === null) v = ''
      v = String(v)
      if (v.includes('"')) v = v.replaceAll('"', '""')
      if (v.includes(',') || v.includes('"') || v.includes('\n')) v = '"' + v + '"'
      row.push(v)
    }
    lines.push(row.join(','))
  }
  return lines.join('\n')
}

export function download(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
