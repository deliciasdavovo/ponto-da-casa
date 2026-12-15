import { useState } from 'react'
import { useStore, update, uid, cargoById } from '../store.js'
import { diaHumano, horaAgora, inicioSemana, addDays, iso, br, DIAS_CURTOS } from '../lib/datas.js'
import { blocosDoColab, blocoValeEm, ativoEm, statusBloco, getExec, setExec, estaFeito, totalMeta, chavePeriodo, TIPOS_BLOCO, resumoDia } from '../lib/rotina.js'
import { Abas, Anel, Avatar, Barra, BotaoSegurar, Modal, avisar } from '../components/ui.jsx'

function DetalheTarefa({ colab, bloco, data, aoFechar }) {
  const s = useStore()
  const exec = getExec(s, bloco, colab.id, data)
  const status = statusBloco(s, bloco, colab.id, data)
  const [valor, setValor] = useState('')
  const [modo, setModo] = useState(null) // justificar | mudanca
  const [texto, setTexto] = useState('')
  const itensOk = exec?.itens || {}
  const todosItens = bloco.itens?.length ? bloco.itens.every((_, i) => itensOk[i]) : true

  const gravar = (patch) => update((st) => setExec(st, bloco, colab.id, data, patch))
  const concluir = () => {
    if (bloco.tipo === 'metrica' && valor === '' && exec?.valor == null) { avisar('Anote o número antes de concluir.'); return }
    gravar({ feito: true, hora: horaAgora(), quando: new Date().toISOString(), ...(bloco.tipo === 'metrica' ? { valor: Number(valor || exec?.valor || 0) } : {}) })
    avisar('Feito! ✓')
    aoFechar()
  }
  const lancar = () => {
    const n = Number(valor)
    if (!n) return
    gravar({ lancamentos: [...(exec?.lancamentos || []), { valor: n, quando: new Date().toISOString() }] })
    setValor('')
    avisar(`+${n} ${bloco.unidade || ''} lançado.`)
  }
  const desfazer = () => { gravar({ feito: false, hora: '' }); avisar('Marcação desfeita.') }
  const enviarPedido = () => {
    if (!texto.trim()) return
    update((st) => ({ pedidos: [...st.pedidos, { id: uid(), colabId: colab.id, blocoId: bloco.id, periodo: chavePeriodo(bloco.periodo, data), tipo: modo === 'justificar' ? 'justificativa' : 'mudanca', texto: texto.trim(), status: 'pendente', criadoEm: new Date().toISOString() }] }))
    avisar(modo === 'justificar' ? 'Justificativa enviada ao gestor.' : 'Pedido enviado ao gestor.')
    aoFechar()
  }

  return (
    <div className="detalhe">
      <span className="bloco-tipo">{TIPOS_BLOCO[bloco.tipo].icone} {TIPOS_BLOCO[bloco.tipo].nome}{bloco.hora ? ` · até ${bloco.hora}` : ''}{bloco.critico ? ' · crítico' : ''}</span>
      {bloco.descricao && <p>{bloco.descricao}</p>}

      {(bloco.tipo === 'checklist' || bloco.tipo === 'roteiro') && (
        <div className="checks-form">
          {bloco.itens.map((t, i) => (
            <label key={i} className={'check' + (itensOk[i] ? ' marcado' : '')}>
              <input type="checkbox" checked={!!itensOk[i]} disabled={status === 'feito'} onChange={(e) => gravar({ itens: { ...itensOk, [i]: e.target.checked } })} />
              <span>{bloco.tipo === 'roteiro' ? `${i + 1}. ` : ''}{t}</span>
            </label>
          ))}
        </div>
      )}

      {bloco.tipo === 'meta' && (
        <div className="meta-box">
          <div className="meta-num"><b>{totalMeta(exec)}</b> de {bloco.meta} {bloco.unidade}</div>
          <Barra pct={(totalMeta(exec) / (Number(bloco.meta) || 1)) * 100} tom="verde" />
          <div className="linha-toggle">
            <input type="number" inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Quantos agora?" aria-label="Quantidade" />
            <button className="btn" onClick={lancar} disabled={!Number(valor)}>Lançar</button>
          </div>
          {(exec?.lancamentos || []).slice(-5).reverse().map((l, i) => (
            <small key={i} className="muted">+{l.valor} às {new Date(l.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small>
          ))}
        </div>
      )}

      {bloco.tipo === 'metrica' && status !== 'feito' && (
        <label className="campo"><span>Quanto? {bloco.unidade && `(${bloco.unidade})`}</span>
          <input type="number" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus />
        </label>
      )}
      {bloco.tipo === 'metrica' && status === 'feito' && <p>Anotado: <b>{exec.valor} {bloco.unidade}</b></p>}

      {status === 'feito' ? (
        <div className="feito-box">
          <span className="selo-ok">Feito{exec?.hora ? ` às ${exec.hora}` : ''}</span>
          {bloco.tipo !== 'meta' && <button className="btn link" onClick={desfazer}>Desfazer</button>}
        </div>
      ) : bloco.tipo !== 'meta' && !modo && (
        todosItens ? <BotaoSegurar aoConcluir={concluir} /> : <p className="muted centro">Marque todos os itens para concluir.</p>
      )}

      {status === 'justificado' && <p className="nota-info">Você enviou uma justificativa para esta tarefa.</p>}

      {!modo && status !== 'feito' && (
        <div className="links-detalhe">
          {status !== 'justificado' && <button className="btn link" onClick={() => setModo('justificar')}>Não deu para fazer</button>}
          <button className="btn link" onClick={() => setModo('mudanca')}>Pedir mudança</button>
        </div>
      )}
      {modo && (
        <div className="campo">
          <span>{modo === 'justificar' ? 'Por que não deu para fazer?' : 'O que você sugere mudar nesta tarefa?'}</span>
          <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
          <div className="form-acoes">
            <button className="btn sec" onClick={() => setModo(null)}>Cancelar</button>
            <button className="btn" onClick={enviarPedido} disabled={!texto.trim()}>Enviar ao gestor</button>
          </div>
        </div>
      )}
    </div>
  )
}

function ItemTarefa({ bloco, status, exec, aoAbrir, atrasoOntem }) {
  const feito = status === 'feito'
  return (
    <button className={'tarefa ' + status} onClick={aoAbrir}>
      <span className="tarefa-marca" aria-hidden>{feito ? '✓' : status === 'atrasado' ? '!' : ''}</span>
      <span className="tarefa-texto">
        <b>{bloco.titulo}</b>
        {status === 'atrasado' ? <small className="txt-alerta">{atrasoOntem ? 'Atrasado desde ontem' : `Atrasado${bloco.hora ? ` — era até ${bloco.hora}` : ''}`}</small>
          : <small className="muted">{bloco.descricao || (bloco.hora ? `Até ${bloco.hora}` : TIPOS_BLOCO[bloco.tipo].nome)}</small>}
      </span>
      {feito ? <span className="chip-feito">FEITO {exec?.hora || ''}</span>
        : bloco.tipo === 'meta' ? <span className="chip">{totalMeta(exec)}/{bloco.meta}</span>
        : bloco.tipo === 'metrica' ? <span className="chip"># número</span>
        : bloco.itens?.length ? <span className="chip">☰ lista</span>
        : bloco.hora ? <span className="chip">{bloco.hora}</span> : null}
    </button>
  )
}

export default function MeuDia({ colab }) {
  const s = useStore()
  const [aba, setAba] = useState('dia')
  const [aberto, setAberto] = useState(null) // { bloco, data }
  const hoje = new Date()
  const ontem = addDays(hoje, -1)
  const todos = blocosDoColab(s, colab)
  const regras = todos.filter((b) => b.tipo === 'regra')

  const itens = []
  if (aba === 'dia' && ativoEm(colab, ontem)) {
    for (const b of todos.filter((b) => b.periodo === 'dia' && blocoValeEm(b, ontem))) {
      if (statusBloco(s, b, colab.id, ontem) === 'atrasado') itens.push({ bloco: b, data: ontem, ontem: true })
    }
  }
  for (const b of todos.filter((b) => b.periodo === aba && blocoValeEm(b, hoje))) itens.push({ bloco: b, data: hoje })
  const comStatus = itens.map((x) => ({ ...x, status: statusBloco(s, x.bloco, colab.id, x.data), exec: getExec(s, x.bloco, colab.id, x.data) }))
  const ordem = { atrasado: 0, pendente: 1, justificado: 2, feito: 3 }
  const falta = comStatus.filter((x) => x.status !== 'feito').sort((a, b) => ordem[a.status] - ordem[b.status] || (a.bloco.hora || '99').localeCompare(b.bloco.hora || '99'))
  const feitos = comStatus.filter((x) => x.status === 'feito').sort((a, b) => (b.exec?.hora || '').localeCompare(a.exec?.hora || ''))

  const doDia = todos.filter((b) => b.periodo === 'dia' && blocoValeEm(b, hoje))
  const feitasHoje = doDia.filter((b) => statusBloco(s, b, colab.id, hoje) === 'feito').length
  const pct = doDia.length ? Math.round((feitasHoje / doDia.length) * 100) : 0
  const semana = Array.from({ length: 7 }, (_, i) => addDays(inicioSemana(hoje), i))

  return (
    <div className="meu-dia">
      <header className="md-topo">
        <div>
          <small className="muted">{s.empresa.fantasia}</small>
          <h1>Meu dia</h1>
          <small className="muted">{colab.nome.split(' ')[0]}, {diaHumano()}</small>
        </div>
      </header>

      <section className="md-hoje">
        <div className="md-hoje-topo">
          <div>
            <small>HOJE</small>
            <div className="md-num"><b>{feitasHoje}</b> de {doDia.length}</div>
            <small>{pct === 100 ? 'Dia completo! 🎉' : pct >= 50 ? 'Mais da metade' : feitasHoje ? 'Bom começo' : 'Vamos começar'}</small>
          </div>
          <Anel pct={pct} tamanho={70} traco={7} claro rotulo="☀" />
        </div>
        <div className="md-pontos" aria-hidden>{doDia.map((b) => <span key={b.id} className={statusBloco(s, b, colab.id, hoje) === 'feito' ? 'ok' : ''} />)}</div>
        <div className="md-semana">
          {semana.map((d) => {
            const r = resumoDia(s, d).pessoas.find((p) => p.colab.id === colab.id)
            const completo = r && r.total && r.feitas === r.total
            const ehHoje = iso(d) === iso(hoje)
            return (
              <div key={iso(d)} className={'md-dia' + (completo ? ' ok' : '') + (ehHoje ? ' hoje' : '')}>
                <span className="bola">{completo ? '✓' : ''}</span>
                <small>{DIAS_CURTOS[d.getDay()][0].toUpperCase()}</small>
              </div>
            )
          })}
        </div>
        <small className="md-nota">Os dias completos da semana aparecem aqui.</small>
      </section>

      <Abas valor={aba} aoMudar={setAba} opcoes={[
        { v: 'dia', r: 'Dia', n: comStatus.length && aba === 'dia' ? null : null },
        { v: 'semana', r: 'Semana' }, { v: 'mes', r: 'Mês' },
      ]} />

      {!todos.length && <div className="vazio"><b>Sem rotina ainda</b><p>Seu gestor ainda não montou a rotina do seu cargo.</p></div>}

      {falta.length > 0 && <h2 className="md-secao">Falta fazer</h2>}
      {falta.map((x) => <ItemTarefa key={x.bloco.id + iso(x.data)} {...x} atrasoOntem={x.ontem} aoAbrir={() => setAberto(x)} />)}
      {todos.length > 0 && !falta.length && <p className="muted centro">Nada pendente aqui. ✓</p>}
      {falta.length > 0 && <small className="muted centro bloco">Toque numa tarefa para ver o que ela pede. Para marcar, segure até o anel fechar.</small>}

      {feitos.length > 0 && <h2 className="md-secao">Feito</h2>}
      {feitos.map((x) => <ItemTarefa key={x.bloco.id + iso(x.data)} {...x} aoAbrir={() => setAberto(x)} />)}

      {regras.length > 0 && (
        <>
          <h2 className="md-secao">Regras do meu cargo</h2>
          {regras.map((r) => <div key={r.id} className="regra"><b>§ {r.titulo}</b>{r.descricao && <small className="muted">{r.descricao}</small>}</div>)}
        </>
      )}

      <Modal aberto={!!aberto} aoFechar={() => setAberto(null)} titulo={aberto?.bloco.titulo || ''}>
        {aberto && <DetalheTarefa colab={colab} bloco={aberto.bloco} data={aberto.data} aoFechar={() => setAberto(null)} />}
      </Modal>
    </div>
  )
}

export function MeuHistorico({ colab }) {
  const s = useStore()
  const dias = Array.from({ length: 14 }, (_, i) => addDays(new Date(), -i))
  const pedidos = s.pedidos.filter((p) => p.colabId === colab.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 10)
  const blocos = blocosDoColab(s, colab)
  return (
    <div className="meu-dia">
      <header className="md-topo"><div><h1>Meu histórico</h1><small className="muted">Últimos 14 dias</small></div></header>
      <div className="lista">
        {dias.map((d) => {
          const r = resumoDia(s, d).pessoas.find((p) => p.colab.id === colab.id)
          if (!r || !r.total) return (
            <div key={iso(d)} className="linha"><div className="linha-texto"><b>{br(iso(d))}</b><small className="muted">Sem tarefas</small></div></div>
          )
          return (
            <div key={iso(d)} className="linha">
              <div className="linha-texto"><b>{br(iso(d))} · {DIAS_CURTOS[d.getDay()]}</b><small className="muted">{r.feitas} de {r.total} feitas{r.justificadas ? ` · ${r.justificadas} justificada(s)` : ''}</small></div>
              <div className="pessoa-prog"><Barra pct={(r.feitas / r.total) * 100} tom={r.feitas === r.total ? 'verde' : ''} /></div>
            </div>
          )
        })}
      </div>
      {pedidos.length > 0 && (
        <>
          <h2 className="md-secao">Meus pedidos</h2>
          {pedidos.map((p) => (
            <div key={p.id} className="linha">
              <div className="linha-texto">
                <b>{blocos.find((b) => b.id === p.blocoId)?.titulo || 'Tarefa'}</b>
                <small className="muted">{p.tipo === 'justificativa' ? 'Justificativa' : 'Pedido de mudança'}: {p.texto}</small>
              </div>
              <span className={'selo ' + (p.status === 'aceito' ? 'ok' : p.status === 'recusado' ? 'alerta' : '')}>{p.status === 'pendente' ? 'aguardando' : p.status}</span>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

export function MinhaConta({ colab, sair }) {
  const s = useStore()
  const cargo = cargoById(s, colab.cargoId)
  return (
    <div className="meu-dia">
      <header className="md-topo"><div><h1>Minha conta</h1></div></header>
      <section className="card ficha-topo">
        <Avatar nome={colab.nome} />
        <div><b>{colab.nome}</b><small className="muted bloco">{cargo?.nome || 'Sem cargo'}{colab.admissao ? ` · desde ${br(colab.admissao)}` : ''}</small></div>
      </section>
      {cargo && (
        <section className="card">
          <h2 className="card-titulo">Minha função</h2>
          {cargo.descricao && <p>{cargo.descricao}</p>}
          <b>O que eu faço</b><ul>{(cargo.responsabilidades || []).map((r, i) => <li key={i}>{r}</li>)}</ul>
          {(cargo.naoFaz || []).length > 0 && <><b>O que não é minha função</b><ul>{cargo.naoFaz.map((r, i) => <li key={i}>{r}</li>)}</ul></>}
        </section>
      )}
      {s.cultura.missao && (
        <section className="card">
          <h2 className="card-titulo">Nossa cultura</h2>
          <p>{s.cultura.missao}</p>
          <div className="tags">{(s.cultura.valores || []).map((v, i) => <span key={i} className="tag">{v}</span>)}</div>
        </section>
      )}
      <button className="btn sec grande" onClick={sair}>Sair</button>
    </div>
  )
}
