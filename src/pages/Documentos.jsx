import { useEffect, useState } from 'react'
import { useStore, update, colabById } from '../store.js'
import { DOCS, FRENTES, docsDaFrente } from '../lib/documentos.js'
import { br } from '../lib/datas.js'
import { Link, Vazio, avisar } from '../components/ui.jsx'

export default function Documentos() {
  const s = useStore()
  useEffect(() => {
    const f = new URLSearchParams(window.location.hash.split('?')[1] || '').get('f')
    if (f) document.getElementById('frente-' + f)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])
  return (
    <div className="pagina">
      <div className="sobretitulo">Documentos</div>
      <h1 className="titulo">O que você precisa gerar hoje?</h1>
      <p className="muted">Preencha, veja o documento pronto na hora e baixe em PDF ou imprima. Tudo fica salvo no seu histórico.</p>
      <div className="chips">
        {FRENTES.map((f) => (
          <a key={f.id} className="chip" href={'#/documentos?f=' + f.id} onClick={(e) => { e.preventDefault(); document.getElementById('frente-' + f.id)?.scrollIntoView({ behavior: 'smooth' }) }}>{f.nome}</a>
        ))}
      </div>
      {FRENTES.map((f, i) => (
        <section key={f.id} id={'frente-' + f.id} className="frente-sec">
          <div className="frente-cab">
            <span className="frente-n">0{i + 1}</span>
            <div>
              <h2>{f.nome}</h2>
              <small className="muted">{f.desc}</small>
            </div>
          </div>
          <div className="grade-docs">
            {docsDaFrente(f.id).map((d) => {
              const n = s.documentos.filter((x) => x.tipo === d.id).length
              return (
                <Link key={d.id} to={'/doc/' + d.id} className="card doc-card">
                  <div className="doc-card-topo">
                    <span className="doc-icone" aria-hidden>{d.icone}</span>
                    <span className="tempo">◷ {d.tempo}</span>
                  </div>
                  <b>{d.titulo}</b>
                  <small className="muted">{d.resumo}</small>
                  <div className="doc-card-rodape">
                    <small>{d.porColab ? '☺ por colaborador' : '▤ da empresa'}</small>
                    {n > 0 && <span className="selo-ok">{n} gerado{n > 1 ? 's' : ''}</span>}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

export function MeusDocumentos() {
  const s = useStore()
  const [filtro, setFiltro] = useState('')
  const [frente, setFrente] = useState('')
  const docs = [...s.documentos]
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .filter((d) => !frente || DOCS[d.tipo]?.frente === frente)
    .filter((d) => !filtro || (d.titulo + ' ' + (colabById(s, d.colabId)?.nome || '')).toLowerCase().includes(filtro.toLowerCase()))

  const apagar = (d) => {
    if (!confirm(`Apagar "${d.titulo}"? Isso também remove a ocorrência disciplinar ligada a ele.`)) return
    update((st) => ({ documentos: st.documentos.filter((x) => x.id !== d.id), ocorrencias: st.ocorrencias.filter((o) => o.docId !== d.id) }))
    avisar('Documento apagado.')
  }

  return (
    <div className="pagina">
      <div className="sobretitulo">Documentos</div>
      <h1 className="titulo">Meus documentos</h1>
      <div className="filtros">
        <input className="busca" placeholder="Buscar por título ou colaborador" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        <select value={frente} onChange={(e) => setFrente(e.target.value)}>
          <option value="">Todas as frentes</option>
          {FRENTES.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
        </select>
      </div>
      {!docs.length ? (
        <Vazio titulo="Nenhum documento ainda" acao={<Link className="btn" to="/documentos">Gerar o primeiro</Link>}>
          Os documentos que você gerar aparecem aqui, prontos para abrir de novo, editar ou imprimir.
        </Vazio>
      ) : (
        <div className="lista">
          {docs.map((d) => (
            <div key={d.id} className="linha">
              <span className="doc-icone" aria-hidden>{DOCS[d.tipo]?.icone}</span>
              <div className="linha-texto">
                <b>{d.titulo}</b>
                <small className="muted">{DOCS[d.tipo]?.titulo}{d.colabId ? ` · ${colabById(s, d.colabId)?.nome || 'ex-colaborador'}` : ''} · {br(d.data)}</small>
              </div>
              <Link className="btn sec pequeno" to={`/doc/${d.tipo}/${d.id}`}>Abrir</Link>
              <button className="btn-icone" aria-label="Apagar" onClick={() => apagar(d)}>🗑</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
