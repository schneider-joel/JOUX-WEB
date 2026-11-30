// Datos fiscales desde el portal del cliente (2026-11-30, decisión de Joel): el primer paso del enlace, antes del
// presupuesto. Así, al aceptar, la factura del pago 1 sale siempre sola (antes fallaba sin ficha fiscal). Solo servidor.
//
// Seguridad: el formulario es público (la llave es el token). Solo puede tocar la ficha que ya es de este presupuesto
// (presupuestos.cliente_fiscal) o la que coincide con el nombre del lead (la que Joel dio de alta a mano, como la de
// Duncan Heger). Si el nombre escrito es el de OTRA ficha que ya existe, no la pisa: error «duplicado» y lo resuelve Joel.
import { supabaseServer as sb } from '@/lib/supabase-server'
import { notificar } from '@/lib/push'
import { presupuestoDeToken } from '@/lib/presupuestos'

export type PaisFiscal = 'ES' | 'UE' | 'EXT'
export type DatosPortalFiscal = { tipo: 'empresa' | 'particular'; nombre: string; direccion: string; pais: PaisFiscal; nif: string }
type Ficha = { cliente: string; identificador: string | null; direccion: string | null; pais: string | null }

// La ficha de este presupuesto: la que guardó el portal o, si aún no, la del nombre del lead.
async function fichaDe(p: { cliente_fiscal: string | null }, lead: { nombre: string | null; empresa: string | null } | null) {
  const nombre = p.cliente_fiscal || (lead?.empresa || lead?.nombre || '').trim()
  if (!nombre) return null
  const { data } = await sb.from('clientes_fiscales').select('cliente, identificador, direccion, pais').eq('cliente', nombre).maybeSingle()
  return (data as Ficha | null) || null
}

// Lo que ve el formulario: los datos ya guardados o, si no hay, el nombre del lead para empezar.
export async function datosParaFormulario(p: { cliente_fiscal: string | null }, lead: { nombre: string | null; empresa: string | null } | null): Promise<DatosPortalFiscal> {
  const f = await fichaDe(p, lead)
  if (f) return {
    tipo: lead?.empresa && f.cliente === lead.empresa ? 'empresa' : f.identificador || /\b(llc|inc|ltd|sl|s\.l\.|sa|gmbh|studio|group)\b/i.test(f.cliente) ? 'empresa' : 'particular',
    nombre: f.cliente, direccion: f.direccion || '', pais: (['ES', 'UE', 'EXT'].includes(f.pais || '') ? f.pais : 'EXT') as PaisFiscal, nif: f.identificador || '',
  }
  return { tipo: lead?.empresa ? 'empresa' : 'particular', nombre: (lead?.empresa || lead?.nombre || '').trim(), direccion: '', pais: 'EXT', nif: '' }
}

export async function guardarDatosPortal(token: string, e: Partial<DatosPortalFiscal>): Promise<{ ok: true } | { error: string; status: number }> {
  const nombre = String(e.nombre ?? '').trim().replace(/\s+/g, ' ')
  const direccion = String(e.direccion ?? '').trim().replace(/\n{3,}/g, '\n\n')
  const nif = String(e.nif ?? '').trim()
  const pais = e.pais
  if (nombre.length < 2 || nombre.length > 200) return { error: 'nombre', status: 400 }
  if (direccion.length < 5 || direccion.length > 500) return { error: 'direccion', status: 400 }
  if (pais !== 'ES' && pais !== 'UE' && pais !== 'EXT') return { error: 'pais', status: 400 }
  // En España la factura lleva NIF siempre; fuera, es opcional (un particular de EE. UU. no tiene).
  if (nif.length > 40 || (pais === 'ES' && nif.replace(/[^A-Za-z0-9]/g, '').length < 3)) return { error: 'nif', status: 400 }

  const d = await presupuestoDeToken(token)
  if (!d) return { error: 'enlace', status: 404 }
  // Solo antes de aceptar: después, la factura ya lleva estos datos y se corrigen por email.
  if (d.p.estado !== 'enviado' || d.caducado) return { error: 'cerrado', status: 409 }
  if (process.env.NODE_ENV !== 'production') {
    const { data: lead } = await sb.from('leads').select('prueba').eq('id', d.p.lead_id).maybeSingle()
    if (!lead?.prueba) return { error: 'local', status: 403 }
  }

  const suya = await fichaDe(d.p, d.lead)
  if (!suya || suya.cliente !== nombre) {
    const { data: otra } = await sb.from('clientes_fiscales').select('cliente').eq('cliente', nombre).maybeSingle()
    if (otra) return { error: 'duplicado', status: 409 }
  }
  const fila = { cliente: nombre, identificador: nif || null, direccion, pais }
  const { error } = suya && suya.cliente === nombre
    ? await sb.from('clientes_fiscales').update(fila).eq('cliente', nombre)
    : await sb.from('clientes_fiscales').insert(fila)
  if (error) return { error: 'servidor', status: 500 }
  await sb.from('presupuestos').update({ cliente_fiscal: nombre }).eq('id', d.p.id)

  await sb.from('eventos').insert({ lead_id: d.p.lead_id, tipo: 'datos.fiscales', fuente: 'portal', datos: { cliente: nombre, pais, presupuesto: d.p.id, corrigiendo: !!d.p.cliente_fiscal } })
  if (!d.p.cliente_fiscal) await notificar({
    titulo: `${nombre} ha rellenado sus datos fiscales`, cuerpo: pais === 'UE' ? 'Cliente de la UE: la factura necesita el ROI antes.' : 'Ya puede ver el presupuesto y aceptarlo.',
    url: `/leads/${d.p.lead_id}`, etiqueta: `lead-${d.p.lead_id}`,
  }).catch(() => {})
  return { ok: true }
}
