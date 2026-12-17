// ============================================================================
// TELA: ESCALA GERAL DA COMUNIDADE
// Todas as missas da comunidade ativa, com busca, filtros e vagas abertas.
// ============================================================================
(function () {
    "use strict";

    const { esc, icone, selo, nomeExibicao } = UI;
    const filtros = { busca: "", turno: "TODOS", situacao: "PROXIMAS" };

    function textoBusca(estado, missa) {
        const nomes = missa.posicoes.map(p => {
            const membro = Estado.buscarMembro(estado, p.membroId);
            return membro ? nomeExibicao(membro.nome) : "";
        });
        return UI.normalizarBusca([missa.titulo, UI.tituloLiturgico(missa.titulo), missa.diaSemana, UI.dataCurta(missa.data), ...nomes].join(" "));
    }

    function linhaPosicao(ctx, missa, posicao) {
        const membro = Estado.buscarMembro(ctx.estado, posicao.membroId);
        const eu = posicao.membroId === ctx.membro.id && !ctx.suporte;
        const vaga = posicao.status === "PENDENTE";
        let complemento = "";

        if (vaga && ctx.serveAltar && !Estado.missaJaAconteceu(missa)) {
            const verificacao = Regras.podeAssumir(ctx.estado, { missa, posicao }, ctx.membro);
            if (Regras.candidaturaPendente(ctx.estado, posicao.id, ctx.membro.id)) {
                // Pedido de vaga enviado: só o ícone de espera (rótulo acessível no title)
                complemento = `<span class="interativo icone-aguardando inline-flex items-center text-amber-600" role="img" aria-label="Aguardando aprovação da coordenação" title="Aguardando aprovação da coordenação" data-isolar-clique>${UI.iconeGiro("carregando", "h-[22px] w-[22px]")}</span>`;
            } else if (verificacao.ok) {
                complemento = `<button type="button" class="btn btn-suave btn-sm" data-acao="assumir-vaga" data-id="${posicao.id}">Assumir</button>`;
            }
        }
        if (!complemento && posicao.status !== "CONFIRMADO") {
            complemento = selo(posicao.status, vaga && Estado.missaJaAconteceu(missa) ? "Falta informada" : "");
        }

        const nomeTexto = membro ? nomeExibicao(membro.nome) : "Sem titular (consertar)";
        return `
            <li class="flex min-h-[44px] items-center gap-2.5 px-4 py-2 ${eu ? "bg-primaria-50/60" : ""}">
                <span class="w-[74px] shrink-0">${UI.tagFuncao(posicao.funcao)}</span>
                <span class="min-w-0 flex-1 truncate text-sm ${!membro ? "italic text-rose-600" : vaga ? "text-slate-400 line-through" : "text-slate-800"}" title="${esc(posicao.detalhe)}">${esc(nomeTexto)}</span>
                ${eu ? UI.marca("Você", "marca-voce") : ""}
                ${complemento ? `<span class="shrink-0">${complemento}</span>` : ""}
            </li>`;
    }

    function cartaoMissa(ctx, missa) {
        const futura = !Estado.missaJaAconteceu(missa);
        const temVaga = missa.posicoes.some(p => p.status === "PENDENTE");
        const minha = missa.posicoes.some(p => p.membroId === ctx.membro.id);
        return `
            <article class="item-escala cartao flex flex-col overflow-hidden ${futura ? "" : "opacity-75"}"
                data-texto="${esc(textoBusca(ctx.estado, missa))}"
                data-turno="${esc(missa.turno)}" data-vaga="${temVaga && futura ? 1 : 0}"
                data-minha="${minha ? 1 : 0}" data-futura="${futura ? 1 : 0}">
                <header class="flex items-start gap-3 border-b border-slate-100 p-4">
                    ${UI.blocoData(missa.data)}
                    <div class="min-w-0 flex-1">
                        <p class="text-xs font-semibold text-slate-500">${esc(missa.diaSemana)} · ${esc(missa.horario)}</p>
                        <h3 class="mt-0.5 text-[15px] font-semibold leading-snug text-slate-900">${esc(UI.tituloLiturgico(missa.titulo))}</h3>
                        <div class="mt-2 flex flex-wrap items-center gap-2">
                            ${UI.pilulaTurno(missa.turno)}
                            ${UI.seloLiturgico(missa.titulo)}
                            ${futura ? (temVaga ? UI.marca("Vaga aberta", "marca-vaga") : "") : UI.pilula("Realizada", "neutro")}
                        </div>
                    </div>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-1.5 -mt-1 text-ambar-700" data-acao="ver-liturgia" data-id="${missa.id}" aria-label="Ver dados litúrgicos" title="Prefácio e marcação do missal">${icone("livro")}</button>
                </header>
                <ul class="divide-y divide-slate-100">${missa.posicoes.map(p => linhaPosicao(ctx, missa, p)).join("")}</ul>
            </article>`;
    }

    function aplicarFiltros() {
        const termo = UI.normalizarBusca(filtros.busca);
        let visiveis = 0;
        document.querySelectorAll(".item-escala").forEach(cartao => {
            const d = cartao.dataset;
            const passaSituacao =
                (filtros.situacao === "PROXIMAS" && d.futura === "1") ||
                (filtros.situacao === "VAGAS" && d.vaga === "1") ||
                (filtros.situacao === "MINHAS" && d.minha === "1") ||
                filtros.situacao === "TODAS";
            const mostrar = passaSituacao &&
                (filtros.turno === "TODOS" || d.turno === filtros.turno) &&
                (!termo || d.texto.includes(termo));
            cartao.classList.toggle("hidden", !mostrar);
            if (mostrar) visiveis++;
        });
        const vazio = document.getElementById("escala-vazia");
        if (vazio) vazio.classList.toggle("hidden", visiveis > 0);
        const contador = document.getElementById("escala-contador");
        if (contador) contador.textContent = `${visiveis} missa(s)`;
    }

    Telas.escala = {
        titulo: "Escala geral",
        render(ctx) {
            if (filtros.situacao === "MINHAS" && !ctx.serveAltar) filtros.situacao = "PROXIMAS";
            const missas = Estado.missasOrdenadas(ctx.estado);
            const vagas = missas.filter(m => !Estado.missaJaAconteceu(m) && m.posicoes.some(p => p.status === "PENDENTE")).length;
            const turnos = [...new Set(missas.map(m => m.turno))];
            const opcoesSituacao = [
                ["PROXIMAS", "Próximas"],
                ["VAGAS", `Vagas (${vagas})`],
                ...(ctx.serveAltar ? [["MINHAS", "Minhas"]] : []),
                ["TODAS", "Todas"]
            ];

            return `
                ${UI.cabecalhoTela({
                    etiqueta: ctx.comunidade.nome,
                    titulo: "Escala geral",
                    descricao: `${esc(ctx.comunidade.nomeCompleto)} · <span id="escala-contador"></span>`
                })}

                <div class="cartao mb-5 grid gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_auto_180px] md:items-end">
                    <div>
                        <label for="escala-busca" class="rotulo">Buscar</label>
                        <div class="relative">
                            <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icone("busca")}</span>
                            <input id="escala-busca" type="search" class="entrada pl-9" placeholder="Nome, celebração ou data"
                                value="${esc(filtros.busca)}" data-ao-digitar="filtrar-escala-busca">
                        </div>
                    </div>
                    <div>
                        <span class="rotulo">Mostrar</span>
                        ${UI.segmentos(opcoesSituacao, filtros.situacao, "filtrar-escala-situacao", "Filtrar missas")}
                    </div>
                    <div>
                        <label for="escala-turno" class="rotulo">Turno</label>
                        <select id="escala-turno" class="entrada" data-ao-mudar="filtrar-escala-turno">
                            <option value="TODOS">Todos</option>
                            ${turnos.map(t => `<option value="${esc(t)}" ${filtros.turno === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
                        </select>
                    </div>
                </div>

                <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">${missas.map(m => cartaoMissa(ctx, m)).join("")}</div>
                <div id="escala-vazia" class="cartao hidden">${UI.vazio("Nenhuma missa encontrada com esses filtros.", "busca")}</div>`;
        },
        depois() {
            aplicarFiltros();
        }
    };

    UI.registrarAcao("filtrar-escala-busca", alvo => {
        filtros.busca = alvo.value;
        aplicarFiltros();
    });

    UI.registrarAcao("filtrar-escala-situacao", alvo => {
        filtros.situacao = alvo.dataset.valor;
        App.atualizar();
    });

    UI.registrarAcao("filtrar-escala-turno", alvo => {
        filtros.turno = alvo.value;
        aplicarFiltros();
    });

    UI.registrarAcao("ver-liturgia", alvo => {
        const ctx = Estado.obterContexto();
        const missa = ctx.estado.missas.find(m => m.id === alvo.dataset.id);
        UI.abrirModal({
            titulo: UI.tituloLiturgico(missa.titulo),
            subtitulo: `${esc(UI.dataComDia(missa.data))} · ${esc(missa.horario)} · ${esc(missa.turno)}`,
            corpo: `<div class="space-y-3">
                        <div class="flex items-center gap-2"><span class="text-sm font-semibold text-slate-700">Cor litúrgica:</span>${UI.seloLiturgico(missa.titulo)}</div>
                        ${UI.blocoLiturgia(missa.titulo)}
                        <p class="text-xs leading-relaxed text-slate-500">No sistema definitivo, estes dados virão da API Liturgia Diária, com fallback quando ela estiver fora do ar.</p>
                    </div>`
        });
    });

    // No card "Vagas abertas" o pedido começa num interruptor (sem texto): ao tocar,
    // ele liga (verde) e abre esta confirmação; se ela fechar sem "Aceitar", volta a
    // desligado (vermelho). Depois de aceito, a tela é redesenhada com o interruptor
    // travado em ligado (ver itemVagaAberta em js/telas/painel.js).
    UI.registrarAcao("assumir-vaga", (alvo, evento) => {
        const interruptor = alvo.closest(".interruptor-vaga");
        if (interruptor) {
            if (evento) evento.stopPropagation();
            interruptor.setAttribute("aria-checked", "true");
        }
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, alvo.dataset.id);
        const titular = Estado.buscarMembro(ctx.estado, local.posicao.membroId);
        UI.abrirModal({
            titulo: "Assumir vaga",
            corpo: `<div class="space-y-3">
                        <div class="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                            ${UI.blocoData(local.missa.data)}
                            <div class="min-w-0">
                                <strong class="block text-sm font-semibold text-slate-900">${esc(UI.tituloLiturgico(local.missa.titulo))}</strong>
                                <span class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">${esc(UI.dataComDia(local.missa.data))} · ${esc(local.missa.horario)}${UI.tagFuncao(local.posicao.funcao)}</span>
                            </div>
                        </div>
                        ${titular ? `<p class="text-sm text-slate-600">Você ficará no lugar de <strong class="font-semibold text-slate-900">${esc(nomeExibicao(titular.nome))}</strong>.</p>` : ""}
                        <p class="text-[13px] leading-relaxed text-slate-600">O pedido vai para a coordenação. A missa entra na sua escala depois da aprovação.</p>
                    </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-assumir" data-id="${local.posicao.id}">Aceitar</button>`,
            aoFechar: modal => {
                if (interruptor && interruptor.isConnected && modal.dataset.confirmado !== "sim") interruptor.setAttribute("aria-checked", "false");
            }
        });
    });

    // Ajuste 12: pedir a vaga cria um pedido que a coordenação aprova ou reprova
    UI.registrarAcao("confirmar-assumir", alvo => {
        const ctx = Estado.obterContexto();
        const resultado = Regras.candidatarVaga(ctx.estado, alvo.dataset.id, ctx.membro);
        if (resultado.ok) ctx.salvar();
        // Aceito: o interruptor do card fica ligado (a tela é redesenhada travada)
        const modal = document.getElementById("modal-ativo");
        if (modal && resultado.ok) modal.dataset.confirmado = "sim";
        UI.fecharModal();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });
})();
