import { useStore, ativos } from '../store.js'
import { saudacao, diaHumano, chaveMes, br } from '../lib/datas.js'
import { resumoDia } from '../lib/rotina.js'
import { DOCS, FRENTES } from '../lib/documentos.js'
import { Anel, Barra, Link } from '../components/ui.jsx'

export function etapasEmOrdem(s) {
  const time = ativos(s)
  const temDoc = (tipo) => s.documentos.some((d) => d.tipo === tipo)
  const cienciaOk = time.length > 0 && time.every((c) => s.documentos.some((d) => d.tipo === 'termo_regimento' && d.colabId === c.id))
  return [
    { k: 'empresa', r: 'Empresa', ok: !!(s.empresa.razao || s.empresa.fantasia) && !!s.empresa.cnpj, to: '/empresa', dica: 'cadastrar razão social e CNPJ' },
    { k: 'funcoes', r: 'Funções', ok: s.cargos.length > 0 && s.cargos.every((c) => (c.responsabilidades || []).length), to: '/documentos', dica: 'fazer o Mapa de Funções de cada cargo' },
    { k: 'equipe', r: 'Equipe', ok: time.length > 0 && time.every((c) => c.cargoId), to: '/equipe', dica: 'cadastrar a equipe com cargo' },
    { k: 'regimento', r: 'Regimento', ok: temDoc('regimento'), to: '/doc/regimento', dica: 'gerar o Regimento Interno' },
    { k: 'cultura', r: 'Cultura', ok: !!s.cultura.missao, to: '/doc/quadro_cultura', dica: 'montar o Quadro de Cultura' },
    { k: 'ciencia', r: 'Ciência', ok: cienciaOk, to: '/documentos', dica: 'colher o Termo de Ciência de todos' },
  ]
}

export default function Inicio() {
  const s = useStore()
  const etapas = etapasEmOrdem(s)
  const feitas = etapas.filter((e) => e.ok).length
  const pct = Math.round((feitas / etapas.length) * 100)
  const proxima = etapas.find((e) => !e.ok)
  const time = ativos(s)
  const mes = chaveMes()
  const avaliados = new Set(s.documentos.filter((d) => d.tipo === 'avaliacao' && d.dados?.mes === mes).map((d) => d.colabId))
  const hoje = resumoDia(s)
  const pedidos = s.pedidos.filter((p) => p.status === 'pendente').length
  const ultimo = [...s.documentos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0]

  return (
    <div className="pagina">
      <div className="sobretitulo">{diaHumano()}</div>
      <h1 className="titulo">{saudacao()}, {(s.empresa.responsavel || '').split(' ')[0] || 'gestor(a)'}.</h1>

      <section className="card destaque">
        <div className="em-ordem">
          <Anel pct={pct} claro tamanho={96} sub="em ordem" />
          <div className="em-ordem-texto">
            <h2>Sua empresa em ordem</h2>
            <p>{proxima ? <>Próximo: <Link to={proxima.to}>{proxima.dica}</Link>.</> : 'Tudo em ordem. Agora é manter a rotina!'}</p>
            <div className="em-ordem-grid">
              {etapas.map((e) => (
                <Link key={e.k} to={e.to} className={'etapa' + (e.ok ? ' ok' : '')}>
                  <span className="etapa-bola">{e.ok ? '✓' : ''}</span>{e.r}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grade-3">
        <Link to="/equipe" className="card mini">
          <div className="mini-topo"><span>Equipe</span><span className="mini-i">☺</span></div>
          <b className="numero">{avaliados.size}<small> de {time.length}</small></b>
          <small className="muted">avaliados este mês</small>
          <Barra pct={time.length ? (avaliados.size / time.length) * 100 : 0} />
        </Link>
        <Link to="/meus-documentos" className="card mini">
          <div className="mini-topo"><span>Documentos</span><span className="mini-i">▤</span></div>
          <b className="numero">{s.documentos.length}</b>
          <small className="muted">{ultimo ? `Último: ${ultimo.titulo} (${br(ultimo.data)})` : 'gerados até aqui'}</small>
        </Link>
        <Link to="/painel" className="card mini">
          <div className="mini-topo"><span>Rotina de hoje</span><span className="selo-pro">PRO</span></div>
          <b className="numero">{hoje.feitas}<small> de {hoje.total}</small></b>
          <small className="muted">{pedidos ? `${pedidos} pedido(s) precisam de você` : `${hoje.atrasadas} atrasada(s)`}</small>
          <Barra pct={hoje.pct} tom="verde" />
        </Link>
      </div>

      <h2 className="secao">Gerar um documento</h2>
      <div className="grade-4">
        {FRENTES.map((f, i) => (
          <Link key={f.id} to={'/documentos?f=' + f.id} className="card frente">
            <span className="frente-n">0{i + 1}</span>
            <b>{f.nome}</b>
            <small className="muted">{f.desc}</small>
            <small className="frente-docs">{Object.values(DOCS).filter((d) => d.frente === f.id).length} documentos</small>
          </Link>
        ))}
      </div>
    </div>
  )
}
