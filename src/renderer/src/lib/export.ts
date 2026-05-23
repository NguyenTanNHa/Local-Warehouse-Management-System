export function exportToCSV(filename: string, headers: string[], data: any[][]): void {
  const csvContent = [
    headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
    ...data.map((row) =>
      row
        .map((val) => {
          const stringVal = val === null || val === undefined ? '' : String(val)
          return `"${stringVal.replace(/"/g, '""')}"`
        })
        .join(',')
    )
  ].join('\n')

  // Prepend UTF-8 BOM (\uFEFF) for Excel Vietnamese character compatibility
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
