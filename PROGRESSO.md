# Controle de Progresso e Atualizações

**Última atualização:** 17/12/2026

## Onde parei (Página inicial):
* [ícones do card da missa linkados; próximo passo: acesso rápido ao grupo dos coroinhas e ao contato da coordenação]


## Próximas modificações na tela inicial:
[ x ] Deixar o card de trocas e substituições parecido com uma mini impressora, fazendo referência ao estilo folha impressa que está dentro deste card.
[ x ] Deixar todos os ícones do card da missa  linkados a algo, exceto o de troca que já está linkado a página de troca/substituições.
[ x ] Deixar a escala vísivel ao clicar em uma missa já realizada dentro da página de "missas já realizadas".
[ ] Adicionar um acesso rápido móvel no formao redondo no canto da tela para  grupo dos coroinhas e ao contato da coordenação. (deve ser limpo e altamente intuitivo, não quero algo fixo).
[ ] Permitir que o usuário do mobile acesse as telas do portal tanto clicando no ícone da tela como arrastando para a esquerda-direita e direita-esquerda
[ ]Alterar a interação dos ícones que identificam as telas (está muito clichê)

## Concluído recentemente:
- [x] criação da "mini impressora" que sai pápeis tracejados trazendo informações sobre substituições/troca
- [x] missas de "missas já realizadas" clicáveis, abrindo os detalhes da missa com a escala completa
- [x] detalhes da missa aberto por "missas já realizadas" sem a pílula "Realizada" e sem o ícone verde de confirmação
- [x] lista de "missas já realizadas" mostrando no máximo 3 missas por vez, com barra de rolagem discreta a partir da 4ª
- [x] CSS do protótipo separado do `index.html` em `prototipo/css/estilo.css` (sem mudança visual)
- [x] folha de um pedido novo de troca/substituição fica guardada no cabeçote e só é impressa quando o usuário chega perto da mini impressora (saída de 2,5 s, LED piscando, visor "Imprimindo" e som); rolar de novo não reimprime, só o botão do cabeçote
- [x] lentidão ao rolar corrigida: os ícones que giram ("Aguardando" e etapa atual da troca) agora animam na GPU e pausam fora da tela e durante a rolagem; hover e som de hover suspensos enquanto a página rola; barra superior sem desfoque (era invisível com o fundo 97% opaco)
- [x] travamento ao rolar corrigido: listas internas (impressora, missas realizadas, histórico, minhas escalas) não prendem mais o gesto; no celular, ao chegar no fim da lista a rolagem continua na página
- [x] ícones do card da missa linkados: o check verde abre os detalhes da missa; o ícone de aguardando (giro) destaca a folha do pedido na impressora; o X de falta leva à vaga no card "Vagas abertas" (antes destacava a folha em Enviados); as setas sem pedido registrado abrem os detalhes. No modal de detalhes e no Histórico os ícones continuam como antes
- [x] "Detalhes da missa" sem o botão "Fechar": a saída é só pelo X do topo (ou clicando fora / Esc), em todas as origens (cartão, missas já realizadas, histórico). O rodapé só aparece quando há uma ação (Solicitar ou Voltar ao histórico), ocupando a largura toda
- [x] "Avisos da coordenação" recolhível: seta no cabeçalho que gira e recolhe/expande com transição suave (aberto ao entrar na tela); a lista mostra 2 avisos e rola por dentro a partir do 3º, com a barra discreta. Foram incluídos avisos de exemplo em `dados.js` (São Judas e [TESTE] na Matriz)
- [x] cabeçalho de "Avisos da coordenação" igual ao de "Missas já realizadas" (mesma altura, fonte, seta, cor e realce ao passar o mouse); nos detalhes da missa, "Vaga aberta" (e "Falta informada", nas missas passadas) com o mesmo estilo da marca "Você"
- [x] marcas padronizadas ("Você", "Novo", "Vaga aberta", "Falta informada", "Falta confirmada") num só estilo (classe `.marca` em `css/estilo.css`), na cor da comunidade: vinho na São Judas, azul na Matriz; vale para a tela inicial, escala geral, detalhes da missa, histórico e lista de membros da coordenação
- [x] contador de avisos no cabeçalho de "Avisos da coordenação", no mesmo padrão de "Missas já realizadas"
- [x] fim do "Este membro": nos detalhes da missa, "Você" aparece só na linha do próprio usuário; textos que falam do usuário logado usam "você" (ex.: "Vaga assumida no seu lugar", "Informada por você", ficha cadastral da própria coordenação)
- [x] botão "visto" dos avisos com o mesmo ícone verde de confirmação de "Missas já realizadas"; ao marcar, o círculo se preenche de verde com o check branco (mesmo verde nas duas comunidades)
- [x] impressora: Recebidos, Avisos e Enviados com a mesma regra de rolagem; com 2 ou mais folhas, a lista mostra a 1ª inteira e parte da 2ª e rola por dentro (teto de 440px / 60% da tela), mantendo papel e picote
- [x] desktop: duas colunas independentes na tela inicial (impressora | avisos, vagas abertas e missas já realizadas), com "Vagas abertas" e "Missas já realizadas" logo abaixo dos avisos; no celular a ordem não mudou
- [x] ícone de confirmação (cartões das missas, missas já realizadas, histórico e detalhes) já aparece preenchido de verde e virou indicador fixo: não é botão, não anima, não desmarca; o clique segue para o cartão/fileira, que abre os detalhes. Com isso, o check do cartão deixou de abrir os detalhes sozinho (os outros ícones continuam linkados)
- [x] "visto" dos avisos é definitivo: começa contornado, preenche de verde ao clicar e não volta mais (sem hover nem clique depois de marcado)
- [x] desktop sem impressora e sem vagas: "Missas já realizadas" também fica abaixo dos avisos (antes ficava ao lado)
- [x] card "Vagas abertas" (antes "Vagas abertas para você"): fixo na tela inicial, logo acima de "Missas já realizadas" (coluna dos avisos no desktop; mesma ordem no celular), sempre visível — sem vagas, mostra "Nenhuma vaga aberta no momento." Mesmo visual de "Missas já realizadas" (cabeçalho, contador, seta que gira e recolhe/expande; aberto ao entrar na tela)
- [x] pedidos de vaga saíram de RECEBIDOS da impressora e ficam só no card "Vagas abertas" (RECEBIDOS ficou só com pedidos diretos de troca/substituição entre integrantes); a reprovação de pedido de vaga também saiu dos Avisos da impressora e aparece no próprio card, com o motivo e o botão "Entendi". Quem informou a falta continua vendo, em ENVIADOS, quem se dispôs a assumir
- [x] cada vaga do card tem linha do tempo (Vaga: falta informada → Você: pode assumir / pediu a vaga → Coordenação: aguardando / aprovou / reprovou / vaga preenchida); a lista mostra 2 missas e rola por dentro a partir da 3ª, com a barra discreta; clicar na missa abre o mesmo "Detalhes da missa", e o botão "Assumir" abre só a confirmação
- [x] "Missas já realizadas" sempre visível, mesmo sem registros: contador 0 e, ao expandir, "Ainda não há missas realizadas." (mesmo padrão do vazio de "Vagas abertas"); com registros, nada mudou
- [x] check verde do cartão da missa voltou a ser clicável: continua preenchido por padrão (sem animação de preenchimento), com cursor de clique, realce verde suave no hover, dica "Ver detalhes da missa" e um pulso curto (220 ms) ao clicar; abre os detalhes daquela missa. Em missas já realizadas, histórico e detalhes ele segue como indicador fixo
- [x] "Vagas abertas" abre e fecha sem engasgo: saiu o `x-show` do Alpine (o card encolhia de uma vez no fim do esmaecimento e, ao abrir, a lista era medida de novo, com dois saltos de altura); agora a altura anima por `grid-template-rows` (0fr/1fr) em 240 ms `cubic-bezier(.22, 1, .36, 1)`, o conteúdo esmaece e desliza 4px, e a seta gira no mesmo ritmo, igual a "Avisos da coordenação"
- [x] "Missas já realizadas" também abre e fecha sem engasgo: mesmo mecanismo de "Vagas abertas" (os dois cards usam agora a classe `.card-recolhivel` em `css/estilo.css` e uma só lógica em `js/telas/painel.js`); continua começando recolhido e volta recolhido ao entrar na tela inicial, mas não fecha mais sozinho quando a tela se atualiza
- [x] "Resumo do mês" (Histórico): cartões neutros (fundo branco, fio cinza); a cor de cada status ficou só no número (Escalas escuro, Presenças validadas verde, Faltas informadas âmbar, Faltas confirmadas vermelho)
- [x] pendência do topo: "vaga(s) aberta(s) no seu grupo" passou a "vaga(s) aberta(s) na escala"
- [x] contadores de "Avisos da coordenação", "Vagas abertas" e "Missas já realizadas" no mesmo padrão do contador de "Minhas escalas" (fundo claro e número na cor da comunidade), em tamanho menor (18px, texto 11px), proporcional ao título do card
- [x] Histórico: as funções (filtros de "Funções exercidas" e etiquetas da lista de celebrações) ficaram com a cor da função só nas letras; saiu a frase "toque para filtrar" (o filtro continua funcionando)
- [x] nomes das funções sem caixa, fio ou contorno em todo o portal (cartões, Detalhes da missa, Vagas abertas, folhas da impressora, Escala geral, telas da coordenação e Histórico): só tipografia; no Histórico, a função ativa no filtro fica sublinhada
- [x] Histórico: filtro "Data" logo abaixo de "Período", como lista suspensa no mesmo padrão do seletor de Período: "Todas as datas" (padrão) e só os dias do mês em que o coroinha serviu ou está escalado; combina com o filtro de função, atualiza o contador de Celebrações e, ao trocar o mês, recarrega as datas e volta a "Todas as datas"
- [x] folhas de Trocas e substituições (Recebidos e Enviados) reorganizadas em quatro blocos: cabeçalho (só o tipo: Substituição ou Troca, sem a situação no canto), celebração (data, horário e comunidade na mesma linha, ex.: "Qua, 04/11 · 19:00 · Matriz", e "Você assume no Missal"/"na Cruz", com "no"/"na" conforme a função), envolvidos ("Pedido do/da [Nome]" pelo gênero informado no perfil, ou "Pedido de" quando não informado; "Enviado para"; e o motivo) e base (andamento e ações), sem caixas internas e com um único picote tracejado antes do andamento; a imagem do comprovante (Baixar/WhatsApp) segue a mesma ordem
- [x] vagas abertas saíram também de ENVIADOS: a impressora (Recebidos e Enviados, com seus contadores) mostra só pedidos diretos de troca/substituição; toda vaga aberta fica só no card "Vagas abertas", inclusive a aberta pela falta do próprio membro ("Sua vaga", sem Assumir, com o motivo, quem se dispôs a assumir ou quem assumiu no seu lugar e a linha do tempo Vaga -> Colega -> Coordenação), até a data da missa; o contador do card e o estado vazio se atualizam ao informar a falta; o X da falta no cartão e nos Detalhes da missa leva a essa vaga no card (abre o card e realça o item)
- [x] o ícone de troca do cartão (e do modal) de uma vaga assumida leva ao pedido no card "Vagas abertas", abrindo o card se estiver recolhido e realçando o item; as pendências do topo ("vaga(s) aberta(s)" e "pedido(s) de vaga reprovado(s)") também levam ao card
- [x] no card "Vagas abertas", o botão "Assumir" virou um interruptor sem texto: desligado em vermelho sóbrio; ao tocar desliza para ligado (verde de confirmação) e abre a mesma confirmação, agora com o botão "Aceitar" sem ícone; se a confirmação fechar sem aceitar (Cancelar, X, Esc ou toque fora), o interruptor volta a desligado; depois de aceito fica travado em ligado (sem ação, cursor padrão). A Escala geral continua com o botão "Assumir"
- [x] cada missa do card "Vagas abertas" virou uma folha separada (espaço entre elas e fio sutil), com cabeçalho levemente tingido na cor da comunidade (dia, data, horário e função; abre os Detalhes da missa); o motivo da falta fica na mesma linha de quem a informou ("Titular: Nome · Motivo: ..."), e o motivo da reprovação aparece como "Recusa:"; a rolagem a partir da 3ª missa, a seta do card e a linha do tempo continuam iguais


## Observações / Lembretes técnicos (geral):
* [Adicionar um assistente virtual 24h] - claude
* [Na primeira inicialização real do usuário o guia deve orientar e mostrar todas as funcionalidades do portal]
* [Para testar localmente, servir a pasta `Portal_dos_coroinhas/` (não só `prototipo/`): o protótipo usa uma imagem de `../frontend_sao_judas/img/`]