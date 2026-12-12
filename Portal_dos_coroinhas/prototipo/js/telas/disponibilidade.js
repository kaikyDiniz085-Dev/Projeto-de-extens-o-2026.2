// ============================================================================
// TELA: FORMULÁRIO DE DISPONIBILIDADE MENSAL
// Estrutura igual à do portal atual: avisos da coordenação, missas por
// categoria (domingos, sábados, semana), missas especiais respondidas com
// Sim/Não, perguntas extras e observações. Reenviar dentro do prazo substitui
// a resposta anterior; após o prazo, aparece a mensagem de bloqueio.
// A coordenação vê a mesma tela como prévia, sem enviar.
// ============================================================================
(function () {
    "use strict";

    const { esc, icone } = UI;

    const SECOES = [
        ["DOMINGO", "Domingos", "Marque todos os domingos e horários em que poderá servir."],
        ["SABADO", "Sábados", "Missas de sábado à noite."],
        ["SEMANA", "Missas durante a semana", "Missas de dias de semana."]
    ];

    function textoMissa(missa) {
        return `${missa.ordemLabel} · ${UI.dataCurta(missa.data)} · ${missa.turno} ${missa.horario}`;
    }

    // Campo de pergunta extra conforme o tipo (mesmos tipos do portal atual)
    function campoPergunta(pergunta, valor, bloqueado) {
        const id = `extra-${pergunta.id}`;
        const atributos = `name="${esc(id)}" data-pergunta="${esc(pergunta.id)}" ${bloqueado ? "disabled" : ""}`;
        switch (pergunta.tipo) {
            case "TEXTO_LONGO":
                return `<textarea id="${id}" class="entrada" rows="3" ${atributos}>${esc(valor || "")}</textarea>`;
            case "DATA":
                return `<input id="${id}" type="date" class="entrada sm:max-w-xs" value="${esc(valor || "")}" ${atributos}>`;
            case "HORARIO":
                return `<input id="${id}" type="time" class="entrada sm:max-w-[160px]" value="${esc(valor || "")}" ${atributos}>`;
            case "LISTA_SUSPENSA":
                return `<select id="${id}" class="entrada sm:max-w-sm" ${atributos}>
                            <option value="">Selecione</option>
                            ${pergunta.opcoes.map(o => `<option value="${esc(o)}" ${o === valor ? "selected" : ""}>${esc(o)}</option>`).join("")}
                        </select>`;
            case "UNICA_RESPOSTA":
                return `<div class="grid gap-2 sm:grid-cols-2">${pergunta.opcoes.map(o => UI.campoOpcao({
                    tipo: "radio", nome: id, valor: o, marcado: o === valor, desativado: bloqueado, titulo: esc(o),
                    extra: `data-pergunta="${esc(pergunta.id)}"`
                })).join("")}</div>`;
            case "CAIXA_SELECAO":
                return `<div class="grid gap-2 sm:grid-cols-2">${pergunta.opcoes.map(o => UI.campoOpcao({
                    tipo: "checkbox", nome: id, valor: o, marcado: Array.isArray(valor) && valor.includes(o), desativado: bloqueado, titulo: esc(o),
                    extra: `data-pergunta="${esc(pergunta.id)}"`
                })).join("")}</div>`;
            default:
                return `<input id="${id}" type="text" class="entrada" value="${esc(valor || "")}" ${atributos}>`;
        }
    }

    function blocoPergunta({ titulo, obrigatoria = false, ajuda = "", conteudo, rotuloPara = "" }) {
        return `
            <div class="cartao p-4 sm:p-5">
                ${rotuloPara
                    ? `<label for="${rotuloPara}" class="block text-sm font-semibold text-slate-900">${titulo}${obrigatoria ? ' <span class="text-rose-600">*</span>' : ""}</label>`
                    : `<p class="text-sm font-semibold text-slate-900">${titulo}${obrigatoria ? ' <span class="text-rose-600">*</span>' : ""}</p>`}
                ${ajuda ? `<p class="mt-0.5 text-xs leading-relaxed text-slate-500">${ajuda}</p>` : ""}
                <div class="mt-3">${conteudo}</div>
            </div>`;
    }

    Telas.disponibilidade = {
        titulo: "Disponibilidade",
        render(ctx) {
            const formulario = ctx.estado.formulario;
            const previa = !ctx.serveAltar;
            const aberto = Regras.prazoAberto(formulario);
            const bloqueado = !aberto || previa;
            const resposta = previa ? null : Regras.respostaDoMembro(ctx.estado, ctx.membro.id);
            const marcadas = new Set(resposta ? resposta.missas : []);

            const situacao = !aberto
                ? UI.pilula("Prazo encerrado", "neutro", "cadeado")
                : resposta ? UI.pilula("Resposta enviada", "ok", "check") : UI.pilula("Aberto para respostas", "espera", "relogio");

            const avisos = formulario.avisos.length ? `
                <div class="space-y-2">
                    ${formulario.avisos.map(a => `
                        <div class="flex gap-3 rounded-xl border border-ambar-200/70 bg-ambar-50/60 p-4">
                            <span class="mt-0.5 text-ambar-700">${icone("megafone", "h-4 w-4")}</span>
                            <div class="min-w-0 text-sm leading-relaxed">
                                <strong class="block font-semibold text-slate-900">${esc(a.titulo)}</strong>
                                <span class="text-slate-700">${esc(a.texto)}</span>
                            </div>
                        </div>`).join("")}
                </div>` : "";

            const secoesMissas = SECOES.map(([categoria, tituloSecao, ajuda]) => {
                const missas = formulario.missas.filter(m => m.categoria === categoria);
                if (!missas.length) return "";
                return blocoPergunta({
                    titulo: tituloSecao,
                    ajuda,
                    conteudo: `<div class="grid gap-2 md:grid-cols-2">${missas.map(m => UI.campoOpcao({
                        nome: "disp-missa",
                        valor: m.id,
                        marcado: marcadas.has(m.id),
                        desativado: bloqueado,
                        titulo: esc(textoMissa(m)),
                        detalhe: esc(UI.tituloLiturgico(m.liturgia))
                    })).join("")}</div>`
                });
            }).join("");

            const especiais = formulario.missas.filter(m => m.categoria === "ESPECIAL").map(m => {
                const valor = resposta ? (resposta.especiais || {})[m.id] : "";
                return blocoPergunta({
                    titulo: `Missa especial: ${esc(UI.tituloLiturgico(m.liturgia))}`,
                    obrigatoria: true,
                    ajuda: `${esc(UI.diaDaSemana(m.data))}, ${esc(UI.dataCurta(m.data))} às ${esc(m.horario)}. Poderá servir?`,
                    conteudo: `<div class="grid grid-cols-2 gap-2 sm:max-w-sm">${["Sim", "Não"].map(opcao => UI.campoOpcao({
                        tipo: "radio", nome: `especial-${m.id}`, valor: opcao, marcado: valor === opcao, desativado: bloqueado, titulo: opcao
                    })).join("")}</div>`
                });
            }).join("");

            const extras = formulario.perguntas.map(p => blocoPergunta({
                titulo: esc(p.titulo),
                obrigatoria: p.obrigatoria,
                ajuda: esc(p.ajuda),
                rotuloPara: ["UNICA_RESPOSTA", "CAIXA_SELECAO"].includes(p.tipo) ? "" : `extra-${p.id}`,
                conteudo: campoPergunta(p, resposta ? (resposta.extras || {})[p.id] : "", bloqueado)
            })).join("");

            const estadoEnvio = previa
                ? UI.alerta("info", "Prévia da coordenação: é assim que os membros veem o formulário. O envio fica desativado.")
                : !aberto
                    ? UI.alerta("erro", `<strong class="font-semibold">Encerrado em ${esc(UI.dataHora(formulario.prazoISO))}.</strong><span class="mt-1 block whitespace-pre-line">${esc(formulario.mensagemBloqueio)}</span>`)
                    : resposta
                        ? UI.alerta("ok", `Resposta enviada em ${esc(UI.dataHora(resposta.enviadoEm))}. Você pode alterá-la até ${esc(UI.dataHora(formulario.prazoISO))}; o novo envio substitui o anterior.`)
                        : "";

            return `
                ${UI.cabecalhoTela({
                    etiqueta: "Formulário mensal",
                    titulo: `Disponibilidade · ${esc(UI.nomeMes(formulario.mes))}`,
                    descricao: "Marque as missas em que você pode servir no próximo mês."
                })}
                <form class="mx-auto max-w-3xl space-y-4" data-ao-enviar="enviar-disponibilidade" novalidate>
                    <section class="cartao overflow-hidden">
                        <div class="h-1 bg-primaria"></div>
                        <div class="space-y-3 p-4 sm:p-5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <h2 class="text-base font-semibold text-slate-900">${esc(ctx.comunidade.nome)} · ${esc(UI.nomeMes(formulario.mes))}</h2>
                                ${situacao}
                            </div>
                            <p class="flex items-center gap-2 text-sm text-slate-600">${icone("relogio", "h-4 w-4 text-slate-400")}Prazo para responder: <strong class="font-semibold text-slate-900">${esc(UI.dataHora(formulario.prazoISO))}</strong></p>
                            ${estadoEnvio}
                        </div>
                    </section>
                    ${avisos}
                    ${formulario.missas.length ? secoesMissas + especiais : `<div class="cartao">${UI.vazio("A coordenação ainda não cadastrou as missas deste mês.", "calendario")}</div>`}
                    ${extras}
                    ${blocoPergunta({
                        titulo: "Observações (opcional)",
                        rotuloPara: "disp-comentario",
                        conteudo: `<textarea id="disp-comentario" class="entrada" rows="3" ${bloqueado ? "disabled" : ""} placeholder="Ex.: só posso aos domingos pela manhã">${esc(resposta ? resposta.comentario : "")}</textarea>`
                    })}
                    <div id="disp-erro"></div>
                    ${previa ? "" : `
                    <div class="flex justify-end">
                        <button type="submit" class="btn btn-primario w-full sm:w-auto sm:min-w-[220px]" ${bloqueado || !formulario.missas.length ? "disabled" : ""}>${icone("enviar")}${resposta ? "Atualizar resposta" : "Enviar disponibilidade"}</button>
                    </div>`}
                </form>`;
        }
    };

    UI.registrarAcao("enviar-disponibilidade", () => {
        const ctx = Estado.obterContexto();
        const formulario = ctx.estado.formulario;
        const missas = [...document.querySelectorAll('input[name="disp-missa"]:checked')].map(c => c.value);
        const especiais = {};
        formulario.missas.filter(m => m.categoria === "ESPECIAL").forEach(m => {
            const marcado = document.querySelector(`input[name="especial-${m.id}"]:checked`);
            if (marcado) especiais[m.id] = marcado.value;
        });
        const extras = {};
        formulario.perguntas.forEach(p => {
            if (p.tipo === "CAIXA_SELECAO") {
                extras[p.id] = [...document.querySelectorAll(`input[name="extra-${p.id}"]:checked`)].map(c => c.value);
            } else if (p.tipo === "UNICA_RESPOSTA") {
                const marcado = document.querySelector(`input[name="extra-${p.id}"]:checked`);
                extras[p.id] = marcado ? marcado.value : "";
            } else {
                const campo = document.getElementById(`extra-${p.id}`);
                extras[p.id] = campo ? campo.value : "";
            }
        });
        const resultado = Regras.enviarDisponibilidade(ctx.estado, ctx.membro.id, {
            missas, especiais, extras, comentario: document.getElementById("disp-comentario").value
        });
        if (!resultado.ok) {
            document.getElementById("disp-erro").innerHTML = UI.alerta("erro", esc(resultado.mensagem));
            UI.desenharIcones();
            document.getElementById("disp-erro").scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        ctx.salvar();
        UI.avisar(resultado.mensagem);
        App.atualizar();
    });
})();
