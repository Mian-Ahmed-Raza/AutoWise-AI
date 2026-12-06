export function formatPKR(value, compact = true) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  if (!compact) {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0,
    }).format(number)
  }
  if (number >= 10000000) return `PKR ${(number / 10000000).toFixed(2)} Cr`
  if (number >= 100000) return `PKR ${(number / 100000).toFixed(2)} L`
  return `PKR ${Math.round(number).toLocaleString('en-PK')}`
}

export function formatCount(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return number.toLocaleString('en-PK')
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
