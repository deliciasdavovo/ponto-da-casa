import { useState } from 'react'
import { useStore, update, ativos } from '../store.js'
import { cargosExemplo, equipeExemplo } from '../lib/exemplo.js'
import { Avatar, avisar } from '../components/ui.jsx'

function CampoPin({ valor, aoMudar, autoFocus, rotulo = 'PIN' }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <input
        className="pin" inputMode="numeric" type="password" maxLength={6} autoFocus={autoFocus}
        value={valor} onChange={(e) => aoMudar(e.target.value.replace(/\D/g, ''))} placeholder="••••"
      />
    </label>
  )
}

function PrimeiroAcesso() {
  const [f, setF] = useState({ fantasia: '', responsavel: '', pin: '', exemplo: true })
  const ok = f.fantasia.trim() && f.responsavel.trim() && f.pin.length >= 4
  const criar = (e) => {
    e.preventDefault()
    if (!ok) return
    update((s) => {
      const cargos = f.exemplo ? cargosExemplo() : []
      return {
        empresa: { ...s.empresa, fantasia: f.fantasia.trim(), responsavel: f.responsavel.trim() },
        config: { ...s.config, pinGestor: f.pin },
        cargos,
        colaboradores: f.exemplo ? equipeExemplo(cargos) : [],
      }
    })
    avisar('Tudo pronto! Agora entre como gestor.')
  }
  return (
    <form className="entrar-card" onSubmit={criar}>
      <h1>Vamos começar</h1>
      <p className="muted">Em 1 minuto sua empresa está pronta para organizar a equipe.</p>
      <label className="campo"><span>Nome da empresa</span>
        <input value={f.fantasia} onChange={(e) => setF({ ...f, fantasia: e.target.value })} placeholder="Padaria Delícias da Vovó" autoFocus />
      </label>
      <label className="campo"><span>Seu nome</span>
        <input value={f.responsavel} onChange={(e) => setF({ ...f, responsavel: e.target.value })} placeholder="Como você quer ser chamada" />
      </label>
      <CampoPin valor={f.pin} aoMudar={(pin) => setF({ ...f, pin })} rotulo="Crie um PIN de gestor (4 a 6 números)" />
      <label className="check">
        <input type="checkbox" checked={f.exemplo} onChange={(e) => setF({ ...f, exemplo: e.target.checked })} />
        <span>Começar com cargos e rotinas de exemplo de padaria (dá para editar tudo depois)</span>
      </label>
      <button className="btn grande" disabled={!ok}>Criar minha empresa</button>
    </form>
  )
}

export default function Entrar({ aoEntrar }) {
  const s = useStore()
  const [modo, setModo] = useState(null) // gestor | colab
  const [colabId, setColabId] = useState(null)
  const [pin, setPin] = useState('')
  const [erro, setErro] = useState('')

  if (!s.config.pinGestor) {
    return <div className="entrar"><div className="entrar-marca">Ponto da Casa</div><PrimeiroAcesso /></div>
  }

  const tentar = (e) => {
    e.preventDefault()
    if (modo === 'gestor') {
      if (pin === s.config.pinGestor) aoEntrar({ perfil: 'gestor' })
      else setErro('PIN incorreto.')
    } else {
      const c = s.colaboradores.find((x) => x.id === colabId)
      if (c && (c.pin || '') === pin) aoEntrar({ perfil: 'colab', id: c.id })
      else setErro('PIN incorreto. Peça ao seu gestor para conferir.')
    }
  }
  const voltar = () => { setModo(null); setColabId(null); setPin(''); setErro('') }
  const colabSel = s.colaboradores.find((x) => x.id === colabId)

  return (
    <div className="entrar">
      <div className="entrar-marca">Ponto da Casa</div>
      <div className="entrar-card">
        <h1>{s.empresa.fantasia || 'Bem-vindo(a)'}</h1>
        {!modo && (
          <>
            <p className="muted">Quem está entrando?</p>
            <div className="entrar-opcoes">
              <button className="opcao" onClick={() => setModo('gestor')}>
                <b>Sou gestor(a)</b><small>Documentos, equipe e painel</small>
              </button>
              <button className="opcao" onClick={() => setModo('colab')}>
                <b>Sou colaborador(a)</b><small>Ver e marcar minhas tarefas</small>
              </button>
            </div>
          </>
        )}
        {modo === 'colab' && !colabId && (
          <>
            <p className="muted">Toque no seu nome</p>
            <div className="lista-nomes">
              {ativos(s).map((c) => (
                <button key={c.id} className="nome" onClick={() => setColabId(c.id)}><Avatar nome={c.nome} />{c.nome}</button>
              ))}
              {!ativos(s).length && <p className="muted">Nenhum colaborador cadastrado ainda. O gestor cadastra em Equipe.</p>}
            </div>
            <button className="btn link" onClick={voltar}>← Voltar</button>
          </>
        )}
        {(modo === 'gestor' || colabId) && (
          <form onSubmit={tentar}>
            <p className="muted">{modo === 'gestor' ? 'Digite o PIN de gestor' : `Olá, ${colabSel?.nome.split(' ')[0]}! Digite seu PIN`}</p>
            <CampoPin valor={pin} aoMudar={(v) => { setPin(v); setErro('') }} autoFocus />
            {erro && <p className="erro">{erro}</p>}
            <button className="btn grande" disabled={pin.length < 4}>Entrar</button>
            <button type="button" className="btn link" onClick={voltar}>← Voltar</button>
          </form>
        )}
      </div>
    </div>
  )
}
