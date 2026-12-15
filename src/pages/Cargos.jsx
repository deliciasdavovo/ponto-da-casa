import { useState } from 'react'
import { useStore, update, uid } from '../store.js'
import { TIPOS_BLOCO, PERIODOS, novoBloco } from '../lib/rotina.js'
import { DIAS_CURTOS } from '../lib/datas.js'
import { cargosExemplo } from '../lib/exemplo.js'
import { EditorLista, Link, Modal, Vazio, avisar, navegar } from '../components/ui.jsx'

export default function Cargos() {
  const s = useStore()
  const [nome, setNome] = useState('')
  const criar = (e) => {
    e.preventDefault()
    if (!nome.trim()) return
    const id = uid()
    update((st) => ({ cargos: [...st.cargos, { id, nome: nome.trim(), descricao: '', responsabilidades: [], naoFaz: [], blocos: [] }] }))
    navegar('/cargos/' + id)
  }
  return (
    <div className="pagina">
      <div className="sobretitulo"><span className="selo-pro">PRO</span> Gestão</div>
      <h1 className="titulo">Cargos</h1>
      <p className="muted">Você define o que cada cargo faz no dia, na semana e no mês. Monta uma vez, e cada colaborador vê a própria rotina no celular.</p>
      <div className="grade-docs">
        {s.cargos.map((c) => {
          const pessoas = s.colaboradores.filter((x) => x.cargoId === c.id && x.ativo !== false).length
          const n = (c.blocos || []).length
          return (
            <Link key={c.id} to={'/cargos/' + c.id} className="card doc-card">
              <b>{c.nome}</b>
              <small className="muted">{n} bloco{n !== 1 ? 's' : ''} · {pessoas} pessoa{pessoas !== 1 ? 's' : ''}</small>
              <div className="tags">
                {Object.keys(PERIODOS).map((p) => {
                  const k = (c.blocos || []).filter((b) => b.periodo === p && b.tipo !== 'regra').length
                  return k ? <span key={p} className="tag">{k} no {PERIODOS[p].toLowerCase()}</span> : null
                })}
                {!pessoas && <span className="tag alerta">Sem equipe</span>}
              </div>
            </Link>
          )
        })}
        <form className="card doc-card novo" onSubmit={criar}>
          <b>+ Novo cargo</b>
          <input placeholder="Ex.: Auxiliar de limpeza" value={nome} onChange={(e) => setNome(e.target.value)} />
          <button className="btn pequeno" disabled={!nome.trim()}>Criar</button>
        </form>
      </div>
    </div>
  )
}

function FormBloco({ inicial, aoSalvar, aoFechar, aoExcluir }) {
  const [b, setB] = useState(inicial)
  const set = (k, v) => setB((x) => ({ ...x, [k]: v }))
  const ok = b.titulo.trim() && (b.tipo !== 'meta' || Number(b.meta) > 0)
  return (
    <form className="form-bloco" onSubmit={(e) => { e.preventDefault(); ok && aoSalvar(b) }}>
      <label className="campo"><span>Título</span><input value={b.titulo} onChange={(e) => set('titulo', e.target.value)} autoFocus placeholder="Ex.: Montar a vitrine da manhã" /></label>
      <label className="campo"><span>Como fazer</span><textarea rows={2} value={b.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="O que se espera, em uma ou duas frases" /></label>

      <div className="campo"><span>Que tipo de bloco é?</span>
        <div className="tipos">
          {Object.entries(TIPOS_BLOCO).map(([k, t]) => (
            <button type="button" key={k} className={'tipo' + (b.tipo === k ? ' sel' : '')} onClick={() => set('tipo', k)}>
              <b>{t.icone} {t.nome}</b><small>{t.desc}</small>
            </button>
          ))}
        </div>
      </div>

      {(b.tipo === 'checklist' || b.tipo === 'roteiro') && (
        <div className="campo"><span>{b.tipo === 'checklist' ? 'Itens para conferir' : 'Passos, na ordem'}</span><EditorLista valor={b.itens} aoMudar={(v) => set('itens', v)} /></div>
      )}
      {b.tipo === 'meta' && (
        <div className="campos-grid">
          <label className="campo"><span>Alvo no período</span><input type="number" min="1" value={b.meta} onChange={(e) => set('meta', e.target.value)} /></label>
          <label className="campo"><span>Unidade</span><input value={b.unidade} onChange={(e) => set('unidade', e.target.value)} placeholder="unidades, bolos, R$…" /></label>
        </div>
      )}
      {b.tipo === 'metrica' && (
        <label className="campo"><span>Unidade</span><input value={b.unidade} onChange={(e) => set('unidade', e.target.value)} placeholder="unidades, R$, clientes…" /></label>
      )}

      {b.tipo !== 'regra' && (
        <>
          <div className="campo"><span>Quando</span>
            <div className="seg">
              {Object.entries(PERIODOS).map(([k, r]) => (
                <button type="button" key={k} className={b.periodo === k ? 'sel' : ''} onClick={() => set('periodo', k)}>{r}</button>
              ))}
            </div>
          </div>
          {b.periodo === 'dia' && (
            <div className="campo"><span>Em quais dias</span>
              <div className="dias">
                {DIAS_CURTOS.map((d, i) => (
                  <button type="button" key={i} className={b.dias.includes(i) ? 'sel' : ''} aria-pressed={b.dias.includes(i)}
                    onClick={() => set('dias', b.dias.includes(i) ? b.dias.filter((x) => x !== i) : [...b.dias, i].sort())}>{d}</button>
                ))}
              </div>
            </div>
          )}
          {b.periodo === 'dia' && (
            <div className="linha-toggle">
              <label className="toggle"><input type="checkbox" checked={!!b.hora} onChange={(e) => set('hora', e.target.checked ? '09:00' : '')} /><span>Tem hora certa</span></label>
              {b.hora && <input type="time" value={b.hora} onChange={(e) => set('hora', e.target.value)} aria-label="Até que horas" />}
            </div>
          )}
          <label className="toggle"><input type="checkbox" checked={b.critico} onChange={(e) => set('critico', e.target.checked)} /><span>Crítico — aparece em destaque se atrasar</span></label>
        </>
      )}

      <div className="form-acoes">
        {aoExcluir && <button type="button" className="btn link perigo" onClick={aoExcluir}>Excluir bloco</button>}
        <span className="flex1" />
        <button type="button" className="btn sec" onClick={aoFechar}>Cancelar</button>
        <button className="btn" disabled={!ok}>Salvar</button>
      </div>
    </form>
  )
}

function descreverBloco(b) {
  const partes = []
  if (b.hora) partes.push(`Até ${b.hora}`)
  if (b.periodo === 'dia' && b.dias?.length && b.dias.length < 7) {
    const seq = b.dias.join(',')
    partes.push(seq === '1,2,3,4,5' ? 'De segunda a sexta' : seq === '1,2,3,4,5,6' ? 'De segunda a sábado' : b.dias.map((d) => DIAS_CURTOS[d]).join(', '))
  }
  if (b.tipo === 'meta') partes.push(`Alvo: ${b.meta} ${b.unidade || ''}`)
  if (b.tipo === 'metrica') partes.push(`Pede número${b.unidade ? ': ' + b.unidade : ''}`)
  if (b.tipo === 'checklist' || b.tipo === 'roteiro') partes.push(`${b.itens.length} itens`)
  if (b.critico) partes.push('Crítico')
  return partes.join(' · ')
}

export function EditorCargo({ id }) {
  const s = useStore()
  const cargo = s.cargos.find((c) => c.id === id)
  const [bloco, setBloco] = useState(null)
  const [biblioteca, setBiblioteca] = useState(false)
  const [busca, setBusca] = useState('')
  if (!cargo) return <div className="pagina"><Vazio titulo="Cargo não encontrado" acao={<Link className="btn" to="/cargos">Voltar</Link>} /></div>

  const setCargo = (patch) => update((st) => ({ cargos: st.cargos.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
  const blocos = cargo.blocos || []
  const salvarBloco = (b) => {
    setCargo({ blocos: b.id && blocos.some((x) => x.id === b.id) ? blocos.map((x) => (x.id === b.id ? b : x)) : [...blocos, { ...b, id: uid() }] })
    setBloco(null)
    avisar('Bloco salvo. Já aparece para a equipe.')
  }
  const mover = (b, dir) => {
    const i = blocos.indexOf(b), j = i + dir
    if (j < 0 || j >= blocos.length) return
    const nx = [...blocos]
    ;[nx[i], nx[j]] = [nx[j], nx[i]]
    setCargo({ blocos: nx })
  }
  const excluirCargo = () => {
    const pessoas = s.colaboradores.filter((x) => x.cargoId === id && x.ativo !== false).length
    if (!confirm(pessoas ? `${pessoas} pessoa(s) estão neste cargo e ficarão sem rotina. Excluir mesmo assim?` : `Excluir o cargo ${cargo.nome}?`)) return
    update((st) => ({ cargos: st.cargos.filter((c) => c.id !== id) }))
    navegar('/cargos')
  }

  const prontos = cargosExemplo().flatMap((c) => c.blocos.map((b) => ({ ...b, origem: c.nome })))
    .filter((b) => !busca || (b.titulo + b.origem).toLowerCase().includes(busca.toLowerCase()))
  const colunas = [
    ['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'],
  ]

  return (
    <div className="pagina">
      <Link to="/cargos" className="voltar">← Cargos</Link>
      <div className="cab-acoes">
        <input className="titulo-input" value={cargo.nome} onChange={(e) => setCargo({ nome: e.target.value })} aria-label="Nome do cargo" />
        <div className="acoes">
          <button className="btn sec" onClick={() => setBiblioteca(true)}>▦ Escolher blocos prontos</button>
          <button className="btn" onClick={() => setBloco(novoBloco())}>+ Criar bloco</button>
        </div>
      </div>
      <p className="muted">Toque num bloco para editar. Toque em Salvar e a rotina chega na hora para quem tem este cargo.</p>

      <div className="colunas-rotina">
        {colunas.map(([p, r]) => {
          const xs = blocos.filter((b) => b.periodo === p && b.tipo !== 'regra')
          return (
            <section key={p} className="coluna">
              <h3>{r} <small className="muted">{xs.length}</small></h3>
              {xs.map((b) => (
                <div key={b.id} className={'bloco-card tipo-' + b.tipo}>
                  <button className="bloco-corpo" onClick={() => setBloco(b)}>
                    <span className="bloco-tipo">{TIPOS_BLOCO[b.tipo].icone} {TIPOS_BLOCO[b.tipo].nome}</span>
                    <b>{b.titulo}</b>
                    <small className="muted">{descreverBloco(b)}</small>
                  </button>
                  <div className="bloco-ordem">
                    <button className="btn-icone" aria-label="Subir" onClick={() => mover(b, -1)}>↑</button>
                    <button className="btn-icone" aria-label="Descer" onClick={() => mover(b, 1)}>↓</button>
                  </div>
                </div>
              ))}
              <button className="add-bloco" onClick={() => setBloco({ ...novoBloco(), periodo: p })}>+ Criar no {r.toLowerCase()}</button>
            </section>
          )
        })}
        <section className="coluna">
          <h3>Regras <small className="muted">{blocos.filter((b) => b.tipo === 'regra').length}</small></h3>
          {blocos.filter((b) => b.tipo === 'regra').map((b) => (
            <div key={b.id} className="bloco-card tipo-regra">
              <button className="bloco-corpo" onClick={() => setBloco(b)}>
                <span className="bloco-tipo">§ Regra</span><b>{b.titulo}</b><small className="muted">{b.descricao}</small>
              </button>
            </div>
          ))}
          <button className="add-bloco" onClick={() => setBloco({ ...novoBloco(), tipo: 'regra' })}>+ Criar regra</button>
        </section>
      </div>

      <section className="card">
        <h2 className="card-titulo">Mapa de funções deste cargo</h2>
        <p className="muted">{cargo.descricao || 'Ainda sem descrição.'}</p>
        <div className="grade-2">
          <div><b>Faz</b><ul>{(cargo.responsabilidades || []).map((r, i) => <li key={i}>{r}</li>)}</ul></div>
          <div><b>Não faz</b><ul>{(cargo.naoFaz || []).map((r, i) => <li key={i}>{r}</li>)}</ul></div>
        </div>
        <Link className="btn sec pequeno" to="/doc/mapa_funcoes">Gerar/atualizar Mapa de Funções</Link>
      </section>

      <button className="btn link perigo" onClick={excluirCargo}>Excluir cargo</button>

      <Modal aberto={!!bloco} aoFechar={() => setBloco(null)} titulo={bloco?.id ? 'Editar o bloco' : 'Novo bloco'}>
        {bloco && (
          <FormBloco inicial={bloco} aoSalvar={salvarBloco} aoFechar={() => setBloco(null)}
            aoExcluir={bloco.id ? () => { setCargo({ blocos: blocos.filter((x) => x.id !== bloco.id) }); setBloco(null) } : null} />
        )}
      </Modal>
      <Modal aberto={biblioteca} aoFechar={() => setBiblioteca(false)} titulo="Blocos prontos" largo>
        <input className="busca" placeholder="Buscar em todo o painel" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <div className="lista-prontos">
          {prontos.map((b) => (
            <button key={b.id} className="pronto" onClick={() => { setCargo({ blocos: [...blocos, { ...b, id: uid(), origem: undefined }] }); avisar(`“${b.titulo}” adicionado.`) }}>
              <span className="bloco-tipo">{TIPOS_BLOCO[b.tipo].icone} {TIPOS_BLOCO[b.tipo].nome} · {b.origem}</span>
              <b>{b.titulo}</b>
              <small className="muted">{descreverBloco(b)}</small>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}
