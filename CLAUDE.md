# Diretrizes Permanentes — Portal dos Coroinhas

## Idioma e Comunicação
- Responda, faça perguntas, escreva planos, relatórios e comentários de código **exclusivamente em Português (Brasil)**. Nunca utilize inglês na comunicação com o usuário.

## 1. Arquitetura e Stack
- Sistema web de escalas, disponibilidade, presenças e trocas de turnos para ~150 usuários.
- Backend: Python com **Flask** (substituindo o antigo FastAPI).
- Banco de dados: Relacional (**MySQL** ou **PostgreSQL/Supabase**) via SQLAlchemy/Flask-SQLAlchemy, preservando toda a estrutura de negócio existente: usuários, perfis de acesso (coordenação, cerimonialistas, coroinhas), missas, templates semanais, prazos de formulário com extensão sem perda de envios, recusas com motivo, trocas e integração com fallback para a API Dancrf Liturgia Diária (`prefacio`, `marcacao_missal`, cor litúrgica).
- Frontend: HTML5, CSS3 e JavaScript modularizado, mantendo arquitetura SPA responsiva.

## 2. Separação de Ministérios e Dados
- O fluxo de login deve separar os ambientes dos dois ministérios:
  1. **São Judas Tadeu**: concentra todos os usuários reais atuais do banco de dados (incluindo Maria Alice, Kaiky Diniz, Veriane, Roberta e todos os coroinhas cadastrados).
  2. **Matriz (Nossa Senhora do Perpétuo Socorro)**: ambiente isolado contendo apenas usuários fictícios claramente identificados como teste (ex.: `[TESTE] Usuário Matriz`). Nunca misturar usuários reais na Matriz.

## 3. Padrão Visual e UX
- Desenvolvimento **mobile-first** obrigatório, mantendo paridade visual e funcional no desktop.
- Estética limpa, sóbria e institucional.
- Proibido usar emojis na interface do sistema ou visual genérico de IA (gradientes neon, sombras exageradas ou ícones decorativos desnecessários).

## 4. Regras Operacionais e Segurança
- Idioma: Toda comunicação, documentação e comentários de código devem ser em **Português (Brasil)**.
- Permissões: **NUNCA** instale pacotes (`pip`, `npm`), extensões, skills ou ferramentas externas sem listar antes o que pretende instalar e pedir minha confirmação explícita.
- Fluxo de trabalho: Sempre analise os arquivos existentes antes de propor alterações e preserve as regras de negócio atuais.
