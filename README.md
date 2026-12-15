# Ponto da Casa

Gestão da equipe da padaria: documentos de RH, rotina de cada cargo e painel de controle.
Roda no navegador do computador ou do celular (pode ser instalado na tela inicial).

## O que tem

**Documentos (as 4 frentes)**, todos com pré-visualização ao vivo e "Baixar PDF / Imprimir":
- **Fundação:** Regimento Interno (assistente em 6 passos + resumo de 1 página + guia da primeira conversa), Mapa de Funções, Quadro de Cultura
- **Contratação:** Ficha de Entrevista (7 perguntas com sinal verde/vermelho), Checklist de Contratação, Termo de Ciência do Regimento, Termo de Ciência de Função, Checklist de Desligamento
- **Disciplina:** Conversa Individual, Advertência Verbal, Advertência Escrita, Suspensão (art. 474), com histórico e **o app indica a medida** pela escala disciplinar
- **Desempenho:** Avaliação Mensal por critérios (1 a 5), com a % da rotina do mês

**Gestão PRO**
- **Cargos e rotinas:** blocos de Atividade, Checklist, Roteiro, Meta, Métrica e Regra, por dia, semana ou mês, com dias da semana, hora limite e marcação de crítico. Tem blocos prontos de padaria.
- **Meu dia (colaborador):** entra com o próprio PIN, vê o que falta e o que já fez, segura para marcar como feito, lança números, justifica o que não deu para fazer ou pede mudança.
- **Painel:** Hoje (equipe fez X de Y, Precisa de você, Sua equipe hoje), O mês (gráfico e ranking), Pendências e Números (metas e métricas por pessoa).
- **Equipe:** ficha de cada colaborador com pendências de documento e histórico disciplinar.
- **"Sua empresa em ordem":** o progresso de Empresa, Funções, Equipe, Regimento, Cultura e Ciência.

## Rodar

```bash
npm install
npm run dev      # desenvolvimento (abre fonte.html)
npm run build    # monta o site e copia para a raiz (index.html + assets/), que o GitHub Pages publica do main
```

## Importante

- Os dados ficam **no aparelho** (localStorage). Use *Minha empresa → Baixar backup* com frequência.
  Nesta versão, gestor e colaboradores usam o **mesmo aparelho** (ex.: um tablet no balcão).
  Para cada um usar o próprio celular, o próximo passo é ligar um banco de dados na nuvem (ex.: Supabase).
- O app **não é** um registro oficial de ponto (Portaria MTP 671/2021).
- Os modelos seguem a CLT, mas revise com seu contador/advogado antes do primeiro uso.
