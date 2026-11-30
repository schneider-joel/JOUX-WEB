// Portal del cliente v2 (2026-11-30, decisión de Joel): tres partes en el mismo enlace.
//   1. Onboarding: sus datos fiscales (paso «Details»).
//   2. Presupuesto + aceptar; al aceptar, la factura del pago 1 con cómo pagarla.
//   3. Dashboard como una app: cuatro accesos (Drive, modo revisión, web publicada, facturas), una sola barra con el
//      proceso entero y pestañas (Overview, Review, Files, Invoices, Details).
// Aquí se decide qué pantalla toca y se prepara todo lo que pinta (serializable); portal-v2.tsx solo pinta.
import { enlaceCondiciones } from '@/lib/presupuestos'
import { pasoProceso, type Portal, type RondaPortal, type Pendiente } from '@/lib/portal'
import type { DatosPortalFiscal } from '@/lib/portal-datos'
import type { Moneda } from '@/lib/moneda'

export type Pantalla = 'datos' | 'presupuesto' | 'aceptado' | 'app' | 'cerrado'
export type Acceso = { clave: 'drive' | 'review' | 'web' | 'facturas'; href: string | null; sub: string; aviso: boolean }
export type FilaPago = { n: 1 | 2; total: number; moneda: Moneda; estado: 'pagada' | 'debe' | 'aun'; numero: string | null; fecha: string | null; vence: string | null; pdf: string | null; ver: string | null }

export type VistaPortal = {
  pantalla: Pantalla
  idioma: 'es' | 'en'; token: string; titulo: string; contacto: string; moneda: Moneda
  paso: number
  // Paso 1 y 2
  datos: DatosPortalFiscal | null
  propuesta: { precio: number | null; tarifa: number | null; sinIva: boolean; plazo: string | null; caduca: string | null; incluye: string[]; mas: [string, string[]][]; pagos: string | null; terminos: string; version: number; quien: string } | null
  motivoCerrado: 'anulado' | 'caducado' | null
  // Factura recién emitida (pantalla «aceptado») y cómo pagar
  pago1: FilaPago | null; comoPagar: string | null; preparando: boolean
  // Dashboard
  ahora: { clave: string; n?: string; boton: { href: string | null; tab?: string; clave: string } | null } | null
  accesos: Acceso[]
  nota: { texto: string; fecha: string | null } | null
  pendientes: Pendiente[]
  proximas: { fecha: string; texto: string; clave?: string }[]
  rondas: RondaPortal[]
  pagos: FilaPago[]
  resumen: { total: number; pagado: number; debe: number } | null
  cliente: { nombre: string; identificador: string | null; direccion: string | null } | null
  aceptado: { nombre: string; fecha: string } | null
  enlaces: { presupuesto: string; terminos: string; revision: string | null; drive: string | null; web: string | null; dominio: string | null }
  refrescoRapido: boolean
}

const lineas = (s: string | null) => (s || '').split('\n').map(l => l.replace(/^[-•]\s*/, '').trim()).filter(Boolean)
const hoy = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

export function vistaPortal(d: Portal, contacto: string, q: { paso?: string; ver?: string }, textos: { noIncluye: string; despues: string; necesito: string; pago: string }): VistaPortal {
  const { p, etapa, proyecto: pr, facturas } = d
  const fase = pr?.fase ?? null
  const moneda = (p.moneda || 'EUR') as Moneda
  const precio = p.modo === 'cerrado' && Number(p.precio) > 0 ? Number(p.precio) : null
  const mitad = precio ? precio / 2 : 0
  const demo = p.token === 'demo'

  // Los dos pagos, con la factura si ya existe.
  const pagos: FilaPago[] = ([1, 2] as const).map(n => {
    const f = facturas.find(x => x.pago === n)
    return {
      n, total: f ? f.total : mitad, moneda: f ? f.moneda : moneda, estado: f ? (f.cobrada ? 'pagada' : 'debe') : 'aun',
      numero: f?.numero || null, fecha: f?.fecha || null, vence: f?.vence || null,
      pdf: f ? (demo ? f.url : `/api/aceptar/${p.token}/factura/${f.id}`) : null, ver: f?.url || null,
    }
  })
  const pagadoTodo = pagos.every(x => x.estado === 'pagada')
  const paso = pasoProceso(etapa, fase, !!p.cliente_fiscal, pagadoTodo)

  // Qué pantalla: cerrado (anulado/caducado) · datos · presupuesto · aceptado (factura del pago 1) · app.
  const pantalla: Pantalla = etapa === 'propuesta'
    ? (p.estado === 'anulado' || d.caducado ? 'cerrado' : !p.cliente_fiscal || q.paso === 'datos' ? 'datos' : 'presupuesto')
    : (etapa === 'factura' || etapa === 'pago') && q.ver !== 'app' ? 'aceptado' : 'app'

  const ultima = pr?.rondas.length ? pr.rondas[pr.rondas.length - 1] : null
  const revision = (ultima?.url || pr?.url_revision) && paso >= 4 ? (ultima?.url || pr?.url_revision || null) : null
  const web = paso >= 6 ? pr?.url_live || null : null
  const debe = pagos.filter(x => x.estado === 'debe')
  const pagadas = pagos.filter(x => x.estado === 'pagada').length

  // La tarjeta de «ahora»: una frase y un botón.
  const ahora: VistaPortal['ahora'] = etapa === 'factura' || etapa === 'pago' ? { clave: etapa === 'factura' ? 'factura' : 'pago', boton: debe[0] ? { href: null, tab: 'facturas', clave: 'pagar' } : null }
    : fase === 'confirmado' ? { clave: 'confirmado', boton: pr?.drive_url ? { href: pr.drive_url, clave: 'drive' } : null }
    : fase === 'material' ? { clave: 'material', boton: pr?.drive_url ? { href: pr.drive_url, clave: 'drive' } : null }
    : fase === 'comenzado' ? { clave: 'comenzado', boton: revision ? { href: revision, clave: 'revision' } : null }
    : fase === 'revision' || fase === 'cambios' ? (ultima?.estado === 'comentada' || (fase === 'cambios' && ultima?.estado !== 'abierta')
      ? { clave: 'aplicando', boton: null }
      : { clave: 'revisar', n: ultima?.ronda?.replace(/\D/g, '') || '1', boton: revision ? { href: revision, clave: 'revision' } : null })
    : fase === 'entregado' && debe.length ? { clave: 'final', boton: { href: null, tab: 'facturas', clave: 'pagar' } }
    : fase === 'entregado' || fase === 'cerrado' ? { clave: 'terminado', boton: web ? { href: web, clave: 'web' } : null }
    : null

  const accesos: Acceso[] = [
    { clave: 'drive', href: pr?.drive_url || null, sub: pr?.drive_url ? 'drive' : 'driveLuego', aviso: fase === 'material' },
    { clave: 'review', href: revision, sub: !revision ? 'reviewLuego' : ultima?.estado === 'abierta' ? 'reviewTuTurno' : ultima?.estado === 'comentada' ? 'reviewAplicando' : 'reviewAbrir', aviso: !!revision && ultima?.estado === 'abierta' && paso < 6 },
    { clave: 'web', href: web, sub: web ? (pr?.dominio || web.replace(/^https?:\/\//, '')) : 'webLuego', aviso: false },
    { clave: 'facturas', href: null, sub: debe.length ? 'facturasDebe' : `facturasPagadas:${pagadas}`, aviso: debe.length > 0 },
  ]

  // «Coming up»: las fechas que apunta Joel y, solas, las facturas que vencen.
  const desde = hoy()
  const proximas = [
    ...(pr?.fechas || []).filter(f => f.fecha >= desde),
    ...debe.filter(x => x.vence).map(x => ({ fecha: x.vence!, texto: x.numero || '', clave: x.n === 1 ? 'vencePago1' : 'vencePago2' })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 4)

  return {
    pantalla, idioma: p.idioma, token: p.token, titulo: p.concepto, contacto, moneda, paso,
    datos: d.datos,
    propuesta: etapa === 'propuesta' ? {
      precio, tarifa: p.modo === 'dia' ? Number(p.tarifa_dia) : null, sinIva: p.sin_iva, plazo: p.plazo, caduca: p.caduca,
      incluye: lineas(p.incluye), pagos: p.nota_pago,
      mas: ([[textos.noIncluye, lineas(p.no_incluye)], [textos.despues, lineas(p.despues)], [textos.necesito, lineas(p.necesito)], [textos.pago, lineas(p.nota_pago)]] as [string, string[]][]).filter(([, l]) => l.length),
      terminos: enlaceCondiciones(p.marca, d.cond.version, d.cond.idioma), version: d.cond.version,
      quien: d.lead?.nombre || d.datos?.nombre || '',
    } : null,
    motivoCerrado: p.estado === 'anulado' ? 'anulado' : d.caducado ? 'caducado' : null,
    pago1: pagos[0].estado !== 'aun' ? pagos[0] : null, comoPagar: d.pago, preparando: etapa === 'factura',
    ahora, accesos,
    nota: pr?.nota ? { texto: pr.nota, fecha: pr.nota_at } : null,
    pendientes: pr?.pendientes || [], proximas, rondas: pr?.rondas || [], pagos,
    resumen: precio ? { total: precio, pagado: pagos.filter(x => x.estado === 'pagada').reduce((a, x) => a + x.total, 0), debe: debe.reduce((a, x) => a + x.total, 0) } : null,
    cliente: d.cliente,
    aceptado: p.estado === 'aceptado' && p.aceptado_at ? { nombre: p.aceptado_nombre || '', fecha: p.aceptado_at } : null,
    enlaces: { presupuesto: demo ? '?ver=presupuesto&etapa=' + etapa : '?ver=presupuesto', terminos: enlaceCondiciones(p.marca, d.cond.version, d.cond.idioma), revision, drive: pr?.drive_url || null, web, dominio: pr?.dominio || null },
    refrescoRapido: etapa === 'factura' && !!p.aceptado_at && Date.now() - new Date(p.aceptado_at).getTime() < 3 * 60_000,
  }
}
