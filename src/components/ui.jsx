import { useEffect, useRef, useState } from 'react'
import { iniciais } from '../lib/datas.js'

export function navegar(to) {
  window.location.hash = to
}

export function Link({ to, children, className, ...rest }) {
  return (
    <a href={'#' + to} className={className} {...rest}>
      {children}
    </a>
  )
}

export function Anel({ pct = 0, tamanho = 88, traco = 9, rotulo, sub, claro }) {
  const r = (tamanho - traco) / 2
  const c = 2 * Math.PI * r
  const off = c - (Math.min(100, Math.max(0, pct)) / 100) * c
  return (
    <div className="anel" style={{ width: tamanho, height: tamanho }}>
      <svg width={tamanho} height={tamanho}>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} strokeWidth={traco} className={claro ? 'anel-fundo claro' : 'anel-fundo'} fill="none" />
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} strokeWidth={traco} className="anel-valor" fill="none"
          strokeDasharray={c} strokeDashoffset={off} strokeLinecap="round" transform={`rotate(-90 ${tamanho / 2} ${tamanho / 2})`} />
      </svg>
      <div className="anel-texto">
        <b>{rotulo ?? `${pct}%`}</b>
        {sub && <small>{sub}</small>}
      </div>
    </div>
  )
}

export function Barra({ pct, tom }) {
  return (
    <div className="barra">
      <div className={'barra-valor ' + (tom || '')} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  )
}

export function Avatar({ nome, pequeno }) {
  return <span className={'avatar' + (pequeno ? ' pequeno' : '')}>{iniciais(nome)}</span>
}

export function Modal({ aberto, aoFechar, titulo, children, largo }) {
  useEffect(() => {
    if (!aberto) return
    const f = (e) => e.key === 'Escape' && aoFechar()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [aberto, aoFechar])
  if (!aberto) return null
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className={'modal' + (largo ? ' largo' : '')} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-topo">
          <h3>{titulo}</h3>
          <button className="btn-icone" onClick={aoFechar} aria-label="Fechar">✕</button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  )
}

/** Botão de "segure para marcar como feito" */
export function BotaoSegurar({ aoConcluir, children = 'Segure para marcar como feito', ms = 700 }) {
  const [prog, setProg] = useState(0)
  const timer = useRef(null)
  const inicio = useRef(0)
  const parar = () => {
    cancelAnimationFrame(timer.current)
    timer.current = null
    setProg(0)
  }
  const tick = () => {
    const p = Math.min(1, (performance.now() - inicio.current) / ms)
    setProg(p)
    if (p >= 1) {
      parar()
      if (navigator.vibrate) navigator.vibrate(30)
      aoConcluir()
    } else timer.current = requestAnimationFrame(tick)
  }
  const comecar = (e) => {
    e.preventDefault()
    inicio.current = performance.now()
    timer.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(timer.current), [])
  return (
    <button
      type="button"
      className="btn-segurar"
      onPointerDown={comecar}
      onPointerUp={parar}
      onPointerLeave={parar}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !timer.current && comecar(e)}
      onKeyUp={parar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="btn-segurar-fill" style={{ transform: `scaleX(${prog})` }} />
      <span className="btn-segurar-texto">{children}</span>
    </button>
  )
}

export function Abas({ valor, aoMudar, opcoes }) {
  return (
    <div className="abas" role="tablist">
      {opcoes.map((o) => (
        <button key={o.v} role="tab" aria-selected={valor === o.v} className={valor === o.v ? 'ativa' : ''} onClick={() => aoMudar(o.v)}>
          {o.r}
          {o.n ? <span className="abas-n">{o.n}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function Vazio({ titulo, children, acao }) {
  return (
    <div className="vazio">
      <b>{titulo}</b>
      {children && <p>{children}</p>}
      {acao}
    </div>
  )
}

export function Toast() {
  const [msg, setMsg] = useState('')
  useEffect(() => {
    const f = (e) => {
      setMsg(e.detail)
      clearTimeout(f.t)
      f.t = setTimeout(() => setMsg(''), 2400)
    }
    window.addEventListener('toast', f)
    return () => window.removeEventListener('toast', f)
  }, [])
  return msg ? <div className="toast" role="status">{msg}</div> : null
}

export const avisar = (m) => window.dispatchEvent(new CustomEvent('toast', { detail: m }))

export function EditorLista({ valor = [], aoMudar, placeholder = 'Escreva e tecle Enter' }) {
  const [novo, setNovo] = useState('')
  const add = () => {
    const t = novo.trim()
    if (!t) return
    aoMudar([...(valor || []), t])
    setNovo('')
  }
  return (
    <div className="editor-lista">
      {(valor || []).map((v, i) => (
        <div key={i} className="editor-lista-item">
          <input value={v} onChange={(e) => aoMudar(valor.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className="btn-icone" aria-label="Remover" onClick={() => aoMudar(valor.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div className="editor-lista-item">
        <input value={novo} placeholder={placeholder} onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" className="btn sec pequeno" onClick={add}>+ Adicionar</button>
      </div>
    </div>
  )
}
