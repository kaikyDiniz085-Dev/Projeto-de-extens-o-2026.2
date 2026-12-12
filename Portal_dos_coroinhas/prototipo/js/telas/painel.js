// ============================================================================
// TELA: INÍCIO (coroinhas e cerimoniários)
// Próximas missas, indicadores, falta (2 etapas), troca/substituição, pedidos
// recebidos, avisos ao remetente (recusa e +1h sem resposta), vagas abertas
// do grupo e histórico mensal.
// No celular, "Minhas próximas missas" usa o modo carteira (cartões
// empilhados); a partir de 768px, os cartões ficam abertos em grade.
// ============================================================================
(function () {
    "use strict";

    const { icone, esc, selo, nomeExibicao } = UI;
    let filtro = "TODAS";
    let indiceCarteira = 0;

    const descricaoMissa = missa => `${UI.dataComDia(missa.data)} · ${missa.horario}`;
    const titulo = missa => UI.tituloLiturgico(missa.titulo);
    const rotuloGrupo = membro => Estado.grupoLiturgico(membro.papel) === "cerimoniario" ? "cerimoniário" : "coroinha";

    function dispensados(ctx) {
        return ctx.estado.avisosDispensados[ctx.membro.id] || [];
    }

    // Linha-resumo de uma missa (usada em modais e listas)
    function resumoMissa(missa, posicao) {
        return `
            <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                ${UI.blocoData(missa.data)}
                <div class="min-w-0">
                    <strong class="block text-sm font-semibold leading-snug text-slate-900">${esc(titulo(missa))}</strong>
                    <span class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">${esc(descricaoMissa(missa))}${posicao ? UI.tagFuncao(posicao.funcao) : ""}</span>
                </div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Cartões de ação (formulário e chamada)
    // ------------------------------------------------------------------------
    function cartaoFormulario(ctx) {
        const formulario = ctx.estado.formulario;
        const enviada = Boolean(Regras.respostaDoMembro(ctx.estado, ctx.membro.id));
        const aberto = Regras.prazoAberto(formulario);
        const situacao = enviada
            ? UI.pilula("Enviada", "ok", "check")
            : aberto ? UI.pilula(`Até ${UI.dataCurta(formulario.prazoISO)}`, "espera", "relogio") : UI.pilula("Encerrado", "neutro", "cadeado");
        return `
            <a href="#/disponibilidade" class="cartao group flex items-center gap-4 p-4 transition hover:border-slate-300 hover:shadow-md">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primaria-50 text-primaria">${icone("prancheta", "h-5 w-5")}</span>
                <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-center gap-2">
                        <strong class="text-sm font-semibold text-slate-900">Disponibilidade · ${esc(UI.nomeMes(formulario.mes))}</strong>
                        ${situacao}
                    </span>
                    <span class="mt-0.5 block text-xs leading-relaxed text-slate-500">${enviada ? "Você pode revisar a resposta enquanto o prazo estiver aberto." : "Marque as missas em que poderá servir no próximo mês."}</span>
                </span>
                <span class="text-slate-300 transition group-hover:text-primaria">${icone("direita", "h-5 w-5")}</span>
            </a>`;
    }

    function cartaoChamada(ctx) {
        if (!ctx.cerimoniario) return "";
        const pendentes = ctx.estado.missas.filter(m => Estado.missaJaAconteceu(m) &&
            m.posicoes.some(p => p.funcao === "MESTRE" && p.membroId === ctx.membro.id) &&
            !ctx.estado.relatorios.some(r => r.missaId === m.id && r.status !== "RECUSADO")).length;
        const recusadas = ctx.estado.relatorios.filter(r => r.cerimoniarioId === ctx.membro.id && r.status === "RECUSADO").length;
        return `
            <a href="#/chamada" class="cartao group flex items-center gap-4 p-4 transition hover:border-slate-300 hover:shadow-md">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primaria-50 text-primaria">${icone("chamada", "h-5 w-5")}</span>
                <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-center gap-2">
                        <strong class="text-sm font-semibold text-slate-900">Chamada de presença</strong>
                        ${pendentes ? UI.pilula(`${pendentes} pendente(s)`, "perigo") : ""}
                        ${recusadas ? UI.pilula(`${recusadas} devolvida(s)`, "perigo") : ""}
                    </span>
                    <span class="mt-0.5 block text-xs leading-relaxed text-slate-500">Registre a presença dos coroinhas e anexe foto opcional.</span>
                </span>
                <span class="text-slate-300 transition group-hover:text-primaria">${icone("direita", "h-5 w-5")}</span>
            </a>`;
    }

    // ------------------------------------------------------------------------
    // Avisos ao remetente: recusas e pedidos sem resposta há mais de 1 hora
    // ------------------------------------------------------------------------
    function avisosRemetente(ctx) {
        const lidos = dispensados(ctx);
        const meus = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        const recusas = meus.filter(t => t.status === "REPROVADO" && !lidos.includes(`RECUSA_${t.id}`));
        const atrasos = meus.filter(t => Regras.semRespostaHaMaisDeUmaHora(t) && !lidos.includes(`ATRASO1H_${t.id}`) &&
            !meus.some(o => o.status === "APROVADO" && o.posicaoOrigemId === t.posicaoOrigemId));
        if (!recusas.length && !atrasos.length) return "";

        const cartao = (troca, tipo) => {
            const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const missaTexto = origem ? `${titulo(origem.missa)} (${descricaoMissa(origem.missa)})` : "missa removida";
            const recusa = tipo === "recusa";
            return `
                <div class="cartao flex flex-col gap-3 border-l-4 ${recusa ? "border-l-rose-500" : "border-l-amber-500"} p-4">
                    <div class="flex items-start justify-between gap-2">
                        ${recusa ? UI.pilula("Pedido recusado", "perigo") : UI.pilula("Sem resposta há mais de 1h", "aviso", "relogio")}
                        <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-1 -mt-1" data-acao="dispensar-aviso" data-chave="${recusa ? "RECUSA" : "ATRASO1H"}_${troca.id}" aria-label="Dispensar aviso">${icone("fechar")}</button>
                    </div>
                    <p class="text-sm leading-relaxed text-slate-700">
                        <strong class="font-semibold text-slate-900">${esc(nomeExibicao(colega && colega.nome))}</strong>
                        ${recusa ? "recusou o seu pedido para" : "ainda não respondeu sobre"} <strong class="font-semibold text-slate-900">${esc(missaTexto)}</strong>.
                        ${recusa && troca.motivoRecusa ? `<span class="mt-1 block text-xs text-slate-500">Motivo: "${esc(troca.motivoRecusa)}"</span>` : ""}
                    </p>
                    <div class="grid grid-cols-2 gap-2">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="dispensar-aviso" data-chave="${recusa ? "RECUSA" : "ATRASO1H"}_${troca.id}">${recusa ? "Entendi" : "Aguardar"}</button>
                        ${origem && origem.posicao.membroId === ctx.membro.id
                            ? `<button type="button" class="btn btn-primario btn-sm" data-acao="abrir-troca" data-id="${troca.posicaoOrigemId}">Enviar para outro colega</button>`
                            : ""}
                    </div>
                </div>`;
        };
        return `<div class="grid gap-3 md:grid-cols-2">${recusas.map(t => cartao(t, "recusa")).join("")}${atrasos.map(t => cartao(t, "atraso")).join("")}</div>`;
    }

    // ------------------------------------------------------------------------
    // Pedidos recebidos
    // ------------------------------------------------------------------------
    function pedidosRecebidos(ctx) {
        const recebidos = ctx.estado.trocas.filter(t => t.substitutoId === ctx.membro.id && t.status === "AGUARDANDO_COLEGA");
        if (!recebidos.length) return "";
        const itens = recebidos.map(troca => {
            const solicitante = Estado.buscarMembro(ctx.estado, troca.solicitanteId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const destino = troca.posicaoDestinoId ? Estado.localizarPosicao(ctx.estado, troca.posicaoDestinoId) : null;
            return `
                <article class="flex flex-col gap-3 p-4 sm:p-5">
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex min-w-0 items-center gap-3">
                            ${UI.avatar(solicitante && solicitante.nome)}
                            <div class="min-w-0">
                                <strong class="block truncate text-sm font-semibold text-slate-900">${esc(nomeExibicao(solicitante && solicitante.nome))}</strong>
                                <span class="text-xs text-slate-500">Enviado em ${esc(UI.dataHora(troca.criadoEm))}</span>
                            </div>
                        </div>
                        ${UI.pilula(troca.tipo === "Troca" ? "Pede troca" : "Pede substituição", "espera", "troca")}
                    </div>
                    <div class="grid gap-2 ${destino ? "md:grid-cols-2" : ""}">
                        <div>
                            <p class="sobretitulo mb-1.5">Você assume</p>
                            ${origem ? resumoMissa(origem.missa, origem.posicao) : UI.alerta("erro", "Missa removida da escala.")}
                        </div>
                        ${destino ? `
                        <div>
                            <p class="sobretitulo mb-1.5">${esc(UI.primeiroNome(solicitante.nome))} assume</p>
                            ${resumoMissa(destino.missa, destino.posicao)}
                        </div>` : ""}
                    </div>
                    ${troca.comentario ? `<p class="rounded-lg bg-slate-50 px-3 py-2 text-sm italic text-slate-600">"${esc(troca.comentario)}"</p>` : ""}
                    <div class="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario" data-acao="recusar-pedido" data-id="${troca.id}">Recusar</button>
                        <button type="button" class="btn btn-primario" data-acao="aceitar-pedido" data-id="${troca.id}">${icone("check")}Aceitar</button>
                    </div>
                </article>`;
        }).join("");
        return UI.secao({
            titulo: "Pedidos para você",
            descricao: "Ao aceitar, a escala é atualizada na hora.",
            numero: recebidos.length,
            tomNumero: "primaria",
            semEspaco: true,
            corpo: `<div class="divide-y divide-slate-100">${itens}</div>`
        });
    }

    // ------------------------------------------------------------------------
    // Cartão de missa (carteira no celular, grade no desktop)
    // ------------------------------------------------------------------------
    function cartaoMinhaMissa(ctx, { missa, posicao }, indice) {
        const pedidoAberto = ctx.estado.trocas.some(t => t.posicaoOrigemId === posicao.id && t.status === "AGUARDANDO_COLEGA");
        const podeAgir = posicao.status === "CONFIRMADO" && !pedidoAberto;
        const borda = pedidoAberto ? "border-l-primaria-400" : posicao.status === "CONFIRMADO" ? "border-l-emerald-500" : "border-l-rose-500";
        const motivoBloqueio = pedidoAberto ? "Troca aguardando resposta" : posicao.status === "PENDENTE" ? "Falta informada" : "Sem ações disponíveis";

        const acoes = podeAgir ? `
            <div class="grid grid-cols-2 gap-2">
                <button type="button" class="btn btn-perigo" data-acao="abrir-falta" data-id="${posicao.id}">Informar falta</button>
                <button type="button" class="btn btn-primario" data-acao="abrir-troca" data-id="${posicao.id}">${icone("troca")}Trocar</button>
            </div>` : `
            <button type="button" class="btn btn-secundario w-full" disabled>${esc(motivoBloqueio)}</button>`;

        return `
            <article class="cartao-carteira cartao border-l-4 ${borda}" data-indice="${indice}" data-acao="carteira-selecionar" style="--d:0">
                <div class="conteudo-carteira flex h-full flex-col gap-3 p-4">
                    <div class="flex items-start gap-3">
                        ${UI.blocoData(missa.data, indice === 0)}
                        <div class="min-w-0 flex-1">
                            <div class="flex items-start justify-between gap-2">
                                <p class="pt-0.5 text-xs font-semibold text-slate-500">${esc(UI.diaDaSemana(missa.data))} · ${esc(missa.horario)}</p>
                                ${pedidoAberto ? UI.pilula("Em troca", "espera") : selo(posicao.status)}
                            </div>
                            <h3 class="mt-1 text-[15px] font-semibold leading-snug text-slate-900">${esc(titulo(missa))}</h3>
                            <div class="mt-2 flex flex-wrap items-center gap-2">
                                ${UI.tagFuncao(posicao.funcao)}
                                ${UI.pilulaTurno(missa.turno)}
                                ${UI.seloLiturgico(missa.titulo)}
                            </div>
                        </div>
                    </div>
                    ${UI.blocoLiturgia(missa.titulo, true)}
                    ${posicao.status !== "CONFIRMADO" ? `<p class="text-xs text-slate-500">${esc(posicao.detalhe)}</p>` : ""}
                    <div class="mt-auto">${acoes}</div>
                </div>
            </article>`;
    }

    function carteira(ctx, itens) {
        if (!itens.length) return `<div class="cartao">${UI.vazio("Nenhuma missa nesta seleção.", "calendario")}</div>`;
        if (indiceCarteira >= itens.length) indiceCarteira = 0;
        const varias = itens.length >= 2;
        return `
            <div id="carteira" data-total="${itens.length}">
                <div class="carteira-pilha md:grid md:grid-cols-2 md:gap-4 xl:grid-cols-3" id="carteira-pilha">
                    ${itens.map((item, i) => cartaoMinhaMissa(ctx, item, i)).join("")}
                </div>
                ${varias ? `
                <div class="mt-4 flex items-center justify-between gap-3 md:hidden">
                    <button type="button" class="btn btn-secundario btn-icone" data-acao="carteira-navegar" data-delta="-1" aria-label="Missa anterior">${icone("esquerda", "h-5 w-5")}</button>
                    <div class="flex flex-col items-center gap-1.5">
                        <div class="flex items-center gap-1.5">
                            ${itens.slice(0, 8).map((_, i) => `<button type="button" class="carteira-ponto h-1.5 w-1.5 rounded-full bg-slate-300 transition-all" data-acao="carteira-selecionar" data-indice="${i}" aria-label="Missa ${i + 1}"></button>`).join("")}
                        </div>
                        <span class="text-xs font-semibold text-slate-500" id="carteira-contador"></span>
                    </div>
                    <button type="button" class="btn btn-secundario btn-icone" data-acao="carteira-navegar" data-delta="1" aria-label="Próxima missa">${icone("direita", "h-5 w-5")}</button>
                </div>` : ""}
            </div>`;
    }

    // Aplica as classes do modo carteira sem redesenhar a tela.
    function aplicarCarteira() {
        const raiz = document.getElementById("carteira");
        if (!raiz) return;
        const cartoes = [...raiz.querySelectorAll(".cartao-carteira")];
        cartoes.forEach((cartao, i) => {
            const distancia = i - indiceCarteira;
            cartao.classList.toggle("ativo", distancia === 0);
            cartao.classList.toggle("antes", distancia < 0);
            cartao.classList.toggle("depois", distancia > 0);
            cartao.classList.toggle("longe", distancia > 2);
            cartao.style.setProperty("--d", String(Math.max(0, distancia)));
            cartao.style.zIndex = String(50 - Math.abs(distancia));
        });
        raiz.querySelectorAll(".carteira-ponto").forEach((ponto, i) => {
            const ativo = i === indiceCarteira;
            ponto.classList.toggle("w-4", ativo);
            ponto.classList.toggle("bg-primaria", ativo);
            ponto.classList.toggle("w-1.5", !ativo);
            ponto.classList.toggle("bg-slate-300", !ativo);
        });
        const contador = document.getElementById("carteira-contador");
        if (contador) contador.textContent = `${indiceCarteira + 1} de ${cartoes.length}`;
    }

    // Arrastar para o lado troca de cartão (celular)
    function ativarGestos() {
        const pilha = document.getElementById("carteira-pilha");
        if (!pilha) return;
        let inicioX = null;
        pilha.addEventListener("touchstart", evento => { inicioX = evento.touches[0].clientX; }, { passive: true });
        pilha.addEventListener("touchend", evento => {
            if (inicioX === null) return;
            const deslocamento = evento.changedTouches[0].clientX - inicioX;
            inicioX = null;
            if (Math.abs(deslocamento) < 45) return;
            const total = Number(document.getElementById("carteira").dataset.total);
            indiceCarteira = (indiceCarteira + (deslocamento < 0 ? 1 : -1) + total) % total;
            aplicarCarteira();
        });
    }

    // ------------------------------------------------------------------------
    // Vagas abertas do mesmo grupo e pedidos enviados
    // ------------------------------------------------------------------------
    function vagasDoGrupo(ctx) {
        const vagas = Regras.vagasCompativeis(ctx.estado, ctx.membro);
        if (!vagas.length) return "";
        return UI.secao({
            titulo: "Vagas abertas para você",
            descricao: `Faltas informadas por outros ${rotuloGrupo(ctx.membro)}s. Assuma se puder servir.`,
            numero: vagas.length,
            tomNumero: "perigo",
            semEspaco: true,
            corpo: `<ul class="divide-y divide-slate-100">${vagas.map(({ missa, posicao }) => {
                const titular = Estado.buscarMembro(ctx.estado, posicao.membroId);
                return `
                    <li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                        <div class="flex min-w-0 flex-1 items-center gap-3">
                            ${UI.blocoData(missa.data)}
                            <div class="min-w-0">
                                <strong class="block text-sm font-semibold text-slate-900">${esc(titulo(missa))}</strong>
                                <span class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">${esc(descricaoMissa(missa))}${UI.tagFuncao(posicao.funcao)}</span>
                                ${titular ? `<span class="mt-1 block text-xs text-slate-500">Titular: ${esc(nomeExibicao(titular.nome))} · ${esc(posicao.detalhe)}</span>` : ""}
                            </div>
                        </div>
                        <button type="button" class="btn btn-suave btn-sm" data-acao="assumir-vaga" data-id="${posicao.id}">Assumir vaga</button>
                    </li>`;
            }).join("")}</ul>`
        });
    }

    function minhasSolicitacoes(ctx) {
        const enviadas = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        if (!enviadas.length) return "";
        return UI.secao({
            titulo: "Pedidos que você enviou",
            numero: enviadas.length,
            semEspaco: true,
            corpo: `<ul class="divide-y divide-slate-100">${[...enviadas].reverse().map(troca => {
                const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
                const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
                return `
                    <li class="flex flex-col gap-1.5 px-4 py-3.5 sm:px-5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-sm font-semibold text-slate-900">${esc(troca.tipo)} com ${esc(nomeExibicao(colega && colega.nome))}</span>
                            ${selo(troca.status)}
                        </div>
                        <span class="text-xs text-slate-500">${origem ? esc(`${titulo(origem.missa)} · ${descricaoMissa(origem.missa)}`) : ""}</span>
                        <span class="text-xs text-slate-400">Enviado em ${esc(UI.dataHora(troca.criadoEm))}</span>
                        ${troca.status === "CANCELADO_POR_ACEITE" ? `<span class="text-xs text-slate-500">${esc(troca.comentario)}</span>` : ""}
                    </li>`;
            }).join("")}</ul>`
        });
    }

    // ------------------------------------------------------------------------
    // Histórico mensal do membro (também usado pela coordenação)
    // ------------------------------------------------------------------------
    function htmlHistorico(estado, membroId, mesIso) {
        const meses = Regras.mesesComMissas(estado);
        const h = Regras.historicoMensal(estado, membroId, mesIso);
        const funcoes = Object.entries(h.porFuncao).sort((a, b) => b[1] - a[1]);
        return `
            <div class="space-y-4">
                <div>
                    <label for="historico-mes" class="rotulo">Mês</label>
                    <select id="historico-mes" class="entrada" data-ao-mudar="historico-mes" data-membro="${membroId}">
                        ${meses.map(m => `<option value="${m}" ${m === mesIso ? "selected" : ""}>${esc(UI.nomeMes(m))}</option>`).join("")}
                    </select>
                </div>
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    ${[["Escalas", h.posicoes.length], ["Presenças validadas", h.validadas], ["Faltas informadas", h.faltasInformadas], ["Faltas confirmadas", h.faltasConfirmadas]].map(([rotulo, valor]) => `
                        <div class="rounded-lg border border-slate-200 p-3"><span class="block text-[11px] font-semibold text-slate-500">${rotulo}</span><strong class="mt-1 block text-xl font-bold text-slate-900">${valor}</strong></div>`).join("")}
                </div>
                <div>
                    <p class="sobretitulo mb-2">Funções exercidas no mês</p>
                    ${funcoes.length ? `<div class="flex flex-wrap gap-2">${funcoes.map(([funcao, n]) => `<span class="inline-flex items-center gap-1.5">${UI.tagFuncao(funcao)}<span class="text-xs font-semibold text-slate-600">${n}x</span></span>`).join("")}</div>` : `<p class="text-sm text-slate-500">Nenhuma escala neste mês.</p>`}
                </div>
                ${h.posicoes.length ? `
                <ul class="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    ${h.posicoes.map(({ missa, posicao }) => `
                        <li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                            <span class="min-w-0 text-sm"><strong class="font-semibold text-slate-900">${esc(UI.dataComDia(missa.data))} · ${esc(missa.horario)}</strong> <span class="text-slate-500">${esc(titulo(missa))}</span></span>
                            <span class="flex items-center gap-2">${UI.tagFuncao(posicao.funcao)}${selo(posicao.status, posicao.status === "PENDENTE" && Estado.missaJaAconteceu(missa) ? "Falta informada" : "")}</span>
                        </li>`).join("")}
                </ul>` : ""}
            </div>`;
    }

    window.Historico = {
        abrir(estado, membroId) {
            const membro = Estado.buscarMembro(estado, membroId);
            const mes = window.DATA_SIMULADA.slice(0, 7);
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
        window.Historico.abrir(ctx.estado, alvo.dataset.id || ctx.membro.id);
    });

    // ------------------------------------------------------------------------
    // Tela
    // ------------------------------------------------------------------------
    Telas.painel = {
        titulo: "Início",
        render(ctx) {
            const minhas = Estado.minhasPosicoes(ctx.estado, ctx.membro.id);
            const futuras = minhas.filter(item => !Estado.missaJaAconteceu(item.missa));
            const confirmadas = futuras.filter(item => item.posicao.status === "CONFIRMADO").length;
            const pendentes = futuras.length - confirmadas;
            const filtradas = futuras.filter(item => filtro === "TODAS" ||
                (filtro === "CONFIRMADO" ? item.posicao.status === "CONFIRMADO" : item.posicao.status !== "CONFIRMADO"));
            const realizadas = minhas.filter(item => Estado.missaJaAconteceu(item.missa));
            const proxima = futuras[0];

            return `
                ${UI.cabecalhoTela({
                    etiqueta: `Escala de ${UI.nomeMes(window.DATA_SIMULADA.slice(0, 7))}`,
                    titulo: `Olá, ${esc(UI.primeiroNome(ctx.membro.nome))}`,
                    descricao: `${esc(ctx.papel)} · ${esc(ctx.comunidade.nomeCompleto)}`,
                    acoes: `<button type="button" class="btn btn-secundario" data-acao="abrir-historico">${icone("historico")}Meu histórico</button>
                            <a class="btn btn-primario" href="#/escala">${icone("calendario")}Escala geral</a>`
                })}

                <div class="space-y-6">
                    ${avisosRemetente(ctx)}

                    <div class="grid gap-3 ${ctx.cerimoniario ? "lg:grid-cols-2" : ""}">
                        ${cartaoFormulario(ctx)}
                        ${cartaoChamada(ctx)}
                    </div>

                    <div class="grid grid-cols-3 gap-3">
                        ${UI.indicador({ rotulo: "Próximas", valor: futuras.length, detalhe: proxima ? `Próxima: ${UI.dataCurta(proxima.missa.data)}` : "Sem missas", iconeNome: "calendario" })}
                        ${UI.indicador({ rotulo: "Confirmadas", valor: confirmadas, tom: "ok", detalhe: "Presença garantida", iconeNome: "sucesso" })}
                        ${UI.indicador({ rotulo: "Pendências", valor: pendentes, tom: pendentes ? "perigo" : "", detalhe: "Atenção necessária", iconeNome: "alerta" })}
                    </div>

                    ${pedidosRecebidos(ctx)}

                    <section>
                        <div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div class="flex items-center gap-2">
                                <h2 class="text-base font-semibold text-slate-900">Minhas próximas missas</h2>
                                ${UI.contagem(filtradas.length)}
                            </div>
                            ${UI.segmentos([["TODAS", "Todas"], ["CONFIRMADO", "Confirmadas"], ["PENDENTE", "Pendências"]], filtro, "filtrar-painel", "Filtrar minhas missas")}
                        </div>
                        ${carteira(ctx, filtradas)}
                    </section>

                    ${vagasDoGrupo(ctx)}
                    ${minhasSolicitacoes(ctx)}

                    ${realizadas.length ? UI.secao({
                        titulo: "Missas já realizadas",
                        numero: realizadas.length,
                        semEspaco: true,
                        corpo: `<ul class="divide-y divide-slate-100">${realizadas.map(({ missa, posicao }) => `
                            <li class="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                                <div class="min-w-0">
                                    <span class="block truncate text-sm font-semibold text-slate-900">${esc(titulo(missa))}</span>
                                    <span class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">${esc(descricaoMissa(missa))}${UI.tagFuncao(posicao.funcao)}</span>
                                </div>
                                ${selo(posicao.status, posicao.status === "PENDENTE" ? "Falta informada" : "")}
                            </li>`).join("")}</ul>`
                    }) : ""}
                </div>`;
        },
        depois() {
            aplicarCarteira();
            ativarGestos();
        }
    };

    // ------------------------------------------------------------------------
    // Ações: filtros e carteira
    // ------------------------------------------------------------------------
    UI.registrarAcao("filtrar-painel", alvo => {
        filtro = alvo.dataset.valor;
        indiceCarteira = 0;
        App.atualizar();
    });

    UI.registrarAcao("carteira-selecionar", alvo => {
        indiceCarteira = Number(alvo.dataset.indice) || 0;
        aplicarCarteira();
    });

    UI.registrarAcao("carteira-navegar", alvo => {
        const raiz = document.getElementById("carteira");
        const total = raiz ? Number(raiz.dataset.total) : 0;
        if (!total) return;
        indiceCarteira = (indiceCarteira + Number(alvo.dataset.delta) + total) % total;
        aplicarCarteira();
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
                                <span class="flex flex-wrap items-center gap-2"><strong class="text-sm font-semibold text-slate-900">Pedir troca ou substituição</strong>${UI.pilula("Recomendado", "espera")}</span>
                                <span class="mt-0.5 block text-xs text-slate-500">Um colega do mesmo grupo assume a sua missa.</span>
                            </span>
                            <span class="text-primaria">${icone("direita")}</span>
                        </button>
                        <button type="button" class="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-rose-300" data-acao="falta-etapa-justificativa" data-id="${local.posicao.id}">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">${icone("alerta", "h-5 w-5")}</span>
                            <span class="min-w-0 flex-1">
                                <strong class="block text-sm font-semibold text-slate-900">Não tenho substituto (informar falta)</strong>
                                <span class="mt-0.5 block text-xs text-slate-500">A vaga fica aberta para outro ${rotuloGrupo(ctx.membro)} assumir.</span>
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
                        <label for="troca-comentario" class="rotulo">Mensagem (opcional)</label>
                        <textarea id="troca-comentario" class="entrada" rows="2" placeholder="Ex.: tenho prova nesse dia"></textarea>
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
