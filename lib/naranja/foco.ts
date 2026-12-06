/**
 * Focus trap step: index to move focus to when Tab (or Shift+Tab) is pressed with focus at
 * `atual` among `total` trapped controls, or null to let the browser move it. `atual` −1 = focus
 * is outside the trapped controls.
 */
export function focoPreso(total: number, atual: number, voltar: boolean): number | null {
  if (total <= 0) return null
  if (atual < 0) return voltar ? total - 1 : 0
  if (!voltar && atual === total - 1) return 0
  if (voltar && atual === 0) return total - 1
  return null
}
