import { useSyncExternalStore } from 'react'

const KEY = 'ponto-da-casa:v1'

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const emptyState = () => ({
  empresa: {
    razao: '', fantasia: '', cnpj: '', endereco: '', cidade: '',
    responsavel: '', cargoResponsavel: 'Proprietária', telefone: '', ramo: 'Padaria e confeitaria',
  },
  cultura: { missao: '', visao: '', valores: [], frase: '' },
  cargos: [],
  colaboradores: [],
  documentos: [],   // { id, tipo, titulo, colabId, data, dados, criadoEm }
  ocorrencias: [],  // { id, colabId, tipo, data, descricao, docId }
  execucoes: {},    // { [chavePeriodo]: { [colabId]: { [blocoId]: { feito, hora, valor, itens } } } }
  pedidos: [],      // { id, colabId, blocoId, tipo, texto, status, criadoEm, resposta }
  config: { pinGestor: '' },
})

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyState()
    const base = emptyState()
    const saved = JSON.parse(raw)
    return { ...base, ...saved, empresa: { ...base.empresa, ...saved.empresa }, config: { ...base.config, ...saved.config } }
  } catch {
    return emptyState()
  }
}

let state = load()
const listeners = new Set()

export function getState() {
  return state
}

export function setState(updater) {
  state = typeof updater === 'function' ? updater(state) : updater
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

/** Atualiza só uma parte: update(s => ({ cargos: [...] })) */
export function update(fn) {
  setState((s) => ({ ...s, ...fn(s) }))
}

export function useStore(selector = (s) => s) {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    () => selector(state),
  )
}

export function exportBackup() {
  return JSON.stringify(state, null, 2)
}

export function importBackup(text) {
  const parsed = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object' || !('empresa' in parsed)) {
    throw new Error('Arquivo não parece um backup do Ponto da Casa.')
  }
  setState({ ...emptyState(), ...parsed })
}

export function resetAll() {
  setState(emptyState())
}

// ---------- helpers de consulta ----------
export const colabById = (s, id) => s.colaboradores.find((c) => c.id === id)
export const cargoById = (s, id) => s.cargos.find((c) => c.id === id)
export const cargoDoColab = (s, colab) => (colab ? cargoById(s, colab.cargoId) : null)
export const ativos = (s) => s.colaboradores.filter((c) => c.ativo !== false)
