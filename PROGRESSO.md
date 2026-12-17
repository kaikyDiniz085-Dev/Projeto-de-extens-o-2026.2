# Controle de Progresso e Atualizações

**Última atualização:** 16/12/2026

## Onde parei (Página inicial):
* [CSS separado em `css/estilo.css` e impressão da folha nova na mini impressora concluídos; próximo passo: deixar os ícones do card da missa linkados]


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


## Observações / Lembretes técnicos (geral):
* [Adicionar um assistente virtual 24h] - claude
* [Na primeira inicialização real do usuário o guia deve orientar e mostrar todas as funcionalidades do portal]
* [Permitir que o usuário do mobile acesse as telas do portal tanto clicando no ícone da tela como arrastando para a esquerda-direita e direita-esquerda]
* [Alterar a interação dos ícones que identificam as telas (está muito clichê)]
* [Identificar e solucionar o delay ao rolar a tela (até o momento eu testei somente na tela inicial)]
* [Para testar localmente, servir a pasta `Portal_dos_coroinhas/` (não só `prototipo/`): o protótipo usa uma imagem de `../frontend_sao_judas/img/`]