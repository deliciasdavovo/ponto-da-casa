import { useEffect, useState } from 'react'
import { useStore, colabById } from './store.js'
import { Link, Toast } from './components/ui.jsx'
import Entrar from './pages/Entrar.jsx'
import Inicio from './pages/Inicio.jsx'
import Documentos, { MeusDocumentos } from './pages/Documentos.jsx'
import EditorDocumento from './pages/EditorDocumento.jsx'
import Equipe, { FichaColaborador } from './pages/Equipe.jsx'
import Cargos, { EditorCargo } from './pages/Cargos.jsx'
import Painel from './pages/Painel.jsx'
import Empresa from './pages/Empresa.jsx'
import MeuDia, { MeuHistorico, MinhaConta } from './pages/MeuDia.jsx'

const SESSAO = 'ponto-da-casa:sessao'

export function useSessao() {
  const [sessao, set] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SESSAO)) } catch { return null }
  })
  const salvar = (v) => {
    if (v) localStorage.setItem(SESSAO, JSON.stringify(v))
    else localStorage.removeItem(SESSAO)
    set(v)
  }
  return [sessao, salvar]
}

function useRota() {
  const ler = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]
  const [rota, setRota] = useState(ler)
  useEffect(() => {
    const f = () => { setRota(ler()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return rota
}

const MENU = [
  { grupo: null, itens: [{ to: '/', r: 'Início', i: '⌂' }] },
  { grupo: 'Documentos', itens: [
    { to: '/documentos', r: 'Gerar documento', i: '＋' },
    { to: '/meus-documentos', r: 'Meus documentos', i: '▤' },
  ] },
  { grupo: 'Gestão PRO', itens: [
    { to: '/painel', r: 'Painel de controle', i: '◉' },
    { to: '/cargos', r: 'Cargos e rotinas', i: '☰' },
    { to: '/equipe', r: 'Equipe', i: '☺' },
  ] },
  { grupo: 'Conta', itens: [{ to: '/empresa', r: 'Minha empresa', i: '⚙' }] },
]

function ShellGestor({ rota, sair, children }) {
  const empresa = useStore((s) => s.empresa)
  const [menuAberto, setMenuAberto] = useState(false)
  useEffect(() => setMenuAberto(false), [rota])
  const ativo = (to) => (to === '/' ? rota === '/' : rota.startsWith(to))
  return (
    <div className="shell">
      <header className="topo-mobile">
        <button className="btn-icone" aria-label="Abrir menu" onClick={() => setMenuAberto(true)}>☰</button>
        <span className="marca-mini">Ponto da Casa</span>
        <span />
      </header>
      <aside className={'lateral' + (menuAberto ? ' aberta' : '')}>
        <div className="marca">
          <span className="marca-logo">PC</span>
          <div>
            <b>Ponto da Casa</b>
            <small>{empresa.fantasia || 'Gestão da equipe'}</small>
          </div>
        </div>
        <nav>
          {MENU.map((g, gi) => (
            <div key={gi} className="nav-grupo">
              {g.grupo && <div className="nav-titulo">{g.grupo}{g.grupo.includes('PRO') && <span className="selo-pro">PRO</span>}</div>}
              {g.itens.map((it) => (
                <Link key={it.to} to={it.to} className={'nav-item' + (ativo(it.to) ? ' ativo' : '')}>
                  <span className="nav-i">{it.i}</span>{it.r}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <button className="nav-item sair" onClick={sair}><span className="nav-i">⎋</span>Sair</button>
      </aside>
      {menuAberto && <div className="lateral-fundo" onClick={() => setMenuAberto(false)} />}
      <main className="conteudo">{children}</main>
    </div>
  )
}

function ShellColab({ rota, children }) {
  const ativo = (to) => (to === '/' ? rota === '/' : rota.startsWith(to))
  return (
    <div className="shell-colab">
      <main className="conteudo-colab">{children}</main>
      <nav className="barra-inferior">
        {[{ to: '/', r: 'Meu dia', i: '☀' }, { to: '/historico', r: 'Meu histórico', i: '↺' }, { to: '/conta', r: 'Minha conta', i: '☺' }].map((it) => (
          <Link key={it.to} to={it.to} className={ativo(it.to) ? 'ativo' : ''}>
            <span>{it.i}</span>{it.r}
          </Link>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  const [sessao, setSessao] = useSessao()
  const rota = useRota()
  const colab = useStore((s) => (sessao?.perfil === 'colab' ? colabById(s, sessao.id) : null))
  const sair = () => { setSessao(null); window.location.hash = '/' }

  if (!sessao || (sessao.perfil === 'colab' && (!colab || colab.ativo === false))) {
    return (<><Entrar aoEntrar={(s) => { setSessao(s); window.location.hash = '/' }} /><Toast /></>)
  }

  if (sessao.perfil === 'colab') {
    let pag
    if (rota.startsWith('/historico')) pag = <MeuHistorico colab={colab} />
    else if (rota.startsWith('/conta')) pag = <MinhaConta colab={colab} sair={sair} />
    else pag = <MeuDia colab={colab} />
    return (<><ShellColab rota={rota}>{pag}</ShellColab><Toast /></>)
  }

  const partes = rota.split('/').filter(Boolean)
  let pag
  switch (partes[0]) {
    case 'documentos': pag = <Documentos />; break
    case 'meus-documentos': pag = <MeusDocumentos />; break
    case 'doc': pag = <EditorDocumento key={rota} tipo={partes[1]} docId={partes[2]} />; break
    case 'equipe': pag = partes[1] ? <FichaColaborador id={partes[1]} /> : <Equipe />; break
    case 'cargos': pag = partes[1] ? <EditorCargo id={partes[1]} /> : <Cargos />; break
    case 'painel': pag = <Painel aba={partes[1] || 'hoje'} />; break
    case 'empresa': pag = <Empresa />; break
    default: pag = <Inicio />
  }
  return (<><ShellGestor rota={rota} sair={sair}>{pag}</ShellGestor><Toast /></>)
}
