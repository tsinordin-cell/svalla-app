/**
 * metaBeskrivning: kortar en metabeskrivning till högst `max` tecken.
 *
 * Google visar ungefär 155 tecken och klipper resten själv, ofta mitt i ett ord.
 * Här klipps texten vid sista hela ordet och får "…". Bara metataggen påverkas;
 * texten på sidan är densamma. Granskningskort 344a2208 (2026-11-28).
 */
export const META_MAX = 155

export function metaBeskrivning(text: string, max?: number): string
export function metaBeskrivning(text: string | null | undefined, max?: number): string | undefined
export function metaBeskrivning(text: string | null | undefined, max: number = META_MAX): string | undefined {
  if (text == null) return undefined
  const ren = text.replace(/\s+/g, ' ').trim()
  if (ren.length <= max) return ren
  const rum = ren.slice(0, max - 1)
  const sista = rum.lastIndexOf(' ')
  const klipp = (sista > max * 0.6 ? rum.slice(0, sista) : rum).replace(/[\s,;:.–-]+$/, '')
  return `${klipp}…`
}
