import { useState } from 'react'
import { useStore, update, colabById, ativos } from '../store.js'
import { diaHumano, chaveMes, nomeMes, br, addDays } from '../lib/datas.js'
import { resumoDia, serieDias, numerosDoMes, blocosDoColab, statusBloco, ativoEm, TIPOS_BLOCO } from '../lib/rotina.js'
import { Avatar, Barra, Abas, Link, Vazio, avisar, navegar } from '../components/ui.jsx'

const ROTULO_STATUS = { feito: 'Feito', justificado: 'Justificado', atrasado: 'Atrasado', pendente: 'No prazo' }

function PrecisaDeVoce({ s }) {
  const pend = s.pedidos.filter((p) => p.status === 'pendente').sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
  const responder = (p, status) => {
    update((st) => ({ pedidos: st.pedidos.map((x) => (x.id === p.id ? { ...x, status, respondidoEm: new Date().toISOString() } : x)) }))
    avisar(status === 'aceito' ? 'Pedido aceito.' : 'Pedido recusado.')
  }
  if (!pend.length) return <p className="muted">Nenhum pedido esperando por você. ✓</p>
  return (
    <div className="grade-2">
      {pend.map((p) => {
        const c = colabById(s, p.colabId)
        const cargo = s.cargos.find((x) => x.id === c?.cargoId)
        const b = (cargo?.blocos || []).find((x) => x.id === p.blocoId)
        return (
          <div key={p.id} className="card pedido">
            <span className={'selo ' + (p.tipo === 'justificativa' ? 'alerta' : '')}>{p.tipo === 'justificativa' ? 'Justificativa' : 'Pedido de mudança'}</span>
            <div className="pedido-quem"><Avatar nome={c?.nome} pequeno /><div><b>{c?.nome}</b><small className="muted"> {new Date(p.criadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div></div>
            <b>{b?.titulo || 'Tarefa removida'}</b>
            <blockquote>{p.texto}</blockquote>
            {p.tipo === 'mudanca' && <small className="muted">Se aceitar, ajuste o bloco no cargo <Link to={'/cargos/' + cargo?.id}>{cargo?.nome}</Link>.</small>}
            <div className="form-acoes">
              <button className="btn sec" onClick={() => responder(p, 'recusado')}>Recusar</button>
              <button className="btn" onClick={() => responder(p, 'aceito')}>Aceitar</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Pessoa({ p, s }) {
  const [aberto, setAberto] = useState(false)
  const blocos = blocosDoColab(s, p.colab).filter((b) => b.periodo === 'dia' && b.tipo !== 'regra')
  return (
    <div className="pessoa">
      <button className="linha clicavel" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <Avatar nome={p.colab.nome} />
        <div className="linha-texto">
          <b>{p.colab.nome}</b>
          <small className="muted">{p.total} tarefa{p.total !== 1 ? 's' : ''}{p.limite ? ` até às ${p.limite}` : ''}</small>
        </div>
        <div className="pessoa-prog">
          <Barra pct={p.total ? (p.feitas / p.total) * 100 : 0} tom={p.atrasadas.length ? 'alerta' : 'verde'} />
          <small>{p.feitas}/{p.total}{p.atrasadas.length ? ` · ${p.atrasadas.length} atrasada(s)` : ''}</small>
        </div>
      </button>
      {aberto && (
        <div className="pessoa-tarefas">
          {blocos.map((b) => {
            const st = statusBloco(s, b, p.colab.id)
            return <div key={b.id} className={'tarefa-mini ' + st}><span>{ROTULO_STATUS[st]}</span>{b.titulo}{b.hora ? ` · até ${b.hora}` : ''}</div>
          })}
          {!blocos.length && <small className="muted">Sem tarefas diárias neste cargo.</small>}
        </div>
      )}
    </div>
  )
}

function Hoje({ s }) {
  const r = resumoDia(s)
  const criticos = r.pessoas.flatMap((p) => p.atrasadas.filter((x) => x.bloco.critico).map((x) => ({ ...x, colab: p.colab })))
  return (
    <>
      <section className="card destaque">
        <small>Sua equipe já fez</small>
        <div className="numero-grande">{r.feitas}<small> de {r.total} tarefas</small></div>
        <Barra pct={r.pct} tom="claro" />
        <div className="legenda">
          <span>● {r.justificadas} justificada{r.justificadas !== 1 ? 's' : ''}</span>
          <span>● {r.noPrazo} ainda no prazo</span>
          <span>● {r.atrasadas} atrasada{r.atrasadas !== 1 ? 's' : ''}</span>
        </div>
      </section>
      {criticos.length > 0 && (
        <section className="card alerta-card">
          <h2 className="card-titulo">⚠ Críticos atrasados</h2>
          {criticos.map((x) => <div key={x.colab.id + x.bloco.id} className="hist-linha"><b>{x.colab.nome}</b> — {x.bloco.titulo}{x.bloco.hora ? ` (até ${x.bloco.hora})` : ''}</div>)}
        </section>
      )}
      <h2 className="secao">Precisa de você</h2>
      <PrecisaDeVoce s={s} />
      <h2 className="secao">Sua equipe hoje</h2>
      {r.pessoas.length ? (
        <div className="lista">{r.pessoas.map((p) => <Pessoa key={p.colab.id} p={p} s={s} />)}</div>
      ) : (
        <Vazio titulo="Ninguém na equipe ainda" acao={<Link className="btn" to="/equipe">Cadastrar equipe</Link>} />
      )}
    </>
  )
}

function Grafico({ serie }) {
  const W = 640, H = 200, P = 28
  const pts = serie.map((x, i) => ({ ...x, x: P + (i * (W - 2 * P)) / Math.max(1, serie.length - 1), y: x.pct == null ? null : H - P - (x.pct / 100) * (H - 2 * P) }))
  const validos = pts.filter((p) => p.y != null)
  const d = validos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  const media = validos.length ? Math.round(validos.reduce((a, p) => a + p.pct, 0) / validos.length) : 0
  const [foco, setFoco] = useState(null)
  return (
    <div className="grafico">
      <div className="grafico-topo"><b>Dia a dia</b><small className="muted">% das tarefas diárias concluídas · média {media}%</small></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Conclusão diária nos últimos ${serie.length} dias, média ${media}%`}>
        {[0, 50, 100].map((v) => {
          const y = H - P - (v / 100) * (H - 2 * P)
          return <g key={v}><line x1={P} x2={W - P} y1={y} y2={y} className="grade-linha" /><text x={4} y={y + 4} className="eixo">{v}</text></g>
        })}
        {d && <path d={d} className="linha-serie" />}
        {validos.map((p) => (
          <circle key={p.data} cx={p.x} cy={p.y} r={foco === p.data ? 5 : 3} className="ponto-serie" onMouseEnter={() => setFoco(p.data)} onMouseLeave={() => setFoco(null)} />
        ))}
        {pts.filter((_, i) => i % 7 === 0 || i === pts.length - 1).map((p) => (
          <text key={p.data} x={p.x} y={H - 6} className="eixo" textAnchor="middle">{br(p.data).slice(0, 5)}</text>
        ))}
      </svg>
      {foco && (() => { const p = pts.find((x) => x.data === foco); return <small className="grafico-dica">{br(p.data)}: {p.pct}% ({p.feitas}/{p.total})</small> })()}
      {!validos.length && <small className="muted">O gráfico aparece quando a equipe começar a marcar tarefas.</small>}
    </div>
  )
}

function Mes({ s }) {
  const serie = serieDias(s, 30)
  const inicio = addDays(new Date(), -29)
  const porPessoa = ativos(s).map((c) => {
    let t = 0, f = 0
    for (let i = 0; i < 30; i++) {
      const d = addDays(inicio, i)
      const p = resumoDia(s, d).pessoas.find((x) => x.colab.id === c.id)
      if (p) { t += p.total; f += p.feitas }
    }
    return { c, t, f, pct: t ? Math.round((f / t) * 100) : 0 }
  }).sort((a, b) => b.pct - a.pct)
  return (
    <>
      <section className="card"><Grafico serie={serie} /></section>
      <section className="card">
        <h2 className="card-titulo">O mês por cargo e pessoa</h2>
        <small className="muted">Últimos 30 dias, tarefas diárias</small>
        {porPessoa.map(({ c, t, f, pct }) => (
          <div key={c.id} className="ranking">
            <Avatar nome={c.nome} pequeno />
            <span className="flex1">{c.nome}</span>
            <div className="ranking-barra"><Barra pct={pct} tom={pct >= 80 ? 'verde' : pct >= 50 ? '' : 'alerta'} /></div>
            <b>{pct}%</b><small className="muted">{f}/{t}</small>
          </div>
        ))}
      </section>
    </>
  )
}

function Pendencias({ s }) {
  const ontem = addDays(new Date(), -1)
  const linhas = []
  for (const c of ativos(s)) {
    for (const b of blocosDoColab(s, c)) {
      if (b.tipo === 'regra') continue
      for (const data of b.periodo === 'dia' ? [new Date(), ontem] : [new Date()]) {
        if (!ativoEm(c, data)) continue
        if (b.periodo === 'dia' && !(b.dias?.length ? b.dias.includes(data.getDay()) : true)) continue
        const st = statusBloco(s, b, c.id, data)
        if (st === 'atrasado' || (st === 'pendente' && b.periodo !== 'dia')) linhas.push({ c, b, st, data })
      }
    }
  }
  if (!linhas.length) return <Vazio titulo="Nenhuma pendência">A equipe está em dia. ✓</Vazio>
  return (
    <div className="lista">
      {linhas.map(({ c, b, st, data }) => (
        <div key={c.id + b.id + data.getDate()} className="linha">
          <Avatar nome={c.nome} pequeno />
          <div className="linha-texto">
            <b>{b.titulo}</b>
            <small className="muted">{c.nome} · {b.periodo === 'dia' ? (data.getDate() === new Date().getDate() ? 'hoje' : 'desde ontem') : `nesta ${b.periodo === 'semana' ? 'semana' : 'mês'}`}{b.hora ? ` · até ${b.hora}` : ''}</small>
          </div>
          <span className={'selo ' + (st === 'atrasado' ? 'alerta' : '')}>{ROTULO_STATUS[st]}</span>
        </div>
      ))}
    </div>
  )
}

function Numeros({ s }) {
  const [mes, setMes] = useState(chaveMes())
  const linhas = numerosDoMes(s, mes)
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return chaveMes(d) })
  return (
    <>
      <div className="filtros">
        <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês">
          {meses.map((m) => <option key={m} value={m}>{nomeMes(m)}</option>)}
        </select>
      </div>
      {!linhas.length && <Vazio titulo="Nenhum número para mostrar">Crie blocos do tipo Meta ou Métrica nos cargos para acompanhar números aqui.</Vazio>}
      <div className="grade-2">
        {linhas.map(({ cargo, bloco, pessoas }) => {
          const max = Math.max(1, ...pessoas.map((p) => p.soma), bloco.tipo === 'meta' && bloco.periodo === 'mes' ? Number(bloco.meta) : 0)
          return (
            <section key={bloco.id} className="card">
              <span className="bloco-tipo">{TIPOS_BLOCO[bloco.tipo].icone} {TIPOS_BLOCO[bloco.tipo].nome} · {cargo.nome}</span>
              <h3>{bloco.titulo}</h3>
              {bloco.tipo === 'meta' && <small className="muted">Alvo: {bloco.meta} {bloco.unidade} por {bloco.periodo === 'mes' ? 'mês' : bloco.periodo}</small>}
              {pessoas.map(({ colab, soma }) => (
                <div key={colab.id} className="numero-linha">
                  <span>{colab.nome}</span>
                  <Barra pct={(soma / max) * 100} tom={bloco.tipo === 'meta' && bloco.periodo === 'mes' && soma >= Number(bloco.meta) ? 'verde' : ''} />
                  <b>{soma.toLocaleString('pt-BR')} <small>{bloco.unidade}</small></b>
                </div>
              ))}
              {!pessoas.length && <small className="muted">Ninguém neste cargo.</small>}
            </section>
          )
        })}
      </div>
    </>
  )
}

export default function Painel({ aba }) {
  const s = useStore()
  const pend = s.pedidos.filter((p) => p.status === 'pendente').length
  return (
    <div className="pagina">
      <div className="sobretitulo"><span className="selo-pro">PRO</span> Gestão PRO</div>
      <h1 className="titulo">{({ hoje: 'Hoje', mes: 'O mês', pendencias: 'Pendências', numeros: 'Números' })[aba] || 'Hoje'}</h1>
      <p className="muted">{diaHumano()}</p>
      <Abas valor={aba} aoMudar={(v) => navegar('/painel/' + v)} opcoes={[
        { v: 'hoje', r: 'Hoje', n: pend || null }, { v: 'mes', r: 'O mês' }, { v: 'pendencias', r: 'Pendências' }, { v: 'numeros', r: 'Números' },
      ]} />
      {aba === 'mes' ? <Mes s={s} /> : aba === 'pendencias' ? <Pendencias s={s} /> : aba === 'numeros' ? <Numeros s={s} /> : <Hoje s={s} />}
    </div>
  )
}
