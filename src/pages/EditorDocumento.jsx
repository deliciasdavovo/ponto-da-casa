import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, update, uid, ativos, colabById, cargoById, getState } from '../store.js'
import { DOCS, valoresIniciais, medidaSugerida } from '../lib/documentos.js'
import { iso, fromIso, addDays, br } from '../lib/datas.js'
import { blocosDoColab, blocoValeEm, statusBloco } from '../lib/rotina.js'
import { EditorLista, Link, avisar, navegar } from '../components/ui.jsx'

function pctRotinaMes(s, colab, chaveM) {
  if (!colab || !chaveM) return null
  const [y, m] = chaveM.split('-').map(Number)
  let d = new Date(y, m - 1, 1)
  const hoje = iso()
  let total = 0, feitas = 0
  while (d.getMonth() === m - 1 && iso(d) <= hoje) {
    for (const b of blocosDoColab(s, colab).filter((b) => b.periodo === 'dia' && blocoValeEm(b, d))) {
      total++
      if (statusBloco(s, b, colab.id, d) === 'feito') feitas++
    }
    d = addDays(d, 1)
  }
  return total ? Math.round((feitas / total) * 100) : null
}

export function CampoEmpresa() {
  const e = useStore((s) => s.empresa)
  const set = (k) => (ev) => update((s) => ({ empresa: { ...s.empresa, [k]: ev.target.value } }))
  return (
    <div className="campos-grid">
      <p className="ajuda span2">Esses dados aparecem no cabeçalho de todos os documentos. Você preenche uma vez só.</p>
      <label className="campo"><span>Razão social</span><input value={e.razao} onChange={set('razao')} placeholder="Empresa Ltda" /></label>
      <label className="campo"><span>Nome fantasia</span><input value={e.fantasia} onChange={set('fantasia')} /></label>
      <label className="campo"><span>CNPJ</span><input value={e.cnpj} onChange={set('cnpj')} placeholder="00.000.000/0001-00" /></label>
      <label className="campo"><span>Cidade / UF</span><input value={e.cidade} onChange={set('cidade')} placeholder="São Paulo/SP" /></label>
      <label className="campo span2"><span>Endereço</span><input value={e.endereco} onChange={set('endereco')} /></label>
      <label className="campo"><span>Responsável</span><input value={e.responsavel} onChange={set('responsavel')} /></label>
      <label className="campo"><span>Cargo do responsável</span><input value={e.cargoResponsavel} onChange={set('cargoResponsavel')} /></label>
    </div>
  )
}

function Campo({ c, d, setD, s }) {
  const v = d[c.k]
  const set = (val) => setD((x) => ({ ...x, [c.k]: val }))
  const rotulo = c.label && <span>{c.label}{c.obrig && <em className="obrig"> *</em>}</span>
  const ajuda = c.ajuda && <small className="ajuda">{c.ajuda}</small>
  switch (c.tipo) {
    case 'empresa': return <CampoEmpresa />
    case 'static': return <div className="campo span2">{rotulo}<div className="nota-info">{c.texto}</div></div>
    case 'textarea': return <label className="campo span2">{rotulo}<textarea rows={4} value={v || ''} onChange={(e) => set(e.target.value)} />{ajuda}</label>
    case 'list': return <div className="campo span2">{rotulo}<EditorLista valor={v || []} aoMudar={set} />{ajuda}</div>
    case 'select':
      return (
        <label className="campo">{rotulo}
          <select value={v || ''} onChange={(e) => set(e.target.value)}>
            <option value="">Selecione…</option>
            {c.opcoes.map((o) => <option key={o}>{o}</option>)}
          </select>{ajuda}
        </label>
      )
    case 'radio':
      return (
        <div className="campo span2">{rotulo}
          <div className="radios">
            {c.opcoes.map((o) => (
              <label key={o} className={'radio' + (v === o ? ' marcado' : '')}>
                <input type="radio" checked={v === o} onChange={() => set(o)} />{o}
              </label>
            ))}
          </div>{ajuda}
        </div>
      )
    case 'colab':
      return (
        <label className="campo">{rotulo}
          <select value={v || ''} onChange={(e) => set(e.target.value)}>
            <option value="">Selecione o colaborador…</option>
            {ativos(s).map((x) => <option key={x.id} value={x.id}>{x.nome}{x.cargoId ? ` — ${cargoById(s, x.cargoId)?.nome || ''}` : ''}</option>)}
          </select>
          {!ativos(s).length && <small className="ajuda">Cadastre a equipe primeiro em <Link to="/equipe">Equipe</Link>.</small>}
        </label>
      )
    case 'cargo':
      return (
        <label className="campo">{rotulo}
          <select value={v || ''} onChange={(e) => {
            const cargo = cargoById(s, e.target.value)
            setD((x) => {
              const nx = { ...x, [c.k]: e.target.value }
              // pré-preenche campos que vêm do cargo
              for (const p of DOCS[x.__tipo].passos) for (const f of p.campos) if (f.deCargo && cargo) nx[f.k] = Array.isArray(cargo[f.deCargo]) ? [...cargo[f.deCargo]] : cargo[f.deCargo] || ''
              return nx
            })
          }}>
            <option value="">Selecione o cargo…</option>
            {s.cargos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
          </select>
          {!s.cargos.length && <small className="ajuda">Crie cargos em <Link to="/cargos">Cargos e rotinas</Link>.</small>}
        </label>
      )
    case 'checks':
      return (
        <div className="campo span2">{rotulo}
          <div className="checks-form">
            {c.itens.map((t, i) => (
              <label key={i} className={'check' + (v?.[i] ? ' marcado' : '')}>
                <input type="checkbox" checked={!!v?.[i]} onChange={(e) => set({ ...(v || {}), [i]: e.target.checked })} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </div>
      )
    case 'notas':
      return (
        <div className="campo span2">{rotulo}{ajuda}
          <div className="notas-form">
            {c.itens.map((t, i) => (
              <div key={i} className="nota-linha">
                <span>{i + 1}. {t}</span>
                <div className="nota-botoes">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} className={Number(v?.[i]) === n ? 'sel' : ''} onClick={() => set({ ...(v || {}), [i]: n })} aria-label={`${t}: nota ${n}`}>{n}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    case 'perguntas':
      return (
        <div className="campo span2">
          {c.itens.map((q, i) => (
            <div key={i} className="pergunta">
              <b>{i + 1}. {q}</b>
              <textarea rows={2} value={d['r' + i] || ''} placeholder="Resumo da resposta" onChange={(e) => setD((x) => ({ ...x, ['r' + i]: e.target.value }))} />
              <div className="sinais">
                {[['verde', 'Sinal verde'], ['atencao', 'Atenção'], ['vermelho', 'Sinal vermelho']].map(([k, r]) => (
                  <button type="button" key={k} className={'sinal-btn ' + k + (d['s' + i] === k ? ' sel' : '')} onClick={() => setD((x) => ({ ...x, ['s' + i]: x['s' + i] === k ? '' : k }))}>{r}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )
    default:
      return (
        <label className="campo">{rotulo}
          <input type={c.tipo === 'number' ? 'number' : c.tipo || 'text'} value={v ?? ''} placeholder={c.placeholder}
            onChange={(e) => set(c.tipo === 'number' ? e.target.value : e.target.value)} />{ajuda}
        </label>
      )
  }
}

function PainelDisciplina({ s, d, tipo, setD }) {
  const [gravidade, setGravidade] = useState('leve')
  if (!d.colabId) return <div className="nota-info">Escolha o colaborador para ver o histórico e a medida indicada.</div>
  const sug = medidaSugerida(s.ocorrencias.filter((o) => o.docId !== d.__id), d.colabId, gravidade)
  const igual = sug.doc === tipo
  return (
    <div className={'sugestao' + (igual ? ' ok' : ' alerta')}>
      <div className="sugestao-topo">
        <b>O app indica: {sug.nome}</b>
        <select value={gravidade} onChange={(e) => setGravidade(e.target.value)} aria-label="Gravidade">
          <option value="leve">Falta leve</option>
          <option value="media">Falta média</option>
          <option value="grave">Falta grave</option>
        </select>
      </div>
      <small>{sug.motivo}</small>
      {sug.alerta && <small className="erro">{sug.alerta}</small>}
      {!igual && (
        <button className="btn sec pequeno" onClick={() => {
          sessionStorage.setItem('pdc:rascunho', JSON.stringify({ colabId: d.colabId, descricao: d.descricao, norma: d.norma, data: d.data }))
          navegar(`/doc/${sug.doc}`)
        }}>Usar {sug.nome.toLowerCase()} →</button>
      )}
    </div>
  )
}

export default function EditorDocumento({ tipo, docId }) {
  const s = useStore()
  const def = DOCS[tipo]
  const existente = docId ? s.documentos.find((x) => x.id === docId) : null
  const [d, setD] = useState(() => {
    if (existente) return { ...existente.dados, __tipo: tipo, __id: existente.id }
    const base = valoresIniciais(tipo, { cultura: s.cultura })
    const colab = new URLSearchParams(window.location.hash.split('?')[1] || '').get('colab')
    if (colab) base.colabId = colab
    try {
      const r = JSON.parse(sessionStorage.getItem('pdc:rascunho') || 'null')
      if (r) { Object.assign(base, Object.fromEntries(Object.entries(r).filter(([, v]) => v))); sessionStorage.removeItem('pdc:rascunho') }
    } catch { /* ignora */ }
    return { ...base, __tipo: tipo }
  })
  const [passo, setPasso] = useState(0)
  const [erros, setErros] = useState([])
  const salvoRef = useRef(!!existente)
  const previewRef = useRef(null)

  const colab = colabById(s, d.colabId)
  const ctx = useMemo(() => ({
    empresa: s.empresa, cultura: s.cultura, colab, cargo: colab ? cargoById(s, colab.cargoId) : null,
    cargoSel: cargoById(s, d.cargoId), ocorrencias: s.ocorrencias, docId: d.__id,
    rotinaMes: tipo === 'avaliacao' ? pctRotinaMes(s, colab, d.mes) : null,
  }), [s, colab, d.cargoId, d.__id, d.mes, tipo])

  const html = useMemo(() => (def ? def.render(d, ctx) : ''), [def, d, ctx])

  // salvamento automático depois do primeiro salvar
  useEffect(() => {
    if (!salvoRef.current || !d.__id) return
    const t = setTimeout(() => salvar(true), 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d])

  if (!def) return <div className="pagina"><p>Documento não encontrado.</p><Link to="/documentos">Voltar</Link></div>

  const obrigatorios = def.passos.flatMap((p) => p.campos).filter((c) => c.obrig)
  const faltando = obrigatorios.filter((c) => !d[c.k] || (Array.isArray(d[c.k]) && !d[c.k].length))

  function salvar(silencioso = false) {
    if (faltando.length) {
      setErros(faltando.map((c) => c.label))
      if (!silencioso) avisar('Preencha os campos obrigatórios.')
      return null
    }
    setErros([])
    const st = getState()
    const ctxAtual = { ...ctx, colab: colabById(st, d.colabId), cargoSel: cargoById(st, d.cargoId) }
    const id = d.__id || uid()
    const { __tipo, __id, ...dados } = d
    const titulo = def.tituloDoc ? def.tituloDoc(dados, ctxAtual) : `${def.titulo}${ctxAtual.colab ? ' — ' + ctxAtual.colab.nome : ''}`
    const data = dados.data || iso()
    update((s0) => {
      const antigo = s0.documentos.find((x) => x.id === id)
      const doc = { id, tipo, titulo, colabId: dados.colabId || null, data, dados, criadoEm: antigo?.criadoEm || new Date().toISOString(), atualizadoEm: new Date().toISOString() }
      const out = { documentos: antigo ? s0.documentos.map((x) => (x.id === id ? doc : x)) : [...s0.documentos, doc] }
      if (def.ocorrencia) {
        const oc = { id: 'oc-' + id, docId: id, colabId: dados.colabId, tipo: def.ocorrencia, data, descricao: dados.descricao || dados.assunto || '' }
        out.ocorrencias = [...s0.ocorrencias.filter((o) => o.docId !== id), oc]
      }
      if (def.aoSalvar) Object.assign(out, def.aoSalvar(dados)({ ...s0, ...out }))
      return out
    })
    if (!d.__id) {
      salvoRef.current = true
      setD((x) => ({ ...x, __id: id }))
      window.location.replace(`#/doc/${tipo}/${id}`)
    }
    if (!silencioso) avisar('Documento salvo ✓')
    return id
  }

  const imprimir = () => {
    if (salvar(true) === null) { avisar('Preencha os campos obrigatórios antes de imprimir.'); return }
    setTimeout(() => window.print(), 50)
  }

  const abrirNovaAba = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const css = [...document.querySelectorAll('style, link[rel=stylesheet]')].map((n) => n.outerHTML).join('')
    w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${def.titulo}</title>${css}</head><body class="aba-doc"><div class="doc-papel">${html}</div></body></html>`)
    w.document.close()
  }

  const passos = def.passos
  const atual = passos[passo]

  return (
    <div className="pagina editor">
      <div className="editor-form">
        <Link to="/documentos" className="voltar">← Todos os documentos</Link>
        <div className="sobretitulo">{({ fundacao: 'Fundação', contratacao: 'Contratação', disciplina: 'Disciplina', desempenho: 'Desempenho' })[def.frente]}</div>
        <h1 className="titulo">{def.titulo}</h1>
        <p className="muted">{def.resumo}</p>

        {passos.length > 1 && (
          <ol className="stepper">
            {passos.map((p, i) => (
              <li key={i} className={i < passo ? 'feito' : i === passo ? 'atual' : ''}>
                <button onClick={() => setPasso(i)}><span>{i < passo ? '✓' : i + 1}</span>{p.titulo}</button>
              </li>
            ))}
          </ol>
        )}

        {def.disciplinar && <PainelDisciplina s={s} d={d} tipo={tipo} setD={setD} />}

        <div className="card form-card">
          {passos.length > 1 && <h2 className="form-titulo">{atual.titulo}</h2>}
          <div className="campos-grid">
            {atual.campos.map((c, i) => <Campo key={c.k || i} c={c} d={d} setD={setD} s={s} />)}
          </div>
          {def.disciplinar && d.colabId && (
            <details className="historico">
              <summary>Histórico disciplinar de {colab?.nome}</summary>
              {s.ocorrencias.filter((o) => o.colabId === d.colabId && o.docId !== d.__id).sort((a, b) => b.data.localeCompare(a.data)).map((o) => (
                <div key={o.id} className="hist-linha"><b>{br(o.data)}</b> {o.tipo} — {o.descricao}</div>
              ))}
              {!s.ocorrencias.some((o) => o.colabId === d.colabId && o.docId !== d.__id) && <small className="muted">Sem ocorrências anteriores.</small>}
            </details>
          )}
          {erros.length > 0 && <p className="erro">Faltam: {erros.join(', ')}.</p>}
          <div className="form-acoes">
            {passo > 0 && <button className="btn sec" onClick={() => setPasso(passo - 1)}>← Voltar</button>}
            <span className="flex1" />
            {passo < passos.length - 1
              ? <button className="btn" onClick={() => setPasso(passo + 1)}>Próximo →</button>
              : <button className="btn" onClick={() => salvar()}>{d.__id ? 'Salvo ✓' : 'Salvar documento'}</button>}
          </div>
        </div>
      </div>

      <div className="editor-preview">
        <div className="preview-barra">
          <span className="ao-vivo">● Pré-visualização ao vivo</span>
          {d.__id && <small className="muted">Salvamento automático</small>}
          <span className="flex1" />
          <button className="btn sec pequeno" onClick={abrirNovaAba}>Abrir em nova aba</button>
          <button className="btn pequeno" onClick={imprimir}>⤓ Baixar PDF / Imprimir</button>
        </div>
        <div className="preview-scroll">
          <div className="doc-papel" ref={previewRef} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </div>
  )
}
