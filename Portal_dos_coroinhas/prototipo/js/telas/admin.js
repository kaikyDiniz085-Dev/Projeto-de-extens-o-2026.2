// ============================================================================
// TELA: COORDENAÇÃO
// Abas equivalentes às do portal atual: validações (trocas e presenças),
// relatório geral, faltas e trocas, disponibilidade, formulário (construtor e
// prazo, em formulario-admin.js), geração da escala, gestão de papéis e folha
// A4, acessos, regras da comunidade e relatórios para impressão.
// Tudo restrito à comunidade ativa.
// ============================================================================
(function () {
    "use strict";

    const { esc, selo, nomeExibicao, icone } = UI;
    const PAPEIS = ["Coroinha", "Cerimoniário", "Coordenação / Cerimoniário", "Coordenação"];
    let abaFaltas = "faltas";
    let mesDisponibilidadeVisto = null;

    const ABAS = [
        ["validacoes", "Validações"],
        ["geral", "Relatório geral"],
        ["faltas", "Faltas e trocas"],
        ["disponibilidades", "Disponibilidade"],
        ["formulario", "Formulário"],
        ["escala", "Gerar escala"],
        ["gestao", "Gestão e folha A4"],
        ["acessos", "Acessos"],
        ["regras", "Regras"],
        ["relatorios", "Relatórios (PDF)"]
    ];

    // Abas registradas por outros arquivos (ex.: formulário)
    window.AbasAdmin = window.AbasAdmin || {};

    const nomeDe = (estado, id) => {
        const membro = Estado.buscarMembro(estado, id);
        if (membro) return nomeExibicao(membro.nome);
        return id === window.ADMIN_TECNICO_ID ? "Suporte técnico" : "Sem titular";
    };
    const descricaoMissa = missa => `${UI.tituloLiturgico(missa.titulo)} · ${UI.dataComDia(missa.data)} · ${missa.horario}`;

    function linhaMissa(missa, extra = "") {
        return `
            <div class="flex min-w-0 items-center gap-3">
                ${UI.blocoData(missa.data)}
                <div class="min-w-0">
                    <strong class="block text-sm font-semibold leading-snug text-slate-900">${esc(UI.tituloLiturgico(missa.titulo))}</strong>
                    <span class="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">${esc(UI.dataComDia(missa.data))} · ${esc(missa.horario)}${extra}</span>
                </div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: validações (chamadas, trocas pendentes e vagas)
    // ------------------------------------------------------------------------
    function abaValidacoes(ctx) {
        const estado = ctx.estado;
        const relatorios = estado.relatorios.filter(r => r.status === "PENDENTE_VALIDACAO");
        const trocas = estado.trocas.filter(Regras.trocaAberta);
        const trocasCoordenacao = trocas.filter(t => t.status === "AGUARDANDO_COORDENACAO");
        const vagas = Estado.missasOrdenadas(estado)
            .filter(m => !Estado.missaJaAconteceu(m))
            .flatMap(m => m.posicoes.filter(p => p.status === "PENDENTE").map(p => ({ missa: m, posicao: p })));

        const htmlRelatorios = relatorios.map(rel => {
            const missa = estado.missas.find(m => m.id === rel.missaId);
            const faltas = rel.itens.filter(i => !i.presente);
            return `
                <li class="space-y-3 p-4 sm:px-5">
                    ${linhaMissa(missa)}
                    <div class="space-y-1 text-xs leading-relaxed text-slate-600">
                        <p>Enviada por <strong class="font-semibold text-slate-800">${esc(nomeDe(estado, rel.cerimoniarioId))}</strong> em ${esc(UI.dataHora(rel.enviadoEm))}</p>
                        <p>Presentes: <strong class="font-semibold text-emerald-700">${rel.itens.length - faltas.length}</strong> · Faltas: <strong class="font-semibold text-rose-600">${faltas.length}</strong>${faltas.length ? ` (${esc(faltas.map(f => nomeDe(estado, f.membroId) + (f.obs ? `: ${f.obs}` : "")).join("; "))})` : ""}</p>
                        ${rel.observacao ? `<p>Observação: ${esc(rel.observacao)}</p>` : ""}
                    </div>
                    ${rel.foto ? `<img class="max-h-48 w-full rounded-lg border border-slate-200 object-cover" src="${rel.foto}" alt="Foto enviada na chamada">` : ""}
                    <div class="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-perigo btn-sm" data-acao="recusar-relatorio" data-id="${rel.id}">Recusar</button>
                        <button type="button" class="btn btn-primario btn-sm" data-acao="validar-relatorio" data-id="${rel.id}">${icone("check")}Validar chamada</button>
                    </div>
                </li>`;
        }).join("");

        const htmlTrocas = trocas.map(troca => {
            const origem = Estado.localizarPosicao(estado, troca.posicaoOrigemId);
            const atrasada = Regras.semRespostaHaMaisDeUmaHora(troca);
            const naCoordenacao = troca.status === "AGUARDANDO_COORDENACAO";
            return `
                <li class="space-y-3 p-4 sm:px-5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-sm font-semibold text-slate-900">${esc(troca.tipo)}: ${esc(nomeDe(estado, troca.solicitanteId))} <span class="text-slate-400">→</span> ${esc(nomeDe(estado, troca.substitutoId))}</span>
                        ${naCoordenacao ? UI.pilula("Aceita pelo colega", "aviso", "check") : atrasada ? UI.pilula("Sem resposta (+1h)", "aviso", "relogio") : UI.pilula("Aguardando colega", "espera")}
                    </div>
                    ${origem ? linhaMissa(origem.missa, UI.tagFuncao(origem.posicao.funcao)) : ""}
                    <p class="text-xs text-slate-500">Pedido em ${esc(UI.dataHora(troca.criadoEm))}${troca.comentario ? ` · <span class="font-semibold text-slate-600">Motivo:</span> ${esc(troca.comentario)}` : ""}</p>
                    <div class="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="admin-recusar-troca" data-id="${troca.id}">Reprovar</button>
                        ${naCoordenacao
                            ? `<button type="button" class="btn btn-primario btn-sm" data-acao="admin-aprovar-troca" data-id="${troca.id}">${icone("check")}Aprovar</button>`
                            : `<span class="flex items-center text-xs font-medium text-slate-500 sm:order-first sm:mr-auto">Aprovação liberada após o aceite do colega</span>`}
                    </div>
                </li>`;
        }).join("");

        // Pedidos de vaga aberta (Ajuste 12): só entram na escala com a aprovação da coordenação
        const candidaturas = Regras.listaCandidaturas(estado).filter(c => c.status === "AGUARDANDO_COORDENACAO");
        const htmlCandidaturas = candidaturas.map(c => {
            const local = Estado.localizarPosicao(estado, c.posicaoId);
            return `
                <li class="space-y-3 p-4 sm:px-5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-sm font-semibold text-slate-900">${esc(nomeDe(estado, c.membroId))}${c.titularId ? ` <span class="font-normal text-slate-500">no lugar de</span> ${esc(nomeDe(estado, c.titularId))}` : ""}</span>
                        ${UI.pilula("Aguardando coordenação", "aviso", "relogio")}
                    </div>
                    ${local ? linhaMissa(local.missa, UI.tagFuncao(local.posicao.funcao)) : ""}
                    <p class="text-xs text-slate-500">Pedido em ${esc(UI.dataHora(c.criadoEm))}</p>
                    <div class="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                        <button type="button" class="btn btn-secundario btn-sm" data-acao="admin-reprovar-vaga" data-id="${c.id}">Reprovar</button>
                        <button type="button" class="btn btn-primario btn-sm" data-acao="admin-aprovar-vaga" data-id="${c.id}">${icone("check")}Aprovar</button>
                    </div>
                </li>`;
        }).join("");

        const htmlVagas = vagas.map(({ missa, posicao }) => `
            <li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div class="min-w-0">
                    ${linhaMissa(missa, UI.tagFuncao(posicao.funcao))}
                    <p class="mt-1.5 text-xs text-slate-500">${esc(posicao.detalhe)}</p>
                </div>
                <button type="button" class="btn btn-suave btn-sm shrink-0" data-acao="abrir-designar" data-id="${posicao.id}">Designar substituto</button>
            </li>`).join("");

        return `
            <div class="grid grid-cols-3 gap-3">
                ${UI.indicador({ rotulo: "Chamadas", valor: relatorios.length, tom: relatorios.length ? "perigo" : "", detalhe: "Aguardando validação", iconeNome: "chamada" })}
                ${UI.indicador({ rotulo: "Pedidos", valor: trocasCoordenacao.length + candidaturas.length, tom: trocasCoordenacao.length + candidaturas.length ? "perigo" : "", detalhe: "Trocas e vagas aguardando a coordenação", iconeNome: "troca" })}
                ${UI.indicador({ rotulo: "Vagas", valor: vagas.length, tom: vagas.length ? "perigo" : "", detalhe: "Nas próximas missas", iconeNome: "alerta" })}
            </div>
            <div class="mt-5 grid gap-5 xl:grid-cols-2 xl:items-start">
                <div class="space-y-5">
                    ${UI.secao({ titulo: "Chamadas aguardando validação", numero: relatorios.length, tomNumero: relatorios.length ? "perigo" : "neutro", semEspaco: true,
                        corpo: htmlRelatorios ? `<ul class="divide-y divide-slate-100">${htmlRelatorios}</ul>` : UI.vazio("Nenhuma chamada pendente. Entre como cerimoniário e registre uma chamada para testar.", "chamada") })}
                    ${UI.secao({ titulo: "Trocas e substituições aguardando", numero: trocas.length, semEspaco: true,
                        descricao: "O colega aceita primeiro; a escala só muda depois da aprovação da coordenação. Pedidos ainda sem resposta do colega podem ser reprovados.",
                        corpo: htmlTrocas ? `<ul class="divide-y divide-slate-100">${htmlTrocas}</ul>` : UI.vazio("Nenhuma troca aguardando resposta.", "troca") })}
                </div>
                <div class="space-y-5">
                    ${UI.secao({ titulo: "Pedidos de vaga aguardando", numero: candidaturas.length, tomNumero: candidaturas.length ? "perigo" : "neutro", semEspaco: true,
                        descricao: "Membros que pediram uma vaga aberta. A missa só entra na escala deles depois da aprovação.",
                        corpo: htmlCandidaturas ? `<ul class="divide-y divide-slate-100">${htmlCandidaturas}</ul>` : UI.vazio("Nenhum pedido de vaga aguardando.", "usuario") })}
                    ${UI.secao({ titulo: "Vagas abertas nas próximas missas", numero: vagas.length, tomNumero: vagas.length ? "perigo" : "neutro", semEspaco: true,
                        corpo: htmlVagas ? `<ul class="divide-y divide-slate-100">${htmlVagas}</ul>` : UI.vazio("Todas as posições estão preenchidas.", "sucesso") })}
                </div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: relatório geral
    // ------------------------------------------------------------------------
    function barras(itens, maximo) {
        return `<div class="space-y-2.5">${itens.map(([rotulo, valor]) => `
            <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[180px_minmax(0,1fr)_32px]">
                <span class="truncate text-[13px] text-slate-700" title="${esc(rotulo)}">${esc(rotulo)}</span>
                <span class="text-right text-[13px] font-semibold text-slate-900 sm:order-last">${valor}</span>
                <div class="col-span-2 h-2 overflow-hidden rounded-full bg-slate-100 sm:col-span-1"><div class="h-full rounded-full bg-primaria" style="width:${maximo ? Math.round((valor / maximo) * 100) : 0}%"></div></div>
            </div>`).join("")}</div>`;
    }

    function abaGeral(ctx) {
        const estado = ctx.estado;
        const posicoes = estado.missas.flatMap(m => m.posicoes);
        const preenchidas = posicoes.filter(p => p.membroId && p.status !== "PENDENTE").length;
        const cobertura = posicoes.length ? Math.round((preenchidas / posicoes.length) * 100) : 100;
        const vagas = posicoes.filter(p => p.status === "PENDENTE").length;
        const contarPapel = papel => estado.membros.filter(m => m.papel === papel).length;

        const carga = {};
        const funcoes = {};
        const turnos = {};
        estado.missas.forEach(m => { turnos[m.turno] = (turnos[m.turno] || 0) + 1; });
        posicoes.forEach(p => {
            if (p.membroId) carga[p.membroId] = (carga[p.membroId] || 0) + 1;
            funcoes[p.funcao] = (funcoes[p.funcao] || 0) + 1;
        });
        const ranking = estado.membros
            .filter(m => Estado.grupoLiturgico(m.papel))
            .map(m => [nomeExibicao(m.nome), carga[m.id] || 0])
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"));
        const maiorCarga = ranking.length ? ranking[0][1] : 0;
        const listaFuncoes = Object.entries(funcoes).sort((a, b) => b[1] - a[1]);
        const listaTurnos = Object.entries(turnos);

        return `
            <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                ${UI.indicador({ rotulo: "Membros", valor: estado.membros.length, iconeNome: "usuarios" })}
                ${UI.indicador({ rotulo: "Missas", valor: estado.missas.length, iconeNome: "calendario" })}
                ${UI.indicador({ rotulo: "Cobertura", valor: `${cobertura}%`, tom: "ok", iconeNome: "sucesso" })}
                ${UI.indicador({ rotulo: "Vagas abertas", valor: vagas, tom: vagas ? "perigo" : "", iconeNome: "alerta" })}
                ${UI.indicador({ rotulo: "Faltas", valor: estado.faltas.length, iconeNome: "historico" })}
                ${UI.indicador({ rotulo: "Trocas", valor: estado.trocas.length, iconeNome: "troca" })}
            </div>
            <div class="mt-5 grid gap-5 xl:grid-cols-2 xl:items-start">
                <div class="space-y-5">
                    ${UI.secao({ titulo: "Membros por papel", corpo: barras(PAPEIS.map(p => [p, contarPapel(p)]), estado.membros.length) })}
                    ${UI.secao({ titulo: "Posições litúrgicas", corpo: barras(listaFuncoes, listaFuncoes.length ? listaFuncoes[0][1] : 0) })}
                    ${UI.secao({ titulo: "Missas por turno", corpo: barras(listaTurnos, Math.max(0, ...listaTurnos.map(t => t[1]))) })}
                </div>
                ${UI.secao({ titulo: "Carga por membro", descricao: `Teto da comunidade: ${estado.regras.tetoMensal} serviços por mês.`,
                    corpo: ranking.length ? barras(ranking, maiorCarga) : UI.vazio("Sem membros que servem no altar.") })}
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: faltas e trocas
    // ------------------------------------------------------------------------
    function resumoNominal(estado) {
        const linhas = estado.membros.filter(m => Estado.grupoLiturgico(m.papel)).map(m => ({
            membro: m,
            informadas: estado.faltas.filter(f => f.membroId === m.id && f.tipo === "INFORMADA").length,
            confirmadas: estado.faltas.filter(f => f.membroId === m.id && f.tipo === "CONFIRMADA").length,
            pedidas: estado.trocas.filter(t => t.solicitanteId === m.id).length,
            assumidas: estado.trocas.filter(t => t.substitutoId === m.id && t.status === "APROVADO").length
        })).filter(l => l.informadas + l.confirmadas + l.pedidas + l.assumidas > 0);
        if (!linhas.length) return UI.vazio("Nenhum registro de falta ou troca até agora.", "historico");
        return `
            <div class="rolagem-x">
                <table class="w-full min-w-[520px] text-left text-sm">
                    <thead class="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr><th class="px-4 py-2.5 sm:px-5">Membro</th><th class="px-3 py-2.5 text-center">Faltas informadas</th><th class="px-3 py-2.5 text-center">Faltas confirmadas</th><th class="px-3 py-2.5 text-center">Trocas pedidas</th><th class="px-3 py-2.5 text-center">Assumiu</th></tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        ${linhas.map(l => `<tr>
                            <td class="px-4 py-2.5 font-medium text-slate-900 sm:px-5">${esc(nomeExibicao(l.membro.nome))}</td>
                            <td class="px-3 py-2.5 text-center">${l.informadas}</td>
                            <td class="px-3 py-2.5 text-center ${l.confirmadas ? "font-semibold text-rose-600" : ""}">${l.confirmadas}</td>
                            <td class="px-3 py-2.5 text-center">${l.pedidas}</td>
                            <td class="px-3 py-2.5 text-center">${l.assumidas}</td>
                        </tr>`).join("")}
                    </tbody>
                </table>
            </div>`;
    }

    function abaFaltasTrocas(ctx) {
        const estado = ctx.estado;
        let conteudo;
        if (abaFaltas === "faltas") {
            conteudo = estado.faltas.length ? `<ul class="divide-y divide-slate-100">${[...estado.faltas].reverse().map(falta => {
                const missa = estado.missas.find(m => m.id === falta.missaId);
                return `
                    <li class="space-y-1.5 px-4 py-3.5 sm:px-5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-sm font-semibold text-slate-900">${esc(nomeDe(estado, falta.membroId))}</span>
                            ${falta.tipo === "CONFIRMADA" ? UI.pilula("Confirmada na chamada", "perigo") : UI.pilula(falta.assumidoPorId ? "Informada · vaga assumida" : falta.membroId === ctx.membro.id ? "Informada por você" : "Informada pelo membro", "aviso")}
                        </div>
                        <p class="text-xs text-slate-500">${missa ? esc(descricaoMissa(missa)) : "Missa removida"} · ${esc(falta.funcao)}</p>
                        <p class="text-xs text-slate-600">Justificativa: "${esc(falta.motivo)}" · ${esc(UI.dataHora(falta.registradoEm))}${falta.assumidoPorId ? ` · assumida por ${esc(nomeDe(estado, falta.assumidoPorId))}` : ""}</p>
                    </li>`;
            }).join("")}</ul>` : UI.vazio("Nenhuma falta registrada.", "historico");
        } else {
            conteudo = estado.trocas.length ? `<ul class="divide-y divide-slate-100">${[...estado.trocas].reverse().map(troca => {
                const origem = Estado.localizarPosicao(estado, troca.posicaoOrigemId);
                return `
                    <li class="space-y-1.5 px-4 py-3.5 sm:px-5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-sm font-semibold text-slate-900">${esc(troca.tipo)}: ${esc(nomeDe(estado, troca.solicitanteId))} <span class="text-slate-400">→</span> ${esc(nomeDe(estado, troca.substitutoId))}</span>
                            ${selo(troca.status)}
                        </div>
                        <p class="text-xs text-slate-500">${origem ? esc(descricaoMissa(origem.missa)) : ""}</p>
                        <p class="text-xs text-slate-500">Pedido em ${esc(UI.dataHora(troca.criadoEm))}${troca.decididoEm ? ` · decidido por ${esc(nomeDe(estado, troca.decididoPorId))} em ${esc(UI.dataHora(troca.decididoEm))}` : ""}</p>
                        ${troca.comentario ? `<p class="text-xs text-slate-600">Motivo: "${esc(troca.comentario)}"</p>` : ""}
                        ${troca.motivoRecusa ? `<p class="text-xs text-rose-600">Recusa: ${esc(troca.motivoRecusa)}</p>` : ""}
                    </li>`;
            }).join("")}</ul>` : UI.vazio("Nenhuma troca registrada.", "troca");
        }
        return `
            <div class="space-y-5">
                ${UI.secao({ titulo: "Resumo nominal", descricao: "Faltas e trocas por membro.", semEspaco: true,
                    acao: `<a href="#/imprimir/faltas-trocas" class="btn btn-secundario btn-sm">${icone("impressora")}Exportar PDF</a>`,
                    corpo: resumoNominal(estado) })}
                <section class="cartao overflow-hidden">
                    <div class="border-b border-slate-100 p-3 sm:px-5">
                        ${UI.segmentos([["faltas", `Faltas (${estado.faltas.length})`], ["trocas", `Trocas (${estado.trocas.length})`]], abaFaltas, "subaba-faltas", "Alternar lista")}
                    </div>
                    ${conteudo}
                </section>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: disponibilidade (respostas do formulário)
    // ------------------------------------------------------------------------
    function descreverResposta(estado, r) {
        if (r.escolhas) return r.escolhas.map(e => `<li>${esc(e)}</li>`).join(""); // respostas antigas (texto)
        const formulario = estado.formulario;
        const missas = (r.missas || []).map(id => formulario.missas.find(m => m.id === id)).filter(Boolean);
        const especiais = Object.entries(r.especiais || {}).map(([id, valor]) => {
            const missa = formulario.missas.find(m => m.id === id);
            return missa ? `${UI.tituloLiturgico(missa.liturgia)} (${UI.dataCurta(missa.data)}): ${valor}` : null;
        }).filter(Boolean);
        const extras = formulario.perguntas.map(p => {
            const valor = (r.extras || {})[p.id];
            const texto = Array.isArray(valor) ? valor.join(", ") : valor;
            return texto ? `${p.titulo} ${texto}` : null;
        }).filter(Boolean);
        return [
            ...missas.map(m => `<li>${esc(`${m.ordemLabel} ${UI.dataCurta(m.data)} · ${m.turno} ${m.horario}`)}</li>`),
            ...especiais.map(e => `<li class="text-ambar-800">${esc(e)}</li>`),
            ...extras.map(e => `<li class="text-slate-500">${esc(e)}</li>`)
        ].join("") || `<li class="text-slate-400">Nenhuma missa marcada</li>`;
    }

    function abaDisponibilidades(ctx) {
        const estado = ctx.estado;
        const meses = [...new Set([estado.formulario.mes, ...estado.disponibilidades.map(d => d.mes)])].sort().reverse();
        if (!mesDisponibilidadeVisto || !meses.includes(mesDisponibilidadeVisto)) mesDisponibilidadeVisto = estado.formulario.mes;
        const respostas = estado.disponibilidades.filter(d => d.mes === mesDisponibilidadeVisto);
        const servidores = estado.membros.filter(m => Estado.grupoLiturgico(m.papel));
        const faltando = servidores.filter(m => !respostas.some(r => r.membroId === m.id));
        const mesAtual = mesDisponibilidadeVisto === estado.formulario.mes;

        return `
            <div class="cartao mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between">
                <div class="sm:w-64">
                    <label for="disp-mes" class="rotulo">Mês</label>
                    <select id="disp-mes" class="entrada" data-ao-mudar="mudar-mes-disponibilidade">
                        ${meses.map(m => `<option value="${m}" ${m === mesDisponibilidadeVisto ? "selected" : ""}>${esc(UI.nomeMes(m))}</option>`).join("")}
                    </select>
                </div>
                <div class="flex flex-wrap gap-2">
                    <a href="#/disponibilidade" class="btn btn-secundario">${icone("olho")}Ver formulário</a>
                    <a href="#/imprimir/disponibilidades" class="btn btn-secundario">${icone("impressora")}Exportar PDF</a>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
                ${UI.indicador({ rotulo: "Responderam", valor: respostas.length, tom: "ok", iconeNome: "sucesso" })}
                ${UI.indicador({ rotulo: "Ainda não responderam", valor: faltando.length, tom: faltando.length ? "perigo" : "", iconeNome: "relogio" })}
            </div>
            ${mesAtual ? `<div class="mt-5">${UI.alerta(Regras.prazoAberto(estado.formulario) ? "info" : "aviso", `Prazo do formulário: <strong class="font-semibold">${esc(UI.dataHora(estado.formulario.prazoISO))}</strong> (${Regras.prazoAberto(estado.formulario) ? "aberto" : "encerrado"}). Para estender sem perder respostas, use a aba <a class="font-semibold underline" href="#/admin/formulario">Formulário</a>.`)}</div>` : ""}
            <div class="mt-5 space-y-5">
                ${UI.secao({ titulo: "Respostas recebidas", numero: respostas.length, semEspaco: true,
                    corpo: respostas.length ? `<ul class="divide-y divide-slate-100">${respostas.map(r => `
                        <li class="space-y-2 px-4 py-3.5 sm:px-5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="text-sm font-semibold text-slate-900">${esc(nomeDe(estado, r.membroId))}</span>
                                <span class="text-xs text-slate-400">Enviada em ${esc(UI.dataHora(r.enviadoEm))}</span>
                            </div>
                            <ul class="grid gap-x-4 gap-y-0.5 text-xs text-slate-700 sm:grid-cols-2">${descreverResposta(estado, r)}</ul>
                            ${r.comentario ? `<p class="text-xs text-slate-500">Observação: ${esc(r.comentario)}</p>` : ""}
                        </li>`).join("")}</ul>` : UI.vazio("Nenhuma resposta para este mês ainda.", "prancheta") })}
                ${faltando.length ? UI.secao({ titulo: "Quem ainda não respondeu", numero: faltando.length,
                    corpo: `<div class="flex flex-wrap gap-1.5">${faltando.map(m => `<span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">${esc(nomeExibicao(m.nome))}</span>`).join("")}</div>` }) : ""}
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: gerar escala (motor + mesa de revisão)
    // ------------------------------------------------------------------------
    function opcoesTitular(estado, posicao) {
        const regras = estado.regras;
        const grupo = posicao.funcao === "MESTRE" ? "cerimoniario" : "coroinha";
        const elegiveis = estado.membros
            .filter(m => !regras.mestreExclusivoCerimoniario ? Estado.grupoLiturgico(m.papel) : Estado.grupoLiturgico(m.papel) === grupo)
            .sort((a, b) => nomeExibicao(a.nome).localeCompare(nomeExibicao(b.nome), "pt-BR"));
        return `<option value="">Sem titular (consertar)</option>` + elegiveis.map(m =>
            `<option value="${m.id}" ${m.id === posicao.membroId ? "selected" : ""}>${esc(nomeExibicao(m.nome))}</option>`).join("");
    }

    function abaGerarEscala(ctx) {
        const estado = ctx.estado;
        const regras = estado.regras;
        const formulario = estado.formulario;
        const rascunho = estado.rascunho;
        const funcoes = regras.funcoes.map(f => `${f.quantidade}x ${f.nome}`).join(", ");

        if (!rascunho) {
            const jaPublicadas = estado.missas.filter(m => m.data.startsWith(formulario.mes)).length;
            const respostas = estado.disponibilidades.filter(d => d.mes === formulario.mes).length;
            const regra = texto => `<li class="flex gap-2.5"><span class="mt-0.5 text-primaria">${icone("check", "h-4 w-4")}</span><span>${texto}</span></li>`;
            return UI.secao({
                titulo: `Gerar escala de ${esc(UI.nomeMes(formulario.mes))}`,
                descricao: "O motor monta um rascunho com as regras desta comunidade. Nada é publicado antes da sua revisão.",
                corpo: `
                    <ul class="space-y-2 text-sm text-slate-700">
                        ${regra(`${formulario.missas.length} missas do formulário de ${esc(UI.nomeMes(formulario.mes))}`)}
                        ${regra(`Posições por missa: ${esc(funcoes)}`)}
                        ${regra(`Teto de ${regras.tetoMensal} serviços por membro no mês`)}
                        ${regra(regras.mestreExclusivoCerimoniario ? "Mestre só para cerimoniários; demais funções para coroinhas" : "Qualquer membro do altar pode ocupar qualquer função")}
                        ${regra("Ninguém é escalado duas vezes no mesmo dia; missas de semana são preenchidas primeiro")}
                        ${regra(`Disponibilidades respondidas: ${respostas}. No protótipo, quem não respondeu é considerado disponível.`)}
                    </ul>
                    ${jaPublicadas ? `<div class="mt-4">${UI.alerta("aviso", `Já existem ${jaPublicadas} missas publicadas neste mês. Publicar um novo rascunho substitui essas missas.`)}</div>` : ""}
                    <button type="button" class="btn btn-primario mt-5 w-full sm:w-auto" data-acao="gerar-rascunho">${icone("varinha")}Gerar rascunho</button>`
            });
        }

        const semTitular = rascunho.missas.reduce((total, m) => total + m.posicoes.filter(p => !p.membroId).length, 0);
        const cartoes = rascunho.missas.map(missa => {
            const incompleta = missa.posicoes.some(p => !p.membroId);
            return `
                <article class="cartao overflow-hidden ${incompleta ? "ring-1 ring-rose-200" : ""}">
                    <header class="flex items-start gap-3 border-b border-slate-100 p-4">
                        ${UI.blocoData(missa.data)}
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-semibold text-slate-500">${esc(UI.diaDaSemana(missa.data))} · ${esc(missa.horario)}</p>
                            <h3 class="mt-0.5 text-sm font-semibold leading-snug text-slate-900">${esc(UI.tituloLiturgico(missa.titulo))}</h3>
                            <div class="mt-1.5">${UI.seloLiturgico(missa.titulo)}</div>
                        </div>
                    </header>
                    <div class="space-y-2 p-4">
                        ${missa.posicoes.map(posicao => `
                            <div class="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-2">
                                <label for="r-${posicao.id}" class="flex flex-col items-start gap-0.5">${UI.tagFuncao(posicao.funcao)}${posicao.membroId ? "" : '<span class="text-[10px] font-bold uppercase text-rose-600">ajustar</span>'}</label>
                                <select id="r-${posicao.id}" class="entrada min-h-[38px] text-[13px] ${posicao.membroId ? "" : "border-rose-300 bg-rose-50/50"}" data-ao-mudar="alterar-titular-rascunho" data-id="${posicao.id}">${opcoesTitular(estado, posicao)}</select>
                            </div>`).join("")}
                    </div>
                </article>`;
        }).join("");

        return `
            ${UI.secao({
                titulo: `Rascunho de ${esc(UI.nomeMes(rascunho.mes))}`,
                descricao: `Gerado em ${esc(UI.dataHora(rascunho.geradoEm))} com ${rascunho.respostasConsideradas} resposta(s) de disponibilidade. Revise e ajuste antes de publicar.`,
                acao: semTitular ? UI.pilula(`${semTitular} para ajustar`, "perigo") : UI.pilula("Completo", "ok", "check"),
                corpo: `<div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <button type="button" class="btn btn-secundario" data-acao="descartar-rascunho">${icone("lixeira")}Descartar</button>
                            <button type="button" class="btn btn-secundario" data-acao="gerar-rascunho">${icone("reiniciar")}Gerar de novo</button>
                            <button type="button" class="btn btn-primario" data-acao="publicar-rascunho">Publicar escala</button>
                        </div>`
            })}
            <div class="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">${cartoes}</div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: gestão de papéis e folha A4
    // ------------------------------------------------------------------------
    function abaGestao(ctx) {
        const estado = ctx.estado;
        const membros = [...estado.membros].sort((a, b) => nomeExibicao(a.nome).localeCompare(nomeExibicao(b.nome), "pt-BR"));
        const linhas = membros.map(m => {
            const eu = m.id === ctx.membro.id;
            return `
                <li class="item-gestao flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-5" data-texto="${esc(UI.normalizarBusca(m.nome))}">
                    <div class="flex min-w-0 flex-1 items-center gap-3">
                        ${UI.avatar(m.nome, "h-8 w-8 text-[11px]", UI.fotoDe(m))}
                        <span class="min-w-0 truncate text-sm font-medium text-slate-900">${esc(nomeExibicao(m.nome))}</span>
                        ${eu ? UI.marca("Você", "marca-voce") : ""}
                        ${m.teste ? UI.pilula("Teste", "teste") : ""}
                    </div>
                    <div class="flex gap-2">
                        <select class="entrada min-h-[38px] text-[13px] sm:w-60" aria-label="Papel de ${esc(nomeExibicao(m.nome))}" data-ao-mudar="alterar-papel" data-id="${m.id}" ${eu ? "disabled" : ""}>
                            ${PAPEIS.map(p => `<option value="${p}" ${p === m.papel ? "selected" : ""}>${esc(p)}</option>`).join("")}
                        </select>
                        <button type="button" class="btn btn-secundario btn-icone btn-sm h-[38px] w-[38px]" data-acao="abrir-ficha" data-id="${m.id}" aria-label="Ficha cadastral de ${esc(nomeExibicao(m.nome))}" title="Ficha cadastral">${icone("ficha")}</button>
                        <button type="button" class="btn btn-secundario btn-icone btn-sm h-[38px] w-[38px]" data-acao="abrir-historico" data-id="${m.id}" aria-label="Histórico mensal de ${esc(nomeExibicao(m.nome))}" title="Histórico mensal">${icone("historico")}</button>
                    </div>
                </li>`;
        }).join("");

        return `
            <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
                ${UI.secao({
                    titulo: "Gestão de membros e papéis",
                    descricao: "O papel define o grupo de troca e as funções no altar. Coordenação exclusiva não serve no altar.",
                    numero: membros.length,
                    semEspaco: true,
                    corpo: `
                        <div class="border-b border-slate-100 p-3 sm:px-5">
                            <div class="relative">
                                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icone("busca")}</span>
                                <input type="search" class="entrada pl-9" placeholder="Buscar membro" aria-label="Buscar membro" data-ao-digitar="buscar-gestao">
                            </div>
                        </div>
                        <ul class="divide-y divide-slate-100">${linhas}</ul>`
                })}
                <div class="space-y-5">
                    ${UI.secao({
                        titulo: "Folha A4 resumida",
                        descricao: "Informações impressas junto com a escala do mês.",
                        corpo: `
                            <form class="space-y-4" data-ao-enviar="salvar-folha">
                                <div>
                                    <label for="folha-aniversariantes" class="rotulo flex items-center gap-1.5">${icone("bolo", "h-4 w-4 text-ambar-700")}Aniversariantes do mês</label>
                                    <textarea id="folha-aniversariantes" class="entrada" rows="4" placeholder="Um por linha. Ex.: NOME 12/11">${esc(estado.folha.aniversariantes.join("\n"))}</textarea>
                                </div>
                                <div>
                                    <label for="folha-observacoes" class="rotulo">Observações da folha</label>
                                    <textarea id="folha-observacoes" class="entrada" rows="3" placeholder="Uma por linha. Ex.: 25/10 · FESTEJOS DE SÃO JUDAS TADEU">${esc(estado.folha.observacoes.join("\n"))}</textarea>
                                </div>
                                <div class="flex flex-col gap-2 sm:flex-row">
                                    <button type="submit" class="btn btn-primario flex-1">Salvar</button>
                                    <a href="#/imprimir/escala" class="btn btn-secundario flex-1">${icone("impressora")}Ver folha A4</a>
                                </div>
                            </form>`
                    })}
                </div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: acessos (senhas visíveis para a coordenação)
    // ------------------------------------------------------------------------
    // Senha simulada e estável por membro (no sistema real: cifrada no banco).
    function senhaSimulada(semente) {
        const letras = "abcdefghjkmnpqrstuvwxyz23456789";
        let valor = 0;
        for (const c of semente) valor = (valor * 33 + c.charCodeAt(0)) >>> 0;
        let senha = "";
        for (let i = 0; i < 8; i++) {
            valor = (valor * 1103515245 + 12345) >>> 0;
            senha += letras[valor % letras.length];
        }
        return senha;
    }

    const senhaDe = membro => membro.senha || senhaSimulada(membro.id);

    function abaAcessos(ctx) {
        const estado = ctx.estado;
        const membros = [...estado.membros].sort((a, b) => nomeExibicao(a.nome).localeCompare(nomeExibicao(b.nome), "pt-BR"));
        const linhas = membros.map(m => `
            <li class="item-acesso flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-5" data-texto="${esc(UI.normalizarBusca(m.nome))}">
                <div class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-slate-900">${esc(nomeExibicao(m.nome))}</span>
                    <span class="block truncate text-xs text-slate-500">${esc(m.papel)} · ${esc(Dados.emailSimulado(m, estado.membros))}</span>
                </div>
                <div class="flex gap-2 sm:w-80">
                    <input type="password" class="entrada min-h-[38px] font-mono text-[13px]" readonly value="${esc(senhaDe(m))}" aria-label="Senha de ${esc(nomeExibicao(m.nome))}" id="senha-${m.id}">
                    <button type="button" class="btn btn-secundario btn-icone btn-sm h-[38px] w-[38px]" data-acao="revelar-senha" data-id="${m.id}" aria-label="Mostrar senha">${icone("olho")}</button>
                    <button type="button" class="btn btn-secundario btn-icone btn-sm h-[38px] w-[38px]" data-acao="copiar-credencial" data-id="${m.id}" aria-label="Copiar credencial">${icone("copiar")}</button>
                </div>
            </li>`).join("");

        return `
            ${UI.alerta("info", "No sistema definitivo, as senhas ficam cifradas no banco, com a chave fora do GitHub. A coordenação continua podendo revelar e copiar. Nesta tela, as senhas são simuladas.")}
            <div class="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
                ${UI.secao({
                    titulo: "Acessos dos membros",
                    numero: membros.length,
                    semEspaco: true,
                    corpo: `
                        <div class="border-b border-slate-100 p-3 sm:px-5">
                            <div class="relative">
                                <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icone("busca")}</span>
                                <input type="search" class="entrada pl-9" placeholder="Buscar membro" aria-label="Buscar membro" data-ao-digitar="buscar-acesso">
                            </div>
                        </div>
                        <ul class="divide-y divide-slate-100">${linhas}</ul>`
                })}
                ${UI.secao({
                    titulo: "Cadastrar novo membro",
                    descricao: `O cadastro fica restrito a ${esc(ctx.comunidade.nome)}.`,
                    corpo: `
                        <form class="space-y-4" data-ao-enviar="cadastrar-membro">
                            <div><label for="novo-nome" class="rotulo">Nome completo</label><input id="novo-nome" class="entrada" required></div>
                            <div><label for="novo-papel" class="rotulo">Papel</label>
                                <select id="novo-papel" class="entrada">${PAPEIS.map(p => `<option value="${p}">${esc(p)}</option>`).join("")}</select></div>
                            <div><label for="novo-senha" class="rotulo">Senha inicial</label>
                                <div class="flex gap-2"><input id="novo-senha" class="entrada font-mono" value="${senhaSimulada(String(Date.now()))}">
                                <button type="button" class="btn btn-secundario" data-acao="gerar-senha-nova">Gerar</button></div></div>
                            <button type="submit" class="btn btn-primario w-full">${icone("mais")}Cadastrar</button>
                        </form>`
                })}
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: regras da comunidade
    // ------------------------------------------------------------------------
    function contador(rotulo, valor, acao, atributos) {
        return `
            <div class="flex min-h-[52px] items-center justify-between gap-3 py-2">
                <span class="text-sm font-medium text-slate-800">${rotulo}</span>
                <div class="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5">
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm" data-acao="${acao}" data-delta="-1" ${atributos} aria-label="Diminuir">${icone("menos")}</button>
                    <strong class="w-8 text-center text-sm font-bold text-slate-900">${valor}</strong>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm" data-acao="${acao}" data-delta="1" ${atributos} aria-label="Aumentar">${icone("mais")}</button>
                </div>
            </div>`;
    }

    function abaRegras(ctx) {
        const regras = ctx.estado.regras;
        const totalPorMissa = regras.funcoes.reduce((total, f) => total + f.quantidade, 0);
        const templates = [...regras.templates]
            .map((t, indice) => ({ ...t, indice }))
            .sort((a, b) => ((a.diaSemana + 6) % 7) - ((b.diaSemana + 6) % 7) || a.horario.localeCompare(b.horario))
            .map(t => `
                <li class="flex items-center justify-between gap-3 py-2">
                    <span class="text-sm text-slate-800">${esc(UI.DIAS_LONGOS[t.diaSemana])} · <strong class="font-semibold">${esc(t.horario)}</strong></span>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm text-rose-600" data-acao="remover-horario" data-indice="${t.indice}" aria-label="Remover horário">${icone("lixeira")}</button>
                </li>`).join("");

        return `
            ${UI.alerta("info", `Estas regras valem apenas para ${esc(ctx.comunidade.nomeCompleto)}. A outra comunidade tem as próprias.`)}
            <div class="mt-5 grid gap-5 lg:grid-cols-2 lg:items-start">
                ${UI.secao({
                    titulo: "Funções por missa",
                    descricao: `${totalPorMissa} posições em cada missa. Para remover uma função, deixe em zero.`,
                    corpo: `
                        <div class="divide-y divide-slate-100">${regras.funcoes.map((f, indice) => contador(UI.tagFuncao(f.nome), f.quantidade, "ajustar-funcao", `data-indice="${indice}"`)).join("")}</div>
                        <form class="mt-3 flex gap-2" data-ao-enviar="adicionar-funcao">
                            <input id="nova-funcao" class="entrada" placeholder="Nova função (ex.: TURÍBULO)" aria-label="Nova função">
                            <button type="submit" class="btn btn-secundario">Adicionar</button>
                        </form>`
                })}
                <div class="space-y-5">
                    ${UI.secao({
                        titulo: "Limites",
                        corpo: `
                            ${contador("Teto de serviços por membro no mês", regras.tetoMensal, "ajustar-teto", "")}
                            <label class="mt-2 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                                <input type="checkbox" class="marcador mt-0.5" data-ao-mudar="alternar-mestre" ${regras.mestreExclusivoCerimoniario ? "checked" : ""}>
                                <span class="text-sm text-slate-700"><strong class="block font-semibold text-slate-900">Mestre exclusivo de cerimoniário</strong>As demais funções ficam para coroinhas.</span>
                            </label>`
                    })}
                    ${UI.secao({
                        titulo: "Horários fixos semanais",
                        descricao: "Usados para montar as missas do formulário de cada mês.",
                        corpo: `
                            ${templates ? `<ul class="divide-y divide-slate-100">${templates}</ul>` : UI.vazio("Nenhum horário cadastrado.", "relogio")}
                            <form class="mt-3 grid grid-cols-[minmax(0,1fr)_110px] gap-2 sm:grid-cols-[minmax(0,1fr)_120px_auto]" data-ao-enviar="adicionar-horario">
                                <select id="novo-dia" class="entrada" aria-label="Dia da semana">
                                    ${UI.DIAS_LONGOS.map((dia, indice) => `<option value="${indice}">${esc(dia)}</option>`).join("")}
                                </select>
                                <input id="novo-horario" type="time" class="entrada" value="19:00" aria-label="Horário">
                                <button type="submit" class="btn btn-secundario col-span-2 sm:col-span-1">Adicionar</button>
                            </form>`
                    })}
                </div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Aba: relatórios para impressão
    // ------------------------------------------------------------------------
    function abaRelatorios() {
        const cartao = (rota, iconeNome, titulo, texto) => `
            <a href="#/imprimir/${rota}" class="cartao group flex flex-col gap-3 p-5 transition hover:border-slate-300 hover:shadow-md">
                <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-primaria-50 text-primaria">${icone(iconeNome, "h-5 w-5")}</span>
                <span>
                    <strong class="block text-[15px] font-semibold text-slate-900">${titulo}</strong>
                    <span class="mt-1 block text-sm leading-relaxed text-slate-500">${texto}</span>
                </span>
                <span class="mt-auto flex items-center gap-1.5 text-sm font-semibold text-primaria">Abrir prévia ${icone("direita")}</span>
            </a>`;
        return `
            ${UI.alerta("info", "Cada relatório abre uma prévia em A4 paisagem. Use o botão Imprimir e escolha \"Salvar como PDF\" no navegador.")}
            <div class="mt-5 grid gap-4 md:grid-cols-3">
                ${cartao("escala", "calendario", "Escala resumida (folha A4)", "Escala do mês em uma folha, com colunas de semana e fim de semana, aniversariantes e observações.")}
                ${cartao("faltas-trocas", "historico", "Faltas e trocas", "Resumo nominal e lista detalhada de faltas informadas, faltas confirmadas e trocas.")}
                ${cartao("disponibilidades", "prancheta", "Disponibilidades", "Respostas do formulário do mês, por membro, com missas especiais e observações.")}
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Tela
    // ------------------------------------------------------------------------
    const RENDERIZADORES = {
        validacoes: abaValidacoes,
        geral: abaGeral,
        faltas: abaFaltasTrocas,
        disponibilidades: abaDisponibilidades,
        escala: abaGerarEscala,
        gestao: abaGestao,
        acessos: abaAcessos,
        regras: abaRegras,
        relatorios: abaRelatorios
    };

    Telas.admin = {
        titulo: "Coordenação",
        abas: ABAS,
        render(ctx, parametros) {
            const renderizadores = { ...RENDERIZADORES, ...window.AbasAdmin };
            const aba = renderizadores[parametros[0]] ? parametros[0] : "validacoes";
            const rotuloAba = (ABAS.find(a => a[0] === aba) || ["", ""])[1];
            const pendencias = ctx.estado.relatorios.filter(r => r.status === "PENDENTE_VALIDACAO").length +
                ctx.estado.trocas.filter(t => t.status === "AGUARDANDO_COORDENACAO").length +
                Regras.listaCandidaturas(ctx.estado).filter(c => c.status === "AGUARDANDO_COORDENACAO").length;
            const abas = ABAS.map(([id, rotulo]) => `
                <a href="#/admin/${id}" class="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition ${id === aba ? "bg-primaria text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:text-slate-900"}" ${id === aba ? 'aria-current="page"' : ""}>
                    ${esc(rotulo)}${id === "validacoes" && pendencias ? `<span class="rounded-full px-1.5 text-[10px] font-bold ${id === aba ? "bg-white/20" : "bg-rose-600 text-white"}">${pendencias}</span>` : ""}
                </a>`).join("");

            return `
                ${UI.cabecalhoTela({
                    etiqueta: `Coordenação · ${ctx.comunidade.nome}`,
                    titulo: esc(rotuloAba),
                    descricao: esc(ctx.comunidade.nomeCompleto)
                })}
                ${ctx.suporte ? `<div class="mb-5">${UI.alerta("aviso", `<strong class="font-semibold">Modo suporte técnico:</strong> você está vendo ${esc(ctx.comunidade.nomeCompleto)} como responsável técnico. Use o seletor de comunidade para voltar.`)}</div>` : ""}
                <nav class="rolagem-x -mx-4 mb-6 flex gap-2 px-4 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="Seções da coordenação">${abas}</nav>
                ${renderizadores[aba](ctx)}`;
        },
        depois(ctx, parametros) {
            const ativa = document.querySelector('nav[aria-label="Seções da coordenação"] [aria-current="page"]');
            if (ativa && parametros[0]) ativa.scrollIntoView({ inline: "center", block: "nearest" });
        }
    };

    // ------------------------------------------------------------------------
    // Ações
    // ------------------------------------------------------------------------
    function executar(operacao) {
        const ctx = Estado.obterContexto();
        const resultado = operacao(ctx);
        if (resultado && resultado.ok) ctx.salvar();
        if (resultado && resultado.mensagem) UI.avisar(resultado.mensagem);
        // Em caso de erro de validação, mantém o que foi digitado na tela.
        if (!resultado || resultado.ok) App.atualizar();
        return resultado;
    }
    // Usado por formulario-admin.js
    window.ExecutarAdmin = executar;

    UI.registrarAcao("validar-relatorio", alvo => {
        executar(ctx => Regras.validarRelatorio(ctx.estado, alvo.dataset.id, ctx.membro.id));
    });

    UI.registrarAcao("recusar-relatorio", alvo => {
        UI.abrirModal({
            titulo: "Recusar chamada",
            subtitulo: "O cerimoniário verá o motivo e poderá corrigir e reenviar.",
            corpo: `<div>
                        <label for="motivo-recusa" class="rotulo">Motivo da recusa desta chamada <span class="text-rose-600">*</span></label>
                        <textarea id="motivo-recusa" class="entrada" rows="3" placeholder="Explique o motivo pelo qual a chamada foi recusada"></textarea>
                        <span id="motivo-recusa-erro" class="erro-campo hidden">Preencha o motivo antes de confirmar a recusa.</span>
                    </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-perigo-cheio" data-acao="confirmar-recusa-relatorio" data-id="${alvo.dataset.id}">Confirmar recusa</button>`
        });
    });

    UI.registrarAcao("confirmar-recusa-relatorio", alvo => {
        const ctx = Estado.obterContexto();
        const campo = document.getElementById("motivo-recusa");
        const resultado = Regras.recusarRelatorio(ctx.estado, alvo.dataset.id, ctx.membro.id, campo.value);
        if (!resultado.ok) {
            const erro = document.getElementById("motivo-recusa-erro");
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

    UI.registrarAcao("admin-aprovar-troca", alvo => {
        executar(ctx => Regras.aprovarTrocaCoordenacao(ctx.estado, alvo.dataset.id, ctx.membro.id));
    });

    // Reprovar troca ou substituição exige o motivo (mesmo padrão da recusa de chamada)
    UI.registrarAcao("admin-recusar-troca", alvo => {
        const ctx = Estado.obterContexto();
        const troca = ctx.estado.trocas.find(t => t.id === alvo.dataset.id);
        if (!troca) return;
        const tipo = troca.tipo === "Troca" ? "troca" : "substituição";
        UI.abrirModal({
            titulo: `Reprovar ${tipo}`,
            subtitulo: `${esc(nomeDe(ctx.estado, troca.solicitanteId))} verá o motivo no aviso do pedido.`,
            corpo: `<div>
                        <label for="motivo-reprovacao" class="rotulo">Motivo da reprovação <span class="text-rose-600">*</span></label>
                        <textarea id="motivo-reprovacao" class="entrada" rows="3" placeholder="Explique por que o pedido foi reprovado"></textarea>
                        <span id="motivo-reprovacao-erro" class="erro-campo hidden">Preencha o motivo antes de confirmar a reprovação.</span>
                    </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-perigo-cheio" data-acao="confirmar-reprovar-troca" data-id="${troca.id}">Confirmar reprovação</button>`
        });
    });

    UI.registrarAcao("confirmar-reprovar-troca", alvo => {
        const ctx = Estado.obterContexto();
        const campo = document.getElementById("motivo-reprovacao");
        const resultado = Regras.reprovarTrocaCoordenacao(ctx.estado, alvo.dataset.id, ctx.membro.id, campo.value);
        if (!resultado.ok) {
            const erro = document.getElementById("motivo-reprovacao-erro");
            erro.textContent = resultado.mensagem;
            erro.classList.remove("hidden");
            campo.setAttribute("aria-invalid", "true");
            campo.focus();
            return;
        }
        ctx.salvar();
        UI.fecharModal();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });

    UI.registrarAcao("admin-aprovar-vaga", alvo => {
        executar(ctx => Regras.aprovarCandidatura(ctx.estado, alvo.dataset.id, ctx.membro.id));
    });

    UI.registrarAcao("admin-reprovar-vaga", alvo => {
        executar(ctx => Regras.reprovarCandidatura(ctx.estado, alvo.dataset.id, ctx.membro.id, "Reprovada pela coordenação"));
    });

    UI.registrarAcao("abrir-designar", alvo => {
        const ctx = Estado.obterContexto();
        const local = Estado.localizarPosicao(ctx.estado, alvo.dataset.id);
        const candidatos = ctx.estado.membros
            .filter(m => Regras.podeAssumir(ctx.estado, local, m).ok)
            .sort((a, b) => nomeExibicao(a.nome).localeCompare(nomeExibicao(b.nome), "pt-BR"));
        UI.abrirModal({
            titulo: "Designar substituto",
            subtitulo: `${esc(local.posicao.funcao)} · ${esc(descricaoMissa(local.missa))}`,
            corpo: candidatos.length ? `
                <div>
                    <label for="designar-membro" class="rotulo">Membro</label>
                    <select id="designar-membro" class="entrada">${candidatos.map(m => `<option value="${m.id}">${esc(nomeExibicao(m.nome))}</option>`).join("")}</select>
                    <span class="ajuda">Só aparecem membros do mesmo grupo do titular e livres neste dia.</span>
                </div>` : UI.alerta("erro", "Nenhum membro compatível está livre neste dia."),
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     ${candidatos.length ? `<button type="button" class="btn btn-primario" data-acao="confirmar-designar" data-id="${local.posicao.id}">Designar</button>` : ""}`
        });
    });

    UI.registrarAcao("confirmar-designar", alvo => {
        const membroId = document.getElementById("designar-membro").value;
        UI.fecharModal();
        executar(ctx => Regras.assumirVaga(ctx.estado, alvo.dataset.id, Estado.buscarMembro(ctx.estado, membroId)));
    });

    UI.registrarAcao("subaba-faltas", alvo => {
        abaFaltas = alvo.dataset.valor;
        App.atualizar();
    });

    UI.registrarAcao("mudar-mes-disponibilidade", alvo => {
        mesDisponibilidadeVisto = alvo.value;
        App.atualizar();
    });

    UI.registrarAcao("gerar-rascunho", () => executar(ctx => Regras.gerarRascunho(ctx.estado)));

    UI.registrarAcao("alterar-titular-rascunho", alvo => {
        executar(ctx => {
            const resultado = Regras.alterarTitularRascunho(ctx.estado, alvo.dataset.id, alvo.value);
            return { ok: resultado.ok, mensagem: resultado.ok ? "" : resultado.mensagem };
        });
    });

    UI.registrarAcao("descartar-rascunho", () => {
        executar(ctx => {
            ctx.estado.rascunho = null;
            return { ok: true, mensagem: "Rascunho descartado." };
        });
    });

    UI.registrarAcao("publicar-rascunho", () => {
        UI.abrirModal({
            titulo: "Publicar escala",
            corpo: `<p class="text-sm leading-relaxed text-slate-600">A escala ficará visível para todos os membros da comunidade. Posições sem titular aparecerão como vagas abertas.</p>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-publicacao">Publicar</button>`
        });
    });

    UI.registrarAcao("confirmar-publicacao", () => {
        UI.fecharModal();
        executar(ctx => Regras.publicarRascunho(ctx.estado));
    });

    function filtrarLista(seletor, valor) {
        const termo = UI.normalizarBusca(valor);
        document.querySelectorAll(seletor).forEach(item => {
            item.classList.toggle("hidden", Boolean(termo) && !item.dataset.texto.includes(termo));
        });
    }

    UI.registrarAcao("buscar-acesso", alvo => filtrarLista(".item-acesso", alvo.value));
    UI.registrarAcao("buscar-gestao", alvo => filtrarLista(".item-gestao", alvo.value));

    UI.registrarAcao("alterar-papel", alvo => {
        executar(ctx => {
            const membro = Estado.buscarMembro(ctx.estado, alvo.dataset.id);
            membro.papel = alvo.value;
            return { ok: true, mensagem: `${nomeExibicao(membro.nome)} agora é ${alvo.value}.` };
        });
    });

    UI.registrarAcao("salvar-folha", () => {
        const linhas = id => document.getElementById(id).value.split("\n").map(l => l.trim()).filter(Boolean);
        executar(ctx => {
            ctx.estado.folha.aniversariantes = linhas("folha-aniversariantes").map(l => l.toUpperCase());
            ctx.estado.folha.observacoes = linhas("folha-observacoes");
            return { ok: true, mensagem: "Informações da folha A4 salvas." };
        });
    });

    UI.registrarAcao("revelar-senha", alvo => {
        const campo = document.getElementById(`senha-${alvo.dataset.id}`);
        const mostrar = campo.type === "password";
        campo.type = mostrar ? "text" : "password";
        alvo.innerHTML = icone(mostrar ? "olhoFechado" : "olho");
        UI.desenharIcones();
    });

    function copiarTexto(texto) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
        const area = document.createElement("textarea");
        area.value = texto;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        return Promise.resolve();
    }

    UI.registrarAcao("copiar-credencial", alvo => {
        const ctx = Estado.obterContexto();
        const membro = Estado.buscarMembro(ctx.estado, alvo.dataset.id);
        const texto = `Portal do Coroinha · ${ctx.comunidade.nome}\nNome: ${nomeExibicao(membro.nome)}\nSenha: ${senhaDe(membro)}`;
        copiarTexto(texto)
            .then(() => UI.avisar(`Credencial de ${nomeExibicao(membro.nome)} copiada.`))
            .catch(() => UI.avisar("Não foi possível copiar automaticamente."));
    });

    UI.registrarAcao("gerar-senha-nova", () => {
        document.getElementById("novo-senha").value = senhaSimulada(String(Date.now()));
    });

    UI.registrarAcao("cadastrar-membro", () => {
        const nome = document.getElementById("novo-nome").value.trim();
        const papel = document.getElementById("novo-papel").value;
        const senha = document.getElementById("novo-senha").value.trim();
        if (!nome || !senha) {
            UI.avisar("Informe o nome e a senha inicial.");
            return;
        }
        executar(ctx => {
            // A Matriz, por enquanto, só tem usuários de teste (CLAUDE.md): todo
            // cadastro feito nela leva o marcador [TESTE] no nome
            const teste = ctx.comunidade.id === "matriz";
            const semMarcador = nome.replace(/^\[TESTE\]\s*/i, "").trim().toUpperCase();
            if (!semMarcador) return { ok: false, mensagem: "Informe o nome do membro." };
            const nomeFinal = teste ? `[TESTE] ${semMarcador}` : semMarcador;
            if (ctx.estado.membros.some(m => m.nome.toUpperCase() === nomeFinal)) {
                return { ok: false, mensagem: "Já existe um membro com esse nome nesta comunidade." };
            }
            ctx.estado.membros.push({
                id: Estado.novoId(ctx.estado, ctx.comunidade.id),
                nome: nomeFinal,
                papel,
                senha,
                teste
            });
            return { ok: true, mensagem: `${nomeExibicao(nomeFinal)} cadastrado em ${ctx.comunidade.nome}.` };
        });
    });

    UI.registrarAcao("ajustar-funcao", alvo => {
        executar(ctx => {
            const funcoes = ctx.estado.regras.funcoes;
            const funcao = funcoes[Number(alvo.dataset.indice)];
            funcao.quantidade = Math.max(0, funcao.quantidade + Number(alvo.dataset.delta));
            if (funcao.quantidade === 0) funcoes.splice(Number(alvo.dataset.indice), 1);
            return { ok: true, mensagem: "" };
        });
    });

    UI.registrarAcao("adicionar-funcao", () => {
        const nome = document.getElementById("nova-funcao").value.trim().toUpperCase();
        if (!nome) return;
        executar(ctx => {
            const funcoes = ctx.estado.regras.funcoes;
            const existente = funcoes.find(f => f.nome === nome);
            if (existente) existente.quantidade += 1;
            else funcoes.push({ nome, quantidade: 1 });
            return { ok: true, mensagem: `Função ${nome} adicionada.` };
        });
    });

    UI.registrarAcao("ajustar-teto", alvo => {
        executar(ctx => {
            ctx.estado.regras.tetoMensal = Math.min(31, Math.max(1, ctx.estado.regras.tetoMensal + Number(alvo.dataset.delta)));
            return { ok: true, mensagem: "" };
        });
    });

    UI.registrarAcao("alternar-mestre", alvo => {
        executar(ctx => {
            ctx.estado.regras.mestreExclusivoCerimoniario = alvo.checked;
            return { ok: true, mensagem: "Regra atualizada." };
        });
    });

    UI.registrarAcao("remover-horario", alvo => {
        executar(ctx => {
            ctx.estado.regras.templates.splice(Number(alvo.dataset.indice), 1);
            return { ok: true, mensagem: "Horário removido." };
        });
    });

    UI.registrarAcao("adicionar-horario", () => {
        const diaSemana = Number(document.getElementById("novo-dia").value);
        const horario = document.getElementById("novo-horario").value;
        if (!horario) return;
        executar(ctx => {
            const templates = ctx.estado.regras.templates;
            if (templates.some(t => t.diaSemana === diaSemana && t.horario === horario)) {
                return { ok: false, mensagem: "Esse horário já está cadastrado." };
            }
            templates.push({ diaSemana, horario });
            return { ok: true, mensagem: "Horário adicionado." };
        });
    });
})();
