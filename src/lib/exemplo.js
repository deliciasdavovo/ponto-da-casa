import { uid } from '../store.js'
import { iso } from './datas.js'

const SEG_SAB = [1, 2, 3, 4, 5, 6]
const b = (tipo, titulo, extra = {}) => ({
  id: uid(), tipo, titulo, descricao: '', periodo: 'dia', dias: SEG_SAB, hora: '', critico: false, itens: [], meta: '', unidade: '', ...extra,
})

export function cargosExemplo() {
  return [
    {
      id: uid(), nome: 'Atendente de Balcão',
      descricao: 'Receber cada cliente com simpatia e garantir que o balcão esteja sempre cheio, limpo e bonito.',
      responsabilidades: ['Atender e embalar pedidos no balcão', 'Repor pães e doces na vitrine', 'Manter balcão, vitrine e salão limpos', 'Anotar encomendas no caderno/sistema'],
      naoFaz: ['Operar forno e cilindro', 'Abrir ou fechar o caixa', 'Fazer compras com fornecedores'],
      blocos: [
        b('checklist', 'Abertura do balcão', { hora: '06:15', critico: true, itens: ['Vitrine limpa', 'Pães da primeira fornada expostos', 'Etiquetas de preço conferidas', 'Máquina de café ligada'] }),
        b('atividade', 'Repor a vitrine após o pico da manhã', { hora: '09:30', descricao: 'Nada de bandeja vazia à vista do cliente.' }),
        b('atividade', 'Limpar mesas e salão', { hora: '11:00' }),
        b('metrica', 'Encomendas anotadas', { unidade: 'encomendas', descricao: 'Quantas encomendas você anotou hoje.' }),
        b('meta', 'Vendas de bolo inteiro', { periodo: 'mes', meta: 40, unidade: 'bolos', descricao: 'Ofereça o bolo do dia a cada cliente.' }),
        b('regra', 'Cumprimentar todo cliente em até 5 segundos', { descricao: 'Mesmo ocupado, olhe e diga “já te atendo!”.' }),
      ],
    },
    {
      id: uid(), nome: 'Operador(a) de Caixa',
      descricao: 'Cuidar do dinheiro da casa com atenção total: troco certo, caixa batendo, cliente bem tratado.',
      responsabilidades: ['Abrir e fechar o caixa', 'Conferir troco na abertura e no fechamento', 'Registrar todas as vendas', 'Avisar o responsável sobre qualquer diferença'],
      naoFaz: ['Dar desconto sem autorização', 'Emprestar a senha do caixa', 'Atender no balcão deixando o caixa aberto'],
      blocos: [
        b('roteiro', 'Abrir o caixa', { hora: '06:00', critico: true, itens: ['Conferir fundo de troco', 'Ligar maquininhas', 'Testar impressora fiscal', 'Registrar valor de abertura'] }),
        b('atividade', 'Sangria do meio-dia', { hora: '12:30', descricao: 'Retirar o excesso de dinheiro e entregar ao responsável.' }),
        b('checklist', 'Fechamento do caixa', { hora: '14:15', critico: true, itens: ['Contar dinheiro', 'Conferir relatório das maquininhas', 'Anotar diferença (se houver)', 'Entregar envelope ao responsável'] }),
        b('metrica', 'Diferença no caixa (R$)', { unidade: 'R$', descricao: 'Anote 0 se o caixa bateu.' }),
        b('regra', 'Desconto só com autorização', { descricao: 'Qualquer desconto precisa do OK do responsável.' }),
      ],
    },
    {
      id: uid(), nome: 'Padeiro(a)',
      descricao: 'Garantir pão quentinho, no ponto certo, na hora certa, todos os dias.',
      responsabilidades: ['Preparar massas conforme a ficha técnica', 'Controlar as fornadas do dia', 'Manter a produção limpa e organizada', 'Avisar quando um insumo estiver acabando'],
      naoFaz: ['Atender no balcão', 'Operar o caixa'],
      blocos: [
        b('checklist', 'Higienização da produção', { hora: '05:30', critico: true, itens: ['Bancadas higienizadas', 'Mãos lavadas e touca colocada', 'Temperatura da câmara anotada'] }),
        b('meta', 'Fornadas de pão francês', { meta: 6, unidade: 'fornadas', hora: '17:00', descricao: 'Mínimo de 6 fornadas por dia.' }),
        b('metrica', 'Pães que sobraram no fim do dia', { unidade: 'unidades' }),
        b('atividade', 'Lista de insumos para a semana', { periodo: 'semana', descricao: 'Anote o que está acabando e entregue ao responsável.' }),
        b('regra', 'Nada de adornos na produção', { descricao: 'Sem anel, pulseira, relógio ou brinco.' }),
      ],
    },
    {
      id: uid(), nome: 'Confeiteiro(a)',
      descricao: 'Produzir bolos e doces bonitos e saborosos, cumprindo as encomendas no prazo.',
      responsabilidades: ['Produzir bolos, tortas e doces da vitrine', 'Cumprir as encomendas no horário combinado', 'Controlar validade dos produtos'],
      naoFaz: ['Operar o caixa', 'Fazer compras sem autorização'],
      blocos: [
        b('atividade', 'Conferir encomendas do dia', { hora: '07:00', critico: true }),
        b('checklist', 'Controle de validade da vitrine', { hora: '08:00', itens: ['Etiquetas com data em todos os doces', 'Retirar o que venceu', 'Anotar perdas'] }),
        b('metrica', 'Bolos produzidos', { unidade: 'bolos' }),
        b('regra', 'Encomenda sai sempre com foto enviada ao cliente', {}),
      ],
    },
  ]
}

export function equipeExemplo(cargos) {
  const pega = (i) => cargos[i]?.id || ''
  return [
    { id: uid(), nome: 'Ana Souza', cargoId: pega(0), admissao: '2024-03-04', cpf: '', telefone: '', pin: '1111', ativo: true, criadoEm: iso() },
    { id: uid(), nome: 'Bruno Lima', cargoId: pega(1), admissao: '2023-08-14', cpf: '', telefone: '', pin: '2222', ativo: true, criadoEm: iso() },
    { id: uid(), nome: 'Carla Mendes', cargoId: pega(2), admissao: '2022-11-01', cpf: '', telefone: '', pin: '3333', ativo: true, criadoEm: iso() },
    { id: uid(), nome: 'Diego Rocha', cargoId: pega(3), admissao: '2025-02-10', cpf: '', telefone: '', pin: '4444', ativo: true, criadoEm: iso() },
  ]
}
