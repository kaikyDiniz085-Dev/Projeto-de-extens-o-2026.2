// ============================================================================
// TELA: CHAMADA DE PRESENÇA (cerimoniários e coordenação)
// Presença/falta por posição, observação individual e geral, foto opcional.
// A chamada segue para validação da coordenação; se for recusada, o motivo
// aparece aqui e o cerimoniário corrige e reenvia.
// ============================================================================
(function () {
    "use strict";

    const { esc, selo, nomeExibicao, icone } = UI;
    let missaSelecionadaId = null;
    let marcacoes = {};
    let fotoDataUrl = null;
    let observacaoRascunho = null;

    function missasDisponiveis(ctx) {
        return Estado.missasOrdenadas(ctx.estado)
            .filter(m => Estado.missaJaAconteceu(m))
            .filter(m => ctx.coordenacao || m.posicoes.some(p => p.funcao === "MESTRE" && p.membroId === ctx.membro.id))
            .reverse();
    }

    function relatorioDa(ctx, missaId) {
        return ctx.estado.relatorios.find(r => r.missaId === missaId) || null;
    }

    function prepararMarcacoes(ctx, missa) {
        const relatorio = relatorioDa(ctx, missa.id);
        marcacoes = {};
        missa.posicoes.filter(p => p.membroId).forEach(p => {
            const item = relatorio && relatorio.itens.find(i => i.posicaoId === p.id);
            marcacoes[p.id] = { presente: item ? item.presente : true, obs: item ? item.obs : "" };
        });
        fotoDataUrl = relatorio ? relatorio.foto : null;
    }

    function resumoContagem(presentes, faltas) {
        return `
            <div class="grid grid-cols-2 gap-2">
                <div class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5"><span class="block text-xs font-semibold text-emerald-700">Presentes</span><strong class="text-xl font-bold text-emerald-800">${presentes}</strong></div>
                <div class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5"><span class="block text-xs font-semibold text-rose-700">Faltas</span><strong class="text-xl font-bold text-rose-700">${faltas}</strong></div>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Lista de missas
    // ------------------------------------------------------------------------
    function listaMissas(ctx) {
        const missas = missasDisponiveis(ctx);
        if (!missas.length) {
            return `<div class="cartao">${UI.vazio("Nenhuma missa realizada em que você foi o mestre de cerimônias.", "chamada")}</div>`;
        }
        return `<div class="cartao divide-y divide-slate-100 overflow-hidden">${missas.map(missa => {
            const relatorio = relatorioDa(ctx, missa.id);
            const status = relatorio ? selo(relatorio.status) : UI.pilula("Sem chamada", "perigo");
            return `
                <button type="button" class="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-5" data-acao="selecionar-missa-chamada" data-id="${missa.id}">
                    ${UI.blocoData(missa.data)}
                    <span class="min-w-0 flex-1">
                        <strong class="block truncate text-sm font-semibold text-slate-900">${esc(UI.tituloLiturgico(missa.titulo))}</strong>
                        <span class="mt-0.5 block text-xs text-slate-500">${esc(missa.diaSemana)} · ${esc(missa.horario)}</span>
                        ${relatorio && relatorio.status === "RECUSADO" ? `<span class="mt-1 block truncate text-xs text-rose-600">Motivo: ${esc(relatorio.motivoRecusa)}</span>` : ""}
                    </span>
                    <span class="flex shrink-0 items-center gap-2">${status}<span class="text-slate-300">${icone("direita")}</span></span>
                </button>`;
        }).join("")}</div>`;
    }

    // ------------------------------------------------------------------------
    // Formulário da chamada
    // ------------------------------------------------------------------------
    function formularioChamada(ctx, missa) {
        const relatorio = relatorioDa(ctx, missa.id);
        const somenteLeitura = relatorio && relatorio.status === "VALIDADO";
        const itens = missa.posicoes.filter(p => p.membroId).map(posicao => {
            const membro = Estado.buscarMembro(ctx.estado, posicao.membroId);
            const marcacao = marcacoes[posicao.id];
            const nome = nomeExibicao(membro && membro.nome);
            return `
                <div class="space-y-2.5 px-4 py-3.5 sm:px-5 ${marcacao.presente ? "" : "bg-rose-50/50"}">
                    <div class="flex items-center gap-3">
                        ${UI.avatar(membro && membro.nome, "h-8 w-8 text-[11px]")}
                        <span class="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900">${esc(nome)}</span>
                        ${UI.tagFuncao(posicao.funcao)}
                    </div>
                    <div class="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Presença de ${esc(nome)}">
                        <button type="button" class="flex min-h-[38px] items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition ${marcacao.presente ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}" data-acao="marcar-presenca" data-id="${posicao.id}" data-valor="1" ${somenteLeitura ? "disabled" : ""}>${icone("check", "h-4 w-4")}Presente</button>
                        <button type="button" class="flex min-h-[38px] items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition ${!marcacao.presente ? "bg-white text-rose-700 shadow-sm" : "text-slate-500"}" data-acao="marcar-presenca" data-id="${posicao.id}" data-valor="0" ${somenteLeitura ? "disabled" : ""}>${icone("fechar", "h-4 w-4")}Faltou</button>
                    </div>
                    ${!marcacao.presente ? `
                        <input type="text" class="entrada" placeholder="Observação sobre a falta (opcional)" value="${esc(marcacao.obs)}"
                            aria-label="Observação sobre a falta de ${esc(nome)}" data-ao-digitar="obs-chamada" data-id="${posicao.id}" ${somenteLeitura ? "disabled" : ""}>` : ""}
                </div>`;
        }).join("");

        const avisoStatus = relatorio
            ? (relatorio.status === "RECUSADO"
                ? UI.alerta("erro", `<strong class="font-semibold">Chamada recusada pela coordenação.</strong><span class="mt-1 block">Motivo: "${esc(relatorio.motivoRecusa)}". Corrija e envie novamente.</span>`)
                : relatorio.status === "VALIDADO"
                    ? UI.alerta("ok", "Chamada validada pela coordenação. Não é mais possível alterar.")
                    : UI.alerta("info", `Chamada enviada em ${esc(UI.dataHora(relatorio.enviadoEm))}, aguardando validação. Você ainda pode corrigir e reenviar.`))
            : "";

        const totalFaltas = Object.values(marcacoes).filter(m => !m.presente).length;
        const totalPresentes = Object.keys(marcacoes).length - totalFaltas;

        return `
            <button type="button" class="btn btn-fantasma btn-sm -ml-2 mb-3" data-acao="voltar-lista-chamada">${icone("esquerda")}Outras missas</button>
            ${UI.cabecalhoTela({
                etiqueta: "Chamada de presença",
                titulo: esc(UI.tituloLiturgico(missa.titulo)),
                descricao: `${esc(UI.dataComDia(missa.data))} · ${esc(missa.horario)} · ${esc(missa.turno)}`
            })}
            <div class="space-y-4">
                ${avisoStatus}
                <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
                    ${UI.secao({
                        titulo: "Presença",
                        numero: Object.keys(marcacoes).length,
                        semEspaco: true,
                        corpo: `<div class="border-b border-slate-100 p-4 sm:px-5">${resumoContagem(totalPresentes, totalFaltas)}</div><div class="divide-y divide-slate-100">${itens}</div>`
                    })}
                    ${UI.secao({
                        titulo: "Registro",
                        corpo: `
                            <div class="space-y-4">
                                <div>
                                    <label for="chamada-obs" class="rotulo">Observação geral (opcional)</label>
                                    <textarea id="chamada-obs" class="entrada" rows="3" ${somenteLeitura ? "disabled" : ""}>${esc(observacaoRascunho !== null ? observacaoRascunho : (relatorio ? relatorio.observacao : ""))}</textarea>
                                </div>
                                <div>
                                    <span class="rotulo">Foto da equipe no altar (opcional)</span>
                                    ${fotoDataUrl ? `<img class="mb-2 max-h-56 w-full rounded-lg border border-slate-200 object-cover" src="${fotoDataUrl}" alt="Prévia da foto enviada">` : ""}
                                    ${somenteLeitura ? (fotoDataUrl ? "" : `<p class="text-sm text-slate-500">Sem foto.</p>`) : `
                                        <label class="btn btn-secundario w-full cursor-pointer" for="chamada-foto">${icone("camera")}${fotoDataUrl ? "Trocar foto" : "Adicionar foto"}</label>
                                        <input id="chamada-foto" type="file" accept="image/*" capture="environment" class="sr-only" data-ao-mudar="foto-chamada">`}
                                </div>
                                ${somenteLeitura ? "" : `<button type="button" class="btn btn-primario w-full" data-acao="revisar-chamada">Revisar e enviar</button>`}
                            </div>`
                    })}
                </div>
            </div>`;
    }

    Telas.chamada = {
        titulo: "Chamada",
        render(ctx) {
            const missa = missaSelecionadaId && ctx.estado.missas.find(m => m.id === missaSelecionadaId);
            if (missa) return formularioChamada(ctx, missa);
            missaSelecionadaId = null;
            return `
                ${UI.cabecalhoTela({
                    etiqueta: ctx.comunidade.nome,
                    titulo: "Chamada de presença",
                    descricao: `${ctx.coordenacao ? "Missas já realizadas na comunidade." : "Missas já realizadas em que você foi o mestre."} Escolha uma para registrar a presença.`
                })}
                ${listaMissas(ctx)}`;
        }
    };

    // ------------------------------------------------------------------------
    // Ações
    // ------------------------------------------------------------------------
    UI.registrarAcao("selecionar-missa-chamada", alvo => {
        const ctx = Estado.obterContexto();
        const missa = ctx.estado.missas.find(m => m.id === alvo.dataset.id);
        missaSelecionadaId = missa.id;
        observacaoRascunho = null;
        prepararMarcacoes(ctx, missa);
        App.renderizar(true);
    });

    UI.registrarAcao("voltar-lista-chamada", () => {
        missaSelecionadaId = null;
        App.renderizar(true);
    });

    function guardarObservacaoDigitada() {
        const campo = document.getElementById("chamada-obs");
        if (campo) observacaoRascunho = campo.value;
    }

    UI.registrarAcao("marcar-presenca", alvo => {
        marcacoes[alvo.dataset.id].presente = alvo.dataset.valor === "1";
        guardarObservacaoDigitada();
        App.atualizar();
    });

    UI.registrarAcao("obs-chamada", alvo => {
        marcacoes[alvo.dataset.id].obs = alvo.value;
    });

    // Reduz a foto para no máximo 900px antes de guardar (economiza espaço).
    UI.registrarAcao("foto-chamada", alvo => {
        const arquivo = alvo.files && alvo.files[0];
        if (!arquivo) return;
        const leitor = new FileReader();
        leitor.onload = () => {
            const imagem = new Image();
            imagem.onload = () => {
                const escala = Math.min(1, 900 / Math.max(imagem.width, imagem.height));
                const tela = document.createElement("canvas");
                tela.width = Math.round(imagem.width * escala);
                tela.height = Math.round(imagem.height * escala);
                tela.getContext("2d").drawImage(imagem, 0, 0, tela.width, tela.height);
                fotoDataUrl = tela.toDataURL("image/jpeg", 0.7);
                guardarObservacaoDigitada();
                App.atualizar();
            };
            imagem.src = leitor.result;
        };
        leitor.readAsDataURL(arquivo);
    });

    UI.registrarAcao("revisar-chamada", () => {
        const ctx = Estado.obterContexto();
        const missa = ctx.estado.missas.find(m => m.id === missaSelecionadaId);
        observacaoRascunho = document.getElementById("chamada-obs").value;
        const faltas = Object.entries(marcacoes).filter(([, m]) => !m.presente);
        const nomesFaltas = faltas.map(([posicaoId]) => {
            const local = Estado.localizarPosicao(ctx.estado, posicaoId);
            return nomeExibicao(Estado.buscarMembro(ctx.estado, local.posicao.membroId).nome);
        });
        UI.abrirModal({
            titulo: "Você tem certeza das informações?",
            subtitulo: `${esc(UI.tituloLiturgico(missa.titulo))} · ${esc(UI.dataComDia(missa.data))} · ${esc(missa.horario)}`,
            corpo: `
                <div class="space-y-4">
                    ${resumoContagem(Object.keys(marcacoes).length - faltas.length, faltas.length)}
                    ${nomesFaltas.length ? `<p class="text-sm text-slate-700"><strong class="font-semibold">Faltaram:</strong> ${esc(nomesFaltas.join(", "))}</p>` : ""}
                    <p class="text-sm text-slate-700"><strong class="font-semibold">Foto:</strong> ${fotoDataUrl ? "anexada" : "não anexada"}</p>
                    ${UI.alerta("info", "A chamada segue para validação da coordenação. As faltas só entram no histórico depois da validação.")}
                </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Revisar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-chamada">Confirmar envio</button>`
        });
    });

    UI.registrarAcao("confirmar-chamada", () => {
        const ctx = Estado.obterContexto();
        const resultado = Regras.enviarChamada(ctx.estado, {
            missaId: missaSelecionadaId,
            cerimoniarioId: ctx.membro.id,
            observacao: observacaoRascunho || "",
            foto: fotoDataUrl,
            itens: Object.entries(marcacoes).map(([posicaoId, m]) => {
                const local = Estado.localizarPosicao(ctx.estado, posicaoId);
                return { posicaoId, membroId: local.posicao.membroId, presente: m.presente, obs: m.obs };
            })
        });
        if (resultado.ok) {
            try {
                ctx.salvar();
            } catch (erro) {
                UI.avisar("Foto grande demais para o armazenamento do protótipo.");
            }
            missaSelecionadaId = null;
        }
        UI.fecharModal();
        UI.avisar(resultado.mensagem);
        App.renderizar(true);
    });
})();
