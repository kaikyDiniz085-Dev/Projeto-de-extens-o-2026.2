---
name: atualizar
description: Revisa o PROGRESSO.md, o CLAUDE.md e todos os arquivos do protótipo do Portal dos Coroinhas e apresenta o estado atual do projeto. Use quando o usuário digitar /atualizar.
disable-model-invocation: true
---

# Atualizar: revisão completa do estado do projeto

Esta task só **lê e relata**. Não altere, crie nem apague arquivos, não faça commit
nem push durante ela. Correções sugeridas só são feitas se o usuário pedir depois.

Toda a resposta em Português (Brasil).

## 1. Leitura obrigatória (sempre completa, nunca pela memória da conversa)

Leia inteiros, nesta ordem:

1. `CLAUDE.md` (raiz do repositório): regras permanentes do projeto.
2. `PROGRESSO.md` (raiz do repositório): onde parou, próximas modificações, concluídos e lembretes.
3. Todos os arquivos do protótipo em `Portal_dos_coroinhas/prototipo/`. Liste com Glob
   (`Portal_dos_coroinhas/prototipo/**/*.{html,css,js}`) para pegar também arquivos novos;
   ignore imagens. Hoje são: `index.html`, `css/estilo.css`, `js/*.js` e `js/telas/*.js`.
   Arquivos muito grandes podem ser lidos em partes, mas todos devem ser lidos por completo.

Confira também o estado do git (`git status --short`, `git log --oneline -10`
e se o `main` local está à frente de `origin/main`).

## 2. O que verificar

- **PROGRESSO.md x código**: cada item marcado como concluído existe de fato no código?
  O "Onde parei" e as "Próximas modificações" batem com o que está implementado?
  Há algo implementado que não foi registrado?
- **Regras do CLAUDE.md no protótipo**:
  - textos da interface, comentários e documentação em pt-BR;
  - sem emojis na interface e sem visual genérico de IA (gradientes neon, sombras exageradas, ícones decorativos);
  - mobile-first com paridade no desktop;
  - separação de ministérios: São Judas Tadeu com os usuários reais; Matriz só com usuários
    fictícios identificados como `[TESTE]`, sem nenhum usuário real misturado (confira `js/dados.js` e `js/dados-sjt.js`);
  - regras de negócio preservadas (perfis, escalas, prazos com extensão, recusas com motivo, trocas, liturgia com fallback).
- **Saúde do código**: sintaxe dos JS com `node --check` em cada arquivo, só se o Node
  estiver instalado (confira com `command -v node`; se o PATH ainda não o enxergar, use
  `"/c/Program Files/nodejs/node.exe"`, onde o Node LTS foi instalado em 19/12/2026; se
  faltar, não instale nada, apenas diga no relatório que essa checagem não foi feita),
  referências quebradas entre arquivos (funções chamadas e não
  definidas, ações `data-acao` sem `UI.registrarAcao`, classes CSS usadas e não definidas
  ou o contrário quando for evidente), restos de código morto ou comentários desatualizados.

## 3. Relatório final

Responda de forma objetiva, nesta estrutura:

1. **Estado atual**: em 2 a 4 frases, onde o projeto está (segundo o PROGRESSO.md e o código).
2. **Concluído e confirmado no código**: o que foi feito recentemente e confere.
3. **Divergências**: itens do PROGRESSO.md que não batem com o código (com arquivo e linha,
   como link markdown clicável), e o que está no código sem registro.
4. **Regras do CLAUDE.md**: violações encontradas (ou "nenhuma").
5. **Problemas no código**: erros de sintaxe, referências quebradas e riscos (ou "nenhum").
6. **Próximos passos**: o que vem a seguir segundo o PROGRESSO.md, mais o que você recomenda.
7. **Git**: alterações sem commit e commits ainda não enviados.

Termine perguntando se o usuário quer que você atualize o `PROGRESSO.md` ou corrija
algum dos pontos encontrados.
