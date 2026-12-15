import { br, porExtenso, nomeMes, chaveMes, iso } from './datas.js'

// ---------- utilidades de renderização ----------
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const blank = (v, w = 180) => (v ? esc(v) : `<span class="blank" style="min-width:${w}px"></span>`)
const lista = (arr) => {
  const xs = (arr || []).filter((x) => String(x).trim())
  return xs.length ? `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted">—</p>'
}
const p = (t) => `<p>${t}</p>`

function cabecalho(ctx, titulo, subtitulo = '') {
  const e = ctx.empresa
  const nome = e.fantasia || e.razao || 'Nome da empresa'
  const linha2 = [e.razao && e.fantasia ? e.razao : '', e.cnpj ? `CNPJ ${e.cnpj}` : ''].filter(Boolean).join(' · ')
  return `
  <header class="doc-head">
    <div class="doc-empresa">${esc(nome)}</div>
    ${linha2 ? `<div class="doc-empresa-sub">${esc(linha2)}</div>` : ''}
    ${e.endereco ? `<div class="doc-empresa-sub">${esc(e.endereco)}${e.cidade ? ' · ' + esc(e.cidade) : ''}</div>` : ''}
  </header>
  <h1 class="doc-titulo">${esc(titulo)}</h1>
  ${subtitulo ? `<div class="doc-subtitulo">${subtitulo}</div>` : ''}`
}

function assinaturas(pessoas) {
  return `<div class="doc-assinaturas">${pessoas
    .map((x) => `<div class="ass"><div class="ass-linha"></div><div>${esc(x.nome || '')}</div><div class="muted">${esc(x.papel || '')}</div></div>`)
    .join('')}</div>`
}

function localData(ctx, data) {
  const cidade = ctx.empresa.cidade ? esc(ctx.empresa.cidade.split('/')[0].split('-')[0].trim()) + ', ' : ''
  const d = data ? new Date(data + 'T12:00') : new Date()
  return `<p class="doc-local">${cidade}${porExtenso(d)}.</p>`
}

function bloco(titulo, html) {
  return `<section class="doc-sec"><h2>${esc(titulo)}</h2>${html}</section>`
}

const quemAssinaEmpresa = (ctx) => ({ nome: ctx.empresa.responsavel || 'Responsável pela empresa', papel: ctx.empresa.cargoResponsavel || 'Empregador' })
const quemColab = (ctx) => ({ nome: ctx.colab?.nome || 'Colaborador(a)', papel: 'Colaborador(a)' })

function linhaColab(ctx) {
  const c = ctx.colab
  return `<table class="doc-tab">
    <tr><th>Colaborador(a)</th><td>${blank(c?.nome, 240)}</td><th>Cargo</th><td>${blank(ctx.cargo?.nome, 140)}</td></tr>
    <tr><th>CPF</th><td>${blank(c?.cpf, 140)}</td><th>Admissão</th><td>${c?.admissao ? br(c.admissao) : blank('', 100)}</td></tr>
  </table>`
}

// ---------- escada disciplinar ----------
export const ESCADA = [
  { tipo: 'conversa', nome: 'Conversa individual', doc: 'conversa' },
  { tipo: 'verbal', nome: 'Advertência verbal', doc: 'adv_verbal' },
  { tipo: 'escrita', nome: 'Advertência escrita', doc: 'adv_escrita' },
  { tipo: 'suspensao', nome: 'Suspensão disciplinar', doc: 'suspensao' },
]

/** Sugere a próxima medida, olhando os últimos 6 meses do colaborador */
export function medidaSugerida(ocorrencias, colabId, gravidade = 'leve') {
  const seisMeses = new Date()
  seisMeses.setMonth(seisMeses.getMonth() - 6)
  const recentes = ocorrencias.filter((o) => o.colabId === colabId && new Date(o.data + 'T12:00') >= seisMeses)
  const conta = (t) => recentes.filter((o) => o.tipo === t).length
  let idx = 0
  if (conta('suspensao') >= 1) idx = 3
  else if (conta('escrita') >= 2) idx = 3
  else if (conta('escrita') >= 1 || conta('verbal') >= 2) idx = 2
  else if (conta('verbal') >= 1 || conta('conversa') >= 1) idx = 1
  if (gravidade === 'media') idx = Math.max(idx, 2)
  if (gravidade === 'grave') idx = 3
  const motivo =
    recentes.length === 0
      ? 'Nenhuma ocorrência nos últimos 6 meses.'
      : `${recentes.length} ocorrência(s) nos últimos 6 meses: ` +
        ESCADA.map((e) => (conta(e.tipo) ? `${conta(e.tipo)} ${e.nome.toLowerCase()}` : '')).filter(Boolean).join(', ') + '.'
  const alerta =
    conta('suspensao') >= 1
      ? 'Já existe suspensão recente. Em caso de nova falta, avalie com seu contador/advogado a dispensa por justa causa (art. 482 da CLT).'
      : ''
  return { ...ESCADA[idx], motivo, alerta, recentes }
}

const historicoHtml = (ctx) => {
  const hs = (ctx.ocorrencias || []).filter((o) => o.colabId === ctx.colab?.id && o.docId !== ctx.docId)
  if (!hs.length) return p('Não há medidas anteriores registradas.')
  return `<table class="doc-tab"><tr><th>Data</th><th>Medida</th><th>Motivo</th></tr>${hs
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((o) => `<tr><td>${br(o.data)}</td><td>${esc(ESCADA.find((e) => e.tipo === o.tipo)?.nome || o.tipo)}</td><td>${esc(o.descricao).slice(0, 140)}</td></tr>`)
    .join('')}</table>`
}

// ---------- campos reutilizáveis ----------
const F = {
  colab: { k: 'colabId', label: 'Quem é o colaborador?', tipo: 'colab', obrig: true },
  data: { k: 'data', label: 'Data', tipo: 'date', obrig: true, hoje: true },
  hora: { k: 'hora', label: 'Hora', tipo: 'time' },
  testemunha1: { k: 'testemunha1', label: 'Testemunha 1 (nome)', tipo: 'text', ajuda: 'Use se o colaborador se recusar a assinar.' },
  testemunha2: { k: 'testemunha2', label: 'Testemunha 2 (nome)', tipo: 'text' },
}

// ---------- os documentos ----------
export const FRENTES = [
  { id: 'fundacao', nome: 'Fundação', desc: 'As regras da casa. Faça uma vez, use sempre.' },
  { id: 'contratacao', nome: 'Contratação', desc: 'Da entrevista ao primeiro dia, tudo assinado.' },
  { id: 'disciplina', nome: 'Disciplina', desc: 'Ocorreu um problema? O app indica a medida certa.' },
  { id: 'desempenho', nome: 'Desempenho', desc: 'Avalie todo mês, com critérios claros.' },
]

export const DOCS = {
  // =============== FUNDAÇÃO ===============
  regimento: {
    frente: 'fundacao', titulo: 'Regimento Interno', tempo: '~8 min', icone: '📘',
    resumo: 'As regras da sua empresa em minutos: horários, conduta, celular, uniforme e medidas disciplinares. Personalizado e pronto para imprimir.',
    passos: [
      { titulo: 'Empresa', campos: [{ tipo: 'empresa' }] },
      {
        titulo: 'Jornada', campos: [
          { k: 'entrada', label: 'Horário de entrada', tipo: 'time', padrao: '06:00' },
          { k: 'saida', label: 'Horário de saída', tipo: 'time', padrao: '14:20' },
          { k: 'intervalo', label: 'Intervalo para refeição (minutos)', tipo: 'number', padrao: 60 },
          { k: 'escala', label: 'Escala / dias de trabalho', tipo: 'text', padrao: '6x1, com folga semanal em escala' },
          { k: 'tolerancia', label: 'Tolerância para atraso (minutos)', tipo: 'number', padrao: 5, ajuda: 'A CLT desconsidera até 5 min por marcação, no máximo 10 min por dia (art. 58, §1º).' },
          { k: 'atrasosAdv', label: 'Quantos atrasos no mês geram advertência?', tipo: 'number', padrao: 3 },
          { k: 'registroPonto', label: 'Como a jornada é registrada?', tipo: 'select', opcoes: ['Folha de ponto assinada', 'Livro de ponto', 'Relógio/aplicativo de ponto certificado', 'Não há controle de ponto (até 20 empregados)'], padrao: 'Folha de ponto assinada' },
          { k: 'horaExtra', label: 'Hora extra', tipo: 'select', opcoes: ['Só com autorização prévia do responsável', 'Compensada em banco de horas', 'Não é permitida'], padrao: 'Só com autorização prévia do responsável' },
          { k: 'avisoFalta', label: 'Aviso de falta com antecedência de (horas)', tipo: 'number', padrao: 2 },
        ],
      },
      {
        titulo: 'Conduta', campos: [
          { k: 'celular', label: 'Uso de celular pessoal', tipo: 'radio', opcoes: ['Liberado à vontade', 'Apenas no intervalo', 'Proibido no expediente'], padrao: 'Apenas no intervalo' },
          { k: 'celularOnde', label: 'Onde o celular fica guardado?', tipo: 'text', padrao: 'No armário/escaninho dos funcionários' },
          { k: 'consumo', label: 'Consumo de produtos da casa', tipo: 'radio', opcoes: ['Café da manhã/lanche oferecido pela casa', 'Somente pagando, com desconto de funcionário', 'Não é permitido consumir no expediente'], padrao: 'Café da manhã/lanche oferecido pela casa' },
          { k: 'desconto', label: 'Desconto de funcionário (%)', tipo: 'number', padrao: 10 },
          { k: 'visitas', label: 'Visitas de familiares/amigos no balcão', tipo: 'radio', opcoes: ['Permitidas, sem atrapalhar o atendimento', 'Somente no intervalo', 'Não permitidas'], padrao: 'Somente no intervalo' },
          { k: 'fumo', label: 'Fumar (inclusive cigarro eletrônico)', tipo: 'radio', opcoes: ['Proibido nas dependências', 'Apenas em área externa e no intervalo'], padrao: 'Proibido nas dependências' },
          { k: 'caixa', label: 'Regra do caixa', tipo: 'textarea', padrao: 'O caixa é aberto e fechado sempre pela mesma pessoa do turno, com conferência do troco na abertura e no fechamento. Diferenças são comunicadas imediatamente ao responsável.' },
        ],
      },
      {
        titulo: 'Tecnologia e Equipamentos', campos: [
          { k: 'equipamentos', label: 'Equipamentos que só podem ser operados por pessoal treinado', tipo: 'text', padrao: 'Forno, cilindro, masseira, fatiadora e moedor' },
          { k: 'epi', label: 'EPIs obrigatórios', tipo: 'text', padrao: 'Luva térmica no forno, luva de malha na fatiadora, calçado fechado antiderrapante' },
          { k: 'redes', label: 'Redes sociais e imagem', tipo: 'radio', opcoes: ['Só o responsável publica em nome da empresa', 'Funcionários podem publicar fotos dos produtos', 'Proibido fotografar a área de produção'], padrao: 'Só o responsável publica em nome da empresa' },
          { k: 'whats', label: 'Grupo de WhatsApp da equipe', tipo: 'radio', opcoes: ['Só para avisos de trabalho, em horário comercial', 'Não há grupo'], padrao: 'Só para avisos de trabalho, em horário comercial' },
          { k: 'senhas', label: 'Senhas e sistemas (caixa, PDV)', tipo: 'text', padrao: 'Cada um usa a sua própria senha; é proibido emprestar senha' },
        ],
      },
      {
        titulo: 'Uniforme e Higiene', campos: [
          { k: 'uniforme', label: 'Uniforme', tipo: 'text', padrao: 'Camiseta da empresa, avental, touca/rede de cabelo e calçado fechado' },
          { k: 'uniformeCusto', label: 'Quem paga o uniforme?', tipo: 'radio', opcoes: ['A empresa fornece sem custo', 'A empresa fornece; perda/dano por descuido é descontado'], padrao: 'A empresa fornece sem custo' },
          { k: 'higiene', label: 'Regras de higiene (manipulação de alimentos)', tipo: 'textarea', padrao: 'Unhas curtas e sem esmalte, sem adornos (anéis, pulseiras, relógio, brincos), cabelo totalmente preso e coberto, barba feita ou protegida, lavar as mãos ao entrar na produção, após ir ao banheiro e ao manusear dinheiro.' },
          { k: 'saude', label: 'Saúde', tipo: 'text', padrao: 'Quem estiver com diarreia, febre, ferimentos nas mãos ou sintomas gripais deve avisar antes de entrar na produção' },
        ],
      },
      {
        titulo: 'Disciplina', campos: [
          { k: 'escada', label: 'Escala disciplinar', tipo: 'static', texto: 'Conversa individual → Advertência verbal → Advertência escrita → Suspensão (até 30 dias, art. 474 da CLT) → Dispensa por justa causa (art. 482 da CLT). Faltas graves podem pular etapas.' },
          { k: 'graves', label: 'Faltas consideradas graves', tipo: 'list', padrao: ['Furto ou desvio de produtos ou dinheiro', 'Agressão física ou verbal a colegas ou clientes', 'Trabalhar sob efeito de álcool ou drogas', 'Quebra proposital de equipamentos'] },
          { k: 'extras', label: 'Outras regras da casa (uma por linha)', tipo: 'list', padrao: ['Clientes são atendidos com cumprimento, contato visual e sorriso', 'O balcão nunca fica sozinho'] },
        ],
      },
    ],
    render(d, ctx) {
      let n = 0
      const art = (t) => `<p class="art"><b>Art. ${++n}º</b> ${t}</p>`
      const e = ctx.empresa
      const nome = esc(e.fantasia || e.razao || 'a empresa')
      const resumo = [
        `Horário: ${esc(d.entrada)} às ${esc(d.saida)}`,
        `${esc(d.atrasosAdv)} atrasos no mês = advertência`,
        `Celular: ${esc(String(d.celular || '').toLowerCase())}`,
        `Uniforme: ${esc(d.uniforme)}`,
        `Faltas: avisar com ${esc(d.avisoFalta)}h de antecedência`,
      ]
      return `${cabecalho(ctx, 'Regimento Interno', `Vigente a partir de ${porExtenso(new Date())}`)}
      ${bloco('Capítulo I — Disposições gerais', [
        art(`Este Regimento estabelece as normas de conduta, jornada e disciplina de <b>${nome}</b> e se aplica a todos os colaboradores, independentemente do cargo.`),
        art('O colaborador declara, no ato da admissão, ter recebido, lido e compreendido este Regimento, assinando o Termo de Ciência correspondente.'),
        art('Este Regimento complementa a CLT, a convenção coletiva da categoria e o contrato de trabalho, prevalecendo sempre a norma mais favorável ao trabalhador.'),
      ].join(''))}
      ${bloco('Capítulo II — Jornada de trabalho', [
        art(`O expediente é das <b>${esc(d.entrada)}</b> às <b>${esc(d.saida)}</b>, com intervalo de <b>${esc(d.intervalo)} minutos</b> para refeição e descanso, na escala <b>${esc(d.escala)}</b>.`),
        art(`A jornada é registrada por: <b>${esc(d.registroPonto)}</b>. É proibido registrar o ponto de outra pessoa.`),
        art(`Há tolerância de <b>${esc(d.tolerancia)} minutos</b> para atraso. Após <b>${esc(d.atrasosAdv)} atrasos no mesmo mês</b>, o colaborador recebe advertência, conforme o Capítulo VI.`),
        art(`Hora extra: <b>${esc(d.horaExtra)}</b>.`),
        art(`A falta deve ser comunicada com, no mínimo, <b>${esc(d.avisoFalta)} horas</b> de antecedência, salvo emergência. Faltas por doença são justificadas apenas com atestado médico entregue em até 48 horas.`),
      ].join(''))}
      ${bloco('Capítulo III — Conduta', [
        art(`Uso de celular pessoal: <b>${esc(d.celular)}</b>. Durante o expediente o aparelho fica: ${esc(d.celularOnde)}.`),
        art(`Consumo de produtos: <b>${esc(d.consumo)}</b>.${d.consumo?.includes('desconto') ? ` Desconto de funcionário: ${esc(d.desconto)}%.` : ''} Retirar produtos sem registro é considerado falta grave.`),
        art(`Visitas de familiares e amigos: <b>${esc(d.visitas)}</b>.`),
        art(`Fumo, inclusive cigarro eletrônico: <b>${esc(d.fumo)}</b>.`),
        art(`Caixa: ${esc(d.caixa)}`),
        art('O colaborador deve tratar clientes, colegas e fornecedores com respeito e cordialidade. Discussões são resolvidas em particular, nunca na frente de clientes.'),
      ].join(''))}
      ${bloco('Capítulo IV — Equipamentos, tecnologia e imagem', [
        art(`Só operam ${esc(d.equipamentos)} os colaboradores treinados e autorizados.`),
        art(`São obrigatórios os seguintes EPIs: ${esc(d.epi)}. A recusa em usar EPI é falta disciplinar (art. 158 da CLT).`),
        art(`Redes sociais: <b>${esc(d.redes)}</b>.`),
        art(`Grupo de WhatsApp: ${esc(d.whats)}.`),
        art(`Sistemas: ${esc(d.senhas)}.`),
      ].join(''))}
      ${bloco('Capítulo V — Uniforme, higiene e saúde', [
        art(`Uniforme obrigatório: ${esc(d.uniforme)}. ${esc(d.uniformeCusto)}.`),
        art(`Higiene: ${esc(d.higiene)}`),
        art(`Saúde: ${esc(d.saude)}.`),
      ].join(''))}
      ${bloco('Capítulo VI — Medidas disciplinares', [
        art('O descumprimento deste Regimento sujeita o colaborador, conforme a gravidade e a reincidência, às seguintes medidas: (I) conversa individual registrada; (II) advertência verbal registrada; (III) advertência escrita; (IV) suspensão de até 30 dias (art. 474 da CLT); (V) dispensa por justa causa (art. 482 da CLT).'),
        art(`São consideradas faltas graves, que podem levar diretamente à suspensão ou justa causa: ${lista(d.graves)}`),
        art('Toda medida é registrada por escrito, com data, descrição do fato e a norma descumprida, e é aplicada logo após o conhecimento do fato.'),
      ].join(''))}
      ${(d.extras || []).filter(Boolean).length ? bloco('Capítulo VII — Regras da casa', (d.extras || []).filter(Boolean).map((x) => art(esc(x))).join('')) : ''}
      ${bloco('Disposições finais', art('Os casos omissos serão resolvidos pela direção da empresa, observada a legislação vigente. Este Regimento pode ser atualizado, e os colaboradores serão informados das mudanças por escrito.'))}
      ${localData(ctx)}
      ${assinaturas([quemAssinaEmpresa(ctx)])}
      <div class="page-break"></div>
      ${cabecalho(ctx, 'Resumo do Regimento', 'Para afixar no mural — uma página')}
      <div class="resumo-grid">${resumo.map((r) => `<div class="resumo-item">✓ ${r}</div>`).join('')}
      ${(d.extras || []).filter(Boolean).map((r) => `<div class="resumo-item">✓ ${esc(r)}</div>`).join('')}</div>
      ${bloco('Guia da primeira conversa com a equipe', `<ol>
        <li>Reúna todos antes do expediente, em pé, por 10 minutos.</li>
        <li>Explique o porquê: “regras claras deixam o trabalho justo para todos”.</li>
        <li>Leia o resumo em voz alta, item por item, e pergunte se ficou alguma dúvida.</li>
        <li>Entregue o Regimento completo e o Termo de Ciência para cada um assinar.</li>
        <li>Diga a partir de quando as regras valem e cumpra você também.</li>
      </ol>`)}`
    },
  },

  mapa_funcoes: {
    frente: 'fundacao', titulo: 'Mapa de Funções', tempo: '~3 min por cargo', icone: '🗺️',
    resumo: 'O que cada cargo faz e o que não faz. Protege a empresa contra processo por desvio de função.',
    passos: [
      {
        titulo: 'Cargo', campos: [
          { k: 'cargoId', label: 'Qual cargo?', tipo: 'cargo', obrig: true },
          { k: 'responde', label: 'Responde a', tipo: 'text', padrao: 'Proprietária / gerente' },
          { k: 'horario', label: 'Horário do cargo', tipo: 'text' },
          { k: 'missao', label: 'Para que esse cargo existe (missão)', tipo: 'textarea', deCargo: 'descricao' },
        ],
      },
      {
        titulo: 'Funções', campos: [
          { k: 'responsabilidades', label: 'O que esse cargo faz (uma por linha)', tipo: 'list', deCargo: 'responsabilidades' },
          { k: 'naoFaz', label: 'O que NÃO é função deste cargo', tipo: 'list', deCargo: 'naoFaz' },
          { k: 'indicadores', label: 'Como sabemos que está indo bem', tipo: 'list' },
        ],
      },
    ],
    aoSalvar(d) {
      // escreve de volta no cargo, para alimentar Termo de Função e o Painel
      return (s) => ({
        cargos: s.cargos.map((c) => (c.id === d.cargoId ? { ...c, descricao: d.missao, responsabilidades: d.responsabilidades, naoFaz: d.naoFaz } : c)),
      })
    },
    tituloDoc: (d, ctx) => `Mapa de Funções — ${ctx.cargoSel?.nome || ''}`,
    render(d, ctx) {
      const cargo = ctx.cargoSel
      return `${cabecalho(ctx, 'Mapa de Funções', esc(cargo?.nome || 'Cargo'))}
      <table class="doc-tab"><tr><th>Cargo</th><td>${blank(cargo?.nome)}</td><th>Responde a</th><td>${blank(d.responde)}</td></tr>
      <tr><th>Horário</th><td colspan="3">${blank(d.horario, 300)}</td></tr></table>
      ${bloco('Missão do cargo', p(esc(d.missao) || '—'))}
      ${bloco('O que este cargo faz', lista(d.responsabilidades))}
      ${bloco('O que não é função deste cargo', lista(d.naoFaz))}
      ${bloco('Como sabemos que está indo bem', lista(d.indicadores))}
      ${p('<small class="muted">Atividades não listadas só podem ser exigidas se forem compatíveis com a condição pessoal do colaborador e com o cargo (art. 456, parágrafo único, da CLT).</small>')}`
    },
  },

  quadro_cultura: {
    frente: 'fundacao', titulo: 'Quadro de Cultura', tempo: '~4 min', icone: '🧭',
    resumo: 'Missão, visão e valores num quadro bonito para a parede. Diz à equipe o que importa aqui dentro.',
    passos: [
      {
        titulo: 'Cultura', campos: [
          { k: 'missao', label: 'Missão — por que a empresa existe', tipo: 'textarea', deCultura: 'missao', padrao: 'Levar o sabor de casa para a mesa de cada família do bairro.' },
          { k: 'visao', label: 'Visão — aonde queremos chegar', tipo: 'textarea', deCultura: 'visao' },
          { k: 'valores', label: 'Valores (um por linha)', tipo: 'list', deCultura: 'valores', padrao: ['Capricho em cada fornada', 'Cliente chamado pelo nome', 'Limpeza não é opcional', 'Combinado é combinado'] },
          { k: 'frase', label: 'Frase da casa', tipo: 'text', deCultura: 'frase', padrao: 'Feito com carinho, como a vovó fazia.' },
          { k: 'naoToleramos', label: 'O que não toleramos', tipo: 'list', padrao: ['Fofoca', 'Desperdício', 'Atender cliente sem olhar no olho'] },
        ],
      },
    ],
    aoSalvar(d) {
      return () => ({ cultura: { missao: d.missao, visao: d.visao, valores: d.valores, frase: d.frase } })
    },
    render(d, ctx) {
      const e = ctx.empresa
      return `<div class="poster">
        <div class="poster-empresa">${esc(e.fantasia || e.razao || 'Nossa empresa')}</div>
        <div class="poster-frase">“${esc(d.frase)}”</div>
        <div class="poster-grid">
          <div><h3>Missão</h3><p>${esc(d.missao)}</p></div>
          <div><h3>Visão</h3><p>${esc(d.visao) || '—'}</p></div>
        </div>
        <h3>Nossos valores</h3>
        <div class="poster-valores">${(d.valores || []).filter(Boolean).map((v) => `<span>${esc(v)}</span>`).join('')}</div>
        ${(d.naoToleramos || []).filter(Boolean).length ? `<h3>Aqui não toleramos</h3><div class="poster-valores neg">${d.naoToleramos.filter(Boolean).map((v) => `<span>${esc(v)}</span>`).join('')}</div>` : ''}
      </div>`
    },
  },

  // =============== CONTRATAÇÃO ===============
  ficha_entrevista: {
    frente: 'contratacao', titulo: 'Ficha de Entrevista', tempo: '~15 min por candidato', icone: '🎯',
    resumo: '7 perguntas que revelam o candidato em 15 minutos. Marque o sinal verde ou vermelho e decida com clareza.',
    passos: [
      {
        titulo: 'Candidato', campos: [
          { k: 'candidato', label: 'Nome do candidato', tipo: 'text', obrig: true },
          { k: 'telefone', label: 'Telefone', tipo: 'text' },
          { k: 'cargoId', label: 'Vaga', tipo: 'cargo' },
          F.data,
          { k: 'indicacao', label: 'Como chegou até nós', tipo: 'text' },
        ],
      },
      {
        titulo: 'Perguntas', campos: [
          { k: 'perguntas', tipo: 'perguntas', itens: [
            'Me conte sobre seu último trabalho. Por que saiu?',
            'O que seu último chefe diria sobre você? E o que diria que você precisa melhorar?',
            'Conte uma vez em que um cliente foi grosseiro com você. O que você fez?',
            'Você consegue chegar às 6h todos os dias? Como você vem até aqui?',
            'Se você visse um colega pegando um produto sem pagar, o que faria?',
            'O que você faz quando termina sua tarefa e não tem cliente no balcão?',
            'Por que você quer trabalhar aqui, e não em outro lugar?',
          ] },
        ],
      },
      {
        titulo: 'Decisão', campos: [
          { k: 'decisao', label: 'Decisão', tipo: 'radio', opcoes: ['Contratar', 'Banco de talentos', 'Não contratar'] },
          { k: 'obs', label: 'Observações', tipo: 'textarea' },
        ],
      },
    ],
    tituloDoc: (d) => `Entrevista — ${d.candidato || ''}`,
    render(d, ctx) {
      const ps = DOCS.ficha_entrevista.passos[1].campos[0].itens
      const verdes = ps.filter((_, i) => d[`s${i}`] === 'verde').length
      const vermelhos = ps.filter((_, i) => d[`s${i}`] === 'vermelho').length
      return `${cabecalho(ctx, 'Ficha de Entrevista')}
      <table class="doc-tab"><tr><th>Candidato</th><td>${blank(d.candidato, 220)}</td><th>Data</th><td>${br(d.data)}</td></tr>
      <tr><th>Vaga</th><td>${blank(ctx.cargoSel?.nome)}</td><th>Telefone</th><td>${blank(d.telefone)}</td></tr>
      <tr><th>Origem</th><td colspan="3">${blank(d.indicacao, 300)}</td></tr></table>
      ${ps.map((q, i) => `<div class="qa"><div class="qa-q"><b>${i + 1}.</b> ${esc(q)} <span class="sinal ${esc(d['s' + i] || '')}">${d['s' + i] === 'verde' ? '● verde' : d['s' + i] === 'vermelho' ? '● vermelho' : d['s' + i] === 'atencao' ? '● atenção' : ''}</span></div><div class="qa-a">${esc(d['r' + i]) || '<span class="blank" style="min-width:100%"></span>'}</div></div>`).join('')}
      ${bloco('Resultado', `<p>Sinais verdes: <b>${verdes}</b> · Sinais vermelhos: <b>${vermelhos}</b></p><p>Decisão: <b>${esc(d.decisao) || '—'}</b></p>${d.obs ? p(esc(d.obs)) : ''}`)}
      ${assinaturas([{ nome: ctx.empresa.responsavel || 'Entrevistador(a)', papel: 'Entrevistador(a)' }])}`
    },
  },

  checklist_admissao: {
    frente: 'contratacao', titulo: 'Checklist de Contratação', tempo: '~2 min', icone: '🧾',
    resumo: 'Cada passo da admissão marcado: exame, documentos, contrato, regimento. Nenhuma etapa esquecida.',
    porColab: true,
    passos: [
      {
        titulo: 'Checklist', campos: [
          F.colab,
          { k: 'itens', tipo: 'checks', label: 'Etapas', itens: [
            'Exame admissional (ASO) feito antes do início',
            'Documentos recebidos: RG, CPF, CTPS digital, PIS, comprovante de endereço, título de eleitor',
            'Certidão de nascimento dos filhos menores de 14 anos e cartão de vacina (salário-família)',
            'Contrato de experiência assinado (até 90 dias)',
            'Admissão enviada ao contador para registro no eSocial',
            'Regimento Interno entregue e Termo de Ciência assinado',
            'Termo de Ciência de Função assinado',
            'Uniforme e EPIs entregues (com recibo)',
            'Treinamento de boas práticas de manipulação de alimentos',
            'Opção de vale-transporte preenchida',
            'Dados bancários para pagamento',
            'Apresentado à equipe e ao seu cargo/rotina no app',
          ] },
          { k: 'obs', label: 'Observações', tipo: 'textarea' },
        ],
      },
    ],
    render(d, ctx) {
      const itens = DOCS.checklist_admissao.passos[0].campos[1].itens
      const ok = itens.filter((_, i) => d.itens?.[i]).length
      return `${cabecalho(ctx, 'Checklist de Contratação')}${linhaColab(ctx)}
      <p><b>${ok} de ${itens.length}</b> etapas concluídas${ok === itens.length ? ' — <b>nenhuma etapa esquecida ✓</b>' : ''}.</p>
      <ul class="checks">${itens.map((t, i) => `<li class="${d.itens?.[i] ? 'ok' : ''}">${d.itens?.[i] ? '☑' : '☐'} ${esc(t)}</li>`).join('')}</ul>
      ${d.obs ? bloco('Observações', p(esc(d.obs))) : ''}
      ${localData(ctx)}${assinaturas([quemAssinaEmpresa(ctx), quemColab(ctx)])}`
    },
  },

  termo_regimento: {
    frente: 'contratacao', titulo: 'Termo de Ciência do Regimento Interno', tempo: '~1 min', icone: '✍️',
    resumo: 'Formaliza que o colaborador recebeu, leu e entendeu o Regimento. Sem isso, “eu não sabia” vira defesa na Justiça.',
    porColab: true,
    passos: [{ titulo: 'Termo', campos: [F.colab, F.data] }],
    render(d, ctx) {
      return `${cabecalho(ctx, 'Termo de Ciência do Regimento Interno')}${linhaColab(ctx)}
      ${p(`Eu, <b>${blank(ctx.colab?.nome, 240)}</b>, declaro que recebi uma cópia do <b>Regimento Interno</b> de ${esc(ctx.empresa.fantasia || ctx.empresa.razao || 'a empresa')}, que o li por completo e que tive a oportunidade de tirar todas as minhas dúvidas.`)}
      ${p('Declaro estar ciente de que as normas ali previstas fazem parte das minhas condições de trabalho e de que o seu descumprimento pode resultar nas medidas disciplinares previstas no próprio Regimento e na CLT.')}
      ${p('Comprometo-me a cumpri-las a partir desta data.')}
      ${localData(ctx, d.data)}${assinaturas([quemColab(ctx), quemAssinaEmpresa(ctx)])}`
    },
  },

  termo_funcao: {
    frente: 'contratacao', titulo: 'Termo de Ciência de Função', tempo: '~1 min', icone: '🧑‍🍳',
    resumo: 'O colaborador assina que sabe o que faz, o que não faz e como será cobrado. Proteção contra alegação de desvio de função.',
    porColab: true,
    passos: [{ titulo: 'Termo', campos: [F.colab, F.data] }],
    render(d, ctx) {
      const c = ctx.cargo
      return `${cabecalho(ctx, 'Termo de Ciência de Função')}${linhaColab(ctx)}
      ${p(`Declaro que fui contratado(a) para o cargo de <b>${blank(c?.nome)}</b> e que recebi a descrição das minhas funções, conforme abaixo:`)}
      ${bloco('Minhas funções', lista(c?.responsabilidades))}
      ${bloco('O que não é minha função', lista(c?.naoFaz))}
      ${(c?.blocos || []).length ? bloco('Minha rotina (como serei acompanhado)', `<ul>${c.blocos.map((b) => `<li>${esc(b.titulo)}${b.hora ? ` — até ${esc(b.hora)}` : ''}</li>`).join('')}</ul>`) : ''}
      ${p('Estou ciente de que serei avaliado(a) mensalmente com base nessas funções e de que posso pedir esclarecimentos a qualquer momento.')}
      ${localData(ctx, d.data)}${assinaturas([quemColab(ctx), quemAssinaEmpresa(ctx)])}`
    },
  },

  checklist_demissao: {
    frente: 'contratacao', titulo: 'Checklist de Desligamento', tempo: '~3 min', icone: '🚪',
    resumo: 'Da conversa ao termo de rescisão: cada passo marcado, sem ponta solta e dentro do prazo legal.',
    porColab: true,
    passos: [
      {
        titulo: 'Desligamento', campos: [
          F.colab,
          { k: 'motivo', label: 'Tipo de desligamento', tipo: 'select', opcoes: ['Dispensa sem justa causa', 'Pedido de demissão', 'Dispensa por justa causa', 'Acordo (art. 484-A da CLT)', 'Término do contrato de experiência'] },
          { k: 'aviso', label: 'Aviso prévio', tipo: 'select', opcoes: ['Trabalhado', 'Indenizado', 'Dispensado pelo empregado', 'Não se aplica'] },
          { k: 'data', label: 'Último dia de trabalho', tipo: 'date', hoje: true },
          { k: 'itens', tipo: 'checks', label: 'Etapas', itens: [
            'Conversa de desligamento feita em particular, com testemunha',
            'Aviso prévio (ou pedido de demissão) assinado',
            'Contador avisado para o cálculo da rescisão',
            'Exame demissional (ASO) agendado/feito',
            'Uniforme, chaves, crachá e EPIs devolvidos',
            'Acessos e senhas (caixa, sistemas, grupo) bloqueados',
            'Pagamento da rescisão em até 10 dias do término (art. 477, §6º)',
            'Termo de rescisão assinado e guias de FGTS/seguro-desemprego entregues',
            'Baixa no eSocial/CTPS digital confirmada pelo contador',
          ] },
          { k: 'obs', label: 'Observações', tipo: 'textarea' },
        ],
      },
    ],
    aoSalvar(d) {
      return (s) => ({ colaboradores: s.colaboradores.map((c) => (c.id === d.colabId && (d.itens || {})[7] ? { ...c, ativo: false, desligamento: d.data } : c)) })
    },
    render(d, ctx) {
      const itens = DOCS.checklist_demissao.passos[0].campos[4].itens
      const ok = itens.filter((_, i) => d.itens?.[i]).length
      const limite = d.data ? new Date(new Date(d.data + 'T12:00').getTime() + 10 * 864e5) : null
      return `${cabecalho(ctx, 'Checklist de Desligamento')}${linhaColab(ctx)}
      <table class="doc-tab"><tr><th>Tipo</th><td>${blank(d.motivo)}</td><th>Aviso prévio</th><td>${blank(d.aviso)}</td></tr>
      <tr><th>Último dia</th><td>${br(d.data)}</td><th>Pagar rescisão até</th><td>${limite ? br(limite.toISOString().slice(0, 10)) : '—'}</td></tr></table>
      <p><b>${ok} de ${itens.length}</b> etapas concluídas${ok === itens.length ? ' — <b>nenhuma etapa esquecida ✓</b>' : ''}.</p>
      <ul class="checks">${itens.map((t, i) => `<li class="${d.itens?.[i] ? 'ok' : ''}">${d.itens?.[i] ? '☑' : '☐'} ${esc(t)}</li>`).join('')}</ul>
      ${d.obs ? bloco('Observações', p(esc(d.obs))) : ''}
      ${localData(ctx)}${assinaturas([quemAssinaEmpresa(ctx), quemColab(ctx)])}`
    },
  },

  // =============== DISCIPLINA ===============
  conversa: {
    frente: 'disciplina', titulo: 'Registro de Conversa Individual', tempo: '~1 min', icone: '💬',
    resumo: 'O primeiro degrau da escala, sem punição: registra a conversa, o que foi combinado e o prazo.',
    porColab: true, ocorrencia: 'conversa', disciplinar: true,
    passos: [
      {
        titulo: 'Conversa', campos: [
          F.colab, F.data, F.hora,
          { k: 'assunto', label: 'Assunto', tipo: 'text', obrig: true },
          { k: 'descricao', label: 'O que aconteceu', tipo: 'textarea', obrig: true, ajuda: 'Fatos, não opiniões: o que, quando, onde.' },
          { k: 'combinado', label: 'O que foi combinado', tipo: 'textarea' },
          { k: 'prazo', label: 'Prazo para melhorar / revisar', tipo: 'date' },
        ],
      },
    ],
    render(d, ctx) {
      return `${cabecalho(ctx, 'Registro de Conversa Individual')}${linhaColab(ctx)}
      <table class="doc-tab"><tr><th>Data</th><td>${br(d.data)}</td><th>Hora</th><td>${blank(d.hora, 60)}</td></tr><tr><th>Assunto</th><td colspan="3">${blank(d.assunto, 300)}</td></tr></table>
      ${bloco('O que aconteceu', p(esc(d.descricao) || '—'))}
      ${bloco('O que foi combinado', p(esc(d.combinado) || '—'))}
      ${d.prazo ? p(`Revisaremos juntos em <b>${br(d.prazo)}</b>.`) : ''}
      ${p('<small class="muted">Este registro não é uma punição. Serve para que empresa e colaborador lembrem do que foi conversado e combinado.</small>')}
      ${assinaturas([quemColab(ctx), quemAssinaEmpresa(ctx)])}`
    },
  },

  adv_verbal: {
    frente: 'disciplina', titulo: 'Registro de Advertência Verbal', tempo: '~1 min', icone: '🗣️',
    resumo: 'A conversa aconteceu? Registre. Advertência verbal sem papel não existe para a Justiça do Trabalho.',
    porColab: true, ocorrencia: 'verbal', disciplinar: true,
    passos: [
      {
        titulo: 'Ocorrência', campos: [
          F.colab, F.data, F.hora,
          { k: 'local', label: 'Local da ocorrência', tipo: 'text' },
          { k: 'descricao', label: 'Descrição detalhada da ocorrência', tipo: 'textarea', obrig: true, ajuda: 'Fatos, não opiniões: o que aconteceu, quando, quem viu.' },
          { k: 'norma', label: 'Norma, regra ou cláusula descumprida', tipo: 'text', ajuda: 'Ex.: Regimento Interno, Art. 4º (atrasos).' },
          { k: 'orientacao', label: 'Orientação dada ao colaborador', tipo: 'textarea' },
          F.testemunha1,
        ],
      },
    ],
    render(d, ctx) {
      return `${cabecalho(ctx, 'Registro de Advertência Verbal')}${linhaColab(ctx)}
      <table class="doc-tab"><tr><th>Data</th><td>${br(d.data)}</td><th>Hora</th><td>${blank(d.hora, 60)}</td></tr><tr><th>Local</th><td colspan="3">${blank(d.local, 300)}</td></tr></table>
      ${bloco('Descrição da ocorrência', p(esc(d.descricao) || '—'))}
      ${bloco('Norma descumprida', p(esc(d.norma) || '—'))}
      ${bloco('Orientação dada', p(esc(d.orientacao) || 'O colaborador foi advertido verbalmente e orientado a não repetir a conduta.'))}
      ${bloco('Histórico disciplinar', historicoHtml(ctx))}
      ${p('Fica o colaborador ciente de que a reincidência poderá acarretar medidas disciplinares mais severas, nos termos do Regimento Interno e da CLT.')}
      ${assinaturas([quemColab(ctx), quemAssinaEmpresa(ctx), ...(d.testemunha1 ? [{ nome: d.testemunha1, papel: 'Testemunha' }] : [])])}`
    },
  },

  adv_escrita: {
    frente: 'disciplina', titulo: 'Advertência Escrita', tempo: '~2 min', icone: '📝',
    resumo: 'Reincidiu ou a falta foi mais séria? Documento formal, com histórico e espaço para testemunhas.',
    porColab: true, ocorrencia: 'escrita', disciplinar: true,
    passos: [
      {
        titulo: 'Ocorrência', campos: [
          F.colab, F.data,
          { k: 'descricao', label: 'Descrição detalhada da ocorrência', tipo: 'textarea', obrig: true, ajuda: 'Fatos, não opiniões: o que, quando, onde, quem viu.' },
          { k: 'norma', label: 'Norma, regra ou cláusula descumprida', tipo: 'text' },
          F.testemunha1, F.testemunha2,
        ],
      },
    ],
    render(d, ctx) {
      return `${cabecalho(ctx, 'Advertência Escrita')}${linhaColab(ctx)}
      ${p(`Pela presente, fica o(a) colaborador(a) <b>${blank(ctx.colab?.nome, 220)}</b> <b>ADVERTIDO(A)</b> em razão da ocorrência abaixo, verificada em <b>${br(d.data)}</b>:`)}
      ${bloco('Descrição da ocorrência', p(esc(d.descricao) || '—'))}
      ${bloco('Norma descumprida', p(esc(d.norma) || '—'))}
      ${bloco('Histórico disciplinar', historicoHtml(ctx))}
      ${p('Esclarecemos que a repetição desta ou de outra falta poderá resultar em suspensão disciplinar ou dispensa por justa causa, nos termos do art. 482 da CLT.')}
      ${p('<small class="muted">A assinatura do colaborador indica apenas ciência, não concordância. Em caso de recusa, duas testemunhas assinam.</small>')}
      ${localData(ctx, d.data)}
      ${assinaturas([quemAssinaEmpresa(ctx), quemColab(ctx), { nome: d.testemunha1, papel: 'Testemunha 1' }, { nome: d.testemunha2, papel: 'Testemunha 2' }])}`
    },
  },

  suspensao: {
    frente: 'disciplina', titulo: 'Suspensão Disciplinar', tempo: '~4 min', icone: '⛔',
    resumo: 'Falta grave ou reincidência após advertências. Com o histórico disciplinar completo e o amparo do art. 474 da CLT.',
    porColab: true, ocorrencia: 'suspensao', disciplinar: true,
    passos: [
      {
        titulo: 'Ocorrência', campos: [
          F.colab, F.data,
          { k: 'descricao', label: 'Descrição detalhada da falta', tipo: 'textarea', obrig: true },
          { k: 'norma', label: 'Norma, regra ou cláusula descumprida', tipo: 'text' },
        ],
      },
      {
        titulo: 'Suspensão', campos: [
          { k: 'dias', label: 'Dias de suspensão', tipo: 'number', padrao: 1, ajuda: 'Máximo de 30 dias consecutivos (art. 474 da CLT). Os dias não são pagos e não contam para o descanso remunerado da semana.' },
          { k: 'inicio', label: 'Início da suspensão', tipo: 'date' },
          F.testemunha1, F.testemunha2,
        ],
      },
    ],
    render(d, ctx) {
      const dias = Math.min(30, Math.max(1, Number(d.dias) || 1))
      const ini = d.inicio ? new Date(d.inicio + 'T12:00') : null
      const volta = ini ? new Date(ini.getTime() + dias * 864e5) : null
      return `${cabecalho(ctx, 'Suspensão Disciplinar')}${linhaColab(ctx)}
      ${p(`Pela presente, comunicamos ao(à) colaborador(a) <b>${blank(ctx.colab?.nome, 220)}</b> que está <b>SUSPENSO(A)</b> de suas atividades por <b>${dias} dia(s)</b>${ini ? `, de <b>${br(d.inicio)}</b>, devendo retornar ao trabalho em <b>${br(volta.toISOString().slice(0, 10))}</b>` : ''}, em razão da falta abaixo, ocorrida em <b>${br(d.data)}</b>:`)}
      ${bloco('Descrição da falta', p(esc(d.descricao) || '—'))}
      ${bloco('Norma descumprida', p(esc(d.norma) || '—'))}
      ${bloco('Histórico disciplinar', historicoHtml(ctx))}
      ${p('Os dias de suspensão não serão remunerados. Advertimos que nova falta poderá ensejar a rescisão do contrato por justa causa (art. 482 da CLT). A suspensão observa o limite de 30 dias do art. 474 da CLT.')}
      ${p('<small class="muted">A assinatura do colaborador indica apenas ciência, não concordância. Em caso de recusa, duas testemunhas assinam.</small>')}
      ${localData(ctx, d.data)}
      ${assinaturas([quemAssinaEmpresa(ctx), quemColab(ctx), { nome: d.testemunha1, papel: 'Testemunha 1' }, { nome: d.testemunha2, papel: 'Testemunha 2' }])}`
    },
  },

  // =============== DESEMPENHO ===============
  avaliacao: {
    frente: 'desempenho', titulo: 'Avaliação Mensal', tempo: '~5 min', icone: '⭐',
    resumo: 'Nota de 1 a 5 em critérios claros, com a rotina do mês ao lado. Cobre com base no papel, não no achismo.',
    porColab: true,
    passos: [
      {
        titulo: 'Avaliação', campos: [
          F.colab,
          { k: 'mes', label: 'Mês avaliado', tipo: 'month', padraoFn: () => chaveMes() },
          { k: 'notas', tipo: 'notas', label: 'Avaliação por critérios', ajuda: 'Marque a nota de 1 a 5 para cada critério (1 = insatisfatório · 3 = esperado · 5 = excelente).', itens: [
            'Pontualidade e assiduidade', 'Qualidade do trabalho entregue', 'Produtividade e cumprimento de prazos',
            'Trabalho em equipe e colaboração', 'Iniciativa e proatividade', 'Comunicação e clareza',
            'Higiene e boas práticas', 'Atendimento ao cliente', 'Organização e limpeza do posto',
          ] },
        ],
      },
      {
        titulo: 'Conversa', campos: [
          { k: 'fortes', label: 'Pontos fortes', tipo: 'textarea' },
          { k: 'melhorar', label: 'O que precisa melhorar', tipo: 'textarea' },
          { k: 'plano', label: 'Plano para o próximo mês', tipo: 'textarea' },
        ],
      },
    ],
    tituloDoc: (d, ctx) => `Avaliação ${d.mes ? nomeMes(d.mes) : ''} — ${ctx.colab?.nome || ''}`,
    render(d, ctx) {
      const crit = DOCS.avaliacao.passos[0].campos[2].itens
      const notas = crit.map((_, i) => Number(d.notas?.[i]) || 0)
      const dadas = notas.filter(Boolean)
      const media = dadas.length ? dadas.reduce((a, b) => a + b, 0) / dadas.length : 0
      const nota10 = (media * 2).toFixed(1).replace('.', ',')
      return `${cabecalho(ctx, 'Avaliação Mensal de Desempenho', d.mes ? nomeMes(d.mes) : '')}${linhaColab(ctx)}
      <table class="doc-tab notas"><tr><th>Critério</th>${[1, 2, 3, 4, 5].map((n) => `<th class="c">${n}</th>`).join('')}</tr>
      ${crit.map((c, i) => `<tr><td>${esc(c)}</td>${[1, 2, 3, 4, 5].map((n) => `<td class="c">${notas[i] === n ? '●' : '○'}</td>`).join('')}</tr>`).join('')}</table>
      <div class="nota-final">Nota do mês: <b>${dadas.length ? nota10 : '—'}</b> / 10</div>
      ${ctx.rotinaMes != null ? p(`Rotina no app neste mês: <b>${ctx.rotinaMes}%</b> das tarefas diárias concluídas.`) : ''}
      ${bloco('Pontos fortes', p(esc(d.fortes) || '—'))}
      ${bloco('O que precisa melhorar', p(esc(d.melhorar) || '—'))}
      ${bloco('Plano para o próximo mês', p(esc(d.plano) || '—'))}
      ${assinaturas([quemAssinaEmpresa(ctx), quemColab(ctx)])}`
    },
  },
}

export const docsDaFrente = (frente) => Object.entries(DOCS).filter(([, d]) => d.frente === frente).map(([id, d]) => ({ id, ...d }))

export function valoresIniciais(tipoId, ctx) {
  const def = DOCS[tipoId]
  const out = {}
  for (const passo of def.passos) {
    for (const c of passo.campos) {
      if (!c.k) continue
      if (c.hoje) out[c.k] = iso()
      if (c.padraoFn) out[c.k] = c.padraoFn()
      if (c.padrao !== undefined) out[c.k] = Array.isArray(c.padrao) ? [...c.padrao] : c.padrao
      if (c.deCultura && ctx.cultura?.[c.deCultura] && (Array.isArray(ctx.cultura[c.deCultura]) ? ctx.cultura[c.deCultura].length : true)) out[c.k] = ctx.cultura[c.deCultura]
    }
  }
  return out
}
