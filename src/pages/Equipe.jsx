import { useState } from 'react'
import { useStore, update, uid, cargoById } from '../store.js'
import { br, chaveMes, iso } from '../lib/datas.js'
import { resumoDia } from '../lib/rotina.js'
import { DOCS, ESCADA, medidaSugerida } from '../lib/documentos.js'
import { Avatar, Barra, Link, Modal, Vazio, avisar, navegar } from '../components/ui.jsx'

const vazio = () => ({ id: '', nome: '', cargoId: '', admissao: '', cpf: '', telefone: '', pin: '', ativo: true })

export function FormColab({ inicial, aoFechar }) {
  const s = useStore()
  const [f, setF] = useState(inicial || vazio())
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const ok = f.nome.trim() && (f.pin || '').length >= 4
  const salvar = (e) => {
    e.preventDefault()
    if (!ok) return
    const pinRepetido = s.colaboradores.some((c) => c.id !== f.id && c.ativo !== false && c.pin === f.pin)
    if (pinRepetido && !confirm('Outro colaborador já usa esse PIN. Continuar mesmo assim?')) return
    update((st) => f.id
      ? { colaboradores: st.colaboradores.map((c) => (c.id === f.id ? f : c)) }
      : { colaboradores: [...st.colaboradores, { ...f, id: uid(), criadoEm: iso() }] })
    avisar(f.id ? 'Dados atualizados.' : `${f.nome.split(' ')[0]} entrou para a equipe!`)
    aoFechar()
  }
  return (
    <form onSubmit={salvar} className="campos-grid">
      <label className="campo span2"><span>Nome completo<em className="obrig"> *</em></span><input value={f.nome} onChange={set('nome')} autoFocus /></label>
      <label className="campo"><span>Cargo</span>
        <select value={f.cargoId} onChange={set('cargoId')}>
          <option value="">Sem cargo</option>
          {s.cargos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </label>
      <label className="campo"><span>Data de admissão</span><input type="date" value={f.admissao} onChange={set('admissao')} /></label>
      <label className="campo"><span>CPF</span><input value={f.cpf} onChange={set('cpf')} placeholder="000.000.000-00" /></label>
      <label className="campo"><span>Telefone / WhatsApp</span><input value={f.telefone} onChange={set('telefone')} /></label>
      <label className="campo"><span>PIN de acesso (4 a 6 números)<em className="obrig"> *</em></span>
        <input inputMode="numeric" maxLength={6} value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, '') })} />
        <small className="ajuda">É com ele que o colaborador entra para ver o “Meu dia”.</small>
      </label>
      <div className="form-acoes span2">
        <span className="flex1" />
        <button type="button" className="btn sec" onClick={aoFechar}>Cancelar</button>
        <button className="btn" disabled={!ok}>Salvar</button>
      </div>
    </form>
  )
}

export default function Equipe() {
  const s = useStore()
  const [modal, setModal] = useState(null)
  const [verInativos, setVerInativos] = useState(false)
  const hoje = resumoDia(s)
  const mes = chaveMes()
  const lista = s.colaboradores.filter((c) => verInativos || c.ativo !== false)
  return (
    <div className="pagina">
      <div className="cab-acoes">
        <div>
          <div className="sobretitulo">Gestão PRO</div>
          <h1 className="titulo">Equipe</h1>
        </div>
        <button className="btn" onClick={() => setModal(vazio())}>+ Novo colaborador</button>
      </div>
      {!lista.length ? (
        <Vazio titulo="Sua equipe ainda está vazia" acao={<button className="btn" onClick={() => setModal(vazio())}>Cadastrar o primeiro</button>}>
          Cadastre cada colaborador com o cargo. Assim o app monta o “Meu dia” de cada um e preenche os documentos sozinho.
        </Vazio>
      ) : (
        <div className="lista">
          {lista.map((c) => {
            const p = hoje.pessoas.find((x) => x.colab.id === c.id)
            const avaliado = s.documentos.some((d) => d.tipo === 'avaliacao' && d.colabId === c.id && d.dados?.mes === mes)
            const ocs = s.ocorrencias.filter((o) => o.colabId === c.id).length
            return (
              <Link key={c.id} to={'/equipe/' + c.id} className={'linha clicavel' + (c.ativo === false ? ' inativo' : '')}>
                <Avatar nome={c.nome} />
                <div className="linha-texto">
                  <b>{c.nome}</b>
                  <small className="muted">{cargoById(s, c.cargoId)?.nome || 'Sem cargo'}{c.ativo === false ? ' · desligado' : ''}</small>
                </div>
                <div className="linha-meta">
                  {p && p.total > 0 && <small>{p.feitas}/{p.total} hoje</small>}
                  {avaliado ? <span className="selo-ok">avaliado</span> : <span className="selo">sem avaliação</span>}
                  {ocs > 0 && <span className="selo alerta">{ocs} ocorr.</span>}
                </div>
              </Link>
            )
          })}
        </div>
      )}
      {s.colaboradores.some((c) => c.ativo === false) && (
        <label className="check discreto"><input type="checkbox" checked={verInativos} onChange={(e) => setVerInativos(e.target.checked)} /> <span>Mostrar desligados</span></label>
      )}
      <Modal aberto={!!modal} aoFechar={() => setModal(null)} titulo={modal?.id ? 'Editar colaborador' : 'Novo colaborador'}>
        {modal && <FormColab inicial={modal} aoFechar={() => setModal(null)} />}
      </Modal>
    </div>
  )
}

export function FichaColaborador({ id }) {
  const s = useStore()
  const [editar, setEditar] = useState(false)
  const c = s.colaboradores.find((x) => x.id === id)
  if (!c) return <div className="pagina"><Vazio titulo="Colaborador não encontrado" acao={<Link className="btn" to="/equipe">Voltar</Link>} /></div>
  const cargo = cargoById(s, c.cargoId)
  const docs = s.documentos.filter((d) => d.colabId === id).sort((a, b) => b.data.localeCompare(a.data))
  const ocs = s.ocorrencias.filter((o) => o.colabId === id).sort((a, b) => b.data.localeCompare(a.data))
  const sug = medidaSugerida(s.ocorrencias, id)
  const hoje = resumoDia(s).pessoas.find((p) => p.colab.id === id)
  const tem = (t) => s.documentos.some((d) => d.tipo === t && d.colabId === id)
  const pendencias = [
    !tem('termo_regimento') && 'termo_regimento',
    !tem('termo_funcao') && 'termo_funcao',
    !tem('checklist_admissao') && 'checklist_admissao',
    !s.documentos.some((d) => d.tipo === 'avaliacao' && d.colabId === id && d.dados?.mes === chaveMes()) && 'avaliacao',
  ].filter(Boolean)

  const alternarAtivo = () => {
    const ativo = c.ativo === false
    if (!ativo && !confirm(`Marcar ${c.nome} como desligado(a)? O histórico continua guardado.`)) return
    update((st) => ({ colaboradores: st.colaboradores.map((x) => (x.id === id ? { ...x, ativo } : x)) }))
  }

  return (
    <div className="pagina">
      <Link to="/equipe" className="voltar">← Equipe</Link>
      <div className="ficha-topo">
        <Avatar nome={c.nome} />
        <div className="flex1">
          <h1 className="titulo">{c.nome}</h1>
          <p className="muted">{cargo?.nome || 'Sem cargo'}{c.admissao ? ` · desde ${br(c.admissao)}` : ''}{c.ativo === false ? ' · desligado(a)' : ''}</p>
        </div>
        <button className="btn sec" onClick={() => setEditar(true)}>Editar</button>
      </div>

      <div className="grade-2">
        <section className="card">
          <h2 className="card-titulo">Hoje</h2>
          {hoje && hoje.total ? (
            <>
              <b className="numero">{hoje.feitas}<small> de {hoje.total} tarefas</small></b>
              <Barra pct={(hoje.feitas / hoje.total) * 100} tom="verde" />
              {hoje.atrasadas.map((x) => <div key={x.bloco.id} className="mini-alerta">● {x.bloco.titulo} — atrasada</div>)}
            </>
          ) : <p className="muted">Sem tarefas diárias hoje{cargo ? '' : ' (defina um cargo com rotina)'}.</p>}
        </section>
        <section className="card">
          <h2 className="card-titulo">Pendências de documentos</h2>
          {pendencias.length ? pendencias.map((t) => (
            <Link key={t} to={`/doc/${t}?colab=${id}`} className="pendencia">{DOCS[t].icone} {DOCS[t].titulo} <span>Gerar →</span></Link>
          )) : <p className="muted">Tudo em dia ✓</p>}
        </section>
      </div>

      <section className="card">
        <div className="cab-acoes">
          <h2 className="card-titulo">Histórico disciplinar</h2>
          <button className="btn sec pequeno" onClick={() => navegar(`/doc/${sug.doc}?colab=${id}`)}>Registrar ocorrência</button>
        </div>
        <div className="escada">
          {ESCADA.map((e) => (
            <div key={e.tipo} className={'degrau' + (ocs.some((o) => o.tipo === e.tipo) ? ' marcado' : '')}>
              <b>{ocs.filter((o) => o.tipo === e.tipo).length}</b><small>{e.nome}</small>
            </div>
          ))}
        </div>
        <small className="muted">Se acontecer algo agora, o app indica: <b>{sug.nome}</b>. {sug.motivo}</small>
        {ocs.map((o) => (
          <div key={o.id} className="hist-linha"><b>{br(o.data)}</b> · {ESCADA.find((e) => e.tipo === o.tipo)?.nome} — {o.descricao}</div>
        ))}
      </section>

      <section className="card">
        <h2 className="card-titulo">Documentos ({docs.length})</h2>
        {!docs.length && <p className="muted">Nenhum documento ainda.</p>}
        {docs.map((d) => (
          <Link key={d.id} to={`/doc/${d.tipo}/${d.id}`} className="pendencia">{DOCS[d.tipo]?.icone} {d.titulo} <span>{br(d.data)}</span></Link>
        ))}
      </section>

      <button className="btn link perigo" onClick={alternarAtivo}>{c.ativo === false ? 'Reativar colaborador' : 'Marcar como desligado'}</button>

      <Modal aberto={editar} aoFechar={() => setEditar(false)} titulo="Editar colaborador">
        {editar && <FormColab inicial={c} aoFechar={() => setEditar(false)} />}
      </Modal>
    </div>
  )
}
