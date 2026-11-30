'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { dinero } from '@/lib/moneda'
import type { VistaPortal, FilaPago } from './vista'
import Refrescar from './refrescar'
import './portal.css'

// Portal del cliente v2 (diseño en docs/prototipo-portal-cliente.html). Solo pinta lo que prepara vista.ts.
// Poco texto (decisión de Joel, 2026-11-30): simple, limpio y claro.
const T = {
  en: {
    proceso: ['Details', 'Quote', 'Kick-off', 'Material', 'Build', 'Review', 'Launch'], paso: (n: number, s: string) => `Step ${n} of 7 · ${s}`, terminado: 'Completed',
    datos: { titulo: 'Your details', sub: 'For your invoices.', empresa: 'Company', particular: 'Individual', nombre: 'Name', direccion: 'Address', pais: 'Country', nif: 'Tax ID', opcional: 'Optional', seguir: 'Continue', guardando: 'Saving…',
      paises: { EXT: 'Outside the EU', ES: 'Spain', UE: 'EU (not Spain)' } as Record<string, string>,
      errores: { nombre: 'Write the name for the invoices.', direccion: 'Write the full address.', pais: 'Choose a country.', nif: 'In Spain the invoice needs a tax ID (NIF/CIF).', duplicado: 'That name is already on file. Write to me and I will sort it out.', cerrado: 'This quote can no longer be changed.', local: 'Locally, only test leads (the database is production).', otro: "Couldn't save. Try again in a moment." } as Record<string, string> },
    quote: { titulo: 'Your quote', valido: (f: string) => `Valid until ${f}.`, precio: 'Price', pago: 'Payment', plazo: 'Timing', dia: '/day', sinIva: 'No VAT', masIva: '+ VAT', mitades: '50% / 50%', todo: 'Full quote', acepto: (url: string) => <>I accept the quote and the <a href={url} target="_blank" rel="noopener noreferrer">terms</a>.</>, como: (n: string) => `Accepting as ${n}.`, editar: 'Edit details', aceptar: 'Accept', enviando: 'Sending…',
      errores: { casilla: 'Tick the box to accept.', anulado: 'This quote is no longer valid.', caducado: 'This quote has expired.', local: 'Locally, only test leads (the database is production).', otro: "Couldn't send. Try again in a moment." } as Record<string, string> },
    cerrado: { anulado: ['This quote is no longer valid', 'Reply to my email and I will send you a new one.'], caducado: ['This quote has expired', 'Reply to my email and I will send you an updated one.'] } as Record<string, [string, string]>,
    aceptado: { titulo: "You're in", sub: 'Pay the first invoice to start.', preparando: 'Preparing your invoice…', vence: (f: string) => `due ${f}`, pdf: 'Invoice PDF', proyecto: 'Go to your project', copiar: 'Copy', copiado: 'Copied', ref: (n: string) => `Reference: ${n}` },
    nav: { inicio: 'Overview', review: 'Review', files: 'Files', facturas: 'Invoices', datos: 'Details' } as Record<string, string>,
    acceso: { drive: 'Drive', review: 'Review mode', web: 'Live site', facturas: 'Invoices' } as Record<string, string>,
    sub: { drive: 'Your files', driveLuego: 'Soon', reviewLuego: 'With the first version', reviewTuTurno: 'Your turn', reviewAplicando: 'Applying notes', reviewAbrir: 'Open', webLuego: 'At launch', facturasDebe: (x: string) => `${x} due`, facturasPagadas: (n: number) => `${n} of 2 paid` },
    ahora: {
      factura: ['Quote accepted', 'Your first invoice is on its way.'], pago: ['Pay the first invoice to start', 'The project starts as soon as it comes in.'],
      confirmado: ['Payment received, thank you', "I'm getting the project ready."], material: ['Send me what is missing', 'Upload it to your Drive folder.'],
      comenzado: ['Building your site', 'Follow it in review mode.'], revisar: ['Your turn to review', (n: string) => `Round ${n} is ready.`],
      aplicando: ['Applying your notes', 'I will let you know when the next round is ready.'], final: ['Your site is live', 'Only the final payment is left.'],
      terminado: ['All done', 'Your site is live. Thank you.'],
    } as Record<string, [string, string | ((n: string) => string)]>,
    boton: { drive: 'Open Drive', revision: 'Open review mode', web: 'Visit your site', pagar: 'Pay invoice' } as Record<string, string>,
    nota: 'Latest from Joel', todo: 'Your to-do', proximas: 'Coming up', vencePago1: 'First payment due', vencePago2: 'Final payment due', nada: 'Nothing scheduled.',
    rondas: 'Rounds', ronda: { abierta: 'Your turn', comentada: 'Applying', cerrada: 'Applied' } as Record<string, string>, notas: (n: number) => n === 1 ? '1 note' : `${n} notes`, abierta: (f: string) => `Opened ${f}`,
    sinRevision: ['Nothing to review yet', 'You will get an email when the first version is ready.'],
    como: 'How review works', pasos: ['Open review mode.', 'Click on anything to leave a note.', 'Press "Send notes" when you are done.', 'I apply them and open the next round.'],
    files: 'Files & links', fDrive: 'Upload logos, photos and copy', fReview: 'Leave notes on the site', fWeb: 'Your live site', fQuote: 'Quote', fQuoteSub: 'What you accepted', fTerms: 'Terms of service', luego: 'Later',
    total: 'Total', pagado: 'Paid', debe: 'Due', pago1: 'First payment', pago2: 'Final payment', aun: 'Not yet', alLanzar: 'At launch', pagada: 'Paid', porPagar: 'Due', comoPagar: 'How to pay', usaRef: 'Use the invoice number as the reference.',
    factura: 'Invoice', estado: 'Status', importe: 'Amount',
    facturacion: 'Billing details', cambiar: 'Anything to change? Write to', presupuesto: 'Your quote', aceptadoPor: (n: string, f: string) => `Accepted by ${n} on ${f}.`, verPresupuesto: 'See the quote', terminos: 'Terms', contacto: 'Contact',
    firma: 'Made by Joel Schneider',
  },
  es: {
    proceso: ['Datos', 'Presupuesto', 'Arranque', 'Material', 'Construcción', 'Revisión', 'Lanzamiento'], paso: (n: number, s: string) => `Paso ${n} de 7 · ${s}`, terminado: 'Terminado',
    datos: { titulo: 'Tus datos', sub: 'Para tus facturas.', empresa: 'Empresa', particular: 'Particular', nombre: 'Nombre', direccion: 'Dirección', pais: 'País', nif: 'NIF', opcional: 'Opcional', seguir: 'Continuar', guardando: 'Guardando…',
      paises: { ES: 'España', UE: 'UE (no España)', EXT: 'Fuera de la UE' } as Record<string, string>,
      errores: { nombre: 'Escribe el nombre para las facturas.', direccion: 'Escribe la dirección completa.', pais: 'Elige un país.', nif: 'En España la factura necesita NIF/CIF.', duplicado: 'Ese nombre ya está registrado. Escríbeme y lo resuelvo.', cerrado: 'Este presupuesto ya no se puede cambiar.', local: 'En local solo leads de prueba (la base es la de producción).', otro: 'No se pudo guardar. Inténtalo en un momento.' } as Record<string, string> },
    quote: { titulo: 'Tu presupuesto', valido: (f: string) => `Válido hasta el ${f}.`, precio: 'Precio', pago: 'Pago', plazo: 'Plazo', dia: '/día', sinIva: 'Sin IVA', masIva: '+ IVA', mitades: '50 % / 50 %', todo: 'Presupuesto completo', acepto: (url: string) => <>Acepto el presupuesto y las <a href={url} target="_blank" rel="noopener noreferrer">condiciones</a>.</>, como: (n: string) => `Aceptas como ${n}.`, editar: 'Editar datos', aceptar: 'Aceptar', enviando: 'Enviando…',
      errores: { casilla: 'Marca la casilla para aceptar.', anulado: 'Este presupuesto ya no está vigente.', caducado: 'Este presupuesto ha caducado.', local: 'En local solo leads de prueba (la base es la de producción).', otro: 'No se pudo enviar. Inténtalo en un momento.' } as Record<string, string> },
    cerrado: { anulado: ['Este presupuesto ya no está vigente', 'Responde a mi email y te mando uno nuevo.'], caducado: ['Este presupuesto ha caducado', 'Responde a mi email y te mando uno actualizado.'] } as Record<string, [string, string]>,
    aceptado: { titulo: 'Ya estamos', sub: 'Paga la primera factura para empezar.', preparando: 'Preparando tu factura…', vence: (f: string) => `vence el ${f}`, pdf: 'Factura en PDF', proyecto: 'Ir a tu proyecto', copiar: 'Copiar', copiado: 'Copiado', ref: (n: string) => `Referencia: ${n}` },
    nav: { inicio: 'Inicio', review: 'Revisión', files: 'Archivos', facturas: 'Facturas', datos: 'Datos' } as Record<string, string>,
    acceso: { drive: 'Drive', review: 'Modo revisión', web: 'Tu web', facturas: 'Facturas' } as Record<string, string>,
    sub: { drive: 'Tus archivos', driveLuego: 'Pronto', reviewLuego: 'Con la primera versión', reviewTuTurno: 'Te toca', reviewAplicando: 'Aplicando notas', reviewAbrir: 'Abrir', webLuego: 'Al publicar', facturasDebe: (x: string) => `${x} por pagar`, facturasPagadas: (n: number) => `${n} de 2 pagadas` },
    ahora: {
      factura: ['Presupuesto aceptado', 'Tu primera factura está en camino.'], pago: ['Paga la primera factura para empezar', 'El proyecto arranca en cuanto llega.'],
      confirmado: ['Pago recibido, gracias', 'Estoy preparando el proyecto.'], material: ['Mándame lo que falta', 'Súbelo a tu carpeta de Drive.'],
      comenzado: ['Construyendo tu web', 'Síguela en el modo revisión.'], revisar: ['Te toca revisar', (n: string) => `La ronda ${n} está lista.`],
      aplicando: ['Aplicando tus notas', 'Te aviso cuando esté la siguiente ronda.'], final: ['Tu web está publicada', 'Solo queda el pago final.'],
      terminado: ['Terminado', 'Tu web está publicada. Gracias.'],
    } as Record<string, [string, string | ((n: string) => string)]>,
    boton: { drive: 'Abrir Drive', revision: 'Abrir el modo revisión', web: 'Ver tu web', pagar: 'Pagar la factura' } as Record<string, string>,
    nota: 'Lo último de Joel', todo: 'Te toca', proximas: 'Próximas fechas', vencePago1: 'Vence el primer pago', vencePago2: 'Vence el pago final', nada: 'Nada programado.',
    rondas: 'Rondas', ronda: { abierta: 'Te toca', comentada: 'Aplicando', cerrada: 'Aplicada' } as Record<string, string>, notas: (n: number) => n === 1 ? '1 nota' : `${n} notas`, abierta: (f: string) => `Abierta el ${f}`,
    sinRevision: ['Aún no hay nada que revisar', 'Te escribo cuando esté la primera versión.'],
    como: 'Cómo se revisa', pasos: ['Abre el modo revisión.', 'Pulsa en cualquier cosa para dejar una nota.', 'Pulsa «Enviar notas» al terminar.', 'Las aplico y abro la siguiente ronda.'],
    files: 'Archivos y enlaces', fDrive: 'Sube logos, fotos y textos', fReview: 'Deja notas sobre la web', fWeb: 'Tu web publicada', fQuote: 'Presupuesto', fQuoteSub: 'Lo que aceptaste', fTerms: 'Condiciones del servicio', luego: 'Más adelante',
    total: 'Total', pagado: 'Pagado', debe: 'Por pagar', pago1: 'Primer pago', pago2: 'Pago final', aun: 'Aún no', alLanzar: 'Al publicar', pagada: 'Pagada', porPagar: 'Por pagar', comoPagar: 'Cómo pagar', usaRef: 'Pon el número de factura como referencia.',
    factura: 'Factura', estado: 'Estado', importe: 'Importe',
    facturacion: 'Datos de facturación', cambiar: '¿Algo que cambiar? Escribe a', presupuesto: 'Tu presupuesto', aceptadoPor: (n: string, f: string) => `Aceptado por ${n} el ${f}.`, verPresupuesto: 'Ver el presupuesto', terminos: 'Condiciones', contacto: 'Contacto',
    firma: 'Made by Joel Schneider',
  },
}
type Textos = typeof T.en

const I: Record<string, ReactNode> = {
  inicio: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  review: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  drive: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  files: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  facturas: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  datos: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></>,
  web: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" /></>,
  doc: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  flecha: <path d="M7 17 17 7M9 7h8v8" />,
}
const Ic = ({ k }: { k: string }) => <svg className="pa-i" viewBox="0 0 24 24" aria-hidden="true">{I[k]}</svg>
const Logo = () => <img className="pa-logo" src="/marcas/joel-schneider.svg" alt="Joel Schneider" height="15" />

export default function PortalV2({ v }: { v: VistaPortal }) {
  const t = T[v.idioma]
  const loc = v.idioma === 'en' ? (v.moneda === 'USD' ? 'en-US' : 'en-GB') : 'es-ES'
  const fecha = (iso: string, larga = false) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(loc, { day: 'numeric', month: larga ? 'long' : 'short', ...(larga ? { year: 'numeric' } : {}), timeZone: 'Europe/Madrid' })
  const din = (n: number, m = v.moneda) => dinero(n, m, v.idioma, n % 1 !== 0)
  const c = { v, t, fecha, din }
  return (
    <div className="pa">
      {v.pantalla === 'app' ? <App {...c} /> : (
        <main className="pa-foco">
          <header className="pa-top"><Logo /></header>
          <Proceso v={v} t={t} compacto />
          {v.pantalla === 'datos' && <Datos {...c} />}
          {v.pantalla === 'presupuesto' && <Presupuesto {...c} />}
          {v.pantalla === 'aceptado' && <Aceptado {...c} />}
          {v.pantalla === 'cerrado' && v.motivoCerrado && <><h1>{t.cerrado[v.motivoCerrado][0]}</h1><p className="pa-intro">{t.cerrado[v.motivoCerrado][1]}</p></>}
          <footer className="pa-pie"><a href={`mailto:${v.contacto}`}>{v.contacto}</a><a className="pa-firma" href="https://joelschneider.io/" target="_blank" rel="noopener">{t.firma}</a></footer>
        </main>
      )}
    </div>
  )
}

type Ctx = { v: VistaPortal; t: Textos; fecha: (iso: string, larga?: boolean) => string; din: (n: number, m?: VistaPortal['moneda']) => string }

function Proceso({ v, t, compacto }: { v: VistaPortal; t: Textos; compacto?: boolean }) {
  const n = v.paso
  const texto = n > 6 ? t.terminado : t.paso(n + 1, t.proceso[n])
  return (
    <section className={`pa-proceso${compacto ? ' is-compacto' : ''}`} aria-label={texto}>
      <ol>{t.proceso.map((s, i) => <li key={s} className={i < n ? 'ya' : i === n ? 'si' : undefined} aria-current={i === n ? 'step' : undefined}>{s}</li>)}</ol>
      <p className="pa-proceso__txt">{texto}</p>
    </section>
  )
}

// ── 1. Datos fiscales ──
function Datos({ v, t }: Ctx) {
  const router = useRouter()
  const d = v.datos!
  const [f, setF] = useState(d)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const tt = t.datos
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setEnviando(true); setError('')
    const r = await fetch(`/api/aceptar/${v.token}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    if (!r?.ok) { setEnviando(false); setError(tt.errores[j?.error] || tt.errores.otro); return }
    // Vuelve al enlace limpio: el servidor enseña ya el presupuesto.
    router.replace(window.location.pathname); router.refresh()
  }
  return <>
    <h1>{tt.titulo}</h1>
    <p className="pa-intro">{tt.sub}</p>
    <form className="pa-form" onSubmit={enviar}>
      <div className="pa-ancho"><div className="pa-tipo" role="group">
        {(['empresa', 'particular'] as const).map(k => <button key={k} type="button" aria-pressed={f.tipo === k} onClick={() => setF({ ...f, tipo: k })}>{tt[k]}</button>)}
      </div></div>
      <div className="pa-campo pa-ancho"><label htmlFor="d-nombre">{tt.nombre}</label><input id="d-nombre" required minLength={2} maxLength={200} autoComplete={f.tipo === 'empresa' ? 'organization' : 'name'} value={f.nombre} onChange={e => setF({ ...f, nombre: e.target.value })} /></div>
      <div className="pa-campo pa-ancho"><label htmlFor="d-dir">{tt.direccion}</label><textarea id="d-dir" required minLength={5} maxLength={500} rows={2} autoComplete="street-address" value={f.direccion} onChange={e => setF({ ...f, direccion: e.target.value })} /></div>
      <div className="pa-campo"><label htmlFor="d-pais">{tt.pais}</label>
        <select id="d-pais" value={f.pais} onChange={e => setF({ ...f, pais: e.target.value as typeof f.pais })}>{Object.entries(tt.paises).map(([k, s]) => <option key={k} value={k}>{s}</option>)}</select></div>
      <div className="pa-campo"><label htmlFor="d-nif">{tt.nif}</label><input id="d-nif" maxLength={40} required={f.pais === 'ES'} placeholder={f.pais === 'ES' ? '' : tt.opcional} value={f.nif} onChange={e => setF({ ...f, nif: e.target.value })} /></div>
      {error && <p className="pa-error pa-ancho" role="alert">{error}</p>}
      <div className="pa-ancho"><button className="pa-btn" disabled={enviando}>{enviando ? tt.guardando : tt.seguir}</button></div>
    </form>
  </>
}

// ── 2. Presupuesto ──
function Presupuesto({ v, t, fecha, din }: Ctx) {
  const router = useRouter()
  const q = v.propuesta!
  const tt = t.quote
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const aceptar = async () => {
    if (!acepto) { setError(tt.errores.casilla); return }
    setEnviando(true); setError('')
    const r = await fetch(`/api/aceptar/${v.token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: q.quien, acepto }) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    if (!r?.ok) { setEnviando(false); setError(tt.errores[j?.error] || tt.errores.otro); return }
    router.refresh()
  }
  return <>
    <h1>{tt.titulo}</h1>
    {q.caduca && <p className="pa-intro">{tt.valido(fecha(q.caduca))}</p>}
    <dl className="pa-cifras">
      <div><dt>{tt.precio}</dt><dd className="pa-grande">{q.precio ? din(q.precio) : `${din(q.tarifa || 0)}${tt.dia}`}</dd><dd className="pa-peq">{q.sinIva ? tt.sinIva : tt.masIva}</dd></div>
      {q.precio && <div><dt>{tt.pago}</dt><dd>{tt.mitades}</dd></div>}
      {q.plazo && <div><dt>{tt.plazo}</dt><dd>{q.plazo}</dd></div>}
    </dl>
    {q.incluye.length > 0 && <ul className="pa-incl">{q.incluye.map((x, i) => <li key={i}>{x}</li>)}</ul>}
    {q.mas.length > 0 && (
      <details className="pa-mas"><summary>{tt.todo}</summary>
        {q.mas.map(([titulo, l]) => <div key={titulo}><b>{titulo}</b><ul>{l.map((x, i) => <li key={i}>{x}</li>)}</ul></div>)}
      </details>
    )}
    <div className="pa-aceptar">
      <label className="pa-casilla"><input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} /><span>{tt.acepto(q.terminos)}</span></label>
      {error && <p className="pa-error" role="alert">{error}</p>}
      <div className="pa-fila">
        <button type="button" className="pa-btn" disabled={enviando || !acepto} onClick={aceptar}>{enviando ? tt.enviando : tt.aceptar}</button>
        <span className="pa-tenue">{tt.como(q.quien)} <a href="?paso=datos">{tt.editar}</a></span>
      </div>
    </div>
  </>
}

// ── 2b. Aceptado: la factura del pago 1 y cómo pagar ──
function Aceptado({ v, t, fecha, din }: Ctx) {
  const tt = t.aceptado
  const f = v.pago1
  return <>
    <Refrescar rapido={v.refrescoRapido || v.preparando} />
    <div className="pa-ok"><Ic k="check" /></div>
    <h1>{tt.titulo}</h1>
    <p className="pa-intro">{f ? tt.sub : tt.preparando}</p>
    {f && (
      <section className="pa-factura">
        <div className="pa-fila pa-entre"><span className="pa-tenue">{f.numero}{f.vence ? ` · ${tt.vence(fecha(f.vence))}` : ''}</span><span className={`pa-tag ${f.estado === 'pagada' ? 'ok' : 'aviso'}`}>{f.estado === 'pagada' ? t.pagada : t.porPagar}</span></div>
        <p className="pa-importe">{din(f.total, f.moneda)}</p>
        {v.comoPagar && <ComoPagar texto={v.comoPagar} t={t} referencia={f.numero} />}
        {f.pdf && <div className="pa-fila"><a className="pa-btn pa-btn--sec pa-btn--peq" href={f.pdf} download>{tt.pdf}</a></div>}
      </section>
    )}
    <div className="pa-fila" style={{ marginTop: 26 }}><a className="pa-btn" href="?ver=app">{tt.proyecto} →</a></div>
  </>
}

// Las instrucciones de pago (texto libre de Joel), con «Copiar» en las líneas que llevan números (cuenta, ruta).
function ComoPagar({ texto, t, referencia }: { texto: string; t: Textos; referencia?: string | null }) {
  const [copiado, setCopiado] = useState('')
  const copiar = async (s: string) => { await navigator.clipboard.writeText(s).catch(() => {}); setCopiado(s); setTimeout(() => setCopiado(''), 1400) }
  const filas = texto.split('\n').map(l => l.trim())
  return (
    <div className="pa-pagar">
      {filas.map((l, i) => {
        if (!l) return <span key={i} className="pa-hueco" />
        const num = l.match(/([A-Z]{2}\d{2}[\d ]{10,}|\d{6,})/)?.[1]?.replace(/\s/g, '')
        return <p key={i}>{l}{num && <button type="button" className="pa-copiar" onClick={() => copiar(num)}>{copiado === num ? t.aceptado.copiado : t.aceptado.copiar}</button>}</p>
      })}
      {referencia && <p className="pa-tenue">{t.aceptado.ref(referencia)} <button type="button" className="pa-copiar" onClick={() => copiar(referencia)}>{copiado === referencia ? t.aceptado.copiado : t.aceptado.copiar}</button></p>}
    </div>
  )
}

// ── 3. Dashboard ──
const PESTANAS = [['inicio', 'inicio'], ['review', 'review'], ['files', 'files'], ['facturas', 'facturas'], ['datos', 'datos']] as const
type Pestana = typeof PESTANAS[number][0]

function App(c: Ctx) {
  const { v, t } = c
  const [tab, setTab] = useState<Pestana>('inicio')
  // La pestaña va en el hash (#invoices…) para que «Atrás» y los enlaces funcionen.
  useEffect(() => {
    const leer = () => { const h = window.location.hash.slice(1); if (PESTANAS.some(([k]) => k === h)) setTab(h as Pestana); else setTab('inicio') }
    leer(); window.addEventListener('hashchange', leer); return () => window.removeEventListener('hashchange', leer)
  }, [])
  const ir = (k: Pestana) => { window.location.hash = k === 'inicio' ? '' : k; setTab(k); window.scrollTo({ top: 0 }) }
  const badge = (k: Pestana) => (k === 'review' && v.accesos[1].aviso) || (k === 'facturas' && v.accesos[3].aviso)
  const estado = v.paso > 6 ? t.terminado : t.proceso[v.paso]
  const vista = { inicio: <Inicio {...c} ir={ir} />, review: <Review {...c} />, files: <Files {...c} />, facturas: <Facturas {...c} />, datos: <DatosTab {...c} /> }[tab]
  return (
    <div className="pa-app">
      <Refrescar rapido={v.refrescoRapido} />
      <aside className="pa-lado">
        <Logo />
        <div className="pa-proyecto"><b>{v.titulo}</b></div>
        <nav className="pa-nav">{PESTANAS.map(([k, i]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => ir(k)}><Ic k={i} />{t.nav[k]}{badge(k) && <span className="pa-badge">1</span>}</button>)}</nav>
        <div className="pa-contacto"><span className="pa-avatar">JS</span><span>Joel Schneider<small><a href={`mailto:${v.contacto}`}>{v.contacto}</a></small></span></div>
      </aside>
      <main className="pa-cont">
        <div className="pa-movil-top"><Logo /><a className="pa-avatar" href={`mailto:${v.contacto}`} aria-label={v.contacto}>JS</a></div>
        <header className="pa-cab"><h1>{tab === 'inicio' ? v.titulo : t.nav[tab]}</h1><span className="pa-estado">{estado}</span></header>
        <Proceso v={v} t={t} />
        {vista}
        <p className="pa-pie-app"><a className="pa-firma" href="https://joelschneider.io/" target="_blank" rel="noopener">{t.firma}</a></p>
      </main>
      <nav className="pa-abajo">{PESTANAS.map(([k, i]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => ir(k)}><Ic k={i} />{t.nav[k]}{badge(k) && <span className="pa-badge" />}</button>)}</nav>
    </div>
  )
}

function Accesos({ v, t, din, ir }: Ctx & { ir: (k: Pestana) => void }) {
  const sub = (s: string) => {
    if (s === 'facturasDebe') return t.sub.facturasDebe(din(v.resumen?.debe || v.pagos.filter(x => x.estado === 'debe').reduce((a, x) => a + x.total, 0)))
    if (s.startsWith('facturasPagadas:')) return t.sub.facturasPagadas(Number(s.split(':')[1]))
    return (t.sub as Record<string, unknown>)[s] as string ?? s
  }
  return (
    <div className="pa-accesos">
      {v.accesos.map(a => {
        const on = a.clave === 'facturas' || !!a.href
        const cls = `pa-acceso${on ? '' : ' is-off'}${a.aviso ? ' is-aviso' : ''}`
        const dentro = <><span className="pa-acceso__ic"><Ic k={a.clave} /></span>{a.href && <span className="pa-acceso__flecha"><Ic k="flecha" /></span>}<span><b>{t.acceso[a.clave]}</b><small>{sub(a.sub)}</small></span></>
        if (a.clave === 'facturas') return <button key={a.clave} type="button" className={cls} onClick={() => ir('facturas')}>{dentro}</button>
        return a.href ? <a key={a.clave} className={cls} href={a.href} target="_blank" rel="noopener noreferrer">{dentro}</a> : <div key={a.clave} className={cls} aria-disabled="true">{dentro}</div>
      })}
    </div>
  )
}

function Inicio(c: Ctx & { ir: (k: Pestana) => void }) {
  const { v, t, fecha } = c
  const a = v.ahora
  const [titulo, texto] = a ? t.ahora[a.clave] : ['', '']
  const txt = typeof texto === 'function' ? texto(a?.n || '1') : texto
  const b = a?.boton
  return <>
    <Accesos {...c} />
    <div className="pa-rej">
      <div className="pa-col">
        {a && (
          <section className="pa-ahora" aria-live="polite">
            <h2>{titulo}</h2>{txt && <p>{txt}</p>}
            {b && <div className="pa-fila">{b.href ? <a className="pa-btn" href={b.href} target="_blank" rel="noopener noreferrer">{t.boton[b.clave]} →</a> : <button type="button" className="pa-btn" onClick={() => c.ir('facturas')}>{t.boton[b.clave]} →</button>}</div>}
          </section>
        )}
        {v.nota && <section className="pa-card"><h3>{t.nota}</h3><div className="pa-nota"><span className="pa-avatar">JS</span><p>{v.nota.texto}{v.nota.fecha && <small>{fecha(v.nota.fecha)}</small>}</p></div></section>}
        {v.pendientes.length > 0 && v.paso < 6 && (
          <section className="pa-card"><h3>{t.todo}<small>{v.pendientes.filter(x => x.hecho).length}/{v.pendientes.length}</small></h3>
            <ul className="pa-check">{v.pendientes.map((x, i) => <li key={i} className={x.hecho ? 'hecho' : undefined}><span className="pa-o">{x.hecho ? '✓' : ''}</span><span>{x.texto}</span></li>)}</ul></section>
        )}
      </div>
      <div className="pa-col">
        <section className="pa-card"><h3>{t.proximas}</h3>
          {v.proximas.length ? <ul className="pa-fechas">{v.proximas.map((f, i) => {
            const d = new Date(`${f.fecha}T12:00:00`)
            return <li key={i}><span className="pa-dia"><small>{d.toLocaleDateString(v.idioma === 'en' ? 'en-US' : 'es-ES', { month: 'short', timeZone: 'Europe/Madrid' }).replace('.', '').toUpperCase()}</small><b>{d.getDate()}</b></span><span>{f.clave ? (t as unknown as Record<string, string>)[f.clave] : f.texto}</span></li>
          })}</ul> : <p className="pa-tenue">{t.nada}</p>}
        </section>
      </div>
    </div>
  </>
}

function Review({ v, t, fecha }: Ctx) {
  const como = <section className="pa-card"><h3>{t.como}</h3><ol className="pa-como">{t.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol></section>
  if (!v.rondas.length) return <div className="pa-rej"><div className="pa-col"><section className="pa-ahora"><h2>{t.sinRevision[0]}</h2><p>{t.sinRevision[1]}</p>
    {v.enlaces.revision && <div className="pa-fila"><a className="pa-btn" href={v.enlaces.revision} target="_blank" rel="noopener noreferrer">{t.boton.revision} ↗</a></div>}</section></div><div className="pa-col">{como}</div></div>
  return (
    <div className="pa-rej"><div className="pa-col">
      {v.enlaces.revision && v.paso < 6 && <section className="pa-ahora"><h2>{t.acceso.review}</h2><div className="pa-fila"><a className="pa-btn" href={v.enlaces.revision} target="_blank" rel="noopener noreferrer">{t.boton.revision} ↗</a></div></section>}
      <section className="pa-card"><h3>{t.rondas}</h3><ul className="pa-rondas">
        {v.rondas.map(r => <li key={r.ronda}><span className="pa-r">{r.ronda}</span><span><b>{t.abierta(fecha(r.abierta_en))}</b><small>{t.notas(r.comentarios)}</small></span><span className={`pa-tag ${r.estado === 'cerrada' ? 'ok' : r.estado === 'abierta' ? 'aviso' : ''}`}>{t.ronda[r.estado]}</span></li>)}
      </ul></section></div><div className="pa-col">{como}</div></div>
  )
}

function Files({ v, t }: Ctx) {
  const l: [string, string, string, string | null, boolean][] = [
    ['drive', t.acceso.drive, t.fDrive, v.enlaces.drive, true],
    ['review', t.acceso.review, t.fReview, v.enlaces.revision, true],
    ['web', t.acceso.web, v.enlaces.dominio || t.fWeb, v.enlaces.web, true],
    ['doc', t.fQuote, t.fQuoteSub, v.enlaces.presupuesto, false],
    ['doc', t.fTerms, '', v.enlaces.terminos, true],
  ]
  return <section className="pa-card"><h3>{t.files}</h3><ul className="pa-archivos">
    {l.map(([k, titulo, sub, href, fuera]) => <li key={titulo} className={href ? undefined : 'is-off'}>
      {href ? <a href={href} {...(fuera ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><span className="pa-arch-ic"><Ic k={k} /></span><span><b>{titulo}</b>{sub && <small>{sub}</small>}</span><span className="pa-tenue">↗</span></a>
        : <div><span className="pa-arch-ic"><Ic k={k} /></span><span><b>{titulo}</b><small>{t.luego}</small></span></div>}
    </li>)}
  </ul></section>
}

function Facturas({ v, t, fecha, din }: Ctx) {
  const fila = (x: FilaPago) => (
    <tr key={x.n}>
      <td>{x.numero || (x.n === 1 ? t.pago1 : t.pago2)}<small>{x.numero ? `${x.n === 1 ? t.pago1 : t.pago2}${x.fecha ? ` · ${fecha(x.fecha)}` : ''}` : x.n === 2 ? t.alLanzar : ''}</small></td>
      <td><span className={`pa-tag ${x.estado === 'pagada' ? 'ok' : x.estado === 'debe' ? 'aviso' : ''}`}>{x.estado === 'pagada' ? t.pagada : x.estado === 'debe' ? t.porPagar : t.aun}</span></td>
      <td className="pa-der">{din(x.total, x.moneda)}</td>
      <td className="pa-der">{x.pdf && <a className="pa-tenue" href={x.pdf} download>PDF</a>}</td>
    </tr>
  )
  const debe = v.pagos.find(x => x.estado === 'debe')
  return <>
    {v.resumen && <div className="pa-resumen">
      <div className="pa-card"><span className="pa-lbl">{t.total}</span><b>{din(v.resumen.total)}</b></div>
      <div className="pa-card"><span className="pa-lbl">{t.pagado}</span><b>{din(v.resumen.pagado)}</b></div>
      <div className={`pa-card${v.resumen.debe ? ' is-aviso' : ''}`}><span className="pa-lbl">{t.debe}</span><b>{din(v.resumen.debe)}</b></div>
    </div>}
    <div className="pa-rej"><div className="pa-col"><section className="pa-card"><table className="pa-tabla"><thead><tr><th>{t.factura}</th><th>{t.estado}</th><th className="pa-der">{t.importe}</th><th /></tr></thead><tbody>{v.pagos.map(fila)}</tbody></table></section></div>
      {v.comoPagar && <div className="pa-col"><section className="pa-card"><h3>{t.comoPagar}</h3><ComoPagar texto={v.comoPagar} t={t} referencia={debe?.numero} /></section></div>}</div>
  </>
}

function DatosTab({ v, t, fecha }: Ctx) {
  return <div className="pa-rej"><div className="pa-col">
    <section className="pa-card"><h3>{t.facturacion}</h3>
      {v.cliente && <p className="pa-dato">{[v.cliente.nombre, v.cliente.identificador, v.cliente.direccion].filter(Boolean).join('\n')}</p>}
      <p className="pa-tenue" style={{ marginTop: 12 }}>{t.cambiar} <a href={`mailto:${v.contacto}`}>{v.contacto}</a></p></section>
    <section className="pa-card"><h3>{t.presupuesto}</h3>
      {v.aceptado && <p className="pa-dato">{t.aceptadoPor(v.aceptado.nombre, fecha(v.aceptado.fecha, true))}</p>}
      <div className="pa-fila"><a className="pa-btn pa-btn--sec pa-btn--peq" href={v.enlaces.presupuesto}>{t.verPresupuesto}</a><a className="pa-btn pa-btn--sec pa-btn--peq" href={v.enlaces.terminos} target="_blank" rel="noopener noreferrer">{t.terminos}</a></div></section>
  </div><div className="pa-col"><section className="pa-card"><h3>{t.contacto}</h3><div className="pa-nota"><span className="pa-avatar">JS</span><p>Joel Schneider<small><a href={`mailto:${v.contacto}`}>{v.contacto}</a></small></p></div></section></div></div>
}
