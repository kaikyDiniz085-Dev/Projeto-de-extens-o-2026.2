// ============================================================================
// COORDENAÇÃO: CONSTRUTOR DO FORMULÁRIO DE DISPONIBILIDADE
// Mesma estrutura do config_formulario.json do portal atual: mês, avisos,
// missas por categoria (domingo, sábado, semana e especiais Sim/Não),
// perguntas extras de 7 tipos, prazo com data e hora e mensagem de bloqueio.
// Estender o prazo nunca apaga as respostas já enviadas.
// ============================================================================
(function () {
    "use strict";

    const { esc, icone } = UI;

    const GRUPOS = [
        ["DOMINGO", "Domingos"],
        ["SABADO", "Sábados"],
        ["SEMANA", "Durante a semana"],
        ["ESPECIAL", "Missas especiais (Sim/Não)"]
    ];
    const ROTULO_CATEGORIA = { DOMINGO: "Domingo", SABADO: "Sábado", SEMANA: "Semana", ESPECIAL: "Especial" };

    function proximoMes(mesIso) {
        const [ano, mes] = mesIso.split("-").map(Number);
        const data = new Date(ano, mes, 1);
        return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
    }

    // ------------------------------------------------------------------------
    // Blocos da tela
    // ------------------------------------------------------------------------
    function blocoStatus(ctx) {
        const formulario = ctx.estado.formulario;
        const aberto = Regras.prazoAberto(formulario);
        const respostas = ctx.estado.disponibilidades.filter(d => d.mes === formulario.mes).length;
        const servidores = ctx.estado.membros.filter(m => Estado.grupoLiturgico(m.papel)).length;
        return `
            <section class="cartao overflow-hidden">
                <div class="h-1 bg-primaria"></div>
                <div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div class="min-w-0">
                        <p class="sobretitulo">Formulário em edição</p>
                        <h2 class="mt-1 text-lg font-bold text-slate-900">Disponibilidade de ${esc(UI.nomeMes(formulario.mes))}</h2>
                        <div class="mt-2 flex flex-wrap items-center gap-2">
                            ${aberto ? UI.pilula("Recebendo respostas", "ok", "check") : UI.pilula("Prazo encerrado", "perigo", "cadeado")}
                            ${UI.pilula(`${respostas} de ${servidores} responderam`, "neutro", "usuarios")}
                            ${UI.pilula(`${formulario.missas.length} missas`, "neutro", "calendario")}
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2 sm:flex">
                        <a href="#/disponibilidade" class="btn btn-secundario">${icone("olho")}Pré-visualizar</a>
                        <a href="#/admin/disponibilidades" class="btn btn-secundario">${icone("lista")}Respostas</a>
                    </div>
                </div>
            </section>`;
    }

    function blocoPrazo(ctx) {
        const formulario = ctx.estado.formulario;
        return UI.secao({
            titulo: "Prazo e bloqueio",
            descricao: "Para estender o prazo, basta salvar uma nova data. As respostas já enviadas são mantidas.",
            corpo: `
                <form class="space-y-4" data-ao-enviar="form-salvar-prazo">
                    <div>
                        <label for="form-prazo" class="rotulo">Data e hora limite</label>
                        <div class="flex flex-col gap-2 sm:flex-row">
                            <input id="form-prazo" type="datetime-local" class="entrada" value="${esc(formulario.prazoISO)}" required>
                            <button type="submit" class="btn btn-primario shrink-0">Salvar prazo</button>
                        </div>
                        <span class="ajuda">Atual: ${esc(UI.dataHora(formulario.prazoISO))}</span>
                    </div>
                </form>
                <form class="mt-5 space-y-2 border-t border-slate-100 pt-5" data-ao-enviar="form-salvar-bloqueio">
                    <label for="form-bloqueio" class="rotulo">Mensagem exibida após o prazo</label>
                    <textarea id="form-bloqueio" class="entrada" rows="5">${esc(formulario.mensagemBloqueio)}</textarea>
                    <div class="flex justify-end"><button type="submit" class="btn btn-secundario">Salvar mensagem</button></div>
                </form>
                <form class="mt-5 space-y-2 border-t border-slate-100 pt-5" data-ao-enviar="form-iniciar-mes">
                    <label for="form-novo-mes" class="rotulo">Iniciar formulário de outro mês</label>
                    <div class="flex flex-col gap-2 sm:flex-row">
                        <input id="form-novo-mes" type="month" class="entrada" value="${proximoMes(formulario.mes)}">
                        <button type="submit" class="btn btn-secundario shrink-0">${icone("reiniciar")}Iniciar mês</button>
                    </div>
                    <span class="ajuda">As missas são recriadas pelos horários fixos. Avisos e perguntas são mantidos para você revisar.</span>
                </form>`
        });
    }

    function blocoAvisos(ctx) {
        const avisos = ctx.estado.formulario.avisos;
        const lista = avisos.length ? `<ul class="space-y-2">${avisos.map(aviso => `
            <li class="flex items-start gap-3 rounded-lg border border-ambar-200 bg-ambar-50/60 p-3">
                <span class="mt-0.5 text-ambar-700">${icone("megafone")}</span>
                <div class="min-w-0 flex-1">
                    <strong class="block text-sm font-semibold text-slate-900">${esc(aviso.titulo)}</strong>
                    <p class="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">${esc(aviso.texto)}</p>
                </div>
                <button type="button" class="btn btn-fantasma btn-icone btn-sm text-rose-600" data-acao="form-remover-aviso" data-id="${aviso.id}" aria-label="Remover aviso">${icone("lixeira")}</button>
            </li>`).join("")}</ul>` : UI.vazio("Nenhum aviso no topo do formulário.", "megafone");
        return UI.secao({
            titulo: "Avisos",
            descricao: "Aparecem no topo do formulário, antes das missas.",
            numero: avisos.length,
            corpo: `
                ${lista}
                <form class="mt-4 space-y-3 border-t border-slate-100 pt-4" data-ao-enviar="form-adicionar-aviso">
                    <div><label for="aviso-titulo" class="rotulo">Título do aviso</label><input id="aviso-titulo" class="entrada" placeholder="Ex.: Reunião geral"></div>
                    <div><label for="aviso-texto" class="rotulo">Texto</label><textarea id="aviso-texto" class="entrada" rows="2"></textarea></div>
                    <div class="flex justify-end"><button type="submit" class="btn btn-secundario">${icone("mais")}Adicionar aviso</button></div>
                </form>`
        });
    }

    function blocoMissas(ctx) {
        const formulario = ctx.estado.formulario;
        const grupos = GRUPOS.map(([categoria, rotulo]) => {
            const missas = formulario.missas.filter(m => m.categoria === categoria);
            if (!missas.length) return "";
            return `
                <div>
                    <h3 class="flex items-center gap-2 px-4 pb-2 pt-4 text-xs font-bold uppercase tracking-wide text-slate-500 sm:px-5">${esc(rotulo)} ${UI.contagem(missas.length)}</h3>
                    <ul class="divide-y divide-slate-100 border-y border-slate-100">${missas.map(m => `
                        <li class="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                            ${UI.blocoData(m.data)}
                            <div class="min-w-0 flex-1">
                                <span class="block text-[13px] font-semibold text-slate-900">${esc(m.ordemLabel)} · ${esc(m.horario)}</span>
                                <span class="block truncate text-xs text-slate-500" title="${esc(UI.tituloLiturgico(m.liturgia))}">${esc(UI.tituloLiturgico(m.liturgia))}</span>
                            </div>
                            <span class="hidden sm:inline-flex">${UI.pilulaTurno(m.turno)}</span>
                            <button type="button" class="btn btn-fantasma btn-icone btn-sm shrink-0 text-rose-600" data-acao="form-remover-missa" data-id="${m.id}" aria-label="Remover missa de ${esc(UI.dataCurta(m.data))} ${esc(m.horario)}">${icone("lixeira")}</button>
                        </li>`).join("")}</ul>
                </div>`;
        }).join("");

        const [ano, mes] = formulario.mes.split("-").map(Number);
        const primeiroDia = `${formulario.mes}-01`;
        const ultimoDia = `${formulario.mes}-${String(new Date(ano, mes, 0).getDate()).padStart(2, "0")}`;

        return UI.secao({
            titulo: "Missas do formulário",
            descricao: "Domingos, sábados e semana viram caixas de marcar. Missas especiais viram perguntas de Sim ou Não.",
            numero: formulario.missas.length,
            semEspaco: true,
            acao: `<button type="button" class="btn btn-secundario btn-sm" data-acao="form-preencher-horarios">${icone("relogio")}Preencher pelos horários fixos</button>`,
            corpo: `
                ${grupos || UI.vazio("Nenhuma missa cadastrada neste formulário.", "calendario")}
                <form class="grid gap-3 p-4 sm:grid-cols-2 sm:p-5" data-ao-enviar="form-adicionar-missa">
                    <p class="text-sm font-semibold text-slate-900 sm:col-span-2">Adicionar missa</p>
                    <div><label for="missa-data" class="rotulo">Data</label>
                        <input id="missa-data" type="date" class="entrada" min="${primeiroDia}" max="${ultimoDia}" data-ao-mudar="form-sugerir-missa" required></div>
                    <div><label for="missa-horario" class="rotulo">Horário</label>
                        <input id="missa-horario" type="time" class="entrada" value="19:00" required></div>
                    <div><label for="missa-categoria" class="rotulo">Categoria</label>
                        <select id="missa-categoria" class="entrada" data-ao-mudar="form-categoria-missa">${Object.entries(ROTULO_CATEGORIA).map(([valor, rotulo]) => `<option value="${valor}">${rotulo}</option>`).join("")}</select></div>
                    <div><label for="missa-ordem" class="rotulo">Identificador</label>
                        <input id="missa-ordem" class="entrada" placeholder="Ex.: 2º Domingo" required></div>
                    <div class="sm:col-span-2"><label for="missa-liturgia" class="rotulo">Liturgia</label>
                        <input id="missa-liturgia" class="entrada" placeholder="Ex.: 3 DOMINGO DO ADVENTO" required>
                        <span class="ajuda">Preenchida automaticamente ao escolher a data (dados de exemplo). Na Fase 2 vem da API de liturgia.</span></div>
                    <div class="flex justify-end sm:col-span-2"><button type="submit" class="btn btn-primario w-full sm:w-auto">${icone("mais")}Adicionar</button></div>
                </form>`
        });
    }

    function blocoPerguntas(ctx) {
        const perguntas = ctx.estado.formulario.perguntas;
        const lista = perguntas.length ? `<ol class="space-y-2">${perguntas.map((p, indice) => `
            <li class="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">${indice + 1}</span>
                <div class="min-w-0 flex-1">
                    <strong class="block text-sm font-semibold text-slate-900">${esc(p.titulo)}${p.obrigatoria ? ' <span class="text-rose-600">*</span>' : ""}</strong>
                    <div class="mt-1 flex flex-wrap items-center gap-1.5">
                        ${UI.pilula(Regras.TIPOS_PERGUNTA[p.tipo] || p.tipo, "espera")}
                        ${p.obrigatoria ? UI.pilula("Obrigatória", "neutro") : UI.pilula("Opcional", "neutro")}
                    </div>
                    ${p.opcoes.length ? `<p class="mt-1.5 text-xs text-slate-500">Opções: ${esc(p.opcoes.join(" · "))}</p>` : ""}
                    ${p.ajuda ? `<p class="mt-1 text-xs text-slate-500">Ajuda: ${esc(p.ajuda)}</p>` : ""}
                </div>
                <div class="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm" data-acao="form-mover-pergunta" data-id="${p.id}" data-delta="-1" ${indice === 0 ? "disabled" : ""} aria-label="Mover para cima">${icone("acima")}</button>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm" data-acao="form-mover-pergunta" data-id="${p.id}" data-delta="1" ${indice === perguntas.length - 1 ? "disabled" : ""} aria-label="Mover para baixo">${icone("abaixo")}</button>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm text-rose-600" data-acao="form-remover-pergunta" data-id="${p.id}" aria-label="Remover pergunta">${icone("lixeira")}</button>
                </div>
            </li>`).join("")}</ol>` : UI.vazio("Nenhuma pergunta extra.", "prancheta");

        return UI.secao({
            titulo: "Perguntas extras",
            descricao: "Exibidas depois das missas, na ordem abaixo.",
            numero: perguntas.length,
            corpo: `
                ${lista}
                <form class="mt-4 space-y-3 border-t border-slate-100 pt-4" data-ao-enviar="form-adicionar-pergunta">
                    <div><label for="perg-titulo" class="rotulo">Enunciado</label><input id="perg-titulo" class="entrada" placeholder="Ex.: Pode participar do ensaio?"></div>
                    <div class="grid gap-3 sm:grid-cols-2">
                        <div><label for="perg-tipo" class="rotulo">Tipo de resposta</label>
                            <select id="perg-tipo" class="entrada" data-ao-mudar="form-tipo-pergunta">${Object.entries(Regras.TIPOS_PERGUNTA).map(([valor, rotulo]) => `<option value="${valor}">${esc(rotulo)}</option>`).join("")}</select></div>
                        <div><label for="perg-ajuda" class="rotulo">Texto de ajuda (opcional)</label><input id="perg-ajuda" class="entrada"></div>
                    </div>
                    <div id="campo-opcoes" class="hidden">
                        <label for="perg-opcoes" class="rotulo">Opções (uma por linha)</label>
                        <textarea id="perg-opcoes" class="entrada" rows="3" placeholder="Sim&#10;Não"></textarea>
                    </div>
                    <label class="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                        <input id="perg-obrigatoria" type="checkbox" class="marcador"> Resposta obrigatória
                    </label>
                    <div class="flex justify-end"><button type="submit" class="btn btn-secundario">${icone("mais")}Adicionar pergunta</button></div>
                </form>`
        });
    }

    window.AbasAdmin.formulario = ctx => `
        ${blocoStatus(ctx)}
        <div class="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
            <div class="min-w-0 space-y-5">
                ${blocoMissas(ctx)}
                ${blocoPerguntas(ctx)}
            </div>
            <div class="min-w-0 space-y-5">
                ${blocoPrazo(ctx)}
                ${blocoAvisos(ctx)}
            </div>
        </div>`;

    // ------------------------------------------------------------------------
    // Ações
    // ------------------------------------------------------------------------
    const executar = operacao => window.ExecutarAdmin(operacao);
    const valor = id => document.getElementById(id).value;

    UI.registrarAcao("form-salvar-prazo", () => executar(ctx => Regras.definirPrazo(ctx.estado, valor("form-prazo"))));
    UI.registrarAcao("form-salvar-bloqueio", () => executar(ctx => Regras.definirMensagemBloqueio(ctx.estado, valor("form-bloqueio"))));

    UI.registrarAcao("form-iniciar-mes", () => {
        const mes = valor("form-novo-mes");
        if (!mes) return;
        UI.abrirModal({
            titulo: `Iniciar formulário de ${esc(UI.nomeMes(mes))}`,
            corpo: `<p class="text-sm leading-relaxed text-slate-600">As missas atuais do formulário serão substituídas pelas missas dos horários fixos de ${esc(UI.nomeMes(mes))}. As respostas dos meses anteriores continuam guardadas. Revise o prazo depois de iniciar.</p>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="form-confirmar-mes" data-valor="${esc(mes)}">Iniciar mês</button>`
        });
    });

    UI.registrarAcao("form-confirmar-mes", alvo => {
        UI.fecharModal();
        executar(ctx => Regras.iniciarMesFormulario(ctx.estado, alvo.dataset.valor));
    });

    UI.registrarAcao("form-adicionar-aviso", () => executar(ctx => Regras.adicionarAviso(ctx.estado, valor("aviso-titulo"), valor("aviso-texto"))));
    UI.registrarAcao("form-remover-aviso", alvo => executar(ctx => Regras.removerAviso(ctx.estado, alvo.dataset.id)));

    // Ao escolher a data, sugere categoria, identificador e liturgia.
    UI.registrarAcao("form-sugerir-missa", alvo => {
        if (!alvo.value) return;
        const diaSemana = UI.partesData(alvo.value).getDay();
        const categoria = Dados.categoriaDoDia(diaSemana);
        const ordem = Math.ceil(Number(alvo.value.slice(8, 10)) / 7);
        document.getElementById("missa-categoria").value = categoria;
        document.getElementById("missa-ordem").value = Dados.rotuloOrdem(categoria, diaSemana, ordem);
        document.getElementById("missa-liturgia").value = Liturgia.tituloDaData(alvo.value, categoria === "SEMANA"
            ? `${UI.DIAS_LONGOS[diaSemana].toUpperCase()} DO TEMPO COMUM` : "DOMINGO");
    });

    UI.registrarAcao("form-categoria-missa", alvo => {
        if (alvo.value === "ESPECIAL") document.getElementById("missa-ordem").value = "Missa especial";
    });

    UI.registrarAcao("form-adicionar-missa", () => {
        executar(ctx => Regras.adicionarMissaFormulario(ctx.estado, {
            data: valor("missa-data"),
            horario: valor("missa-horario"),
            categoria: valor("missa-categoria"),
            ordemLabel: valor("missa-ordem"),
            liturgia: valor("missa-liturgia")
        }));
    });

    UI.registrarAcao("form-remover-missa", alvo => executar(ctx => Regras.removerMissaFormulario(ctx.estado, alvo.dataset.id)));
    UI.registrarAcao("form-preencher-horarios", () => executar(ctx => Regras.preencherMissasPelosHorarios(ctx.estado)));

    UI.registrarAcao("form-tipo-pergunta", alvo => {
        document.getElementById("campo-opcoes").classList.toggle("hidden", !Regras.TIPOS_COM_OPCOES.includes(alvo.value));
    });

    UI.registrarAcao("form-adicionar-pergunta", () => {
        executar(ctx => Regras.adicionarPergunta(ctx.estado, {
            titulo: valor("perg-titulo"),
            tipo: valor("perg-tipo"),
            ajuda: valor("perg-ajuda"),
            opcoes: valor("perg-opcoes"),
            obrigatoria: document.getElementById("perg-obrigatoria").checked
        }));
    });

    UI.registrarAcao("form-remover-pergunta", alvo => executar(ctx => Regras.removerPergunta(ctx.estado, alvo.dataset.id)));
    UI.registrarAcao("form-mover-pergunta", alvo => executar(ctx => Regras.moverPergunta(ctx.estado, alvo.dataset.id, Number(alvo.dataset.delta))));
})();
