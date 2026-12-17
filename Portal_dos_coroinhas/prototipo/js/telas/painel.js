// ============================================================================
// TELA: INÍCIO (painel principal após o login)
// Hierarquia: Bloco 1 (boas-vindas + status da disponibilidade + pendências)
// e Bloco 2 (Minhas escalas em cartões, em ordem de data). Abaixo, as seções
// complementares: trocas, vagas abertas do grupo, avisos e missas realizadas.
// Na frente do cartão fica só o essencial (data, dia, horário, função,
// status e o botão Recusar). Liturgia, cor litúrgica, prefácio, marcação do
// missal e escalados aparecem apenas no modal de detalhes.
// Regras preservadas: Recusar = falta em 2 etapas (a 1ª recomenda troca; a 2ª
// exige justificativa), troca/substituição, pedidos recebidos, avisos ao
// remetente (recusa e +1h sem resposta), vagas do grupo e histórico mensal.
// Alpine.js (CDN) cuida só do filtro dos cartões e das missas realizadas.
// ============================================================================
(function () {
    "use strict";

    const { icone, esc, selo, nomeExibicao } = UI;
    const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

    const descricaoMissa = missa => `${UI.dataComDia(missa.data)} · ${missa.horario}`;
    const titulo = missa => UI.tituloLiturgico(missa.titulo);
    const rotuloGrupo = membro => Estado.grupoLiturgico(membro.papel) === "cerimoniario" ? "cerimoniário" : "coroinha";

    function dataLocal(iso) {
        const [ano, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
        return new Date(ano, mes - 1, dia);
    }
    const diaCurto = iso => DIAS_CURTOS[dataLocal(iso).getDay()];

    // "Hoje", "Amanhã" ou "Em N dias" a partir da data simulada
    function distancia(iso) {
        const dias = Math.round((dataLocal(iso) - dataLocal(window.DATA_SIMULADA)) / 86400000);
        if (dias <= 0) return "Hoje";
        if (dias === 1) return "Amanhã";
        return `Em ${dias} dias`;
    }

    function hojePorExtenso() {
        const d = dataLocal(window.DATA_SIMULADA);
        return `${UI.diaDaSemana(window.DATA_SIMULADA)}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
    }

    // Nome curto para listas; usuários de teste mantêm o marcador [TESTE]
    const nomeLista = membro => !membro ? "Sem titular" : membro.teste ? nomeExibicao(membro.nome) : UI.nomeSobrenome(membro.nome);

    // Funções com os nomes do sistema original, em formato legível (MESTRE -> Mestre)
    const rotuloFuncao = funcao => { const f = String(funcao || ""); return f.charAt(0) + f.slice(1).toLowerCase(); };
    // Etiqueta neutra e uniforme (Ajuste 12): cores por função só no Histórico
    function chipFuncao(funcao) {
        return `<span class="chip-funcao inline-flex shrink-0 items-center rounded-md bg-slate-100 px-2 py-0.5 text-[13px] font-semibold text-slate-900 ring-1 ring-inset ring-slate-300/70">${esc(rotuloFuncao(funcao))}</span>`;
    }

    function dispensados(ctx) {
        return ctx.estado.avisosDispensados[ctx.membro.id] || [];
    }

    // Linha-resumo de uma missa (usada nos modais de falta e troca)
    function resumoMissa(missa, posicao) {
        return `
            <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                ${UI.blocoData(missa.data)}
                <div class="min-w-0">
                    <strong class="block text-sm font-semibold leading-snug text-slate-900">${esc(titulo(missa))}</strong>
                    <span class="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700">${esc(descricaoMissa(missa))}${posicao ? UI.tagFuncao(posicao.funcao) : ""}</span>
                </div>
            </div>`;
    }

    // Superfície com cabeçalho e divisórias de 1px (seções complementares)
    function painel({ rotulo, contagem = null, tom = "neutro", descricao = "", corpo, id = "", atributos = "" }) {
        return `
            <section class="superficie scroll-mt-24 overflow-hidden" ${id ? `id="${id}"` : ""} ${atributos}>
                <header class="border-b border-borda px-4 py-3 sm:px-5">
                    <h2 class="flex items-center gap-2 text-[15px] font-bold text-slate-900">${rotulo}${contagem !== null ? UI.contagem(contagem, tom) : ""}</h2>
                    ${descricao ? `<p class="mt-0.5 text-[13px] text-slate-700">${descricao}</p>` : ""}
                </header>
                ${corpo}
            </section>`;
    }

    // Coluna de data das listas complementares
    function colunaData(missa) {
        return `
            <span class="w-11 shrink-0 text-center">
                <span class="block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-700">${diaCurto(missa.data)}</span>
                <span class="mt-0.5 block font-mono text-[13px] font-semibold leading-tight tabular-nums text-slate-900">${UI.dataCurta(missa.data)}</span>
            </span>
            <span class="h-8 w-px shrink-0 bg-borda" aria-hidden="true"></span>`;
    }

    // Pedido de troca em andamento sobre esta posição. Só conta a missa de
    // origem (a do solicitante): o card do destinatário nunca mostra espera.
    function trocaEmAndamento(ctx, posicao) {
        return ctx.estado.trocas.find(t => t.posicaoOrigemId === posicao.id && Regras.trocaAberta(t)) || null;
    }

    // Falta informada pelo titular: a posição continua com ele, mas a vaga fica aberta
    const faltaInformada = posicao => posicao.status === "PENDENTE" && Boolean(posicao.membroId);

    // Como a posição chegou ao titular atual: troca/substituição aprovada ou vaga
    // aberta assumida. pedidoId aponta o item da linha do tempo em RECEBIDOS/ENVIADOS
    // (null quando a coordenação designou direto e não há pedido para mostrar).
    function origemCobertura(ctx, posicao) {
        if (!["CONFIRMADO", "PRESENCA_VALIDADA"].includes(posicao.status) || !posicao.membroId) return null;
        const aprovadas = ctx.estado.trocas.filter(t => t.status === "APROVADO" &&
            ((t.posicaoOrigemId === posicao.id && t.substitutoId === posicao.membroId) ||
             (t.posicaoDestinoId === posicao.id && t.solicitanteId === posicao.membroId)));
        const troca = aprovadas[aprovadas.length - 1];
        if (troca) {
            const outro = Estado.buscarMembro(ctx.estado, troca.substitutoId === posicao.membroId ? troca.solicitanteId : troca.substitutoId);
            return { rotulo: `${troca.tipo === "Troca" ? "Missa assumida em troca com" : "Missa assumida em substituição de"} ${nomeLista(outro)}`, pedidoId: troca.id };
        }
        const vaga = Regras.listaCandidaturas(ctx.estado).find(c => c.posicaoId === posicao.id && c.membroId === posicao.membroId && c.status === "APROVADO");
        if (vaga) {
            const titular = vaga.titularId ? Estado.buscarMembro(ctx.estado, vaga.titularId) : null;
            return { rotulo: titular ? `Vaga assumida no lugar de ${nomeLista(titular)}` : "Vaga aberta assumida", pedidoId: vaga.id };
        }
        const falta = ctx.estado.faltas.find(f => f.posicaoId === posicao.id && f.assumidoPorId === posicao.membroId);
        if (falta) return { rotulo: `Vaga assumida no lugar de ${nomeLista(Estado.buscarMembro(ctx.estado, falta.membroId))}`, pedidoId: null };
        return null;
    }

    function situacaoPosicao(ctx, posicao) {
        const andamento = trocaEmAndamento(ctx, posicao);
        const falta = faltaInformada(posicao);
        return {
            andamento,
            falta,
            pedidoAberto: Boolean(andamento),
            // Mesmo com falta informada, ainda dá para pedir troca/substituição
            podeAgir: posicao.membroId === ctx.membro.id && !andamento && (posicao.status === "CONFIRMADO" || falta),
            // Com falta já registrada, "Solicitar" vai direto para a troca
            acaoSolicitar: falta ? "abrir-troca" : "abrir-falta"
        };
    }

    // Estados exibidos só como ícones interativos (sem texto visível; o
    // rótulo fica no aria-label e no title)
    // isolar = false: o clique no ícone segue para a fileira (ex.: abre os detalhes)
    function iconeEstado(nomeIcone, rotulo, cor, extra = "", tamanho = "h-[22px] w-[22px]", isolar = true) {
        const desenho = nomeIcone === "carregando" ? UI.iconeGiro(nomeIcone, tamanho) : icone(nomeIcone, tamanho);
        return `<span class="interativo inline-flex shrink-0 ${isolar ? "cursor-default" : "cursor-pointer"} items-center justify-center ${cor} ${extra}" role="img" aria-label="${esc(rotulo)}" title="${esc(rotulo)}" ${isolar ? "data-isolar-clique" : ""}>${desenho}</span>`;
    }

    // "Confirmado" é exibido só como símbolo verde (com rótulo acessível)
    function iconeConfirmado(rotulo = "Confirmado", tamanho = "h-[22px] w-[22px]", isolar = true, extra = "") {
        return iconeEstado("sucesso", rotulo, "text-emerald-600", extra, tamanho, isolar);
    }

    function iconesSituacao(ctx, posicao) {
        const { andamento, falta } = situacaoPosicao(ctx, posicao);
        const icones = [];
        if (falta) icones.push(iconeEstado("xCirculo", "Falta informada", "text-rose-600", "estado-falta"));
        if (andamento) {
            const rotulo = andamento.status === "AGUARDANDO_COORDENACAO" ? "Aguardando aprovação da coordenação" : "Aguardando resposta do colega";
            icones.push(iconeEstado("carregando", rotulo, "text-amber-600", "icone-aguardando estado-aguardando"));
        }
        if (!icones.length) {
            const cobertura = origemCobertura(ctx, posicao);
            // Missa recebida por troca/substituição/vaga: setas (o botão Solicitar usa outro ícone).
            // Com pedido registrado, o ícone é um botão que leva à linha do tempo do pedido.
            if (cobertura && cobertura.pedidoId) {
                const rotulo = `${cobertura.rotulo}. Ver o andamento do pedido`;
                icones.push(`<button type="button" class="interativo estado-troca -m-1.5 inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-primaria transition-colors hover:bg-primaria-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaria/40" data-acao="ir-pedido" data-pedido="${cobertura.pedidoId}" aria-label="${esc(rotulo)}" title="${esc(rotulo)}">${icone("troca", "h-[22px] w-[22px]")}</button>`);
            } else if (cobertura) icones.push(iconeEstado("troca", cobertura.rotulo, "text-primaria", "estado-troca"));
            else if (posicao.status === "CONFIRMADO") icones.push(iconeConfirmado());
            else icones.push(selo(posicao.status));
        }
        return `<span class="flex items-center gap-2">${icones.join("")}</span>`;
    }
    // Contador discreto, proporcional à altura do título
    const contadorDiscreto = n => `<span class="inline-flex h-5 min-w-[22px] items-center justify-center rounded-md bg-primaria-50 px-1.5 text-[12px] font-semibold leading-none tabular-nums text-primaria-900 ring-1 ring-inset ring-primaria-700/15">${n}</span>`;

    // ------------------------------------------------------------------------
    // Modal de detalhes: liturgia, cor, prefácio, missal e todos os escalados
    // ------------------------------------------------------------------------
    // origem (opcional): { membroId, mes } quando aberto a partir do Histórico.
    // Nesse caso o modal é só de consulta (sem Solicitar) e oferece "Voltar ao histórico".
    // limpo (opcional): aberto pela lista "Missas já realizadas". Omite a pílula
    // "Realizada" e o ícone verde de confirmado, mantendo o restante das informações.
    function abrirDetalheMissa(posicaoId, origem = null, limpo = false) {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, posicaoId);
        if (!local) return;
        const { missa, posicao } = local;
        const realizada = Estado.missaJaAconteceu(missa);
        const minha = posicao.membroId === ctx.membro.id;
        const { podeAgir, acaoSolicitar } = situacaoPosicao(ctx, posicao);
        const agir = podeAgir && minha && !realizada && !origem;
        const lit = Liturgia.dados(missa.titulo);
        const d = dataLocal(missa.data);
        const titular = Estado.buscarMembro(ctx.estado, posicao.membroId);
        const secao = (texto, extra = "") => `<h4 class="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-slate-700">${texto}${extra}</h4>`;

        // Equipe: função | pessoa | destaque/status
        const equipe = missa.posicoes.map(p => {
            const membro = Estado.buscarMembro(ctx.estado, p.membroId);
            const destaque = p.membroId === posicao.membroId;
            const rotuloDestaque = p.membroId === ctx.membro.id ? "Você" : "Este membro";
            // Troca, substituição ou vaga assumida nesta posição
            const cobertura = origemCobertura(ctx, p);
            return `
                <li class="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-2.5 ${destaque ? "bg-primaria-50/70" : ""}">
                    <span>${chipFuncao(p.funcao)}</span>
                    <span class="flex min-w-0 items-center gap-2.5">
                        ${UI.avatar(membro && membro.nome, "h-7 w-7 text-[10px]", UI.fotoDe(membro))}
                        <span class="truncate text-sm ${p.status === "PENDENTE" ? "text-slate-600 line-through" : "font-medium text-slate-900"}">${esc(membro ? nomeExibicao(membro.nome) : "Sem titular")}</span>
                    </span>
                    <span class="flex items-center gap-1.5">
                        ${cobertura ? iconeEstado("troca", cobertura.rotulo, "text-primaria", "estado-troca", "h-4 w-4") : ""}
                        ${destaque ? `<span class="marca-voce inline-flex h-4 items-center rounded bg-primaria-50 px-1 text-[9.5px] font-semibold uppercase leading-none tracking-[0.06em] text-primaria-900 ring-1 ring-inset ring-primaria-700/20">${rotuloDestaque}</span>` : ""}
                        ${p.status !== "CONFIRMADO" ? statusHistoricoCor(missa, p) : ""}
                    </span>
                </li>`;
        }).join("");

        const linhaLiturgia = (rotulo, valor) => `
            <div class="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-3">
                <dt class="text-[12px] font-semibold text-slate-700">${rotulo}</dt>
                <dd class="min-w-0 text-[13px] leading-relaxed text-slate-900">${valor}</dd>
            </div>`;

        const rodape = origem
            ? `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Fechar</button>
               <button type="button" class="btn btn-primario" data-acao="abrir-historico" data-id="${origem.membroId}" data-mes="${origem.mes}">${icone("esquerda")}Voltar ao histórico</button>`
            : agir
                ? `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Fechar</button>
                   <button type="button" class="btn btn-primario" data-acao="${acaoSolicitar}" data-id="${posicao.id}">${icone("enviar")}Solicitar</button>`
                : `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Fechar</button>`;

        UI.abrirModal({
            titulo: "Detalhes da missa",
            largura: "max-w-lg",
            corpo: `
                <div class="space-y-5">
                    <header class="flex items-start gap-3.5">
                        <span class="flex w-[64px] shrink-0 flex-col items-center rounded-xl bg-primaria py-2 text-white" aria-hidden="true">
                            <span class="text-[11px] font-bold uppercase tracking-[0.12em]">${diaCurto(missa.data)}</span>
                            <span class="mt-0.5 text-[26px] font-bold leading-none tabular-nums">${String(d.getDate()).padStart(2, "0")}</span>
                            <span class="mt-1 text-[11px] font-bold uppercase tracking-[0.12em]">${MESES_CURTOS[d.getMonth()]}</span>
                        </span>
                        <div class="min-w-0 flex-1">
                            <p class="text-[13px] font-semibold text-slate-700">${esc(UI.diaDaSemana(missa.data))}, ${esc(UI.dataCurta(missa.data))} · ${esc(missa.turno)}</p>
                            <p class="font-mono text-[26px] font-semibold leading-tight tabular-nums text-slate-900">${esc(missa.horario)}</p>
                            <h3 class="mt-1 text-[16px] font-bold leading-snug text-slate-900">${esc(titulo(missa))}</h3>
                            <p class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-slate-700">
                                <span class="inline-flex min-w-0 items-center gap-1">${icone("mapa", "h-3.5 w-3.5 shrink-0")}Comunidade ${esc(ctx.comunidade.nome)}</span>
                                ${realizada && !limpo ? UI.pilula("Realizada", "neutro", "check") : ""}
                            </p>
                        </div>
                    </header>

                    <div class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-fundo px-3.5 py-2.5 ring-1 ring-inset ring-borda">
                        <span class="text-[13px] font-semibold text-slate-700">${minha ? "Sua função" : `Função de ${esc(nomeLista(titular))}`}</span>
                        ${chipFuncao(posicao.funcao)}
                        ${limpo && posicao.status === "CONFIRMADO" ? "" : `<span class="ml-auto">${realizada ? statusHistoricoCor(missa, posicao) : iconesSituacao(ctx, posicao)}</span>`}
                        ${posicao.status !== "CONFIRMADO" && posicao.detalhe ? `<p class="w-full text-[13px] text-slate-700">${esc(posicao.detalhe)}</p>` : ""}
                    </div>

                    <section>
                        ${secao("Liturgia", `<span class="ml-auto text-[11px] font-medium normal-case tracking-normal text-slate-600">dados de exemplo</span>`)}
                        <dl class="divide-y divide-borda-suave overflow-hidden rounded-xl border border-borda bg-white">
                            ${linhaLiturgia("Cor litúrgica", UI.seloLiturgico(missa.titulo))}
                            ${linhaLiturgia("Prefácio", esc(lit.prefacio))}
                            ${linhaLiturgia("Marcação do Missal", esc(lit.marcacao))}
                        </dl>
                    </section>

                    <section>
                        ${secao(realizada ? "Equipe que serviu" : "Equipe escalada", `<span class="rounded-md bg-slate-100 px-1.5 py-px text-[11px] font-semibold tabular-nums text-slate-700">${missa.posicoes.length}</span>`)}
                        <ul class="divide-y divide-borda-suave overflow-hidden rounded-xl border border-borda bg-white">${equipe}</ul>
                    </section>
                </div>`,
            rodape
        });
    }

    // ------------------------------------------------------------------------
    // Bloco 1: boas-vindas, status da disponibilidade e pendências
    // ------------------------------------------------------------------------
    // Pedidos de vaga do membro e os reprovados que ele ainda não dispensou
    const minhasCandidaturas = ctx => Regras.listaCandidaturas(ctx.estado).filter(c => c.membroId === ctx.membro.id);
    const vagasReprovadas = ctx => minhasCandidaturas(ctx).filter(c => c.status === "REPROVADO" && !dispensados(ctx).includes(`RECUSA_${c.id}`));

    function pendenciasDoMembro(ctx) {
        const lidos = dispensados(ctx);
        const meus = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        const recebidos = ctx.estado.trocas.filter(t => t.substitutoId === ctx.membro.id && t.status === "AGUARDANDO_COLEGA").length;
        const avisos = meus.filter(t => (t.status === "REPROVADO" && !lidos.includes(`RECUSA_${t.id}`)) ||
            (Regras.semRespostaHaMaisDeUmaHora(t) && !lidos.includes(`ATRASO1H_${t.id}`) &&
                !meus.some(o => (o.status === "APROVADO" || o.status === "AGUARDANDO_COORDENACAO") && o.posicaoOrigemId === t.posicaoOrigemId))).length +
            vagasReprovadas(ctx).length;
        // Vagas que o membro ainda não pediu
        const vagas = Regras.vagasCompativeis(ctx.estado, ctx.membro)
            .filter(({ posicao }) => !Regras.candidaturaPendente(ctx.estado, posicao.id, ctx.membro.id)).length;
        let chamadas = 0;
        if (ctx.cerimoniario) {
            chamadas = ctx.estado.missas.filter(m => Estado.missaJaAconteceu(m) &&
                m.posicoes.some(p => p.funcao === "MESTRE" && p.membroId === ctx.membro.id) &&
                !ctx.estado.relatorios.some(r => r.missaId === m.id && r.status !== "RECUSADO")).length +
                ctx.estado.relatorios.filter(r => r.cerimoniarioId === ctx.membro.id && r.status === "RECUSADO").length;
        }
        return { recebidos, avisos, vagas, chamadas };
    }

    function blocoBoasVindas(ctx, pend) {
        const formulario = ctx.estado.formulario;
        const enviada = Boolean(Regras.respostaDoMembro(ctx.estado, ctx.membro.id));
        const aberto = Regras.prazoAberto(formulario);
        const mes = UI.nomeMes(formulario.mes).split("/")[0];
        const prazo = `${UI.dataCurta(formulario.prazoISO)} às ${String(formulario.prazoISO).slice(11, 16)}`;
        // Aberto: ação "Preencher" | fechado: "Encerrado" | já enviada (prazo aberto): "Enviada"
        const detalhe = !aberto ? (enviada ? "Resposta registrada · prazo encerrado" : "Prazo encerrado")
            : enviada ? `Resposta registrada · revisão até ${prazo}` : `Prazo: ${prazo}`;
        const indicadorStatus = !aberto ? UI.pilula("Encerrado", "neutro", "cadeado")
            : enviada ? UI.pilula("Enviada", "ok", "check")
            : `<span class="botao-preencher inline-flex h-[22px] shrink-0 items-center gap-px rounded-full pl-2 pr-1 text-[11.5px] font-semibold leading-none">Preencher${icone("direita", "h-3 w-3")}</span>`;

        const linha = (iconeNome, cor, texto, botao) => `
            <li class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
                <span class="${cor}">${icone(iconeNome, "h-[18px] w-[18px]")}</span>
                <span class="min-w-0 flex-1 text-[13px] font-semibold text-slate-900">${texto}</span>
                ${botao}
            </li>`;
        const rolar = (alvo, texto) => `<button type="button" class="btn btn-secundario btn-sm" data-acao="rolar-para" data-alvo="${alvo}">${texto}</button>`;
        const itens = [
            pend.recebidos ? linha("troca", "text-primaria", `${pend.recebidos} pedido(s) de troca para você responder`, rolar("painel-trocas", "Responder")) : "",
            pend.avisos ? linha("alerta", "text-amber-600", `${pend.avisos} aviso(s) sobre pedidos que você enviou`, rolar("painel-trocas", "Ver avisos")) : "",
            pend.chamadas ? linha("chamada", "text-rose-600", `${pend.chamadas} chamada(s) de presença pendente(s)`, `<a class="btn btn-secundario btn-sm" href="#/chamada">Abrir chamada</a>`) : "",
            pend.vagas ? linha("usuario", "text-primaria", `${pend.vagas} vaga(s) aberta(s) no seu grupo`, rolar("vagas-abertas", "Ver vagas")) : ""
        ].join("");

        return `
            <section class="superficie overflow-hidden" id="boas-vindas">
                <div class="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
                    <div class="flex min-w-0 items-center gap-3.5">
                        <button type="button" class="shrink-0 rounded-full ring-2 ring-primaria/25 ring-offset-2 transition hover:ring-primaria/60 active:scale-95" data-acao="abrir-perfil" aria-label="Abrir meu perfil">
                            ${UI.avatar(ctx.membro.nome, "h-14 w-14 text-base", UI.fotoDe(ctx.membro))}
                        </button>
                        <div class="min-w-0">
                            <p class="text-[13px] font-medium text-slate-700">${esc(hojePorExtenso())}</p>
                            <h1 class="text-[22px] font-bold leading-tight tracking-tight text-slate-900 sm:text-[26px]">Olá, ${esc(UI.nomeSobrenome(ctx.membro.nome))}</h1>
                            <p class="text-[13px] font-medium text-slate-700">${esc(ctx.papel)} · <span class="font-semibold text-primaria-900">${esc(ctx.comunidade.nome)}</span></p>
                        </div>
                    </div>
                    <a href="#/disponibilidade" class="group flex items-center gap-3 rounded-xl border border-borda bg-fundo/60 px-3.5 py-2.5 transition hover:border-primaria/40 md:w-[340px]" id="status-disponibilidade">
                        <span class="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primaria text-white sm:flex">${icone("prancheta", "h-5 w-5")}</span>
                        <span class="min-w-0 flex-1">
                            <span class="block text-[13px] font-semibold text-slate-900">Disponibilidade de ${esc(mes)}</span>
                            <span class="block text-xs font-medium tabular-nums text-slate-700">${esc(detalhe)}</span>
                        </span>
                        ${indicadorStatus}
                    </a>
                </div>
                ${itens ? `<ul class="divide-y divide-borda-suave border-t border-borda bg-fundo/40">${itens}</ul>` : ""}
            </section>`;
    }

    // ------------------------------------------------------------------------
    // Bloco 2: Minhas escalas (cartões em ordem de data)
    // ------------------------------------------------------------------------
    function grupoFiltro(ctx, posicao) {
        const { pedidoAberto } = situacaoPosicao(ctx, posicao);
        return posicao.status === "CONFIRMADO" && !pedidoAberto ? "CONFIRMADO" : "PENDENTE";
    }

    // carteira: no celular o cartão vira item do carrossel horizontal (3+ missas)
    function cartaoMissa(ctx, { missa, posicao }, indice, carteira = false) {
        const { podeAgir, acaoSolicitar } = situacaoPosicao(ctx, posicao);
        const grupo = grupoFiltro(ctx, posicao);
        const d = dataLocal(missa.data);
        const proxima = indice === 0;
        return `
            <li class="cartao-escala ${carteira ? "w-[84%] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none" : ""}" data-grupo="${grupo}" :hidden="!(filtro === 'TODAS' || filtro === '${grupo}')">
                <article class="superficie flex h-full flex-col overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--sombra-2)] motion-reduce:transform-none">
                    <button type="button" class="flex flex-1 items-center gap-4 p-4 text-left" data-acao="detalhe-missa" data-id="${posicao.id}"
                        aria-label="${esc(`Detalhes: ${UI.diaDaSemana(missa.data)}, ${UI.dataCurta(missa.data)} às ${missa.horario}, função ${rotuloFuncao(posicao.funcao)}`)}">
                        <span class="flex w-[62px] shrink-0 flex-col items-center rounded-xl py-2 ${proxima ? "bg-primaria text-white" : "bg-primaria-50 text-primaria-900 ring-1 ring-inset ring-primaria-700/15"}" aria-hidden="true">
                            <span class="text-[11px] font-bold uppercase tracking-[0.12em]">${diaCurto(missa.data)}</span>
                            <span class="mt-0.5 text-[26px] font-bold leading-none tabular-nums">${String(d.getDate()).padStart(2, "0")}</span>
                            <span class="mt-1 text-[11px] font-bold uppercase tracking-[0.12em]">${MESES_CURTOS[d.getMonth()]}</span>
                        </span>
                        <span class="min-w-0 flex-1">
                            <span class="block font-mono text-[24px] font-semibold leading-none tabular-nums text-slate-900">${esc(missa.horario)}</span>
                            <span class="mt-1.5 block truncate text-[13px] font-semibold text-slate-700">${esc(UI.diaDaSemana(missa.data))} · ${esc(missa.turno)}${proxima ? ` · ${esc(distancia(missa.data))}` : ""}</span>
                            <span class="mt-2 flex items-center gap-2 text-[13px] font-medium text-slate-700">Função ${chipFuncao(posicao.funcao)}</span>
                        </span>
                    </button>
                    <div class="flex min-h-[56px] items-center justify-between gap-3 border-t border-borda-suave bg-fundo/40 px-4 py-2">
                        ${iconesSituacao(ctx, posicao)}
                        ${podeAgir
                            ? `<button type="button" class="btn btn-secundario btn-sm botao-solicitar" data-acao="${acaoSolicitar}" data-id="${posicao.id}">${icone("enviar")}Solicitar</button>`
                            : ""}
                    </div>
                </article>
            </li>`;
    }

    function minhasEscalas(ctx, futuras) {
        const total = { TODAS: futuras.length, CONFIRMADO: 0, PENDENTE: 0 };
        futuras.forEach(({ posicao }) => total[grupoFiltro(ctx, posicao)]++);
        const opcoes = [["TODAS", "Todas"], ["CONFIRMADO", "Confirmadas"], ["PENDENTE", "Pendências"]];
        // 3+ missas: carteira deslizável no celular; no tablet/desktop, grade de
        // 2–4 colunas com altura controlada (2 fileiras + espiada da 3ª) e rolagem discreta
        const carteira = futuras.length >= 3;
        const classesLista = carteira
            ? "sem-barra -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 pt-1 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:p-0 lg:grid-cols-3 2xl:grid-cols-4"
            : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";
        const filtro = futuras.length ? `
            <div class="flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-inset ring-borda" role="group" aria-label="Filtrar minhas escalas" x-cloak>
                ${opcoes.map(([valor, rotulo]) => `
                <button type="button" class="min-h-[36px] rounded-md px-3 text-[13px] font-semibold transition" :class="filtro === '${valor}' ? 'bg-primaria text-white' : 'text-slate-700 hover:bg-fundo hover:text-slate-900'" :aria-pressed="filtro === '${valor}'" @click="filtro = '${valor}'; $nextTick(() => medir())">
                    ${rotulo} <span class="ml-0.5 tabular-nums opacity-80">${total[valor]}</span>
                </button>`).join("")}
            </div>` : "";

        return `
            <section id="minhas-escalas" class="scroll-mt-24" x-data="{ filtro: 'TODAS', fim: false, total: ${JSON.stringify(total).replace(/"/g, "'")}, medir() { const el = this.$refs.carteira; if (!el) return; const sobra = el.scrollWidth - el.clientWidth; this.fim = sobra > 4 && el.scrollLeft >= sobra - 8; } }">
                <div class="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h2 class="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">Minhas escalas ${contadorDiscreto(futuras.length)}</h2>
                        <p class="mt-0.5 text-[13px] font-medium text-slate-700">Em ordem de data. Toque no cartão para ver a liturgia e os escalados.</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        ${filtro}
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="abrir-historico">${icone("historico")}Histórico</button>
                        <a class="btn btn-secundario btn-sm" href="#/escala">${icone("calendario")}Escala geral</a>
                    </div>
                </div>
                ${futuras.length ? `
                <div class="rolagem-fina overscroll-contain sm:-m-1 sm:max-h-[400px] sm:overflow-y-auto sm:p-1">
                    <ul class="${classesLista}" ${carteira ? 'x-ref="carteira" @scroll.passive="medir()" aria-label="Minhas escalas: deslize para o lado para ver as demais"' : ""}>${futuras.map((item, i) => cartaoMissa(ctx, item, i, carteira)).join("")}</ul>
                </div>
                ${carteira ? `
                <p class="mt-1 flex items-center justify-center gap-2 text-[12px] font-medium text-slate-700 sm:hidden" x-show="total[filtro] > 1" aria-hidden="true">
                    <span class="mao-deslize text-primaria" :class="fim && 'mao-voltar'">${icone("mao", "h-[18px] w-[18px]")}</span><span x-text="fim ? 'Deslize para a direita para voltar às anteriores' : 'Deslize para a esquerda para ver as próximas'">Deslize para a esquerda para ver as próximas</span>
                </p>` : ""}
                <p class="superficie mt-1 px-5 py-6 text-center text-[13px] font-medium text-slate-700" hidden :hidden="total[filtro] > 0">Nenhuma missa neste filtro.</p>` : `
                <div class="superficie flex items-center gap-3 px-4 py-5 sm:px-5">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-fundo text-slate-600">${icone("calendario", "h-5 w-5")}</span>
                    <p class="min-w-0 flex-1 text-sm font-medium text-slate-900">Você não tem missas futuras na escala deste mês.</p>
                </div>`}
            </section>`;
    }

    // ------------------------------------------------------------------------
    // Seções complementares
    // ------------------------------------------------------------------------
    function vagasDoGrupo(ctx) {
        const vagas = Regras.vagasCompativeis(ctx.estado, ctx.membro);
        if (!vagas.length) return "";
        return painel({
            // Contador discreto, no mesmo padrão de "Minhas escalas"
            rotulo: `Vagas abertas para você ${contadorDiscreto(vagas.length)}`,
            id: "vagas-abertas",
            descricao: `Faltas informadas por outros ${rotuloGrupo(ctx.membro)}s.`,
            corpo: `
                <ul class="divide-y divide-borda-suave">${vagas.map(({ missa, posicao }) => {
                    const titular = Estado.buscarMembro(ctx.estado, posicao.membroId);
                    const pedida = Regras.candidaturaPendente(ctx.estado, posicao.id, ctx.membro.id);
                    return `
                    <li class="flex items-center gap-3 px-4 py-3 sm:px-5">
                        ${colunaData(missa)}
                        <div class="min-w-0 flex-1">
                            <p class="flex min-w-0 items-center gap-2">
                                <span class="font-mono text-[14px] font-semibold tabular-nums text-slate-900">${esc(missa.horario)}</span>
                                ${chipFuncao(posicao.funcao)}
                            </p>
                            ${titular ? `<p class="mt-1 truncate text-xs font-medium text-slate-700" title="${esc(posicao.detalhe)}">Titular: ${esc(nomeLista(titular))}</p>` : ""}
                        </div>
                        ${pedida
                            ? iconeEstado("carregando", "Aguardando aprovação da coordenação", "text-amber-600", "icone-aguardando estado-aguardando mr-2")
                            : `<button type="button" class="btn btn-suave btn-sm shrink-0" data-acao="assumir-vaga" data-id="${posicao.id}">Assumir</button>`}
                    </li>`;
                }).join("")}</ul>`
        });
    }

    function missasRealizadas(realizadas) {
        if (!realizadas.length) return "";
        return `
            <section class="superficie overflow-hidden" x-data="{ aberto: false }" id="missas-realizadas">
                <button type="button" class="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 text-left transition hover:bg-fundo/50 sm:px-5" @click="aberto = !aberto" :aria-expanded="aberto">
                    <span class="flex items-center gap-2 text-[15px] font-bold text-slate-900">Missas já realizadas ${UI.contagem(realizadas.length)}</span>
                    <span class="text-slate-700 transition-transform duration-200" :class="aberto && 'rotate-180'">${icone("baixo", "h-4 w-4")}</span>
                </button>
                <ul class="lista-realizadas rolagem-fina divide-y divide-borda-suave overflow-y-auto overscroll-contain border-t border-borda" x-show="aberto" x-transition.opacity.duration.200ms>
                    ${realizadas.map(({ missa, posicao }) => `
                    <li>
                        <button type="button" class="missa-realizada group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-fundo/70 focus-visible:bg-fundo/70 focus-visible:outline-none sm:px-5"
                            data-acao="detalhe-missa" data-origem="realizadas" data-id="${posicao.id}" aria-label="Ver detalhes da missa de ${esc(UI.diaDaSemana(missa.data))}, ${esc(UI.dataCurta(missa.data))} às ${esc(missa.horario)}">
                            ${colunaData(missa)}
                            <span class="flex min-w-0 flex-1 items-center gap-2">
                                <span class="font-mono text-[14px] font-semibold tabular-nums text-slate-900">${esc(missa.horario)}</span>
                                ${chipFuncao(posicao.funcao)}
                            </span>
                            ${statusHistorico(missa, posicao, false)}
                        </button>
                    </li>`).join("")}
                </ul>
            </section>`;
    }

    // ------------------------------------------------------------------------
    // Linha do tempo de um pedido de troca/substituição
    // Enviado -> resposta do colega -> decisão da coordenação
    // ------------------------------------------------------------------------
    const dataHoraCurta = iso => iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)} ${String(iso).slice(11, 16)}` : "";

    function etapasTroca(troca) {
        const s = troca.status;
        const recusaCoordenacao = s === "REPROVADO" && troca.etapaRecusa === "COORDENACAO";
        const colega = s === "AGUARDANDO_COLEGA" ? { estado: "atual", texto: "Aguardando" }
            : s === "CANCELADO_POR_ACEITE" ? { estado: "cancelado", texto: "Cancelado" }
            : s === "REPROVADO" && !recusaCoordenacao ? { estado: "recusado", texto: "Recusou", data: troca.colegaRespondeuEm || troca.decididoEm }
            : recusaCoordenacao && !troca.colegaRespondeuEm ? { estado: "ignorado", texto: "Sem resposta" }
            : { estado: "feito", texto: "Aceitou", data: troca.colegaRespondeuEm };
        const coordenacao = s === "AGUARDANDO_COORDENACAO" ? { estado: "atual", texto: "Aguardando" }
            : s === "APROVADO" ? { estado: "feito", texto: "Aprovou", data: troca.decididoEm }
            : recusaCoordenacao ? { estado: "recusado", texto: "Reprovou", data: troca.decididoEm }
            : s === "AGUARDANDO_COLEGA" ? { estado: "futuro", texto: "Próxima etapa" }
            : { estado: "ignorado", texto: "Não se aplica" };
        return [
            { titulo: "Enviado", estado: "feito", texto: "Pedido feito", data: troca.criadoEm },
            { titulo: "Colega", ...colega },
            { titulo: "Coordenação", ...coordenacao }
        ];
    }

    // Pedido de vaga aberta: Enviado -> decisão da coordenação (sem etapa de colega)
    function etapasCandidatura(c) {
        const s = c.status;
        const coordenacao = s === "AGUARDANDO_COORDENACAO" ? { estado: "atual", texto: "Aguardando" }
            : s === "APROVADO" ? { estado: "feito", texto: "Aprovou", data: c.decididoEm }
            : s === "REPROVADO" ? { estado: "recusado", texto: "Reprovou", data: c.decididoEm }
            : { estado: "cancelado", texto: "Vaga preenchida", data: c.decididoEm };
        return [
            { titulo: "Enviado", estado: "feito", texto: "Pedido de vaga", data: c.criadoEm },
            { titulo: "Coordenação", ...coordenacao }
        ];
    }

    const ICONE_ETAPA = { feito: "check", atual: "carregando", recusado: "fechar", cancelado: "menos", ignorado: "menos", futuro: "" };
    const DESCRICAO_ETAPA = { feito: "concluída", atual: "em andamento", recusado: "recusada", cancelado: "cancelada", ignorado: "não se aplica", futuro: "pendente" };

    // Aceita um pedido de troca ou, já pronta, a lista de etapas (pedido de vaga).
    // A grade tem sempre 3 colunas para as etapas ficarem alinhadas entre os itens.
    function linhaDoTempo(trocaOuEtapas) {
        const etapas = Array.isArray(trocaOuEtapas) ? trocaOuEtapas : etapasTroca(trocaOuEtapas);
        return `
            <ol class="linha-tempo mt-3 grid grid-cols-3" aria-label="Andamento do pedido">
                ${etapas.map((e, i) => `
                    <li class="etapa-troca min-w-0" data-estado="${e.estado}" aria-label="${esc(`${e.titulo}: ${e.texto} (${DESCRICAO_ETAPA[e.estado]})`)}">
                        <span class="flex items-center" aria-hidden="true">
                            <span class="marcador-etapa">${ICONE_ETAPA[e.estado] ? (e.estado === "atual" ? UI.iconeGiro : icone)(ICONE_ETAPA[e.estado], "h-3 w-3") : ""}</span>
                            ${i < etapas.length - 1 ? `<span class="trilho-etapa"></span>` : ""}
                        </span>
                        <span class="mt-1.5 block truncate pr-2 text-[11.5px] font-bold leading-tight text-slate-900" aria-hidden="true">${e.titulo}</span>
                        <span class="texto-etapa block truncate pr-2 text-[11.5px] font-medium leading-tight" aria-hidden="true">${esc(e.texto)}</span>
                        ${e.data ? `<span class="block truncate pr-2 font-mono text-[10.5px] leading-tight tabular-nums text-slate-500" aria-hidden="true">${esc(dataHoraCurta(e.data))}</span>` : ""}
                    </li>`).join("")}
            </ol>`;
    }

    // Ordena do mais recente para o mais antigo (empate: ordem de criação inversa)
    const maisRecentesPrimeiro = lista => lista.map((e, ordem) => ({ ...e, ordem }))
        .sort((a, b) => String(b.item.criadoEm || "").localeCompare(String(a.item.criadoEm || "")) || b.ordem - a.ordem);

    // Trocas: pedidos recebidos, avisos ao remetente e pedidos enviados.
    // Pedido de vaga aberta (Ajuste 13): fica em RECEBIDOS de quem se dispôs a
    // servir e em ENVIADOS de quem informou a falta.
    function painelTrocas(ctx) {
        const lidos = dispensados(ctx);
        const meus = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        const vagasPedidasPorMim = minhasCandidaturas(ctx);
        const vagasDaMinhaFalta = Regras.listaCandidaturas(ctx.estado).filter(c => c.titularId === ctx.membro.id);
        // Recebidos: pedidos esperando a minha resposta primeiro, depois os demais (mais recentes antes)
        const recebidos = maisRecentesPrimeiro([
            ...ctx.estado.trocas.filter(t => t.substitutoId === ctx.membro.id).map(t => ({ tipo: "troca", item: t })),
            ...vagasPedidasPorMim.map(c => ({ tipo: "vaga", item: c }))
        ]).sort((a, b) => (b.item.status === "AGUARDANDO_COLEGA") - (a.item.status === "AGUARDANDO_COLEGA"));
        const paraResponder = recebidos.filter(e => e.item.status === "AGUARDANDO_COLEGA").length;
        const recusas = meus.filter(t => t.status === "REPROVADO" && !lidos.includes(`RECUSA_${t.id}`));
        const atrasos = meus.filter(t => Regras.semRespostaHaMaisDeUmaHora(t) && !lidos.includes(`ATRASO1H_${t.id}`) &&
            !meus.some(o => (o.status === "APROVADO" || o.status === "AGUARDANDO_COORDENACAO") && o.posicaoOrigemId === t.posicaoOrigemId));
        const recusasVaga = vagasReprovadas(ctx);
        // Enviados: minhas trocas e os pedidos de outros para a vaga que eu abri
        const enviados = maisRecentesPrimeiro([
            ...meus.map(t => ({ tipo: "troca", item: t })),
            ...vagasDaMinhaFalta.map(c => ({ tipo: "vaga", item: c }))
        ]);
        if (!recebidos.length && !recusas.length && !atrasos.length && !enviados.length) return "";
        const acoes = paraResponder + recusas.length + atrasos.length + recusasVaga.length;

        // Justificativa da falta que abriu a vaga
        const motivoFalta = c => {
            const falta = ctx.estado.faltas.find(f => f.posicaoId === c.posicaoId && f.membroId === c.titularId && f.tipo === "INFORMADA");
            return falta ? falta.motivo : "";
        };

        // Motivo escrito pelo solicitante, identificado com o rótulo "Motivo:"
        const linhaMotivo = texto => texto ? `
            <p class="motivo-pedido mt-2 text-[13px] leading-snug text-slate-700"><span class="mr-1 text-[11.5px] font-bold uppercase tracking-[0.04em] text-slate-500">Motivo:</span>${esc(texto)}</p>` : "";

        const missaCurta = local => local ? `${UI.dataComDia(local.missa.data)} · ${local.missa.horario}` : "missa removida";

        // Missa clicável: abre o modal com a escala completa da celebração
        const botaoMissa = (rotulo, local) => local ? `
            <button type="button" class="missa-troca flex w-full min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[13px] transition-colors hover:bg-white focus-visible:bg-white" data-acao="detalhe-missa" data-id="${local.posicao.id}"
                aria-label="${esc(`Ver a escala de ${UI.diaDaSemana(local.missa.data)}, ${UI.dataCurta(local.missa.data)} às ${local.missa.horario}`)}">
                ${rotulo ? `<span class="shrink-0 font-medium text-slate-700">${esc(rotulo)}</span>` : ""}
                <span class="min-w-0 flex-1 truncate font-semibold tabular-nums text-slate-900">${esc(missaCurta(local))}</span>
                ${chipFuncao(local.posicao.funcao)}
                <span class="text-slate-400">${icone("direita", "h-3.5 w-3.5")}</span>
            </button>` : `<p class="px-1.5 py-1 text-[13px] text-slate-600">Missa removida</p>`;

        const itemRecebido = troca => {
            const solicitante = Estado.buscarMembro(ctx.estado, troca.solicitanteId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const destino = troca.posicaoDestinoId ? Estado.localizarPosicao(ctx.estado, troca.posicaoDestinoId) : null;
            const aguardando = troca.status === "AGUARDANDO_COLEGA";
            return `
                <li class="item-troca px-4 py-3.5 sm:px-5" id="pedido-${troca.id}" data-status="${troca.status}">
                    <div class="flex items-center gap-2.5">
                        ${UI.avatar(solicitante && solicitante.nome, "h-9 w-9 text-[11px]", UI.fotoDe(solicitante))}
                        <div class="min-w-0 flex-1">
                            <p class="truncate text-sm font-semibold text-slate-900">${esc(nomeExibicao(solicitante && solicitante.nome))}</p>
                            <p class="truncate text-xs font-medium text-slate-700">${troca.tipo === "Troca" ? "Pede troca" : "Pede substituição"}</p>
                        </div>
                    </div>
                    <div class="mt-2.5 space-y-0.5 rounded-lg border border-borda bg-fundo/60 p-1">
                        ${botaoMissa("Você assume", origem)}
                        ${troca.tipo === "Troca" ? botaoMissa(`${UI.primeiroNome(solicitante ? solicitante.nome : "Colega")} assume`, destino) : ""}
                    </div>
                    ${linhaMotivo(troca.comentario)}
                    ${linhaDoTempo(troca)}
                    ${aguardando ? `
                    <div class="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="recusar-pedido" data-id="${troca.id}">Recusar</button>
                        <button type="button" class="btn btn-primario btn-sm" data-acao="aceitar-pedido" data-id="${troca.id}">${icone("check")}Aceitar</button>
                    </div>` : ""}
                </li>`;
        };

        const itemAviso = (troca, tipo) => {
            const recusa = tipo === "recusa";
            const chave = `${recusa ? "RECUSA" : "ATRASO1H"}_${troca.id}`;
            const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const pelaCoordenacao = recusa && troca.etapaRecusa === "COORDENACAO";
            return `
                <li class="px-4 py-3.5 sm:px-5">
                    <div class="flex items-start gap-2.5">
                        <span class="mt-0.5 ${recusa ? "text-rose-600" : "text-amber-600"}">${icone(recusa ? "alerta" : "relogio", "h-[18px] w-[18px]")}</span>
                        <p class="min-w-0 flex-1 text-sm leading-snug text-slate-900">
                            ${pelaCoordenacao
                                ? `A <strong class="font-semibold">coordenação</strong> reprovou o seu pedido`
                                : `<strong class="font-semibold">${esc(nomeExibicao(colega && colega.nome))}</strong> ${recusa ? "recusou o seu pedido" : "não respondeu há mais de 1h"}`}
                            ${recusa && troca.motivoRecusa ? `<span class="mt-0.5 block text-[13px] font-medium text-slate-700">Motivo: "${esc(troca.motivoRecusa)}"</span>` : ""}
                        </p>
                        <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-1.5 -mt-1" data-acao="dispensar-aviso" data-chave="${chave}" aria-label="Dispensar aviso">${icone("fechar")}</button>
                    </div>
                    <div class="mt-2 pl-[22px]">${botaoMissa("", origem)}</div>
                    <div class="mt-2.5 grid grid-cols-2 gap-2 pl-[28px] sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="dispensar-aviso" data-chave="${chave}">${recusa ? "Entendi" : "Aguardar"}</button>
                        ${origem && origem.posicao.membroId === ctx.membro.id
                            ? `<button type="button" class="btn btn-suave btn-sm" data-acao="abrir-troca" data-id="${troca.posicaoOrigemId}">Outro colega</button>`
                            : ""}
                    </div>
                </li>`;
        };

        // Folhas novas ainda não impressas (ver "Folha nova" mais abaixo). Se todas
        // as folhas de ENVIADOS forem novas, a seção inteira sai junto da fenda.
        const enviadoPendente = e => e.tipo === "troca" && folhaPendente(ctx, e.item.id);
        const pendentesEnviados = enviados.filter(enviadoPendente);
        const secaoEnviadosNova = enviados.length > 0 && pendentesEnviados.length === enviados.length;
        const folhaNova = troca => !secaoEnviadosNova && folhaPendente(ctx, troca.id);

        const itemEnviado = troca => {
            const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const destino = troca.posicaoDestinoId ? Estado.localizarPosicao(ctx.estado, troca.posicaoDestinoId) : null;
            return `
                <li class="item-troca px-4 py-3.5 sm:px-5 ${folhaNova(troca) ? "folha-pendente" : ""}" id="pedido-${troca.id}" data-status="${troca.status}" ${folhaNova(troca) ? `data-folha-pendente="${troca.id}"` : ""}>
                    <p class="truncate text-sm text-slate-900">${esc(troca.tipo)} com <span class="font-semibold">${esc(nomeLista(colega))}</span></p>
                    <div class="mt-2 space-y-0.5 rounded-lg border border-borda bg-fundo/60 p-1">
                        ${botaoMissa(troca.tipo === "Troca" ? "Sua missa" : "", origem)}
                        ${troca.tipo === "Troca" ? botaoMissa("Você assume", destino) : ""}
                    </div>
                    ${linhaMotivo(troca.comentario)}
                    ${linhaDoTempo(troca)}
                </li>`;
        };

        // RECEBIDOS de quem se dispôs a servir: a vaga que vai receber, aguardando a coordenação
        const itemVagaRecebida = c => {
            const local = Estado.localizarPosicao(ctx.estado, c.posicaoId);
            const titular = c.titularId ? Estado.buscarMembro(ctx.estado, c.titularId) : null;
            return `
                <li class="item-troca item-vaga px-4 py-3.5 sm:px-5" id="pedido-${c.id}" data-status="${c.status}">
                    <div class="flex items-center gap-2.5">
                        ${UI.avatar(titular ? titular.nome : "Vaga", "h-9 w-9 text-[11px]", UI.fotoDe(titular))}
                        <div class="min-w-0 flex-1">
                            <p class="truncate text-sm font-semibold text-slate-900">${titular ? esc(nomeExibicao(titular.nome)) : "Vaga sem titular"}</p>
                            <p class="truncate text-xs font-medium text-slate-700">Vaga aberta · você se dispôs a servir</p>
                        </div>
                    </div>
                    <div class="mt-2.5 rounded-lg border border-borda bg-fundo/60 p-1">${botaoMissa("Você assume", local)}</div>
                    ${linhaMotivo(motivoFalta(c))}
                    ${linhaDoTempo(etapasCandidatura(c))}
                </li>`;
        };

        // ENVIADOS de quem informou a falta: quem se dispôs a assumir a sua vaga
        const itemVagaEnviada = c => {
            const local = Estado.localizarPosicao(ctx.estado, c.posicaoId);
            const candidato = Estado.buscarMembro(ctx.estado, c.membroId);
            return `
                <li class="item-troca item-vaga px-4 py-3.5 sm:px-5" id="pedido-${c.id}" data-status="${c.status}">
                    <p class="truncate text-sm text-slate-900">Vaga aberta · <span class="font-semibold">${esc(nomeLista(candidato))}</span> se dispôs a assumir</p>
                    <div class="mt-2 rounded-lg border border-borda bg-fundo/60 p-1">${botaoMissa("Sua missa", local)}</div>
                    ${linhaMotivo(motivoFalta(c))}
                    ${linhaDoTempo(etapasCandidatura(c))}
                </li>`;
        };

        const itemVagaReprovada = c => {
            const chave = `RECUSA_${c.id}`;
            const local = Estado.localizarPosicao(ctx.estado, c.posicaoId);
            return `
                <li class="px-4 py-3.5 sm:px-5">
                    <div class="flex items-start gap-2.5">
                        <span class="mt-0.5 text-rose-600">${icone("alerta", "h-[18px] w-[18px]")}</span>
                        <p class="min-w-0 flex-1 text-sm leading-snug text-slate-900">
                            A <strong class="font-semibold">coordenação</strong> reprovou o seu pedido de vaga
                            ${c.motivoRecusa ? `<span class="mt-0.5 block text-[13px] font-medium text-slate-700">Motivo: "${esc(c.motivoRecusa)}"</span>` : ""}
                        </p>
                        <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-1.5 -mt-1" data-acao="dispensar-aviso" data-chave="${chave}" aria-label="Dispensar aviso">${icone("fechar")}</button>
                    </div>
                    <div class="mt-2 pl-[22px]">${botaoMissa("", local)}</div>
                    <div class="mt-2.5 grid grid-cols-1 pl-[28px] sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="dispensar-aviso" data-chave="${chave}">Entendi</button>
                    </div>
                </li>`;
        };

        // Seção impressa no papel: faixa de seção (RECEBIDOS em impressão invertida
        // com seta de entrada; ENVIADOS vazada em fio duplo com seta de saída;
        // AVISOS tracejada), linha guia pontilhada e a contagem com dois dígitos.
        // Cada pedido é uma folha com picote em triângulos.
        const FAIXAS = {
            Recebidos: { classe: "faixa-recebidos", icone: "recebido" },
            Enviados: { classe: "faixa-enviados", icone: "enviado" },
            Avisos: { classe: "faixa-avisos", icone: "alerta" }
        };
        // total: o que já está impresso; a contagem sobe quando uma folha nova sai.
        // pendentes: ids das folhas da seção inteira, quando ela toda é nova.
        const grupo = (rotulo, itens, total, pendentes = []) => itens ? `
            <div data-grupo-trocas="${rotulo}" ${pendentes.length ? `class="folha-pendente" data-folha-pendente="${pendentes.join(",")}"` : ""}>
                <div class="topo-secao">
                    <h3 class="faixa-secao ${FAIXAS[rotulo].classe}">
                        <span class="icone-faixa" aria-hidden="true">${icone(FAIXAS[rotulo].icone, "h-4 w-4")}</span>
                        <span class="rotulo-faixa">${rotulo}</span>
                        ${total ? `<span class="guia-faixa" aria-hidden="true"></span><span class="total-faixa">${totalFaixa(total)}</span>` : ""}
                    </h3>
                </div>
                <ul class="lista-trocas lista-recibos rolagem-fina max-h-[min(440px,60vh)] overflow-y-auto overscroll-contain">${itens}</ul>
            </div>` : "";
        const htmlItem = (e, paraVaga, paraTroca) => e.tipo === "vaga" ? paraVaga(e.item) : paraTroca(e.item);

        // Mini impressora térmica: só o cabeçote é equipamento (painel frontal com
        // título, visor de status e botão de reimprimir; boca com a fenda). As
        // folhas saem livres por baixo dele, recebendo a sombra do cabeçote.
        return `
            <section class="impressora scroll-mt-24" id="painel-trocas">
                <header class="impressora-corpo">
                    <div class="impressora-painel flex items-center gap-2 px-3.5 py-2 sm:px-4">
                        <h2 class="flex min-w-0 flex-1 items-center gap-2 text-[14px] font-bold leading-tight text-slate-900">Trocas e substituições${acoes ? UI.contagem(acoes, "primaria") : ""}</h2>
                        <span class="visor-impressora" aria-hidden="true">
                            <span class="led-impressora"></span>
                            <span class="texto-visor"><span class="status-pronta">Pronta</span><span class="status-imprimindo">Imprimindo</span></span>
                        </span>
                        <button type="button" class="botao-reimprimir" data-acao="reimprimir-folhas" title="Reimprimir folhas" aria-label="Reimprimir folhas">${icone("reiniciar", "h-[13px] w-[13px]")}</button>
                    </div>
                    <div class="boca-impressora" aria-hidden="true">
                        <div class="fenda-impressora"></div>
                        <div class="lamina-corte"></div>
                    </div>
                </header>
                <div class="saida-impressora">
                    <div class="papel-impressora">
                        ${grupo("Recebidos", recebidos.map(e => htmlItem(e, itemVagaRecebida, itemRecebido)).join(""), recebidos.length)}
                        ${grupo("Avisos", recusas.map(t => itemAviso(t, "recusa")).join("") + recusasVaga.map(itemVagaReprovada).join("") + atrasos.map(t => itemAviso(t, "atraso")).join(""))}
                        ${grupo("Enviados", enviados.map(e => htmlItem(e, itemVagaEnviada, itemEnviado)).join(""),
                            secaoEnviadosNova ? enviados.length : enviados.length - pendentesEnviados.length,
                            secaoEnviadosNova ? pendentesEnviados.map(e => e.item.id) : [])}
                    </div>
                </div>
            </section>`;
    }

    // Animação de impressão: ao entrar na tela de Início (não a cada atualização)
    // e no botão "Reimprimir folhas" do cabeçote. A folha sai da fenda de cima
    // para baixo; o LED pisca enquanto imprime. Se já houver uma impressão em
    // andamento, ela é encerrada e a nova começa do zero. Com "reduzir
    // movimento" ativo, a folha já aparece pronta.
    let encerrarImpressao = null;
    function imprimirComprovantes() {
        const impressora = document.getElementById("painel-trocas");
        if (!impressora || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const papel = impressora.querySelector(".papel-impressora");
        if (!papel) return;
        if (encerrarImpressao) encerrarImpressao();
        // Recolhe o papel: reinicia a animação e volta as listas para o primeiro comprovante
        impressora.classList.remove("imprimindo");
        papel.querySelectorAll(".lista-trocas").forEach(lista => { lista.scrollTop = 0; });
        void papel.offsetWidth;
        impressora.classList.add("imprimindo");
        // O som só toca se o áudio já foi liberado por um gesto do usuário
        if (window.Interacao) window.Interacao.tocar("impressao");
        // Só o fim da animação do próprio papel encerra a impressão (as animações
        // dos ícones internos também disparam "animationend" e sobem até aqui)
        const aoTerminar = evento => { if (evento.target === papel) concluir(); };
        const garantia = setTimeout(() => concluir(), 3200); // caso o evento não chegue (impressão: 2,5 s)
        const concluir = () => {
            impressora.classList.remove("imprimindo");
            papel.removeEventListener("animationend", aoTerminar);
            clearTimeout(garantia);
            if (encerrarImpressao === concluir) encerrarImpressao = null;
        };
        papel.addEventListener("animationend", aoTerminar);
        encerrarImpressao = concluir;
    }

    // ------------------------------------------------------------------------
    // Folha nova: pedido de troca/substituição recém-enviado
    // O pedido é salvo na hora, mas a folha fica "pendente de impressão":
    // recolhida dentro do cabeçote (css: .folha-pendente). Um IntersectionObserver
    // vigia o ponto exato onde ela vai sair; quando o usuário chega perto (com
    // o modal já fechado), a folha é impressa sozinha, empurrando as anteriores.
    // Ao terminar, a pendência é apagada: rolar de novo não reimprime (só o
    // botão do cabeçote reimprime). A fila fica em memória, por membro.
    // ------------------------------------------------------------------------
    const folhasNovas = new Map(); // "membro|pedido" -> "pendente" | "imprimindo"
    const chaveFolha = (membroId, pedidoId) => `${membroId}|${pedidoId}`;
    const folhaPendente = (ctx, pedidoId) => folhasNovas.get(chaveFolha(ctx.membro.id, pedidoId)) === "pendente";
    const totalFaixa = total => `<span class="numero-faixa">${String(total).padStart(2, "0")}</span><span class="sr-only"> ${total === 1 ? "pedido" : "pedidos"}</span>`;
    const reduzirMovimento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function enfileirarFolha(ctx, pedidoId) {
        folhasNovas.set(chaveFolha(ctx.membro.id, pedidoId), "pendente");
    }

    // Recalcula a contagem impressa na faixa da seção (só folhas já impressas)
    function atualizarTotalFaixa(elemento) {
        const secao = elemento.closest("[data-grupo-trocas]");
        const total = secao && secao.querySelector(".total-faixa");
        if (!total) return;
        const impressas = secao.querySelectorAll(".lista-recibos > li:not(.folha-pendente)").length;
        total.innerHTML = totalFaixa(impressas);
    }

    function marcarFolhas(elemento, situacao) {
        const ctx = Estado.obterContexto();
        if (!ctx) return;
        elemento.dataset.folhaPendente.split(",").forEach(id => {
            const chave = chaveFolha(ctx.membro.id, id);
            if (situacao) folhasNovas.set(chave, situacao); else folhasNovas.delete(chave);
        });
    }

    let observadorFolhas = null;
    let esperaModal = null;
    let conferirAoRolar = null;
    function pararVigia() {
        if (observadorFolhas) observadorFolhas.disconnect();
        observadorFolhas = null;
        clearTimeout(esperaModal);
        if (conferirAoRolar) window.removeEventListener("scroll", conferirAoRolar);
        conferirAoRolar = null;
    }

    // Mostra as folhas novas já prontas, sem animação (movimento reduzido,
    // reimpressão manual ou destaque de um comprovante ainda não impresso)
    function revelarFolhasNovas() {
        pararVigia();
        document.querySelectorAll("#painel-trocas .folha-pendente").forEach(folha => {
            folha.classList.remove("folha-pendente");
            marcarFolhas(folha, null);
            atualizarTotalFaixa(folha);
        });
    }

    // Chamada a cada desenho da tela de Início
    function vigiarFolhasNovas() {
        pararVigia();
        const pendentes = [...document.querySelectorAll("#painel-trocas .folha-pendente")];
        if (!pendentes.length) return;
        if (reduzirMovimento() || !("IntersectionObserver" in window)) { revelarFolhasNovas(); return; }
        // O observador acompanha o ponto de saída na área visível (abaixo do topo
        // fixo e acima da barra inferior do celular). Enquanto ele está visível,
        // "perto" = nos dois terços de cima da tela (sobra espaço para ver a
        // folha descer) ou a página já no fim, sem como rolar mais.
        const perto = () => pendentes.some(folha => {
            if (!folha.isConnected) return false;
            const topo = folha.getBoundingClientRect().top;
            const noFim = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            return topo >= 64 && topo <= window.innerHeight - 64 && (topo <= window.innerHeight * 0.67 || noFim);
        });
        const visiveis = new Set();
        conferirAoRolar = () => {
            if (!perto()) return;
            pararVigia();
            imprimirFolhasNovas();
        };
        observadorFolhas = new IntersectionObserver(entradas => {
            entradas.forEach(e => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target));
            if (visiveis.size) {
                window.addEventListener("scroll", conferirAoRolar, { passive: true });
                conferirAoRolar();
            } else if (conferirAoRolar) {
                window.removeEventListener("scroll", conferirAoRolar);
            }
        }, { rootMargin: "-64px 0px -64px 0px", threshold: 0 });
        pendentes.forEach(folha => observadorFolhas.observe(folha));
    }

    // Imprime as pendentes uma de cada vez, de baixo para cima: a mais recente
    // (primeira da lista) sai por último e fica no topo
    function imprimirFolhasNovas() {
        if (document.getElementById("modal-ativo") || document.querySelector(".destaque-folha")) {
            esperaModal = setTimeout(imprimirFolhasNovas, 250);
            return;
        }
        const pendentes = [...document.querySelectorAll("#painel-trocas .folha-pendente")];
        const proxima = pendentes[pendentes.length - 1];
        if (proxima) imprimirFolhaNova(proxima, imprimirFolhasNovas);
    }

    function imprimirFolhaNova(folha, aoTerminar) {
        const impressora = document.getElementById("painel-trocas");
        if (!impressora || !folha.isConnected) return;
        if (encerrarImpressao) encerrarImpressao();
        marcarFolhas(folha, "imprimindo");
        const lista = folha.closest(".lista-trocas");
        if (lista) lista.scrollTop = 0;
        // Mede a folha já aberta e começa a animação no mesmo quadro (sem piscar)
        folha.classList.remove("folha-pendente");
        folha.style.setProperty("--margem-final", getComputedStyle(folha).marginTop);
        folha.style.setProperty("--altura-folha", `${folha.offsetHeight}px`);
        folha.classList.add("folha-saindo");
        impressora.classList.add("imprimindo-nova");
        atualizarTotalFaixa(folha);
        // O som só toca se o áudio do portal estiver liberado e ativado
        if (window.Interacao) window.Interacao.tocar("impressao");
        const garantia = setTimeout(() => concluir(), 3200); // impressão: 2,5 s
        const aoAcabar = evento => { if (evento.target === folha) concluir(); };
        const concluir = () => {
            clearTimeout(garantia);
            folha.removeEventListener("animationend", aoAcabar);
            folha.classList.remove("folha-saindo");
            folha.style.removeProperty("--margem-final");
            folha.style.removeProperty("--altura-folha");
            impressora.classList.remove("imprimindo-nova");
            marcarFolhas(folha, null);
            if (aoTerminar) aoTerminar();
        };
        folha.addEventListener("animationend", aoAcabar);
    }

    // ------------------------------------------------------------------------
    // Comprovante em destaque: o ícone de troca do cartão da missa ergue a
    // folha vinculada e a traz ao primeiro plano (sem reimprimir nada). A folha
    // sai da posição dela na lista (quando visível) e cresce até o centro da
    // tela; fecha clicando fora, no botão ou com Esc, voltando para a lista.
    // ------------------------------------------------------------------------
    const SINGULAR_GRUPO = { Recebidos: "Recebido", Enviados: "Enviado", Avisos: "Aviso" };
    let destaqueAtual = null;

    function semMovimento() {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    // Transformação que leva a folha do centro de volta ao lugar dela na lista
    function transformacaoDeOrigem(item, sombra) {
        const origem = item && item.isConnected ? item.getBoundingClientRect() : null;
        // Visível de fato: dentro da tela e dentro da parte visível da lista rolável
        const lista = item && item.closest(".lista-trocas");
        const area = lista ? lista.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
        const visivel = origem && origem.height > 0 && origem.bottom > Math.max(0, area.top) && origem.top < Math.min(window.innerHeight, area.bottom);
        if (!visivel) return { transform: "translateY(28px) scale(.94)", opacity: 0 };
        const destino = sombra.getBoundingClientRect();
        const escala = origem.width / destino.width;
        return { transform: `translate(${origem.left - destino.left}px, ${origem.top - destino.top}px) scale(${escala})`, opacity: 1 };
    }

    // ------------------------------------------------------------------------
    // Download do comprovante em destaque: desenha um recibo térmico em PNG
    // (canvas puro, sem bibliotecas) com os mesmos dados da folha: faixa
    // Recebido/Enviado, pessoas, missas, motivo e andamento. Funciona offline
    // e também abrindo o protótipo direto do arquivo.
    // ------------------------------------------------------------------------
    const FONTE_MONO = '"JetBrains Mono", ui-monospace, monospace';
    const FONTE_TEXTO = '"Plus Jakarta Sans", system-ui, sans-serif';
    const COR_ETAPA = {
        feito: { fundo: "#059669", texto: "#047857" },
        atual: { fundo: "#fffbeb", borda: "#d97706", texto: "#b45309" },
        recusado: { fundo: "#e11d48", texto: "#be123c" },
        cancelado: { fundo: "#f1f5f9", borda: "#94a3b8", texto: "#475569" },
        ignorado: { fundo: "#f1f5f9", borda: "#94a3b8", texto: "#475569" },
        futuro: { fundo: "#ffffff", borda: "#cbd5e1", texto: "#64748b", tracejado: true }
    };

    // Lê da folha (já desenhada na tela) os dados que vão para a imagem
    function dadosDaFolha(conteudo) {
        const texto = el => (el ? el.textContent : "").replace(/\s+/g, " ").trim();
        const topo = conteudo.querySelector(":scope > .flex > .min-w-0");
        // Pedidos: nome + descrição; avisos: a frase (sem o motivo, que vai à parte)
        let linhasTopo, motivoAviso = "";
        if (!topo) linhasTopo = [texto(conteudo.querySelector(":scope > p"))];
        else if (topo.tagName === "P") {
            const copia = topo.cloneNode(true);
            const spanMotivo = copia.querySelector("span.block");
            if (spanMotivo) { motivoAviso = texto(spanMotivo).replace(/^Motivo:\s*/i, "").replace(/^"|"$/g, ""); spanMotivo.remove(); }
            linhasTopo = [texto(copia)];
        } else linhasTopo = [...topo.querySelectorAll("p")].map(texto);
        const missas = [...conteudo.querySelectorAll(".missa-troca")].map(botao => ({
            rotulo: texto(botao.querySelector(":scope > span.font-medium")),
            quando: texto(botao.querySelector(":scope > span.min-w-0")),
            funcao: texto(botao.querySelector(".chip-funcao"))
        }));
        const motivoEl = conteudo.querySelector(".motivo-pedido");
        const motivo = motivoEl ? texto(motivoEl).replace(/^Motivo:\s*/i, "") : motivoAviso;
        const etapas = [...conteudo.querySelectorAll(".etapa-troca")].map(etapa => {
            const partes = [...etapa.children].slice(1).map(texto);
            return { estado: etapa.dataset.estado, titulo: partes[0] || "", texto: partes[1] || "", data: partes[2] || "" };
        });
        return { titulo: linhasTopo[0] || "", subtitulo: linhasTopo[1] || "", missas, motivo, etapas };
    }

    function quebrarLinhas(ctx, frase, largura) {
        const linhas = [];
        let atual = "";
        String(frase).split(/\s+/).filter(Boolean).forEach(palavra => {
            const teste = atual ? `${atual} ${palavra}` : palavra;
            if (ctx.measureText(teste).width > largura && atual) { linhas.push(atual); atual = palavra; }
            else atual = teste;
        });
        if (atual) linhas.push(atual);
        return linhas;
    }

    function retanguloArredondado(ctx, x, y, l, a, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + l, y, x + l, y + a, r);
        ctx.arcTo(x + l, y + a, x, y + a, r);
        ctx.arcTo(x, y + a, x, y, r);
        ctx.arcTo(x, y, x + l, y, r);
        ctx.closePath();
    }

    // Seta de entrada (para baixo até a linha) ou de saída (da linha para cima)
    function desenharSeta(ctx, cx, cy, tipo) {
        ctx.save();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath();
        if (tipo === "entrada") {
            ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 3);
            ctx.moveTo(cx - 4, cy - 1); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx + 4, cy - 1);
            ctx.moveTo(cx - 6, cy + 6.5); ctx.lineTo(cx + 6, cy + 6.5);
        } else {
            ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy - 6);
            ctx.moveTo(cx - 4, cy - 2); ctx.lineTo(cx, cy - 6); ctx.lineTo(cx + 4, cy - 2);
            ctx.moveTo(cx - 6, cy + 6.5); ctx.lineTo(cx + 6, cy + 6.5);
        }
        ctx.stroke();
        ctx.restore();
    }

    function linhaTracejada(ctx, x1, x2, y) {
        ctx.save();
        ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(x1, y + .5); ctx.lineTo(x2, y + .5); ctx.stroke();
        ctx.restore();
    }

    // Desenha o conteúdo do recibo a partir do topo e devolve a altura usada
    function desenharRecibo(ctx, largura, dados, info) {
        const P = 22, util = largura - P * 2;
        const centro = largura / 2;
        const espacar = valor => { if ("letterSpacing" in ctx) ctx.letterSpacing = valor; };
        let y = 30;

        // Cabeçalho do comprovante
        ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#0f172a"; ctx.font = `700 12px ${FONTE_MONO}`; espacar("3px");
        ctx.fillText("PORTAL DO COROINHA", centro, y);
        espacar("0px");
        y += 17; ctx.fillStyle = "#475569"; ctx.font = `500 12px ${FONTE_TEXTO}`;
        quebrarLinhas(ctx, info.comunidade, util).forEach(linha => { ctx.fillText(linha, centro, y); y += 15; });
        y += 1; ctx.fillStyle = "#64748b"; ctx.font = `600 9.5px ${FONTE_MONO}`; espacar("1.6px");
        ctx.fillText("COMPROVANTE DE TROCAS E SUBSTITUIÇÕES", centro, y);
        espacar("0px");
        y += 14; linhaTracejada(ctx, P, largura - P, y);

        // Faixa Recebido/Enviado (impressão invertida)
        y += 14;
        if (info.faixaVazada) {
            // Avisos: faixa tracejada em âmbar, como na tela
            ctx.save(); ctx.strokeStyle = "#b45309"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]);
            ctx.strokeRect(P + .75, y + .75, util - 1.5, 36.5); ctx.restore();
        } else {
            ctx.fillStyle = info.corFaixa; ctx.fillRect(P, y, util, 38);
            ctx.fillStyle = "rgba(255,255,255,.045)";
            for (let linha = y; linha < y + 38; linha += 3) ctx.fillRect(P, linha, util, 1);
        }
        let xRotulo = P + 14;
        if (info.seta) {
            ctx.fillStyle = "rgba(255,255,255,.14)"; retanguloArredondado(ctx, P + 9, y + 7, 24, 24, 4); ctx.fill();
            desenharSeta(ctx, P + 21, y + 19, info.seta);
            xRotulo = P + 44;
        }
        ctx.textAlign = "left"; ctx.fillStyle = info.faixaVazada ? "#92400e" : "#fff"; ctx.font = `800 13px ${FONTE_MONO}`; espacar("3.2px");
        ctx.fillText(info.singular.toUpperCase(), xRotulo, y + 24);
        espacar("0px");
        y += 38 + 22;

        // Pessoas e tipo do pedido
        ctx.fillStyle = "#0f172a"; ctx.font = `700 15px ${FONTE_TEXTO}`;
        quebrarLinhas(ctx, dados.titulo, util).forEach(linha => { ctx.fillText(linha, P, y); y += 19; });
        if (dados.subtitulo) {
            ctx.fillStyle = "#334155"; ctx.font = `500 12.5px ${FONTE_TEXTO}`;
            quebrarLinhas(ctx, dados.subtitulo, util).forEach(linha => { ctx.fillText(linha, P, y); y += 16; });
        }

        // Missas (quem assume, data/hora e função)
        if (dados.missas.length) {
            y += 6;
            const alturaLinha = 32, alturaCaixa = dados.missas.length * alturaLinha + 8;
            ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;
            retanguloArredondado(ctx, P + .5, y + .5, util - 1, alturaCaixa - 1, 8); ctx.fill(); ctx.stroke();
            dados.missas.forEach((missa, i) => {
                const base = y + 4 + i * alturaLinha + 21;
                let x = P + 11;
                if (missa.rotulo) {
                    ctx.fillStyle = "#334155"; ctx.font = `500 12.5px ${FONTE_TEXTO}`;
                    ctx.fillText(missa.rotulo, x, base); x += ctx.measureText(missa.rotulo).width + 8;
                }
                ctx.fillStyle = "#0f172a"; ctx.font = `700 13px ${FONTE_TEXTO}`;
                ctx.fillText(missa.quando, x, base);
                if (missa.funcao) {
                    ctx.font = `600 12px ${FONTE_TEXTO}`;
                    const larguraChip = ctx.measureText(missa.funcao).width + 16;
                    const xChip = P + util - 10 - larguraChip;
                    ctx.fillStyle = "#f1f5f9"; ctx.strokeStyle = "#cbd5e1";
                    retanguloArredondado(ctx, xChip + .5, base - 15.5, larguraChip, 21, 5); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = "#0f172a"; ctx.fillText(missa.funcao, xChip + 8.5, base - 1);
                }
            });
            y += alturaCaixa + 4;
        }

        // Motivo
        if (dados.motivo) {
            y += 18;
            ctx.fillStyle = "#64748b"; ctx.font = `700 10.5px ${FONTE_MONO}`; espacar("1px");
            ctx.fillText("MOTIVO:", P, y);
            espacar("0px");
            y += 17; ctx.fillStyle = "#334155"; ctx.font = `500 13px ${FONTE_TEXTO}`;
            quebrarLinhas(ctx, dados.motivo, util).forEach(linha => { ctx.fillText(linha, P, y); y += 17; });
            y -= 4;
        }

        // Andamento do pedido
        if (dados.etapas.length) {
            y += 14; linhaTracejada(ctx, P, largura - P, y);
            y += 20; ctx.fillStyle = "#64748b"; ctx.font = `700 10px ${FONTE_MONO}`; espacar("2px");
            ctx.fillText("ANDAMENTO", P, y);
            espacar("0px");
            y += 8;
            dados.etapas.forEach(etapa => {
                const cor = COR_ETAPA[etapa.estado] || COR_ETAPA.futuro;
                const cy = y + 18;
                ctx.save();
                ctx.beginPath(); ctx.arc(P + 9, cy, 8.5, 0, Math.PI * 2);
                ctx.fillStyle = cor.fundo; ctx.fill();
                if (cor.borda) { ctx.strokeStyle = cor.borda; ctx.lineWidth = 1.5; if (cor.tracejado) ctx.setLineDash([2.5, 2]); ctx.stroke(); }
                ctx.restore();
                if (etapa.estado === "feito") {
                    ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; ctx.lineJoin = "round";
                    ctx.beginPath(); ctx.moveTo(P + 5, cy); ctx.lineTo(P + 8, cy + 3); ctx.lineTo(P + 13.5, cy - 3); ctx.stroke(); ctx.restore();
                } else if (etapa.estado === "recusado") {
                    ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
                    ctx.beginPath(); ctx.moveTo(P + 6, cy - 3); ctx.lineTo(P + 12, cy + 3); ctx.moveTo(P + 12, cy - 3); ctx.lineTo(P + 6, cy + 3); ctx.stroke(); ctx.restore();
                } else if (etapa.estado === "atual") {
                    ctx.beginPath(); ctx.arc(P + 9, cy, 2.6, 0, Math.PI * 2); ctx.fillStyle = cor.borda; ctx.fill();
                }
                ctx.textAlign = "left";
                ctx.fillStyle = "#0f172a"; ctx.font = `700 13px ${FONTE_TEXTO}`;
                ctx.fillText(etapa.titulo, P + 26, cy - 1);
                const larguraTitulo = ctx.measureText(etapa.titulo).width;
                ctx.fillStyle = cor.texto; ctx.font = `600 12.5px ${FONTE_TEXTO}`;
                ctx.fillText(etapa.texto, P + 26 + larguraTitulo + 8, cy - 1);
                const fimTexto = P + 26 + larguraTitulo + 8 + ctx.measureText(etapa.texto).width;
                let extra = 0;
                if (etapa.data) {
                    ctx.font = `500 11px ${FONTE_MONO}`; ctx.fillStyle = "#64748b";
                    // Data na mesma linha, alinhada à direita; se não couber, logo abaixo
                    if (fimTexto + 12 + ctx.measureText(etapa.data).width <= largura - P) {
                        ctx.textAlign = "right"; ctx.fillText(etapa.data, largura - P, cy - 1); ctx.textAlign = "left";
                    } else {
                        ctx.fillText(etapa.data, P + 26, cy + 14); extra = 14;
                    }
                }
                y += 30 + extra;
            });
        }

        // Rodapé
        y += 10; linhaTracejada(ctx, P, largura - P, y);
        ctx.textAlign = "center"; ctx.fillStyle = "#64748b"; ctx.font = `500 10.5px ${FONTE_MONO}`;
        y += 20; ctx.fillText(`Emitido em ${info.emitidoEm}`, centro, y);
        if (info.pedidoId) { y += 15; ctx.fillText(`Pedido nº ${info.pedidoId}`, centro, y); }
        ctx.textAlign = "left";
        return y + 26;
    }

    // Dados gerais do comprovante (comunidade, emissão) somados aos da folha
    function montarInfo(meta) {
        const ctxApp = Estado.obterContexto();
        const emitido = String(Estado.agora ? Estado.agora() : window.DATA_SIMULADA);
        return {
            ...meta,
            comunidade: ctxApp && ctxApp.comunidade ? (ctxApp.comunidade.nomeCompleto || ctxApp.comunidade.nome) : "",
            emitidoEm: `${emitido.slice(8, 10)}/${emitido.slice(5, 7)}/${emitido.slice(0, 4)} às ${emitido.slice(11, 16)}`
        };
    }

    function nomeDoArquivo(info) {
        const sufixo = info.pedidoId || String(Estado.agora ? Estado.agora() : Date.now()).replace(/\D/g, "").slice(0, 12);
        return `comprovante-${info.singular}-${sufixo}`.normalize("NFD").replace(/[̀-ͯ]/g, "")
            .toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-");
    }

    // Encaminhar pelo WhatsApp: envia a IMAGEM do comprovante (não um texto).
    // - Celular: abre o menu de compartilhar do aparelho com o PNG anexado;
    //   a pessoa escolhe o WhatsApp e volta ao portal do jeito que estava.
    // - Computador: copia a imagem (ou baixa, se não der para copiar) e abre o
    //   WhatsApp Web em OUTRA aba; a aba do portal nunca é trocada.
    function ehAparelhoDeToque() {
        return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    }

    function podeCompartilharImagem() {
        try {
            return !!(navigator.share && navigator.canShare &&
                navigator.canShare({ files: [new File([""], "teste.png", { type: "image/png" })] }));
        } catch (_) { return false; }
    }

    function abrirEmNovaAba(url) {
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        link.remove();
    }

    async function encaminharWhatsapp(meta) {
        const { blob, nome } = await imagemDoComprovante(meta);
        if (ehAparelhoDeToque() && podeCompartilharImagem()) {
            try {
                await navigator.share({ files: [new File([blob], nome, { type: "image/png" })] });
                return;
            } catch (erro) {
                if (erro && erro.name === "AbortError") return; // a pessoa fechou o menu
                // outro erro: segue para o caminho alternativo abaixo
            }
        }
        let copiada = false;
        if (!ehAparelhoDeToque() && navigator.clipboard && window.ClipboardItem) {
            try {
                await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
                copiada = true;
            } catch (_) { copiada = false; }
        }
        if (!copiada) salvarArquivo(blob, nome);
        if (ehAparelhoDeToque()) {
            UI.avisar("Imagem do comprovante salva. Abra o WhatsApp e anexe a imagem na conversa.", 7000);
            return;
        }
        abrirEmNovaAba("https://web.whatsapp.com/");
        UI.avisar(copiada
            ? "Imagem do comprovante copiada. No WhatsApp, abra a conversa e cole (Ctrl+V)."
            : "Imagem do comprovante baixada. No WhatsApp, abra a conversa e anexe o arquivo.", 7000);
    }

    function salvarArquivo(blob, nome) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = nome;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    }

    // A imagem é gerada uma vez por destaque e reaproveitada (Baixar e WhatsApp);
    // tê-la pronta antes do clique mantém o compartilhamento dentro do gesto do usuário
    function imagemDoComprovante(meta) {
        if (!meta.imagem) {
            meta.imagem = gerarImagemComprovante(meta);
            meta.imagem.catch(() => { meta.imagem = null; });
        }
        return meta.imagem;
    }

    async function baixarComprovante(meta) {
        const { blob, nome } = await imagemDoComprovante(meta);
        salvarArquivo(blob, nome);
    }

    async function gerarImagemComprovante(meta) {
        // Garante as fontes do portal no canvas (se estiverem disponíveis)
        if (document.fonts && document.fonts.load) {
            await Promise.all([`700 12px ${FONTE_MONO}`, `500 12px ${FONTE_TEXTO}`, `700 12px ${FONTE_TEXTO}`]
                .map(fonte => document.fonts.load(fonte).catch(() => null)));
        }
        const info = montarInfo(meta);
        const dados = dadosDaFolha(meta.conteudo);

        const ESCALA = 2, LARGURA_PAPEL = 380, MARGEM = 22, DENTE = 10, ALTURA_DENTE = 5;
        // 1) Conteúdo numa folha alta; 2) recorta na altura usada
        const rascunho = document.createElement("canvas");
        rascunho.width = LARGURA_PAPEL * ESCALA; rascunho.height = 1600 * ESCALA;
        const r = rascunho.getContext("2d");
        r.scale(ESCALA, ESCALA);
        const alturaConteudo = Math.ceil(desenharRecibo(r, LARGURA_PAPEL, dados, info));

        const alturaPapel = alturaConteudo + ALTURA_DENTE * 2;
        const final = document.createElement("canvas");
        final.width = (LARGURA_PAPEL + MARGEM * 2) * ESCALA;
        final.height = (alturaPapel + MARGEM * 2) * ESCALA;
        const f = final.getContext("2d");
        f.scale(ESCALA, ESCALA);
        f.fillStyle = "#eef0f2"; f.fillRect(0, 0, final.width, final.height);
        // Papel com picote em triângulos em cima e embaixo, e sombra suave
        const x0 = MARGEM, y0 = MARGEM, x1 = MARGEM + LARGURA_PAPEL, y1 = MARGEM + alturaPapel;
        f.beginPath();
        f.moveTo(x0, y0 + ALTURA_DENTE);
        for (let x = x0; x < x1; x += DENTE) { f.lineTo(x + DENTE / 2, y0); f.lineTo(x + DENTE, y0 + ALTURA_DENTE); }
        f.lineTo(x1, y1 - ALTURA_DENTE);
        for (let x = x1; x > x0; x -= DENTE) { f.lineTo(x - DENTE / 2, y1); f.lineTo(x - DENTE, y1 - ALTURA_DENTE); }
        f.closePath();
        f.save();
        f.shadowColor = "rgba(15, 23, 42, .18)"; f.shadowBlur = 16; f.shadowOffsetY = 5;
        f.fillStyle = "#ffffff"; f.fill();
        f.restore();
        f.drawImage(rascunho, 0, 0, LARGURA_PAPEL * ESCALA, alturaConteudo * ESCALA, x0, y0 + ALTURA_DENTE, LARGURA_PAPEL, alturaConteudo);

        const blob = await new Promise((ok, erro) => final.toBlob(b => b ? ok(b) : erro(new Error("sem imagem")), "image/png"));
        return { blob, nome: `${nomeDoArquivo(info)}.png` };
    }

    function destacarComprovante(item, gatilho) {
        fecharDestaque(true);
        const grupoEl = item.closest("[data-grupo-trocas]");
        const grupo = grupoEl ? grupoEl.dataset.grupoTrocas : "";
        const faixaLista = grupoEl && grupoEl.querySelector(".faixa-secao");
        // Faixa no singular (Recebido/Enviado), sem a contagem da lista
        const faixa = faixaLista ? faixaLista.cloneNode(true) : null;
        if (faixa) {
            faixa.querySelectorAll(".guia-faixa, .total-faixa").forEach(el => el.remove());
            faixa.querySelector(".rotulo-faixa").textContent = SINGULAR_GRUPO[grupo] || grupo;
        }
        // Cópia da folha (sem id duplicado), como bloco comum
        const conteudo = document.createElement("div");
        conteudo.className = item.className;
        conteudo.classList.remove("pedido-destaque", "folha-erguida");
        conteudo.innerHTML = item.innerHTML;
        conteudo.removeAttribute("tabindex");
        // Dados da faixa usados no download e no encaminhamento
        const meta = {
            conteudo,
            singular: SINGULAR_GRUPO[grupo] || "Pedido",
            seta: grupo === "Enviados" ? "saida" : grupo === "Recebidos" ? "entrada" : "",
            corFaixa: faixaLista ? getComputedStyle(faixaLista).backgroundColor : "rgb(30 41 59)",
            faixaVazada: grupo === "Avisos",
            pedidoId: (item.id || "").replace(/^pedido-/, "")
        };

        const camada = document.createElement("div");
        camada.className = "destaque-folha";
        camada.id = "destaque-folha";
        camada.setAttribute("role", "dialog");
        camada.setAttribute("aria-modal", "true");
        camada.setAttribute("aria-label", `Comprovante ${(SINGULAR_GRUPO[grupo] || "do pedido").toLowerCase()}`);
        camada.innerHTML = `
            <div class="destaque-fundo" data-fechar-destaque></div>
            <div class="destaque-palco">
                <div class="destaque-barra">
                    <button type="button" class="destaque-baixar" data-baixar-folha aria-label="Baixar o comprovante como imagem" title="Baixar">${icone("baixar", "h-[18px] w-[18px]")}</button>
                    <button type="button" class="destaque-baixar" data-encaminhar-folha aria-label="Enviar a imagem do comprovante pelo WhatsApp" title="Enviar pelo WhatsApp">${icone("enviar", "h-[17px] w-[17px]")}</button>
                    <button type="button" class="destaque-fechar" data-fechar-destaque aria-label="Fechar comprovante" title="Fechar">${icone("fechar", "h-[18px] w-[18px]")}</button>
                </div>
                <div class="destaque-sombra">
                    <article class="folha-destaque">
                        ${faixa ? `<div class="topo-secao">${faixa.outerHTML}</div>` : ""}
                    </article>
                </div>
            </div>`;
        camada.querySelector(".folha-destaque").appendChild(conteudo);
        document.body.appendChild(camada);
        document.body.style.overflow = "hidden";
        UI.desenharIcones();

        item.classList.add("folha-erguida");
        destaqueAtual = { camada, item, gatilho };

        const sombra = camada.querySelector(".destaque-sombra");
        if (!semMovimento()) {
            const inicio = transformacaoDeOrigem(item, sombra);
            sombra.animate([inicio, { transform: "none", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.2, .8, .2, 1)" });
        }
        requestAnimationFrame(() => camada.classList.add("aberto"));
        // Prepara a imagem logo após a animação, para o Baixar/WhatsApp responderem na hora
        setTimeout(() => { if (camada.isConnected) imagemDoComprovante(meta).catch(() => null); }, 520);

        camada.addEventListener("click", evento => {
            if (evento.target.closest("[data-fechar-destaque]")) { fecharDestaque(); return; }
            const baixar = evento.target.closest("[data-baixar-folha]");
            if (baixar) {
                baixar.disabled = true;
                baixarComprovante(meta)
                    .catch(() => UI.avisar("Não foi possível gerar a imagem do comprovante."))
                    .finally(() => { baixar.disabled = false; });
                return;
            }
            const encaminhar = evento.target.closest("[data-encaminhar-folha]");
            if (encaminhar) {
                encaminhar.disabled = true;
                encaminharWhatsapp(meta)
                    .catch(() => UI.avisar("Não foi possível preparar a imagem do comprovante."))
                    .finally(() => { encaminhar.disabled = false; });
                return;
            }
            // Ações da folha (aceitar, recusar, ver a missa...) continuam funcionando:
            // a ação roda normalmente e o destaque se fecha logo em seguida
            if (evento.target.closest("[data-acao]")) setTimeout(() => fecharDestaque(true), 0);
        });
        camada.querySelector(".destaque-fechar").focus({ preventScroll: true });
    }

    function fecharDestaque(imediato) {
        if (!destaqueAtual) return;
        const { camada, item, gatilho } = destaqueAtual;
        destaqueAtual = null;
        let restaurado = false;
        const restaurar = () => {
            if (restaurado) return;
            restaurado = true;
            camada.remove();
            if (item) item.classList.remove("folha-erguida");
            if (!document.getElementById("modal-ativo") && !destaqueAtual) document.body.style.overflow = "";
        };
        if (gatilho && gatilho.isConnected && !imediato) gatilho.focus({ preventScroll: true });
        if (imediato || semMovimento()) { restaurar(); return; }
        camada.classList.remove("aberto");
        camada.style.pointerEvents = "none";
        const sombra = camada.querySelector(".destaque-sombra");
        const fim = transformacaoDeOrigem(item, sombra);
        const animacao = sombra.animate([{ transform: "none", opacity: 1 }, fim], { duration: 300, easing: "cubic-bezier(.4, 0, .6, 1)", fill: "forwards" });
        animacao.onfinish = restaurar;
        setTimeout(restaurar, 450); // garantia
    }

    // Ao trocar de tela, o destaque some junto
    window.addEventListener("hashchange", () => fecharDestaque(true));

    // Qualquer folha do painel, ao ser clicada (fora dos seus botões), vem para
    // o primeiro plano. Pelo teclado: Enter ou Espaço com a folha em foco.
    const FOLHA_DO_PAINEL = "#painel-trocas .lista-recibos > li";
    const ELEMENTOS_PROPRIOS = "button, a, input, select, textarea, label, [data-acao]";
    document.addEventListener("click", evento => {
        const folha = evento.target.closest(FOLHA_DO_PAINEL);
        if (!folha || destaqueAtual || evento.target.closest(ELEMENTOS_PROPRIOS)) return;
        // Seleção de texto com o mouse não abre o destaque
        if (String(window.getSelection ? window.getSelection() : "").trim()) return;
        destacarComprovante(folha, folha);
    });
    document.addEventListener("keydown", evento => {
        if ((evento.key === "Enter" || evento.key === " ") && evento.target.matches && evento.target.matches(FOLHA_DO_PAINEL) && !destaqueAtual) {
            evento.preventDefault();
            destacarComprovante(evento.target, evento.target);
        }
    });

    document.addEventListener("keydown", evento => {
        if (!destaqueAtual) return;
        if (evento.key === "Escape") { evento.preventDefault(); fecharDestaque(); return; }
        // Mantém o foco dentro do comprovante em destaque
        if (evento.key === "Tab") {
            const focaveis = [...destaqueAtual.camada.querySelectorAll("button, [href], [tabindex]:not([tabindex='-1'])")].filter(el => !el.disabled);
            if (!focaveis.length) return;
            const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
            if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
            else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
        }
    });
    // Avisos da coordenação (do formulário do mês)
    // Chave de "visto" de um aviso (por membro, guardada no estado da comunidade)
    const chaveVisto = (formulario, indice, aviso) => `VISTO_${formulario.mes}_${indice}_${String(aviso.titulo || "").slice(0, 40)}`;

    function painelAvisos(ctx) {
        const formulario = ctx.estado.formulario;
        const avisos = (formulario && formulario.avisos) || [];
        if (!avisos.length) return "";
        const lidos = dispensados(ctx);
        return painel({
            rotulo: "Avisos da coordenação",
            id: "painel-avisos",
            corpo: `<ul class="rolagem-fina max-h-[min(300px,45vh)] divide-y divide-borda-suave overflow-y-auto overscroll-contain">${avisos.map((aviso, i) => {
                const chave = chaveVisto(formulario, i, aviso);
                const visto = lidos.includes(chave);
                const rotulo = visto ? "Visto" : "Marcar como visto";
                return `
                <li class="flex items-start gap-3 px-4 py-3.5 sm:px-5" data-visto="${visto ? "sim" : "nao"}">
                    <div class="min-w-0 flex-1">
                        <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span class="titulo-aviso text-sm font-semibold text-slate-900">${esc(aviso.titulo)}</span>
                            <span class="marca-novo inline-flex h-4 items-center rounded bg-primaria-50 px-1 text-[9.5px] font-semibold uppercase leading-none tracking-[0.06em] text-primaria-900 ring-1 ring-inset ring-primaria-700/20">Novo</span>
                        </p>
                        <p class="mt-1 text-[13px] leading-relaxed text-slate-700">${esc(aviso.texto)}</p>
                    </div>
                    <button type="button" class="botao-visto interativo flex h-9 w-9 shrink-0 items-center justify-center rounded-full" data-acao="marcar-visto" data-chave="${esc(chave)}" aria-pressed="${visto}" aria-label="${rotulo}" title="${rotulo}">${icone("check", "h-[18px] w-[18px]")}</button>
                </li>`;
            }).join("")}</ul>`
        });
    }

    // ------------------------------------------------------------------------
    // Histórico mensal do membro (também usado pela coordenação)
    // ------------------------------------------------------------------------
    // Indicador de presença/status de uma escala (histórico e missas realizadas)
    // isolar = false nas missas realizadas: o ícone também abre os detalhes da missa
    function statusHistorico(missa, posicao, isolar = true) {
        const extra = isolar ? "" : "transition-transform duration-150 group-hover:scale-110 group-focus-visible:scale-110";
        if (posicao.status === "CONFIRMADO") return iconeConfirmado("Confirmado", undefined, isolar, extra);
        if (posicao.status === "PRESENCA_VALIDADA") return iconeConfirmado("Presença validada", undefined, isolar, extra);
        if (posicao.status === "PENDENTE") return selo("PENDENTE", Estado.missaJaAconteceu(missa) ? "Falta informada" : "Vaga aberta");
        return selo(posicao.status);
    }

    // Cores suaves por função (só no Histórico, para diferenciar a leitura)
    const CORES_FUNCAO = {
        MESTRE: "bg-primaria-50 text-primaria-900 ring-primaria-700/25",
        CRUZ: "bg-sky-50 text-sky-900 ring-sky-600/25",
        TOCHA: "bg-amber-50 text-amber-900 ring-amber-600/30",
        MISSAL: "bg-teal-50 text-teal-900 ring-teal-600/25",
        AUXILIAR: "bg-violet-50 text-violet-900 ring-violet-600/25"
    };
    const chipFuncaoCor = (funcao, extra = "") =>
        `<span class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-[13px] font-semibold ring-1 ring-inset ${CORES_FUNCAO[funcao] || "bg-slate-100 text-slate-900 ring-slate-300/70"}">${esc(rotuloFuncao(funcao))}${extra}</span>`;

    // Ponto da cor litúrgica ao lado do nome da celebração
    const PONTO_LITURGICO = { verde: "bg-emerald-600", roxo: "bg-violet-600", rosa: "bg-pink-400", branco: "bg-white ring-2 ring-ambar-500", vermelho: "bg-rose-600" };
    function pontoCor(tituloMissa) {
        const cor = Liturgia.cor(tituloMissa);
        return `<span class="h-2.5 w-2.5 shrink-0 rounded-full ${PONTO_LITURGICO[cor.chave] || "bg-slate-400"}" title="Cor litúrgica: ${esc(cor.nome)}" aria-label="Cor litúrgica: ${esc(cor.nome)}" role="img"></span>`;
    }

    // Status no Histórico: confirmado/validado em verde; faltas em tons de alerta.
    // data-isolar-clique: clicar no ícone só anima e toca o som (não abre a escala).
    function statusHistoricoCor(missa, posicao) {
        if (posicao.status === "CONFIRMADO") return iconeConfirmado();
        if (posicao.status === "PRESENCA_VALIDADA") {
            return `<span class="interativo inline-flex cursor-default items-center gap-1 rounded-full bg-emerald-600 py-0.5 pl-1 pr-2 text-[11px] font-bold text-white" title="Presença validada" data-isolar-clique>${icone("sucesso", "h-4 w-4")}Validada</span>`;
        }
        return statusHistorico(missa, posicao);
    }

    // Zebrado uniforme: recalcula a alternância só entre as linhas visíveis
    function aplicarZebra(lista) {
        [...lista.children].filter(li => !li.hidden).forEach((li, i) => li.classList.toggle("zebra-escura", i % 2 === 1));
    }

    // Estrutura: Período -> Resumo do mês -> Funções exercidas (filtro) -> Celebrações
    // (tabela com Data/hora | Celebração | Função | Status; no celular a função
    // desce para baixo do título da celebração).
    function htmlHistorico(estado, membroId, mesIso) {
        const meses = Regras.mesesComMissas(estado);
        const h = Regras.historicoMensal(estado, membroId, mesIso);
        const funcoes = Object.entries(h.porFuncao).sort((a, b) => b[1] - a[1]);
        const colunas = "grid-cols-[66px_minmax(0,1fr)_auto] sm:grid-cols-[84px_minmax(0,1fr)_96px_92px]";
        const subtitulo = (texto, extra = "") => `<h3 class="mb-2 flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-slate-700">${texto}${extra}</h3>`;
        const indicador = (rotulo, valor, tom) => `
            <div class="rounded-xl px-3 py-2.5 ring-1 ring-inset ${tom}">
                <span class="block text-[12px] font-semibold leading-tight opacity-90">${rotulo}</span>
                <strong class="mt-1.5 block text-[22px] font-bold leading-none tabular-nums">${valor}</strong>
            </div>`;

        const linhas = h.posicoes.map(({ missa, posicao }, i) => `
            <li class="${i % 2 === 1 ? "zebra-escura" : ""}" data-funcao="${posicao.funcao}">
              <button type="button" class="grid w-full ${colunas} items-center gap-x-3 px-3 py-3 text-left transition-colors hover:bg-primaria-50/70 focus-visible:bg-primaria-50/70 focus-visible:outline-none sm:px-4" data-acao="detalhe-historico" data-id="${posicao.id}" data-membro="${membroId}" data-mes="${mesIso}" aria-label="${esc(`Ver a escala de ${UI.diaDaSemana(missa.data)}, ${UI.dataCurta(missa.data)} às ${missa.horario}`)}">
                <span class="flex flex-col items-start gap-0.5 leading-tight">
                    <span class="font-mono text-[13px] font-semibold tabular-nums text-slate-900">${UI.dataCurta(missa.data)}</span>
                    <span class="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-600">${diaCurto(missa.data)}</span>
                    <span class="font-mono text-[13px] font-medium tabular-nums text-slate-700">${esc(missa.horario)}</span>
                </span>
                <span class="min-w-0">
                    <span class="flex min-w-0 items-center gap-2">
                        ${pontoCor(missa.titulo)}
                        <span class="truncate text-[13px] font-semibold text-slate-900" title="${esc(titulo(missa))}">${esc(titulo(missa))}</span>
                    </span>
                    <span class="mt-1.5 flex sm:hidden">${chipFuncaoCor(posicao.funcao)}</span>
                </span>
                <span class="hidden sm:block">${chipFuncaoCor(posicao.funcao)}</span>
                <span class="flex justify-end">${statusHistoricoCor(missa, posicao)}</span>
              </button>
            </li>`).join("");

        // Cards das funções viram filtros (clicar de novo desfaz)
        const filtros = funcoes.map(([funcao, n]) => `
            <button type="button" class="chip-filtro inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold ring-1 ring-inset transition ${CORES_FUNCAO[funcao] || "bg-slate-100 text-slate-900 ring-slate-300/70"}" data-acao="filtrar-funcao-historico" data-funcao="${funcao}" aria-pressed="false" title="Mostrar só as missas como ${esc(rotuloFuncao(funcao))}">
                ${esc(rotuloFuncao(funcao))}<span class="rounded bg-white/80 px-1.5 text-[12px] font-bold tabular-nums">${n}x</span>
            </button>`).join("");

        return `
            <div class="space-y-5" id="historico-conteudo">
                <div class="sm:w-60">
                    <label for="historico-mes" class="rotulo">Período</label>
                    <select id="historico-mes" class="entrada" data-ao-mudar="historico-mes" data-membro="${membroId}">
                        ${meses.map(m => `<option value="${m}" ${m === mesIso ? "selected" : ""}>${esc(UI.nomeMes(m))}</option>`).join("")}
                    </select>
                </div>

                <section>
                    ${subtitulo("Resumo do mês")}
                    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        ${indicador("Escalas", h.posicoes.length, "bg-slate-100 text-slate-900 ring-slate-300/70")}
                        ${indicador("Presenças validadas", h.validadas, "bg-emerald-50 text-emerald-900 ring-emerald-600/20")}
                        ${indicador("Faltas informadas", h.faltasInformadas, "bg-amber-50 text-amber-900 ring-amber-600/25")}
                        ${indicador("Faltas confirmadas", h.faltasConfirmadas, "bg-rose-50 text-rose-900 ring-rose-600/20")}
                    </div>
                </section>

                <section>
                    ${subtitulo("Funções exercidas", funcoes.length > 1 ? `<span class="text-[11px] font-medium normal-case tracking-normal text-slate-600">· toque para filtrar</span>` : "")}
                    ${funcoes.length
                        ? `<div class="filtros-funcao flex flex-wrap gap-2" data-ativo="nao">${filtros}</div>`
                        : `<p class="text-[13px] font-medium text-slate-700">Nenhuma escala neste mês.</p>`}
                </section>

                ${h.posicoes.length ? `
                <section>
                    ${subtitulo("Celebrações", `<span id="contador-celebracoes" class="rounded-md bg-primaria-50 px-1.5 py-px text-[11px] font-semibold tabular-nums tracking-normal text-primaria-900 ring-1 ring-inset ring-primaria-700/15">${h.posicoes.length}</span>`)}
                    <p class="-mt-1 mb-2 text-[12px] font-medium text-slate-700">Toque em uma missa para ver a escala completa.</p>
                    <div class="overflow-hidden rounded-xl border border-borda bg-white shadow-sm">
                        <div class="hidden ${colunas} gap-x-3 border-b border-borda bg-primaria-50/70 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-primaria-900 sm:grid">
                            <span>Data / hora</span><span>Celebração</span><span>Função</span><span class="text-right">Status</span>
                        </div>
                        <ul id="lista-historico" class="rolagem-fina max-h-[min(360px,46vh)] divide-y divide-borda-suave overflow-y-auto overscroll-contain">${linhas}</ul>
                    </div>
                </section>` : ""}
            </div>`;
    }

    // Filtro por função no Histórico: mostra só as missas daquela função;
    // clicar de novo na mesma função volta a mostrar todas.
    UI.registrarAcao("filtrar-funcao-historico", alvo => {
        const grupo = alvo.closest(".filtros-funcao");
        const lista = document.getElementById("lista-historico");
        if (!grupo || !lista) return;
        const desativar = alvo.getAttribute("aria-pressed") === "true";
        const funcao = desativar ? "" : alvo.dataset.funcao;
        grupo.querySelectorAll(".chip-filtro").forEach(b => b.setAttribute("aria-pressed", String(!!funcao && b === alvo)));
        grupo.dataset.ativo = funcao ? "sim" : "nao";
        let visiveis = 0;
        [...lista.children].forEach(li => {
            li.hidden = !!funcao && li.dataset.funcao !== funcao;
            if (!li.hidden) visiveis++;
        });
        aplicarZebra(lista);
        lista.scrollTop = 0;
        const contador = document.getElementById("contador-celebracoes");
        if (contador) contador.textContent = visiveis;
    });

    window.Historico = {
        abrir(estado, membroId, mesInicial) {
            const membro = Estado.buscarMembro(estado, membroId);
            const mes = mesInicial || window.DATA_SIMULADA.slice(0, 7);
            UI.abrirModal({
                titulo: "Histórico mensal",
                subtitulo: esc(nomeExibicao(membro.nome)),
                largura: "max-w-2xl",
                corpo: htmlHistorico(estado, membroId, mes)
            });
        }
    };

    UI.registrarAcao("historico-mes", alvo => {
        const ctx = Estado.obterContexto();
        UI.atualizarCorpoModal(htmlHistorico(ctx.estado, alvo.dataset.membro, alvo.value));
    });

    UI.registrarAcao("abrir-historico", alvo => {
        const ctx = Estado.obterContexto();
        window.Historico.abrir(ctx.estado, alvo.dataset.id || ctx.membro.id, alvo.dataset.mes);
    });

    // Clique numa missa do Histórico: abre a escala completa (somente consulta)
    UI.registrarAcao("detalhe-historico", alvo => {
        abrirDetalheMissa(alvo.dataset.id, { membroId: alvo.dataset.membro, mes: alvo.dataset.mes });
    });


    // ------------------------------------------------------------------------
    // Tela: Bloco 1 (boas-vindas e status), Bloco 2 (Minhas escalas) e,
    // abaixo, as seções complementares (trocas, vagas, avisos, realizadas).
    // ------------------------------------------------------------------------
    Telas.painel = {
        titulo: "Início",
        render(ctx) {
            const minhas = Estado.minhasPosicoes(ctx.estado, ctx.membro.id);
            const futuras = minhas.filter(item => !Estado.missaJaAconteceu(item.missa));
            const realizadas = minhas.filter(item => Estado.missaJaAconteceu(item.missa));
            const complementares = [painelTrocas(ctx), vagasDoGrupo(ctx), painelAvisos(ctx), missasRealizadas(realizadas)].filter(Boolean);

            return `
                <div id="tela-inicio" class="space-y-6 sm:space-y-8">
                    ${blocoBoasVindas(ctx, pendenciasDoMembro(ctx))}
                    ${minhasEscalas(ctx, futuras)}
                    ${complementares.length ? `
                    <div class="grid gap-5 lg:grid-cols-2 lg:items-start">
                        ${complementares.join("")}
                    </div>` : ""}
                </div>`;
        },
        // info.novaTela: a tela acabou de ser aberta (login ou navegação), não é só uma atualização
        depois(ctx, parametros, info) {
            // Folhas do painel acessíveis pelo teclado (abrem o comprovante em destaque)
            document.querySelectorAll("#painel-trocas .lista-recibos > li").forEach(folha => {
                folha.tabIndex = 0;
                folha.setAttribute("aria-description", "Abrir comprovante em destaque");
            });
            // Com folha nova na fila, a impressão de entrada fica para ela (sai
            // sozinha quando o usuário chegar perto); sem folha nova, imprime tudo
            const temFolhaNova = Boolean(document.querySelector("#painel-trocas .folha-pendente"));
            if (info && info.novaTela && !temFolhaNova) imprimirComprovantes();
            vigiarFolhasNovas();
        }
    };

    // ------------------------------------------------------------------------
    // Ações da tela
    // ------------------------------------------------------------------------
    UI.registrarAcao("detalhe-missa", alvo => abrirDetalheMissa(alvo.dataset.id, null, alvo.dataset.origem === "realizadas"));

    // Ícone de troca do cartão (ou do detalhe da missa): localiza o comprovante
    // já impresso daquele pedido e o traz ao primeiro plano. Não reimprime: a
    // impressora, o LED e o som não são acionados.
    UI.registrarAcao("ir-pedido", alvo => {
        const id = alvo.dataset.pedido;
        const vindoDoModal = Boolean(document.getElementById("modal-ativo"));
        if (vindoDoModal) UI.fecharModal();
        const item = document.getElementById(`pedido-${id}`);
        if (!item) { UI.avisar("Não foi possível localizar este pedido."); return; }
        // Comprovante ainda na fila de impressão: aparece pronto para o destaque
        if (item.closest(".folha-pendente")) revelarFolhasNovas();
        // Vindo do modal, o foco volta ao ícone do cartão da mesma missa (o do modal some)
        const gatilho = vindoDoModal ? document.querySelector(`#minhas-escalas [data-acao="ir-pedido"][data-pedido="${id}"]`) : alvo;
        destacarComprovante(item, gatilho);
    });

    // Botão físico do cabeçote: recolhe e imprime as folhas de novo (as novas
    // ainda na fila entram nessa mesma impressão)
    UI.registrarAcao("reimprimir-folhas", () => {
        revelarFolhasNovas();
        imprimirComprovantes();
    });

    UI.registrarAcao("rolar-para", alvo => {
        const destino = document.getElementById(alvo.dataset.alvo);
        if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Visto nos avisos: alterna o estado sem redesenhar a tela (mantém a rolagem e a animação)
    UI.registrarAcao("marcar-visto", alvo => {
        const ctx = Estado.obterContexto();
        const lista = ctx.estado.avisosDispensados[ctx.membro.id] = dispensados(ctx);
        const posicao = lista.indexOf(alvo.dataset.chave);
        const visto = posicao < 0;
        if (visto) lista.push(alvo.dataset.chave); else lista.splice(posicao, 1);
        ctx.salvar();
        const item = alvo.closest("[data-visto]");
        if (item) item.dataset.visto = visto ? "sim" : "nao";
        const rotulo = visto ? "Visto" : "Marcar como visto";
        alvo.setAttribute("aria-pressed", String(visto));
        alvo.setAttribute("aria-label", rotulo);
        alvo.title = rotulo;
    });

    UI.registrarAcao("dispensar-aviso", alvo => {
        const ctx = Estado.obterContexto();
        const lista = ctx.estado.avisosDispensados[ctx.membro.id] = dispensados(ctx);
        if (!lista.includes(alvo.dataset.chave)) lista.push(alvo.dataset.chave);
        ctx.salvar();
        App.atualizar();
    });

    // ------------------------------------------------------------------------
    // Falta: etapa 1 recomenda troca; etapa 2 exige justificativa
    // ------------------------------------------------------------------------
    UI.registrarAcao("abrir-falta", alvo => {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, alvo.dataset.id);
        UI.abrirModal({
            titulo: "Não vai poder servir?",
            subtitulo: "Antes de informar a falta, tente encontrar alguém para assumir.",
            corpo: `
                <div class="space-y-4">
                    ${resumoMissa(local.missa, local.posicao)}
                    <div class="space-y-2">
                        <button type="button" class="flex w-full items-center gap-3 rounded-xl border border-primaria/30 bg-primaria-50/60 p-4 text-left transition hover:border-primaria/60" data-acao="abrir-troca" data-id="${local.posicao.id}">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primaria text-white">${icone("troca", "h-5 w-5")}</span>
                            <span class="min-w-0 flex-1">
                                <strong class="block text-sm font-semibold text-slate-900">Pedir troca ou substituição</strong>
                                <span class="mt-0.5 block text-xs text-slate-600">Um colega do mesmo grupo assume a sua missa.</span>
                            </span>
                            <span class="text-primaria">${icone("direita")}</span>
                        </button>
                        <button type="button" class="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-rose-300" data-acao="falta-etapa-justificativa" data-id="${local.posicao.id}">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">${icone("alerta", "h-5 w-5")}</span>
                            <span class="min-w-0 flex-1">
                                <strong class="block text-sm font-semibold text-slate-900">Não tenho substituto (informar falta)</strong>
                                <span class="mt-0.5 block text-xs text-slate-600">A vaga fica aberta para outro ${rotuloGrupo(ctx.membro)} assumir.</span>
                            </span>
                            <span class="text-slate-400">${icone("direita")}</span>
                        </button>
                    </div>
                </div>`
        });
    });

    UI.registrarAcao("falta-etapa-justificativa", alvo => {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, alvo.dataset.id);
        UI.abrirModal({
            titulo: "Informar falta",
            corpo: `
                <div class="space-y-4">
                    ${resumoMissa(local.missa, local.posicao)}
                    <div>
                        <label for="falta-justificativa" class="rotulo">Justificativa obrigatória <span class="text-rose-600">*</span></label>
                        <textarea id="falta-justificativa" class="entrada" rows="3" placeholder="Informe o motivo da ausência"></textarea>
                        <span id="falta-erro" class="erro-campo hidden">Preencha a justificativa para continuar.</span>
                        <span class="ajuda">A falta fica registrada no seu histórico e a coordenação é avisada.</span>
                    </div>
                </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="abrir-falta" data-id="${local.posicao.id}">Voltar</button>
                     <button type="button" class="btn btn-perigo-cheio" data-acao="confirmar-falta" data-id="${local.posicao.id}">Confirmar falta</button>`
        });
    });

    UI.registrarAcao("confirmar-falta", alvo => {
        const ctx = Estado.obterContexto();
        const campo = document.getElementById("falta-justificativa");
        const resultado = Regras.informarFalta(ctx.estado, alvo.dataset.id, ctx.membro.id, campo.value);
        if (!resultado.ok) {
            const erro = document.getElementById("falta-erro");
            erro.textContent = resultado.mensagem;
            erro.classList.remove("hidden");
            campo.focus();
            return;
        }
        ctx.salvar();
        UI.fecharModal();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });

    // ------------------------------------------------------------------------
    // Troca ou substituição
    // ------------------------------------------------------------------------
    function opcoesMissasDoColega(ctx, colegaId) {
        if (!colegaId) return `<option value="">Escolha o colega primeiro</option>`;
        const missas = Estado.minhasPosicoes(ctx.estado, colegaId)
            .filter(item => !Estado.missaJaAconteceu(item.missa) && item.posicao.status === "CONFIRMADO");
        if (!missas.length) return `<option value="">Este colega não tem missas futuras</option>`;
        return `<option value="">Selecione a missa</option>` + missas.map(({ missa, posicao }) =>
            `<option value="${posicao.id}">${esc(`${descricaoMissa(missa)} · ${titulo(missa)} · ${posicao.funcao}`)}</option>`).join("");
    }

    UI.registrarAcao("abrir-troca", alvo => {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, alvo.dataset.id);
        const colegas = Regras.colegasCompativeis(ctx.estado, ctx.membro);
        const tipoCartao = (valor, tituloTipo, texto, marcado) => `
            <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition hover:border-slate-300 has-[:checked]:border-primaria has-[:checked]:bg-primaria-50/60 has-[:checked]:ring-1 has-[:checked]:ring-primaria">
                <input type="radio" name="troca-tipo" value="${valor}" ${marcado ? "checked" : ""} data-ao-mudar="mudar-tipo-troca" class="marcador mt-0.5 rounded-full">
                <span><strong class="block text-sm font-semibold text-slate-900">${tituloTipo}</strong><span class="mt-0.5 block text-xs leading-relaxed text-slate-500">${texto}</span></span>
            </label>`;
        UI.abrirModal({
            titulo: "Solicitar troca ou substituição",
            corpo: `
                <div class="space-y-5">
                    <div>
                        <p class="sobretitulo mb-2">Sessão 1 · Sua missa</p>
                        ${resumoMissa(local.missa, local.posicao)}
                    </div>
                    <div>
                        <span class="rotulo">Tipo de solicitação</span>
                        <div class="grid gap-2 sm:grid-cols-2">
                            ${tipoCartao("Substituição", "Substituição", "O colega assume esta missa no seu lugar.", true)}
                            ${tipoCartao("Troca", "Troca", "Vocês trocam de missa entre si.", false)}
                        </div>
                    </div>
                    <div>
                        <label for="troca-colega" class="rotulo">Colega</label>
                        <select id="troca-colega" class="entrada" data-ao-mudar="mudar-colega-troca">
                            <option value="">Selecione</option>
                            ${colegas.map(c => `<option value="${c.id}">${esc(nomeExibicao(c.nome))}</option>`).join("")}
                        </select>
                        <span class="ajuda">Só aparecem colegas do mesmo grupo (${rotuloGrupo(ctx.membro)}s).</span>
                    </div>
                    <div id="campo-missa-destino" class="hidden rounded-xl border border-dashed border-slate-300 p-3.5">
                        <p class="sobretitulo mb-2">Sessão 2 · Missa do colega</p>
                        <label for="troca-destino" class="rotulo">Missa que você assumirá</label>
                        <select id="troca-destino" class="entrada">${opcoesMissasDoColega(ctx, "")}</select>
                    </div>
                    <div>
                        <label for="troca-comentario" class="rotulo">Mensagem <span class="text-rose-600">*</span></label>
                        <textarea id="troca-comentario" class="entrada" rows="3" required aria-required="true" placeholder="Nos conte o motivo da sua substituição/troca."></textarea>
                        <span id="troca-comentario-erro" class="erro-campo hidden">Escreva o motivo para enviar o pedido.</span>
                    </div>
                    <div id="troca-erro"></div>
                </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="enviar-troca" data-id="${local.posicao.id}">${icone("enviar")}Enviar pedido</button>`
        });
    });

    UI.registrarAcao("mudar-tipo-troca", () => {
        const tipo = document.querySelector('input[name="troca-tipo"]:checked').value;
        document.getElementById("campo-missa-destino").classList.toggle("hidden", tipo !== "Troca");
    });

    UI.registrarAcao("mudar-colega-troca", alvo => {
        const ctx = Estado.obterContexto();
        document.getElementById("troca-destino").innerHTML = opcoesMissasDoColega(ctx, alvo.value);
    });

    UI.registrarAcao("enviar-troca", alvo => {
        const ctx = Estado.obterContexto();
        // Mensagem obrigatória (Ajuste 9): valida antes de criar o pedido
        const campoMensagem = document.getElementById("troca-comentario");
        const erroMensagem = document.getElementById("troca-comentario-erro");
        if (!campoMensagem.value.trim()) {
            erroMensagem.classList.remove("hidden");
            campoMensagem.setAttribute("aria-invalid", "true");
            campoMensagem.focus();
            return;
        }
        erroMensagem.classList.add("hidden");
        campoMensagem.removeAttribute("aria-invalid");
        const resultado = Regras.criarTroca(ctx.estado, {
            tipo: document.querySelector('input[name="troca-tipo"]:checked').value,
            solicitanteId: ctx.membro.id,
            substitutoId: document.getElementById("troca-colega").value,
            posicaoOrigemId: alvo.dataset.id,
            posicaoDestinoId: document.getElementById("troca-destino").value,
            comentario: document.getElementById("troca-comentario").value
        });
        if (!resultado.ok) {
            document.getElementById("troca-erro").innerHTML = UI.alerta("erro", esc(resultado.mensagem));
            UI.desenharIcones();
            return;
        }
        ctx.salvar();
        // A folha do novo pedido entra na fila: só é impressa quando o usuário
        // chegar perto da mini impressora (ver "Folha nova")
        const novo = ctx.estado.trocas[ctx.estado.trocas.length - 1];
        if (novo) enfileirarFolha(ctx, novo.id);
        UI.fecharModal();
        UI.avisar(`${resultado.mensagem} Para testar a resposta, entre com o perfil do colega.`);
        App.atualizar();
    });

    UI.registrarAcao("aceitar-pedido", alvo => {
        const ctx = Estado.obterContexto();
        const resultado = Regras.aceitarTroca(ctx.estado, alvo.dataset.id, ctx.membro.id);
        if (resultado.ok) ctx.salvar();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });

    UI.registrarAcao("recusar-pedido", alvo => {
        const ctx = Estado.obterContexto();
        const resultado = Regras.recusarTroca(ctx.estado, alvo.dataset.id, ctx.membro.id);
        if (resultado.ok) ctx.salvar();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });
})();
