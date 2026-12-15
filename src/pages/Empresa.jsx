import { useRef, useState } from 'react'
import { useStore, update, exportBackup, importBackup, resetAll } from '../store.js'
import { cargosExemplo, equipeExemplo } from '../lib/exemplo.js'
import { iso } from '../lib/datas.js'
import { avisar } from '../components/ui.jsx'
import { CampoEmpresa } from './EditorDocumento.jsx'

export default function Empresa() {
  const s = useStore()
  const [pin, setPin] = useState('')
  const arquivo = useRef(null)

  const baixar = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `ponto-da-casa-backup-${iso()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const restaurar = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!confirm('Restaurar o backup substitui TODOS os dados atuais deste aparelho. Continuar?')) return
    try { importBackup(await f.text()); avisar('Backup restaurado.') } catch (err) { alert(err.message) }
    e.target.value = ''
  }
  const exemplo = () => {
    if (!confirm('Adicionar os cargos e a equipe de exemplo da padaria? (Não apaga o que já existe.)')) return
    update((st) => { const cargos = cargosExemplo(); return { cargos: [...st.cargos, ...cargos], colaboradores: [...st.colaboradores, ...equipeExemplo(cargos)] } })
    avisar('Exemplo adicionado.')
  }

  return (
    <div className="pagina">
      <div className="sobretitulo">Conta</div>
      <h1 className="titulo">Minha empresa</h1>

      <section className="card">
        <h2 className="card-titulo">Dados da empresa</h2>
        <CampoEmpresa />
      </section>

      <section className="card">
        <h2 className="card-titulo">PIN do gestor</h2>
        <form className="linha-toggle" onSubmit={(e) => { e.preventDefault(); if (pin.length < 4) return; update((st) => ({ config: { ...st.config, pinGestor: pin } })); setPin(''); avisar('PIN alterado.') }}>
          <input inputMode="numeric" maxLength={6} type="password" placeholder="Novo PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-label="Novo PIN" />
          <button className="btn" disabled={pin.length < 4}>Alterar</button>
        </form>
      </section>

      <section className="card">
        <h2 className="card-titulo">Backup dos dados</h2>
        <p className="muted">Os dados ficam guardados neste aparelho. Baixe um backup toda semana e guarde no Drive ou no WhatsApp — assim nada se perde se o celular trocar ou o navegador for limpo.</p>
        <div className="acoes">
          <button className="btn" onClick={baixar}>⤓ Baixar backup</button>
          <button className="btn sec" onClick={() => arquivo.current?.click()}>⤒ Restaurar backup</button>
          <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={restaurar} />
        </div>
        <small className="muted bloco">{s.documentos.length} documentos · {s.colaboradores.length} colaboradores · {s.cargos.length} cargos</small>
      </section>

      <section className="card">
        <h2 className="card-titulo">Sobre o controle de ponto</h2>
        <p className="muted">Este app organiza rotina, documentos e disciplina. Ele <b>não</b> substitui o registro oficial de jornada: para isso, use folha/livro de ponto assinado ou um aplicativo de ponto certificado (Portaria MTP 671/2021). Empresas com até 20 empregados não são obrigadas a controlar ponto (art. 74, §2º, da CLT).</p>
        <p className="muted">Os modelos de documento seguem a CLT, mas não substituem a orientação do seu contador ou advogado trabalhista. Revise antes de usar pela primeira vez.</p>
      </section>

      <section className="card">
        <h2 className="card-titulo">Avançado</h2>
        <div className="acoes">
          <button className="btn sec" onClick={exemplo}>Adicionar exemplo da padaria</button>
          <button className="btn link perigo" onClick={() => { if (confirm('Apagar TODOS os dados deste aparelho? Faça um backup antes.') && confirm('Tem certeza? Não dá para desfazer.')) { resetAll(); localStorage.removeItem('ponto-da-casa:sessao'); location.hash = '/'; location.reload() } }}>Apagar todos os dados</button>
        </div>
      </section>
    </div>
  )
}
