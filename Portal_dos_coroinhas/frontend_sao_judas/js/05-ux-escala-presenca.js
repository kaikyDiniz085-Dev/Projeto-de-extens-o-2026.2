// ============================================================================
        // REFINAMENTO UI/UX E UX WRITING: ESCALA GERAL E PÁGINA DE PRESENÇA
        
        // ============================================================================
        (function () {
            // 1. Atualiza o contador rápido de Presentes / Faltas no card de envio
            function atualizarResumoContagemChamada() {
                const viewCerim = document.getElementById("view-cerimoniario");
                if (!viewCerim) return;

                const tbody = document.getElementById("tbody-chamada-cerimoniario") || viewCerim.querySelector(".table tbody");
                if (!tbody) return;

                const linhas = Array.from(tbody.querySelectorAll("tr"));
                let presentes = 0;
                let faltas = 0;

                linhas.forEach(tr => {
                    const radioMarcado = tr.querySelector('input[type="radio"]:checked');
                    if (radioMarcado) {
                        const val = (radioMarcado.value || "").toUpperCase();
                        if (val === "FALTOU" || val === "FALSE" || val === "0" || radioMarcado.id.includes("faltou")) {
                            faltas++;
                        } else {
                            presentes++;
                        }
                    } else {
                        // Caso use botões ativos em vez de radio
                        const btnFaltouAtivo = tr.querySelector(".btn-danger, .active.btn-outline-danger");
                        if (btnFaltouAtivo) faltas++;
                        else presentes++;
                    }
                });

                const elPres = document.getElementById("contador-rapido-presentes");
                const elFalt = document.getElementById("contador-rapido-faltas");
                if (elPres) elPres.textContent = presentes;
                if (elFalt) elFalt.textContent = faltas;
            }

            // 2. Limpa e reorganiza o Card 3 ("Observações e Registro Fotográfico") da Página de Presença
            function refinarCardFinalizacaoPresenca() {
                const viewCerim = document.getElementById("view-cerimoniario");
                if (!viewCerim) return;

                const textareaObs = document.getElementById("textarea-obs-cerimoniario");
                if (!textareaObs) return;

                const cardFinal = textareaObs.closest(".card");
                if (!cardFinal) return;

                // 2.1. Simplifica o Cabeçalho do Card 3 (Remove parágrafo longo e badge redundante "Foto Opcional")
                const cardHeader = cardFinal.querySelector(".card-header");
                if (cardHeader && !cardHeader.dataset.uxRefinado) {
                    cardHeader.dataset.uxRefinado = "true";
                    cardHeader.className = "card-header bg-white border-bottom py-3 px-3";
                    cardHeader.innerHTML = `
                        <h5 class="h6 fw-bold text-wine mb-0">3. Finalização e Envio</h5>
                    `;
                }

                // 2.2. Insere a barra de resumo (Presentes vs Faltas) no topo do corpo do card
                const cardBody = cardFinal.querySelector(".card-body");
                if (cardBody && !document.getElementById("barra-resumo-chamada-cerim")) {
                    const barraResumo = document.createElement("div");
                    barraResumo.id = "barra-resumo-chamada-cerim";
                    barraResumo.className = "resumo-chamada-strip";
                    barraResumo.innerHTML = `
                        <div class="resumo-chamada-item resumo-chamada-presentes">
                            <span>Presentes</span>
                            <span id="contador-rapido-presentes" class="resumo-chamada-numero">0</span>
                        </div>
                        <div class="resumo-chamada-item resumo-chamada-faltas">
                            <span>Faltas</span>
                            <span id="contador-rapido-faltas" class="resumo-chamada-numero">0</span>
                        </div>
                    `;
                    cardBody.prepend(barraResumo);
                }

                // 2.3. Limpa rótulos, botão "Usar Foto Exemplo" e textos explicativos longos
                cardBody.querySelectorAll("label").forEach(lbl => {
                    const txt = (lbl.textContent || "").toLowerCase();
                    if (txt.includes("upload de foto") || txt.includes("foto da santa missa")) {
                        lbl.innerHTML = `Foto da equipe <span class="text-muted fw-normal">(opcional)</span>`;
                        lbl.className = "form-label small fw-bold text-dark mb-1";
                    } else if (txt.includes("observações gerais")) {
                        lbl.innerHTML = `Observações da celebração <span class="text-muted fw-normal">(opcional)</span>`;
                        lbl.className = "form-label small fw-bold text-dark mb-1";
                    }
                });

                // Oculta o botão de teste "Usar Foto Exemplo" e textos de instrução redundantes
                cardBody.querySelectorAll("button, p, small, div.form-text").forEach(el => {
                    const txt = (el.textContent || "").trim().toLowerCase();
                    if (el.tagName === "BUTTON" && txt.includes("foto exemplo")) {
                        el.classList.add("d-none");
                    } else if (
                        txt.includes("você pode enviar a chamada mesmo sem anexar") ||
                        txt.includes("o envio de foto da equipe na sacristia")
                    ) {
                        el.classList.add("d-none");
                    }
                });

                // Oculta a caixa cinza vazia "Nenhuma foto anexada" quando não há imagem ativa
                const boxVazio = document.getElementById("foto-empty-placeholder") ||
                                 Array.from(cardBody.querySelectorAll("div")).find(d =>
                                     d.children.length <= 2 &&
                                     (d.textContent || "").toLowerCase().includes("nenhuma foto anexada")
                                 );
                if (boxVazio) {
                    boxVazio.classList.add("ocultar-box-vazio-foto");
                }

                // Ajusta o campo de Observações Gerais
                textareaObs.rows = 2;
                textareaObs.placeholder = "Ocorrências ou anotações gerais...";

                // 2.4. Simplifica o Rodapé do Card (Texto curto + Botão 100%)
                const cardFooter = cardFinal.querySelector(".card-footer") || cardFinal.lastElementChild;
                if (cardFooter) {
                    cardFooter.querySelectorAll("p, small, div.small").forEach(aviso => {
                        if ((aviso.textContent || "").toLowerCase().includes("pendente de validação")) {
                            aviso.className = "text-muted d-block mb-2";
                            aviso.style.fontSize = "0.74rem";
                            aviso.textContent = "Sujeito à validação da coordenação.";
                        }
                    });

                    const btnEnviar = cardFooter.querySelector("button.btn-wine, button[onclick*='RelatorioPresenca']");
                    if (btnEnviar) {
                        btnEnviar.classList.add("w-100", "py-2", "fw-bold");
                        btnEnviar.textContent = "Enviar Chamada";
                    }
                }

                // Simplifica também os cabeçalhos dos passos 1 e 2 da mesma página, se existirem
                viewCerim.querySelectorAll(".card-header p, .card-header small").forEach(sub => {
                    if ((sub.textContent || "").length > 65) {
                        sub.classList.add("d-none");
                    }
                });
            }

            // 3. Formata a tabela da Escala Geral
            function refinarDOMTabelaEscalaGeral() {
                const tabela = document.querySelector("#view-escala-geral .table-escala");
                const tbody = document.getElementById("tbody-escala-geral");
                if (!tbody) return;

                if (tabela) {
                    tabela.querySelectorAll("thead th").forEach(th => {
                        th.textContent = (th.textContent || "").replace(/[^\w\sÀ-ÿ\/&()-]/g, "").trim();
                    });
                }

                let chaveMissaAnterior = "";

                Array.from(tbody.querySelectorAll("tr")).forEach((tr, index) => {
                    const tds = tr.querySelectorAll("td");
                    if (tds.length < 6) return;

                    const [tdData, tdTurno, tdFuncao, tdNome, tdStatus, tdAcao] = tds;

                    const chaveMissaAtual = `${(tdData.textContent || "").trim()}_${(tdTurno.textContent || "").trim()}`;
                    if (index > 0 && chaveMissaAtual !== chaveMissaAnterior) {
                        tr.classList.add("inicio-grupo-missa");
                    }
                    chaveMissaAnterior = chaveMissaAtual;

                    const textoFuncao = (tdFuncao.textContent || "").replace(/[^\w\sÀ-ÿ-]/g, "").trim();
                    if (textoFuncao) {
                        const classeMestre = textoFuncao.toUpperCase() === "MESTRE" ? "tag-mestre" : "";
                        tdFuncao.innerHTML = `<span class="tag-funcao-altar ${classeMestre}">${textoFuncao}</span>`;
                    }

                    const linkOuTextoNome = tdNome.querySelector("a, span, strong") || tdNome;
                    linkOuTextoNome.classList.add("fw-bold", "text-dark");

                    tdStatus.querySelectorAll("small, div.small, p.small").forEach(sub => {
                        const txt = (sub.textContent || "").trim();
                        if (txt.toLowerCase() === "presença confirmada" || txt === "-" || txt === "—") {
                            sub.remove();
                        } else {
                            sub.className = "subtexto-status-relevante";
                        }
                    });

                    const temBotao = Boolean(tdAcao.querySelector("button, a.btn"));
                    if (!temBotao) {
                        tdAcao.classList.add("td-sem-acao");
                        tdAcao.textContent = "";
                    } else {
                        tdAcao.classList.remove("td-sem-acao");
                    }
                });
            }

            // 4. Formata a tabela de Chamada de Presença (#view-cerimoniario)
            function refinarDOMTabelaPresenca() {
                const viewCerim = document.getElementById("view-cerimoniario");
                if (!viewCerim) return;

                viewCerim.querySelectorAll(".table thead th").forEach(th => {
                    th.textContent = (th.textContent || "").replace(/[^\w\sÀ-ÿ\/&()-]/g, "").trim();
                });

                const tbodyChamada = document.getElementById("tbody-chamada-cerimoniario") || viewCerim.querySelector(".table tbody");
                if (!tbodyChamada) return;

                Array.from(tbodyChamada.querySelectorAll("tr")).forEach(tr => {
                    const tds = tr.querySelectorAll("td");
                    if (tds.length < 4) return;

                    const [tdFuncao, tdNome, tdBotoes, tdObs] = tds;

                    tds.forEach(td => td.removeAttribute("data-label"));

                    const textoFuncao = (tdFuncao.textContent || "").replace(/[^\w\sÀ-ÿ-]/g, "").trim();
                    if (textoFuncao) {
                        const classeMestre = textoFuncao.toUpperCase() === "MESTRE" ? "tag-mestre" : "";
                        tdFuncao.innerHTML = `<span class="tag-funcao-altar ${classeMestre}">${textoFuncao}</span>`;
                    }

                    const elNome = tdNome.querySelector("a, span, strong") || tdNome;
                    elNome.classList.add("fw-bold", "text-dark");

                    const inputObs = tdObs.querySelector("input");
                    if (inputObs) {
                        inputObs.placeholder = "Observação opcional...";
                    }

                    // Atualiza contador sempre que clicar em Compareceu ou Faltou
                    tdBotoes.querySelectorAll("input, button, label").forEach(ctrl => {
                        if (!ctrl.dataset.listenerContagem) {
                            ctrl.dataset.listenerContagem = "true";
                            ctrl.addEventListener("change", () => setTimeout(atualizarResumoContagemChamada, 20));
                            ctrl.addEventListener("click", () => setTimeout(atualizarResumoContagemChamada, 20));
                        }
                    });
                });

                refinarCardFinalizacaoPresenca();
                atualizarResumoContagemChamada();
            }

            // Conecta aos gatilhos nativos de renderização
            const _renderEscalaAnt = window.renderizarEscalaGeral;
            window.renderizarEscalaGeral = function () {
                if (typeof _renderEscalaAnt === "function") _renderEscalaAnt();
                refinarDOMTabelaEscalaGeral();
            };

            const _carregarChamadaAnt = window.carregarCoroinhasMissaCerimoniario;
            if (typeof _carregarChamadaAnt === "function") {
                window.carregarCoroinhasMissaCerimoniario = function () {
                    _carregarChamadaAnt();
                    refinarDOMTabelaPresenca();
                };
            }

            window.addEventListener("DOMContentLoaded", () => {
                setTimeout(() => {
                    refinarDOMTabelaEscalaGeral();
                    refinarDOMTabelaPresenca();
                }, 450);
            });
        })();

