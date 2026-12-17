# Controle de Progresso e Atualizações

**Última atualização:** 16/12/2026

## Onde parei (Página inicial):
* [lentidão e travamentos na rolagem corrigidos (desktop e celular); próximo passo: deixar os ícones do card da missa linkados]


## Próximas modificações na tela inicial:
[ x ] Deixar o card de trocas e substituições parecido com uma mini impressora, fazendo referência ao estilo folha impressa que está dentro deste card.
[ ] Deixar todos os ícones do card da missa  linkados a algo, exceto o de troca que já está linkado a página de troca/substituições.
[ x ] Deixar a escala vísivel ao clicar em uma missa já realizada dentro da página de "missas já realizadas".
[ ] Adicionar um acesso rápido ao grupo dos coroinhas e ao contato da coordenação.


## Concluído recentemente:
- [x] criação da "mini impressora" que sai pápeis tracejados trazendo informações sobre substituições/troca
- [x] missas de "missas já realizadas" clicáveis, abrindo os detalhes da missa com a escala completa
- [x] detalhes da missa aberto por "missas já realizadas" sem a pílula "Realizada" e sem o ícone verde de confirmação
- [x] lista de "missas já realizadas" mostrando no máximo 3 missas por vez, com barra de rolagem discreta a partir da 4ª
- [x] CSS do protótipo separado do `index.html` em `prototipo/css/estilo.css` (sem mudança visual)
- [x] folha de um pedido novo de troca/substituição fica guardada no cabeçote e só é impressa quando o usuário chega perto da mini impressora (saída de 2,5 s, LED piscando, visor "Imprimindo" e som); rolar de novo não reimprime, só o botão do cabeçote
- [x] lentidão ao rolar corrigida: os ícones que giram ("Aguardando" e etapa atual da troca) agora animam na GPU e pausam fora da tela e durante a rolagem; hover e som de hover suspensos enquanto a página rola; barra superior sem desfoque (era invisível com o fundo 97% opaco)
- [x] travamento ao rolar corrigido: listas internas (impressora, missas realizadas, histórico, minhas escalas) não prendem mais o gesto; no celular, ao chegar no fim da lista a rolagem continua na página


## Observações / Lembretes técnicos (geral):
* [Adicionar um assistente virtual 24h] - claude
* [Na primeira inicialização real do usuário o guia deve orientar e mostrar todas as funcionalidades do portal]
* [Permitir que o usuário do mobile acesse as telas do portal tanto clicando no ícone da tela como arrastando para a esquerda-direita e direita-esquerda]
* [Alterar a interação dos ícones que identificam as telas (está muito clichê)]
* [Para testar localmente, servir a pasta `Portal_dos_coroinhas/` (não só `prototipo/`): o protótipo usa uma imagem de `../frontend_sao_judas/img/`]