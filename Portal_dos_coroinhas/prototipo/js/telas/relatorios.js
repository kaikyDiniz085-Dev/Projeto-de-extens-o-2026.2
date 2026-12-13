// ============================================================================
// TELA: PRÉVIAS DE IMPRESSÃO (PDF)
// Três relatórios do portal atual, em A4 paisagem:
//   escala            -> escala resumida do mês (Semana | Fim de semana),
//                        com aniversariantes e observações da folha
//   faltas-trocas     -> resumo nominal e listas de faltas e trocas
//   disponibilidades  -> respostas do formulário do mês
// O botão Imprimir usa a impressão do navegador ("Salvar como PDF").
// ============================================================================
(function () {
    "use strict";

    const { esc, icone, nomeExibicao } = UI;
    const RELATORIOS = [
        ["escala", "Escala A4"],
        ["faltas-trocas", "Faltas e trocas"],
        ["disponibilidades", "Disponibilidades"]
    ];
    let mesEscala = null;
    let mesDisponibilidade = null;

    const nomeDe = (estado, id) => {
        const membro = Estado.buscarMembro(estado, id);
        return membro ? nomeExibicao(membro.nome) : "Sem titular";
    };
    const geradoEm = () => `Gerado pelo Portal do Coroinha em ${UI.dataHora(Estado.agora())} (data simulada do protótipo).`;

    function cabecalhoFolha(ctx, titulo, subtitulo) {
        return `
            <header class="flex items-start justify-between gap-4 border-b-2 border-primaria pb-3">
                <div class="flex min-w-0 items-center gap-3">
                    ${UI.brasao(ctx.comunidade, "h-10 w-10")}
                    <div class="min-w-0">
                        <p class="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">${esc(ctx.comunidade.nomeCompleto)}</p>
                        <h1 class="text-base font-extrabold uppercase leading-tight text-primaria sm:text-lg">${esc(titulo)}</h1>
                    </div>
                </div>
                <span class="shrink-0 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-bold uppercase text-slate-600">${esc(subtitulo)}</span>
            </header>`;
    }

    function tabela(cabecalhos, linhas, larguraMinima = "min-w-[640px]") {
        return `
            <div class="rolagem-x">
                <table class="w-full ${larguraMinima} border-collapse text-left text-[11px]">
                    <thead><tr class="bg-slate-100 text-slate-600">${cabecalhos.map(c => `<th class="border border-slate-200 px-2 py-1.5 font-bold uppercase">${esc(c)}</th>`).join("")}</tr></thead>
                    <tbody>${linhas.map(l => `<tr class="quebra-evitar">${l.map(c => `<td class="border border-slate-200 px-2 py-1.5 align-top">${c}</td>`).join("")}</tr>`).join("")}</tbody>
                </table>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Escala resumida (folha A4)
    // ------------------------------------------------------------------------
    function blocoMissaFolha(estado, missa) {
        return `
            <article class="quebra-evitar rounded-md border border-slate-200 p-2">
                <div class="flex items-baseline justify-between gap-2">
                    <strong class="text-[12px] font-bold text-slate-900">${esc(UI.dataCurta(missa.data))} · ${esc(UI.DIAS_CURTOS[UI.partesData(missa.data).getDay()])} · ${esc(missa.horario)}</strong>
                    <span class="shrink-0">${UI.seloLiturgico(missa.titulo)}</span>
                </div>
                <p class="mt-0.5 text-[10px] font-semibold uppercase leading-snug text-slate-500">${esc(UI.tituloLiturgico(missa.titulo))}</p>
                <ul class="mt-1.5 grid grid-cols-1 gap-x-3 gap-y-0.5 text-[11px] min-[420px]:grid-cols-2">
                    ${missa.posicoes.map(p => `<li class="flex min-w-0 gap-1.5"><span class="w-[58px] shrink-0 font-bold text-primaria">${esc(p.funcao)}</span><span class="min-w-0 truncate ${p.status === "PENDENTE" ? "font-semibold text-rose-600" : "text-slate-800"}">${p.status === "PENDENTE" ? "VAGA" : esc(nomeDe(estado, p.membroId))}</span></li>`).join("")}
                </ul>
            </article>`;
    }

    function folhaEscala(ctx) {
        const estado = ctx.estado;
        const meses = Regras.mesesComMissas(estado);
        if (!meses.length) return { controles: "", folha: UI.vazio("Nenhuma escala publicada ainda.", "calendario") };
        if (!mesEscala || !meses.includes(mesEscala)) {
            const atual = Estado.hoje().toISOString().slice(0, 7);
            mesEscala = meses.find(m => m >= atual) || meses[meses.length - 1];
        }
        const missas = Estado.missasOrdenadas(estado).filter(m => m.data.startsWith(mesEscala));
        const fimDeSemana = missas.filter(m => [0, 6].includes(UI.partesData(m.data).getDay()));
        const semana = missas.filter(m => !fimDeSemana.includes(m));
        const coluna = (titulo, lista) => `
            <section class="min-w-0">
                <h2 class="mb-2 rounded-md bg-primaria px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white">${titulo}</h2>
                <div class="space-y-2">${lista.length ? lista.map(m => blocoMissaFolha(estado, m)).join("") : '<p class="text-[11px] text-slate-400">Sem missas.</p>'}</div>
            </section>`;
        const folha = estado.folha;

        return {
            controles: `
                <label for="imp-mes" class="sr-only">Mês da escala</label>
                <select id="imp-mes" class="entrada min-h-[40px] w-auto text-[13px]" data-ao-mudar="imprimir-mes-escala">
                    ${meses.map(m => `<option value="${m}" ${m === mesEscala ? "selected" : ""}>${esc(UI.nomeMes(m))}</option>`).join("")}
                </select>`,
            folha: `
                ${cabecalhoFolha(ctx, `Escala de coroinhas · ${UI.nomeMes(mesEscala)}`, `${missas.length} missas`)}
                <div class="mt-3 grid gap-4 md:grid-cols-2">
                    ${coluna("Semana", semana)}
                    ${coluna("Fim de semana", fimDeSemana)}
                </div>
                <div class="mt-4 grid gap-3 md:grid-cols-2">
                    <section class="quebra-evitar rounded-md border border-ambar-200 bg-ambar-50/50 p-2.5">
                        <h3 class="flex items-center gap-1.5 text-[11px] font-bold uppercase text-ambar-800">${icone("bolo", "h-3.5 w-3.5")}Aniversariantes do mês</h3>
                        ${folha.aniversariantes.length ? `<ul class="mt-1 grid grid-cols-1 gap-x-3 text-[11px] text-slate-800 min-[420px]:grid-cols-2">${folha.aniversariantes.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : '<p class="mt-1 text-[11px] text-slate-500">Nenhum aniversariante informado. Preencha em Coordenação > Gestão e folha A4.</p>'}
                    </section>
                    <section class="quebra-evitar rounded-md border border-slate-200 p-2.5">
                        <h3 class="text-[11px] font-bold uppercase text-slate-600">Observações</h3>
                        ${folha.observacoes.length ? `<ul class="mt-1 space-y-0.5 text-[11px] text-slate-800">${folha.observacoes.map(o => `<li>${esc(o)}</li>`).join("")}</ul>` : '<p class="mt-1 text-[11px] text-slate-500">Sem observações.</p>'}
                    </section>
                </div>
                <p class="mt-3 text-[10px] text-slate-400">${esc(geradoEm())}</p>`
        };
    }

    // ------------------------------------------------------------------------
    // Faltas e trocas
    // ------------------------------------------------------------------------
    const ROTULO_STATUS = {
        AGUARDANDO_COLEGA: "Aguardando colega",
        AGUARDANDO_COORDENACAO: "Aguardando coordenação",
        APROVADO: "Aprovada",
        REPROVADO: "Recusada",
        CANCELADO_POR_ACEITE: "Cancelada (outro aceitou)"
    };

    function folhaFaltasTrocas(ctx) {
        const estado = ctx.estado;
        const missaDe = id => estado.missas.find(m => m.id === id);
        const descricao = missa => missa ? `${UI.dataCurta(missa.data)} ${missa.horario} · ${UI.tituloLiturgico(missa.titulo)}` : "Missa removida";

        const resumo = estado.membros.filter(m => Estado.grupoLiturgico(m.papel)).map(m => ({
            nome: nomeExibicao(m.nome),
            informadas: estado.faltas.filter(f => f.membroId === m.id && f.tipo === "INFORMADA").length,
            confirmadas: estado.faltas.filter(f => f.membroId === m.id && f.tipo === "CONFIRMADA").length,
            pedidas: estado.trocas.filter(t => t.solicitanteId === m.id).length,
            assumidas: estado.trocas.filter(t => t.substitutoId === m.id && t.status === "APROVADO").length
        })).filter(l => l.informadas + l.confirmadas + l.pedidas + l.assumidas > 0)
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

        const kpi = (rotulo, valor) => `<div class="rounded-md border border-slate-200 p-2"><p class="text-[10px] font-bold uppercase text-slate-500">${rotulo}</p><p class="text-lg font-extrabold text-slate-900">${valor}</p></div>`;

        return {
            controles: "",
            folha: `
                ${cabecalhoFolha(ctx, "Relatório de faltas e trocas", "Acumulado")}
                <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    ${kpi("Faltas informadas", estado.faltas.filter(f => f.tipo === "INFORMADA").length)}
                    ${kpi("Faltas confirmadas", estado.faltas.filter(f => f.tipo === "CONFIRMADA").length)}
                    ${kpi("Trocas aprovadas", estado.trocas.filter(t => t.status === "APROVADO").length)}
                    ${kpi("Trocas pendentes", estado.trocas.filter(Regras.trocaAberta).length)}
                </div>
                <h2 class="mb-1.5 mt-4 text-[12px] font-bold uppercase text-primaria">Resumo nominal</h2>
                ${resumo.length ? tabela(["Membro", "Faltas informadas", "Faltas confirmadas", "Trocas pedidas", "Assumiu"],
                    resumo.map(l => [esc(l.nome), l.informadas, l.confirmadas, l.pedidas, l.assumidas]), "min-w-[520px]") : '<p class="text-[11px] text-slate-500">Sem registros.</p>'}
                <h2 class="mb-1.5 mt-4 text-[12px] font-bold uppercase text-primaria">Faltas</h2>
                ${estado.faltas.length ? tabela(["Registro", "Membro", "Missa", "Função", "Tipo", "Justificativa"],
                    estado.faltas.map(f => [
                        esc(UI.dataHora(f.registradoEm)),
                        esc(nomeDe(estado, f.membroId)),
                        esc(descricao(missaDe(f.missaId))),
                        esc(f.funcao),
                        f.tipo === "CONFIRMADA" ? "Confirmada na chamada" : (f.assumidoPorId ? `Informada (assumida por ${esc(nomeDe(estado, f.assumidoPorId))})` : "Informada"),
                        esc(f.motivo)
                    ])) : '<p class="text-[11px] text-slate-500">Nenhuma falta registrada.</p>'}
                <h2 class="mb-1.5 mt-4 text-[12px] font-bold uppercase text-primaria">Trocas e substituições</h2>
                ${estado.trocas.length ? tabela(["Pedido", "Tipo", "Solicitante", "Colega", "Missa", "Situação"],
                    estado.trocas.map(t => {
                        const origem = Estado.localizarPosicao(estado, t.posicaoOrigemId);
                        return [
                            esc(UI.dataHora(t.criadoEm)),
                            esc(t.tipo),
                            esc(nomeDe(estado, t.solicitanteId)),
                            esc(nomeDe(estado, t.substitutoId)),
                            esc(origem ? descricao(origem.missa) : "-"),
                            esc(ROTULO_STATUS[t.status] || t.status)
                        ];
                    })) : '<p class="text-[11px] text-slate-500">Nenhuma troca registrada.</p>'}
                <p class="mt-3 text-[10px] text-slate-400">${esc(geradoEm())}</p>`
        };
    }

    // ------------------------------------------------------------------------
    // Disponibilidades
    // ------------------------------------------------------------------------
    function textoResposta(estado, r) {
        if (r.escolhas) return { missas: r.escolhas.join("; "), especiais: "-", extras: "-" }; // respostas antigas
        const formulario = estado.formulario;
        const missa = id => formulario.missas.find(m => m.id === id);
        const missas = (r.missas || []).map(missa).filter(Boolean).map(m => `${UI.dataCurta(m.data)} ${m.horario}`);
        const especiais = Object.entries(r.especiais || {}).map(([id, valor]) => {
            const m = missa(id);
            return m ? `${UI.dataCurta(m.data)} ${m.horario}: ${valor}` : null;
        }).filter(Boolean);
        const extras = formulario.perguntas.map(p => {
            const valor = (r.extras || {})[p.id];
            const texto = Array.isArray(valor) ? valor.join(", ") : valor;
            return texto ? `${p.titulo} ${texto}` : null;
        }).filter(Boolean);
        return {
            missas: missas.join(", ") || "Nenhuma",
            especiais: especiais.join("; ") || "-",
            extras: extras.join("; ") || "-"
        };
    }

    function folhaDisponibilidades(ctx) {
        const estado = ctx.estado;
        const meses = [...new Set([estado.formulario.mes, ...estado.disponibilidades.map(d => d.mes)])].sort().reverse();
        if (!mesDisponibilidade || !meses.includes(mesDisponibilidade)) mesDisponibilidade = estado.formulario.mes;
        const respostas = estado.disponibilidades.filter(d => d.mes === mesDisponibilidade)
            .map(r => ({ r, nome: nomeDe(estado, r.membroId) }))
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        const faltando = estado.membros.filter(m => Estado.grupoLiturgico(m.papel) && !respostas.some(x => x.r.membroId === m.id))
            .map(m => nomeExibicao(m.nome)).sort((a, b) => a.localeCompare(b, "pt-BR"));

        return {
            controles: `
                <label for="imp-mes-disp" class="sr-only">Mês do formulário</label>
                <select id="imp-mes-disp" class="entrada min-h-[40px] w-auto text-[13px]" data-ao-mudar="imprimir-mes-disponibilidade">
                    ${meses.map(m => `<option value="${m}" ${m === mesDisponibilidade ? "selected" : ""}>${esc(UI.nomeMes(m))}</option>`).join("")}
                </select>`,
            folha: `
                ${cabecalhoFolha(ctx, `Disponibilidades · ${UI.nomeMes(mesDisponibilidade)}`, `${respostas.length} respostas`)}
                <div class="mt-3">
                    ${respostas.length ? tabela(["Membro", "Missas disponíveis", "Missas especiais", "Perguntas extras", "Observação"],
                        respostas.map(({ r, nome }) => {
                            const t = textoResposta(estado, r);
                            return [`<strong class="font-semibold">${esc(nome)}</strong>`, esc(t.missas), esc(t.especiais), esc(t.extras), esc(r.comentario || "-")];
                        }), "min-w-[720px]") : '<p class="text-[11px] text-slate-500">Nenhuma resposta para este mês.</p>'}
                </div>
                ${faltando.length ? `
                    <section class="quebra-evitar mt-4 rounded-md border border-rose-200 bg-rose-50/40 p-2.5">
                        <h3 class="text-[11px] font-bold uppercase text-rose-700">Não responderam (${faltando.length})</h3>
                        <p class="mt-1 text-[11px] leading-relaxed text-slate-700">${esc(faltando.join(", "))}</p>
                    </section>` : ""}
                <p class="mt-3 text-[10px] text-slate-400">${esc(geradoEm())}</p>`
        };
    }

    // ------------------------------------------------------------------------
    // Tela
    // ------------------------------------------------------------------------
    const MONTADORES = { "escala": folhaEscala, "faltas-trocas": folhaFaltasTrocas, "disponibilidades": folhaDisponibilidades };

    Telas.imprimir = {
        titulo: "Relatórios",
        render(ctx, parametros) {
            const tipo = MONTADORES[parametros[0]] ? parametros[0] : "escala";
            const { controles, folha } = MONTADORES[tipo](ctx);
            const abas = RELATORIOS.map(([id, rotulo]) => `
                <a href="#/imprimir/${id}" class="flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold transition ${id === tipo ? "bg-primaria text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:text-slate-900"}" ${id === tipo ? 'aria-current="page"' : ""}>${esc(rotulo)}</a>`).join("");

            return `
                <div class="nao-imprimir">
                    ${UI.cabecalhoTela({
                        etiqueta: `Coordenação · ${ctx.comunidade.nome}`,
                        titulo: "Prévia de impressão",
                        descricao: "Confira a folha e use Imprimir. No navegador, escolha \"Salvar como PDF\" e o formato A4 paisagem.",
                        acoes: `<a href="#/admin/relatorios" class="btn btn-secundario">${icone("esquerda")}Voltar</a>`
                    })}
                    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <nav class="rolagem-x -mx-4 flex gap-2 px-4 sm:mx-0 sm:px-0" aria-label="Relatórios">${abas}</nav>
                        <div class="flex items-center gap-2">
                            ${controles}
                            <button type="button" class="btn btn-primario flex-1 sm:flex-none" data-acao="imprimir-folha">${icone("impressora")}Imprimir</button>
                        </div>
                    </div>
                </div>
                <div class="rounded-xl bg-slate-200/60 p-2 sm:p-4">
                    <div id="folha-impressao" class="mx-auto w-full max-w-[297mm] rounded-md bg-white p-3 text-slate-900 shadow-sm sm:p-6">
                        ${folha}
                    </div>
                </div>`;
        }
    };

    UI.registrarAcao("imprimir-folha", () => window.print());
    UI.registrarAcao("imprimir-mes-escala", alvo => { mesEscala = alvo.value; App.atualizar(); });
    UI.registrarAcao("imprimir-mes-disponibilidade", alvo => { mesDisponibilidade = alvo.value; App.atualizar(); });
})();
