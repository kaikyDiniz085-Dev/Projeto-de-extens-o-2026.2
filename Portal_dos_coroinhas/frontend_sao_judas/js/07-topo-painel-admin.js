        // ============================================================================
        // LIMPEZA EXCLUSIVA DO TOPO DO PAINEL ADMIN E DOS BOTÕES DE ROLAGEM (#adminTabs)
        
        // ============================================================================
        (function () {
            function limparTopoEBotoesRolagemAdmin() {
                const viewAdmin = document.getElementById("view-admin");
                if (!viewAdmin) return;

                // 1. Simplifica o título e os 2 botões de ação do topo
                const blocoTopo = viewAdmin.querySelector(":scope > div:first-of-type");
                if (blocoTopo) {
                    const titulo = blocoTopo.querySelector("h1, h2, h3");
                    if (titulo) {
                        titulo.textContent = "Coordenação";
                        titulo.className = "h4 font-liturgical fw-bold text-wine mb-2 mb-md-0";
                    }

                    const btnA4 = blocoTopo.querySelector('button[onclick*="Folha"], button[onclick*="Resumida"], button[onclick*="escala"]');
                    if (btnA4) {
                        btnA4.innerHTML = "Folha A4";
                        btnA4.className = "btn btn-sm btn-outline-wine fw-semibold px-3 py-2";
                    }

                    const btnPdf = blocoTopo.querySelector(".dropdown-toggle");
                    if (btnPdf) {
                        btnPdf.innerHTML = "Exportar PDF";
                        btnPdf.className = "btn btn-sm btn-gold fw-bold px-3 py-2 dropdown-toggle";
                    }

                    const containerBotoes = btnA4?.parentElement;
                    if (containerBotoes) {
                        containerBotoes.className = "d-flex flex-row gap-2 width-auto";
                    }
                }

                // 2. Simplifica os títulos dos 4 cards de indicadores (KPIs)
                const linhaKpis = viewAdmin.querySelector(":scope > .row:first-of-type");
                if (linhaKpis) {
                    const titulosCurtos = [
                        "Efetivo Ativo",
                        "Presença",
                        "Vagas Abertas",
                        "Trocas no Mês"
                    ];
                    const cards = linhaKpis.querySelectorAll(".card");
                    cards.forEach((card, idx) => {
                        const labelTopo = card.querySelector("span.text-muted, small.text-muted, div.text-muted, h6");
                        if (labelTopo && titulosCurtos[idx]) {
                            labelTopo.textContent = titulosCurtos[idx];
                            labelTopo.className = "small fw-bold text-secondary d-block";
                        }
                    });
                }

                // 3. Encurta os botões de rolagem horizontal (#adminTabs), removendo frases longas e ícones
                const mapaBotoesRolagem = {
                    "tab-btn-validacoes": "Validações",
                    "tab-btn-overview": "Resumo",
                    "tab-btn-faltas-trocas": "Faltas e Trocas",
                    "tab-btn-disponibilidades": "Disponibilidade",
                    "tab-btn-gestao": "Escalas",
                    "tab-btn-construtor-forms": "Formulário",
                    "tab-btn-credenciais": "Acessos"
                };

                Object.entries(mapaBotoesRolagem).forEach(([idBotao, textoCurto]) => {
                    const btn = document.getElementById(idBotao);
                    if (!btn) return;

                    const badgeExistente = btn.querySelector(".badge");
                    btn.textContent = textoCurto;
                    if (badgeExistente) {
                        btn.appendChild(badgeExistente);
                    }
                });
            }

            // Mantém a limpeza ativa sempre que o painel de admin for renderizado
            ganchosRenderAdmin.depois.push(() => limparTopoEBotoesRolagemAdmin());

            window.addEventListener("DOMContentLoaded", () => {
                setTimeout(limparTopoEBotoesRolagemAdmin, 480);
            });
        })();
        
