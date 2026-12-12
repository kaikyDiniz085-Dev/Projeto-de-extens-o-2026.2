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
    function chipFuncao(funcao) {
        const classes = funcao === "MESTRE"
            ? "bg-primaria-50 text-primaria-900 ring-primaria-700/20"
            : "bg-slate-100 text-slate-900 ring-slate-300/70";
        return `<span class="inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[13px] font-semibold ring-1 ring-inset ${classes}">${esc(rotuloFuncao(funcao))}</span>`;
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

    function situacaoPosicao(ctx, posicao) {
        const pedidoAberto = ctx.estado.trocas.some(t => t.posicaoOrigemId === posicao.id && t.status === "AGUARDANDO_COLEGA");
        return {
            pedidoAberto,
            podeAgir: posicao.status === "CONFIRMADO" && !pedidoAberto,
            motivoBloqueio: pedidoAberto ? "Aguardando resposta do colega" : posicao.status === "PENDENTE" ? "Falta informada: vaga aberta" : "Sem ações disponíveis"
        };
    }

    function seloPresenca(posicao, pedidoAberto) {
        if (pedidoAberto) return UI.pilula("Em troca", "aviso", "troca");
        if (posicao.status === "CONFIRMADO") return UI.pilula("Confirmado", "ok", "check");
        return selo(posicao.status, "Falta informada");
    }

    // ------------------------------------------------------------------------
    // Modal de detalhes: liturgia, cor, prefácio, missal e todos os escalados
    // ------------------------------------------------------------------------
    function abrirDetalheMissa(posicaoId) {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, posicaoId);
        if (!local) return;
        const { missa, posicao } = local;
        const { pedidoAberto, podeAgir, motivoBloqueio } = situacaoPosicao(ctx, posicao);
        const escalados = missa.posicoes.map(p => {
            const membro = Estado.buscarMembro(ctx.estado, p.membroId);
            const eu = p.membroId === ctx.membro.id;
            return `
                <li class="flex min-h-[48px] items-center gap-2.5 px-3 py-2 ${eu ? "bg-primaria-50/70" : ""}">
                    <span class="w-[76px] shrink-0">${chipFuncao(p.funcao)}</span>
                    ${UI.avatar(membro && membro.nome, "h-7 w-7 text-[10px]", UI.fotoDe(membro))}
                    <span class="min-w-0 flex-1 truncate text-sm ${p.status === "PENDENTE" ? "text-slate-500 line-through" : "font-medium text-slate-900"}">${esc(membro ? nomeExibicao(membro.nome) : "Sem titular")}</span>
                    ${eu ? `<span class="shrink-0 rounded-full bg-primaria px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">você</span>` : ""}
                    ${p.status !== "CONFIRMADO" ? `<span class="shrink-0">${selo(p.status)}</span>` : ""}
                </li>`;
        }).join("");

        UI.abrirModal({
            titulo: "Detalhes da missa",
            largura: "max-w-lg",
            corpo: `
                <div class="space-y-4">
                    <div class="flex items-start gap-3">
                        ${UI.blocoData(missa.data, true)}
                        <div class="min-w-0">
                            <p class="text-[13px] font-semibold tabular-nums text-slate-700">${esc(UI.diaDaSemana(missa.data))}, ${esc(UI.dataCurta(missa.data))} · ${esc(missa.horario)} · ${esc(missa.turno)}</p>
                            <div class="mt-2 flex flex-wrap items-center gap-2">
                                ${chipFuncao(posicao.funcao)}
                                ${seloPresenca(posicao, pedidoAberto)}
                            </div>
                        </div>
                    </div>
                    <div>
                        <p class="sobretitulo mb-1.5 !text-slate-700">Celebração e cor litúrgica</p>
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h3 class="text-base font-semibold leading-snug text-slate-900">${esc(titulo(missa))}</h3>
                            ${UI.seloLiturgico(missa.titulo)}
                        </div>
                    </div>
                    ${UI.blocoLiturgia(missa.titulo)}
                    ${posicao.status !== "CONFIRMADO" ? `<p class="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-700">${esc(posicao.detalhe)}</p>` : ""}
                    <div>
                        <p class="sobretitulo mb-2 !text-slate-700">Escalados nesta missa (${missa.posicoes.length})</p>
                        <ul class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">${escalados}</ul>
                    </div>
                </div>`,
            rodape: podeAgir
                ? `<button type="button" class="btn btn-secundario" data-acao="abrir-troca" data-id="${posicao.id}">${icone("troca")}Pedir troca</button>
                   <button type="button" class="btn btn-perigo" data-acao="abrir-falta" data-id="${posicao.id}">${icone("fechar")}Recusar</button>`
                : `<span class="flex items-center text-[13px] font-medium text-slate-700 sm:mr-auto">${esc(motivoBloqueio)}</span>
                   <button type="button" class="btn btn-secundario" data-acao="fechar-modal">Fechar</button>`
        });
    }

    // ------------------------------------------------------------------------
    // Bloco 1: boas-vindas, status da disponibilidade e pendências
    // ------------------------------------------------------------------------
    function pendenciasDoMembro(ctx) {
        const lidos = dispensados(ctx);
        const meus = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        const recebidos = ctx.estado.trocas.filter(t => t.substitutoId === ctx.membro.id && t.status === "AGUARDANDO_COLEGA").length;
        const avisos = meus.filter(t => (t.status === "REPROVADO" && !lidos.includes(`RECUSA_${t.id}`)) ||
            (Regras.semRespostaHaMaisDeUmaHora(t) && !lidos.includes(`ATRASO1H_${t.id}`) &&
                !meus.some(o => o.status === "APROVADO" && o.posicaoOrigemId === t.posicaoOrigemId))).length;
        const vagas = Regras.vagasCompativeis(ctx.estado, ctx.membro).length;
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
        const [rotulo, tom, iconeStatus, detalhe] = enviada
            ? ["Enviada", "ok", "check", aberto ? `Resposta registrada · revisão até ${prazo}` : "Resposta registrada"]
            : aberto ? ["Aberta", "espera", "relogio", `Prazo: ${prazo}`]
            : ["Encerrada", "neutro", "cadeado", "Prazo encerrado"];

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
                <div class="h-1 bg-primaria" aria-hidden="true"></div>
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
                    <a href="#/disponibilidade" class="flex items-center gap-3 rounded-xl border border-borda bg-fundo/60 px-3.5 py-2.5 transition hover:border-primaria/40 md:w-[340px]" id="status-disponibilidade">
                        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primaria text-white">${icone("prancheta", "h-5 w-5")}</span>
                        <span class="min-w-0 flex-1">
                            <span class="block text-[13px] font-semibold text-slate-900">Disponibilidade de ${esc(mes)}</span>
                            <span class="block text-xs font-medium tabular-nums text-slate-700">${esc(detalhe)}</span>
                        </span>
                        ${UI.pilula(rotulo, tom, iconeStatus)}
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

    function cartaoMissa(ctx, { missa, posicao }, indice) {
        const { pedidoAberto, podeAgir, motivoBloqueio } = situacaoPosicao(ctx, posicao);
        const grupo = grupoFiltro(ctx, posicao);
        const d = dataLocal(missa.data);
        const acento = pedidoAberto ? "border-l-amber-500" : posicao.status === "CONFIRMADO" ? "border-l-primaria" : "border-l-slate-400";
        const proxima = indice === 0;
        return `
            <li class="cartao-escala" data-grupo="${grupo}" :hidden="!(filtro === 'TODAS' || filtro === '${grupo}')">
                <article class="superficie flex h-full flex-col overflow-hidden rounded-2xl border-l-4 ${acento} transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--sombra-2)] motion-reduce:transform-none">
                    <button type="button" class="flex flex-1 items-center gap-4 p-4 text-left" data-acao="detalhe-missa" data-id="${posicao.id}"
                        aria-label="${esc(`Detalhes: ${UI.diaDaSemana(missa.data)}, ${UI.dataCurta(missa.data)} às ${missa.horario}, função ${rotuloFuncao(posicao.funcao)}`)}">
                        <span class="flex w-[62px] shrink-0 flex-col items-center rounded-xl py-2 ${proxima ? "bg-primaria text-white" : "bg-primaria-50 text-primaria-900 ring-1 ring-inset ring-primaria-700/15"}" aria-hidden="true">
                            <span class="text-[11px] font-bold uppercase tracking-[0.12em]">${diaCurto(missa.data)}</span>
                            <span class="mt-0.5 text-[26px] font-bold leading-none tabular-nums">${String(d.getDate()).padStart(2, "0")}</span>
                            <span class="mt-1 text-[11px] font-bold uppercase tracking-[0.12em]">${MESES_CURTOS[d.getMonth()]}</span>
                        </span>
                        <span class="min-w-0 flex-1">
                            <span class="flex items-center justify-between gap-2">
                                <span class="font-mono text-[24px] font-semibold leading-none tabular-nums text-slate-900">${esc(missa.horario)}</span>
                                ${proxima ? `<span class="rounded-full bg-primaria-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primaria-900 ring-1 ring-inset ring-primaria-700/20">Próxima</span>` : ""}
                            </span>
                            <span class="mt-1.5 block truncate text-[13px] font-semibold text-slate-700">${esc(UI.diaDaSemana(missa.data))} · ${esc(missa.turno)}${proxima ? ` · ${esc(distancia(missa.data))}` : ""}</span>
                            <span class="mt-2 flex items-center gap-2 text-[13px] font-medium text-slate-700">Função ${chipFuncao(posicao.funcao)}</span>
                        </span>
                    </button>
                    <div class="flex min-h-[56px] items-center justify-between gap-3 border-t border-borda-suave bg-fundo/40 px-4 py-2">
                        ${seloPresenca(posicao, pedidoAberto)}
                        ${podeAgir
                            ? `<button type="button" class="btn btn-perigo btn-sm" data-acao="abrir-falta" data-id="${posicao.id}">${icone("fechar")}Recusar</button>`
                            : `<span class="truncate text-xs font-semibold text-slate-700">${esc(motivoBloqueio)}</span>`}
                    </div>
                </article>
            </li>`;
    }

    function minhasEscalas(ctx, futuras) {
        const total = { TODAS: futuras.length, CONFIRMADO: 0, PENDENTE: 0 };
        futuras.forEach(({ posicao }) => total[grupoFiltro(ctx, posicao)]++);
        const opcoes = [["TODAS", "Todas"], ["CONFIRMADO", "Confirmadas"], ["PENDENTE", "Pendências"]];
        const filtro = futuras.length ? `
            <div class="flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-inset ring-borda" role="group" aria-label="Filtrar minhas escalas" x-cloak>
                ${opcoes.map(([valor, rotulo]) => `
                <button type="button" class="min-h-[36px] rounded-md px-3 text-[13px] font-semibold transition" :class="filtro === '${valor}' ? 'bg-primaria text-white' : 'text-slate-700 hover:bg-fundo hover:text-slate-900'" :aria-pressed="filtro === '${valor}'" @click="filtro = '${valor}'">
                    ${rotulo} <span class="ml-0.5 tabular-nums opacity-80">${total[valor]}</span>
                </button>`).join("")}
            </div>` : "";

        return `
            <section id="minhas-escalas" class="scroll-mt-24" x-data="{ filtro: 'TODAS', total: ${JSON.stringify(total).replace(/"/g, "'")} }">
                <div class="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h2 class="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">Minhas escalas ${UI.contagem(futuras.length, "primaria")}</h2>
                        <p class="mt-0.5 text-[13px] font-medium text-slate-700">Em ordem de data. Toque no cartão para ver a liturgia e os escalados.</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        ${filtro}
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="abrir-historico">${icone("historico")}Histórico</button>
                        <a class="btn btn-secundario btn-sm" href="#/escala">${icone("calendario")}Escala geral</a>
                    </div>
                </div>
                ${futuras.length ? `
                <ul class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">${futuras.map((item, i) => cartaoMissa(ctx, item, i)).join("")}</ul>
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
            rotulo: "Vagas abertas para você",
            contagem: vagas.length,
            tom: "perigo",
            id: "vagas-abertas",
            descricao: `Faltas informadas por outros ${rotuloGrupo(ctx.membro)}s. Assuma se puder servir.`,
            corpo: `
                <ul class="divide-y divide-borda-suave">${vagas.map(({ missa, posicao }) => {
                    const titular = Estado.buscarMembro(ctx.estado, posicao.membroId);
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
                        <button type="button" class="btn btn-suave btn-sm shrink-0" data-acao="assumir-vaga" data-id="${posicao.id}">Assumir</button>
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
                <ul class="divide-y divide-borda-suave border-t border-borda" x-show="aberto" x-transition.opacity.duration.200ms>
                    ${realizadas.map(({ missa, posicao }) => `
                    <li class="flex items-center gap-3 px-4 py-3 sm:px-5">
                        ${colunaData(missa)}
                        <div class="flex min-w-0 flex-1 items-center gap-2">
                            <span class="font-mono text-[14px] font-semibold tabular-nums text-slate-900">${esc(missa.horario)}</span>
                            ${chipFuncao(posicao.funcao)}
                        </div>
                        ${selo(posicao.status, posicao.status === "PENDENTE" ? "Falta informada" : "")}
                    </li>`).join("")}
                </ul>
            </section>`;
    }

    // Trocas: pedidos recebidos, avisos ao remetente e pedidos enviados
    function painelTrocas(ctx) {
        const lidos = dispensados(ctx);
        const recebidos = ctx.estado.trocas.filter(t => t.substitutoId === ctx.membro.id && t.status === "AGUARDANDO_COLEGA");
        const meus = ctx.estado.trocas.filter(t => t.solicitanteId === ctx.membro.id);
        const recusas = meus.filter(t => t.status === "REPROVADO" && !lidos.includes(`RECUSA_${t.id}`));
        const atrasos = meus.filter(t => Regras.semRespostaHaMaisDeUmaHora(t) && !lidos.includes(`ATRASO1H_${t.id}`) &&
            !meus.some(o => o.status === "APROVADO" && o.posicaoOrigemId === t.posicaoOrigemId));
        const enviados = [...meus].reverse();
        if (!recebidos.length && !recusas.length && !atrasos.length && !enviados.length) return "";
        const acoes = recebidos.length + recusas.length + atrasos.length;

        const missaCurta = local => local ? `${UI.dataComDia(local.missa.data)} · ${local.missa.horario}` : "missa removida";

        const itemRecebido = troca => {
            const solicitante = Estado.buscarMembro(ctx.estado, troca.solicitanteId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            const destino = troca.posicaoDestinoId ? Estado.localizarPosicao(ctx.estado, troca.posicaoDestinoId) : null;
            const linha = (rotulo, local) => `
                <p class="flex min-w-0 items-center gap-2 text-[13px]">
                    <span class="w-[96px] shrink-0 truncate font-medium text-slate-700">${esc(rotulo)}</span>
                    <span class="min-w-0 flex-1 truncate font-semibold tabular-nums text-slate-900">${esc(missaCurta(local))}</span>
                    ${local ? chipFuncao(local.posicao.funcao) : ""}
                </p>`;
            return `
                <li class="px-4 py-3.5 sm:px-5">
                    <div class="flex items-center gap-2.5">
                        ${UI.avatar(solicitante && solicitante.nome, "h-9 w-9 text-[11px]", UI.fotoDe(solicitante))}
                        <div class="min-w-0 flex-1">
                            <p class="truncate text-sm font-semibold text-slate-900">${esc(nomeExibicao(solicitante && solicitante.nome))}</p>
                            <p class="truncate text-xs font-medium text-slate-700">${troca.tipo === "Troca" ? "Pede troca" : "Pede substituição"} · <span class="tabular-nums">${esc(UI.dataHora(troca.criadoEm))}</span></p>
                        </div>
                    </div>
                    <div class="mt-2.5 space-y-1.5 rounded-lg border border-borda bg-fundo/60 px-3 py-2">
                        ${linha("Você assume", origem)}
                        ${destino ? linha(`${UI.primeiroNome(solicitante.nome)} assume`, destino) : ""}
                    </div>
                    ${troca.comentario ? `<p class="mt-2 text-[13px] italic text-slate-700">"${esc(troca.comentario)}"</p>` : ""}
                    <div class="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="recusar-pedido" data-id="${troca.id}">Recusar</button>
                        <button type="button" class="btn btn-primario btn-sm" data-acao="aceitar-pedido" data-id="${troca.id}">${icone("check")}Aceitar</button>
                    </div>
                </li>`;
        };

        const itemAviso = (troca, tipo) => {
            const recusa = tipo === "recusa";
            const chave = `${recusa ? "RECUSA" : "ATRASO1H"}_${troca.id}`;
            const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            return `
                <li class="px-4 py-3.5 sm:px-5">
                    <div class="flex items-start gap-2.5">
                        <span class="mt-0.5 ${recusa ? "text-rose-600" : "text-amber-600"}">${icone(recusa ? "alerta" : "relogio", "h-[18px] w-[18px]")}</span>
                        <p class="min-w-0 flex-1 text-sm leading-snug text-slate-900">
                            <strong class="font-semibold">${esc(nomeExibicao(colega && colega.nome))}</strong>
                            ${recusa ? "recusou o seu pedido" : "não respondeu há mais de 1h"}
                            <span class="mt-0.5 block text-[13px] font-medium tabular-nums text-slate-700">${esc(missaCurta(origem))}${recusa && troca.motivoRecusa ? ` · Motivo: "${esc(troca.motivoRecusa)}"` : ""}</span>
                        </p>
                        <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-1.5 -mt-1" data-acao="dispensar-aviso" data-chave="${chave}" aria-label="Dispensar aviso">${icone("fechar")}</button>
                    </div>
                    <div class="mt-2.5 grid grid-cols-2 gap-2 pl-[28px] sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="dispensar-aviso" data-chave="${chave}">${recusa ? "Entendi" : "Aguardar"}</button>
                        ${origem && origem.posicao.membroId === ctx.membro.id
                            ? `<button type="button" class="btn btn-suave btn-sm" data-acao="abrir-troca" data-id="${troca.posicaoOrigemId}">Outro colega</button>`
                            : ""}
                    </div>
                </li>`;
        };

        const itemEnviado = troca => {
            const colega = Estado.buscarMembro(ctx.estado, troca.substitutoId);
            const origem = Estado.localizarPosicao(ctx.estado, troca.posicaoOrigemId);
            return `
                <li class="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div class="min-w-0 flex-1">
                        <p class="truncate text-sm text-slate-900">${esc(troca.tipo)} com <span class="font-semibold">${esc(nomeLista(colega))}</span></p>
                        <p class="truncate text-[13px] font-medium tabular-nums text-slate-700">${esc(missaCurta(origem))}</p>
                    </div>
                    <span class="shrink-0">${selo(troca.status)}</span>
                </li>`;
        };

        const grupo = (rotulo, itens) => itens ? `
            <div>
                <p class="border-b border-borda-suave bg-fundo/70 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.06em] text-slate-700 sm:px-5">${rotulo}</p>
                <ul class="divide-y divide-borda-suave">${itens}</ul>
            </div>` : "";

        return painel({
            rotulo: "Trocas e substituições",
            contagem: acoes || null,
            tom: "primaria",
            id: "painel-trocas",
            corpo: `
                <div class="divide-y divide-borda">
                    ${grupo("Pedidos para você", recebidos.map(itemRecebido).join(""))}
                    ${grupo("Avisos", recusas.map(t => itemAviso(t, "recusa")).join("") + atrasos.map(t => itemAviso(t, "atraso")).join(""))}
                    ${grupo("Enviados por você", enviados.map(itemEnviado).join(""))}
                </div>`
        });
    }

    // Avisos da coordenação (do formulário do mês)
    function painelAvisos(ctx) {
        const avisos = (ctx.estado.formulario && ctx.estado.formulario.avisos) || [];
        if (!avisos.length) return "";
        return painel({
            rotulo: "Avisos da coordenação",
            id: "painel-avisos",
            corpo: `<ul class="divide-y divide-borda-suave">${avisos.map(aviso => `
                <li class="px-4 py-3.5 sm:px-5">
                    <p class="text-sm font-semibold text-slate-900">${esc(aviso.titulo)}</p>
                    <p class="mt-1 text-[13px] leading-relaxed text-slate-700">${esc(aviso.texto)}</p>
                </li>`).join("")}</ul>`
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
                <div class="space-y-6 sm:space-y-8">
                    ${blocoBoasVindas(ctx, pendenciasDoMembro(ctx))}
                    ${minhasEscalas(ctx, futuras)}
                    ${complementares.length ? `
                    <div class="grid gap-5 lg:grid-cols-2 lg:items-start">
                        ${complementares.join("")}
                    </div>` : ""}
                </div>`;
        }
    };

    // ------------------------------------------------------------------------
    // Ações da tela
    // ------------------------------------------------------------------------
    UI.registrarAcao("detalhe-missa", alvo => abrirDetalheMissa(alvo.dataset.id));

    UI.registrarAcao("rolar-para", alvo => {
        const destino = document.getElementById(alvo.dataset.alvo);
        if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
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
