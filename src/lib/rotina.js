import { iso, inicioSemana, chaveMes, addDays, horaAgora, fromIso } from './datas.js'

export const TIPOS_BLOCO = {
  atividade: { nome: 'Atividade', desc: 'Algo a fazer, que se marca como feito', icone: '✓' },
  checklist: { nome: 'Checklist', desc: 'Uma lista de conferência, item por item', icone: '☑' },
  roteiro: { nome: 'Roteiro', desc: 'Passos que seguem uma ordem', icone: '↳' },
  meta: { nome: 'Meta', desc: 'Um número a atingir no período', icone: '◎' },
  metrica: { nome: 'Métrica', desc: 'Um número para anotar, sem alvo', icone: '#' },
  regra: { nome: 'Regra', desc: 'Uma conduta fixa, lembrada sempre', icone: '§' },
}

export const PERIODOS = { dia: 'Dia', semana: 'Semana', mes: 'Mês' }

export const novoBloco = () => ({
  id: '', tipo: 'atividade', titulo: '', descricao: '', periodo: 'dia',
  dias: [1, 2, 3, 4, 5, 6], hora: '', critico: false, itens: [], meta: '', unidade: '',
})

export function chavePeriodo(periodo, data = new Date()) {
  if (periodo === 'semana') return 'S' + iso(inicioSemana(data))
  if (periodo === 'mes') return 'M' + chaveMes(data)
  return iso(data)
}

/** Bloco vale para esta data? (regras nunca entram na contagem de tarefas) */
export function blocoValeEm(bloco, data = new Date()) {
  if (bloco.tipo === 'regra') return false
  if (bloco.periodo !== 'dia') return true
  if (!bloco.dias || bloco.dias.length === 0) return true
  return bloco.dias.includes(data.getDay())
}

export function getExec(s, bloco, colabId, data = new Date()) {
  const k = chavePeriodo(bloco.periodo, data)
  return s.execucoes?.[k]?.[colabId]?.[bloco.id] || null
}

export function setExec(s, bloco, colabId, data, patch) {
  const k = chavePeriodo(bloco.periodo, data)
  const porPeriodo = s.execucoes[k] || {}
  const porColab = porPeriodo[colabId] || {}
  const atual = porColab[bloco.id] || {}
  return {
    execucoes: {
      ...s.execucoes,
      [k]: { ...porPeriodo, [colabId]: { ...porColab, [bloco.id]: { ...atual, ...patch } } },
    },
  }
}

export function totalMeta(exec) {
  return (exec?.lancamentos || []).reduce((a, l) => a + (Number(l.valor) || 0), 0)
}

export function estaFeito(bloco, exec) {
  if (!exec) return false
  if (bloco.tipo === 'meta') {
    const alvo = Number(bloco.meta) || 0
    return alvo > 0 && totalMeta(exec) >= alvo
  }
  return !!exec.feito
}

export function justificativaDe(s, bloco, colabId, data) {
  const k = chavePeriodo(bloco.periodo, data)
  return s.pedidos.find(
    (p) => p.tipo === 'justificativa' && p.blocoId === bloco.id && p.colabId === colabId && p.periodo === k && p.status !== 'recusado',
  )
}

/** feito | justificado | atrasado | pendente */
export function statusBloco(s, bloco, colabId, data = new Date(), agora = new Date()) {
  const exec = getExec(s, bloco, colabId, data)
  if (estaFeito(bloco, exec)) return 'feito'
  if (justificativaDe(s, bloco, colabId, data)) return 'justificado'
  const hoje = iso(agora)
  const dia = iso(data)
  if (bloco.periodo === 'dia') {
    if (dia < hoje) return 'atrasado'
    if (dia === hoje && bloco.hora && horaAgora(agora) > bloco.hora) return 'atrasado'
    return 'pendente'
  }
  if (chavePeriodo(bloco.periodo, data) !== chavePeriodo(bloco.periodo, agora)) return 'atrasado'
  return 'pendente'
}

/** O colaborador já fazia parte da equipe nesta data? (não cobra dias antes do cadastro) */
export function ativoEm(colab, data) {
  if (colab.ativo === false && colab.desligamento && iso(data) > colab.desligamento) return false
  return !colab.criadoEm || iso(data) >= colab.criadoEm
}

export function blocosDoColab(s, colab) {
  const cargo = s.cargos.find((c) => c.id === colab?.cargoId)
  return cargo ? cargo.blocos || [] : []
}

/** Resumo de um dia: tarefas diárias de todos os colaboradores ativos */
export function resumoDia(s, data = new Date(), agora = new Date()) {
  const pessoas = []
  let total = 0, feitas = 0, justificadas = 0, atrasadas = 0, noPrazo = 0
  for (const colab of s.colaboradores.filter((c) => c.ativo !== false && ativoEm(c, data))) {
    const blocos = blocosDoColab(s, colab).filter((b) => b.periodo === 'dia' && blocoValeEm(b, data))
    const st = blocos.map((b) => ({ bloco: b, status: statusBloco(s, b, colab.id, data, agora) }))
    const p = {
      colab, total: st.length,
      feitas: st.filter((x) => x.status === 'feito').length,
      justificadas: st.filter((x) => x.status === 'justificado').length,
      atrasadas: st.filter((x) => x.status === 'atrasado'),
      pendentes: st.filter((x) => x.status === 'pendente'),
      limite: blocos.filter((b) => b.hora).map((b) => b.hora).sort().pop() || '',
    }
    pessoas.push(p)
    total += p.total; feitas += p.feitas; justificadas += p.justificadas
    atrasadas += p.atrasadas.length; noPrazo += p.pendentes.length
  }
  return { pessoas, total, feitas, justificadas, atrasadas, noPrazo, pct: total ? Math.round((feitas / total) * 100) : 0 }
}

/** % de conclusão diário dos últimos n dias (para o gráfico do mês) */
export function serieDias(s, n = 30, agora = new Date()) {
  const out = []
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(agora, -i)
    const r = resumoDia(s, d, agora)
    out.push({ data: iso(d), pct: r.total ? Math.round((r.feitas / r.total) * 100) : null, total: r.total, feitas: r.feitas })
  }
  return out
}

/** Soma dos números lançados (metas e métricas) por colaborador no mês */
export function numerosDoMes(s, chaveM, agora = new Date()) {
  const linhas = []
  for (const cargo of s.cargos) {
    for (const bloco of cargo.blocos || []) {
      if (bloco.tipo !== 'meta' && bloco.tipo !== 'metrica') continue
      const pessoas = s.colaboradores.filter((c) => c.cargoId === cargo.id && c.ativo !== false).map((colab) => {
        let soma = 0
        for (const [k, porColab] of Object.entries(s.execucoes)) {
          const e = porColab?.[colab.id]?.[bloco.id]
          if (!e) continue
          const mesDaChave = k.startsWith('M') ? k.slice(1) : k.startsWith('S') ? k.slice(1, 8) : k.slice(0, 7)
          if (mesDaChave !== chaveM) continue
          soma += bloco.tipo === 'meta' ? totalMeta(e) : Number(e.valor) || 0
        }
        return { colab, soma }
      })
      linhas.push({ cargo, bloco, pessoas })
    }
  }
  return linhas
}

export function dataDaChave(k) {
  if (k.startsWith('S')) return fromIso(k.slice(1))
  if (k.startsWith('M')) return fromIso(k.slice(1) + '-01')
  return fromIso(k)
}
