        // ============================================================================
        // REFATORAÇÃO VISUAL E DE USABILIDADE: ABA ACESSOS (#admin-pane-credenciais)
        // Layout compacto, busca com filtro por papel e overflow horizontal controlado
        // ============================================================================
        (function () {
            const NOMES_COORD_E_CERIM = ["KAIKY DINIZ", "MARIA ALICE"];
            const NOMES_SOMENTE_COORD = ["VERIANE", "ROBERTA"];
            let filtroPapelAcessos = "TODOS";

            function normalizarTextoBusca(valor) {
                return String(valor || "")
                    .trim()
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "");
            }

            window.alternarCadastroNovoUsuarioAcessos = function () {
                const box = document.getElementById("box-cadastro-novo-usuario-aba7");
                const btn = document.getElementById("btn-toggle-novo-usuario-acessos");
                if (!box) return;

                const ficouOculto = box.classList.toggle("d-none");
                if (btn) {
                    btn.className = ficouOculto
                        ? "btn btn-sm btn-wine fw-semibold"
                        : "btn btn-sm btn-outline-wine fw-semibold";
                    btn.innerHTML = ficouOculto
                        ? `<i class="fa-solid fa-user-plus me-1"></i> Novo Usuário`
                        : `<i class="fa-solid fa-xmark me-1"></i> Fechar Cadastro`;
                }
                if (!ficouOculto) {
                    document.getElementById("novo-membro-nome")?.focus();
                }
            };

            window.definirFiltroPapelAcessos = function (papel) {
                filtroPapelAcessos = papel;
                document.querySelectorAll("#admin-pane-credenciais .acessos-role-pill").forEach(btn => {
                    btn.classList.toggle("active", btn.dataset.papel === papel);
                });
                window.renderizarTabelaCredenciaisAdmin();
            };

            window.limparBuscaAcessos = function () {
                const input = document.getElementById("filtro-busca-credenciais");
                if (input) {
                    input.value = "";
                    input.focus();
                }
                window.renderizarTabelaCredenciaisAdmin();
            };

            function refatorarEstruturaPainelAcessos() {
                const pane = document.getElementById("admin-pane-credenciais");
                if (!pane || pane.dataset.layoutCompacto === "true") return;

                pane.dataset.layoutCompacto = "true";
                pane.innerHTML = `
                    <div class="acessos-shell mb-4">
                        <!-- Cabeçalho Compacto -->
                        <div class="acessos-header">
                            <div class="d-flex align-items-center gap-2">
                                <h5 class="h6 fw-bold mb-0 text-wine">Controle de Acessos</h5>
                                <span id="badge-contador-acessos" class="badge rounded-pill bg-light text-dark border" style="font-size: 0.72rem;">
                                    0 perfis
                                </span>
                            </div>

                            <div class="acessos-header-actions">
                                <button type="button" id="btn-toggle-novo-usuario-acessos"
                                        class="btn btn-sm btn-wine fw-semibold"
                                        onclick="window.alternarCadastroNovoUsuarioAcessos()">
                                    <i class="fa-solid fa-user-plus me-1"></i> Novo Usuário
                                </button>
                                <button type="button" class="btn btn-sm btn-gold fw-bold"
                                        onclick="gerarSenhasIndividuaisParaTodosAdmin()">
                                    <i class="fa-solid fa-wand-magic-sparkles me-1"></i> Gerar Senhas
                                </button>
                            </div>
                        </div>

                        <!-- Cadastro Recolhível (Mesmos IDs e onsubmit originais) -->
                        <div id="box-cadastro-novo-usuario-aba7" class="acessos-cadastro-box d-none">
                            <form class="row g-2 align-items-center" onsubmit="adicionarNovoMembroAdmin(event)">
                                <div class="col-12 col-md-3">
                                    <input type="text" id="novo-membro-nome" class="form-control form-control-sm"
                                           placeholder="Nome completo *" required>
                                </div>
                                <div class="col-12 col-md-3">
                                    <input type="email" id="novo-membro-email" class="form-control form-control-sm"
                                           placeholder="E-mail pessoal *" required>
                                </div>
                                <div class="col-6 col-md-2">
                                    <input type="text" id="novo-membro-senha" class="form-control form-control-sm fw-bold text-wine"
                                           placeholder="Senha inicial *" required>
                                </div>
                                <div class="col-6 col-md-2">
                                    <select id="novo-membro-papel" class="form-select form-select-sm fw-semibold" required>
                                        <option value="Coroinha">Coroinha</option>
                                        <option value="Cerimoniário">Cerimoniário</option>
                                        <option value="Coordenação / Cerimoniário">Coordenação / Cerimoniário</option>
                                        <option value="Coordenação">Somente Coordenação</option>
                                    </select>
                                </div>
                                <div class="col-12 col-md-2 d-grid">
                                    <button type="submit" class="btn btn-sm btn-wine fw-bold" style="height: 36px;">
                                        <i class="fa-solid fa-plus me-1"></i> Incluir
                                    </button>
                                </div>
                            </form>
                        </div>

                        <!-- Barra de Busca + Filtro Rápido por Papel -->
                        <div class="acessos-toolbar">
                            <div class="acessos-search-wrap">
                                <i class="fa-solid fa-magnifying-glass"></i>
                                <input type="text" id="filtro-busca-credenciais" class="form-control form-control-sm"
                                       placeholder="Buscar por nome, e-mail ou papel..."
                                       oninput="renderizarTabelaCredenciaisAdmin()">
                                <button type="button" id="btn-limpar-busca-acessos"
                                        class="btn-limpar-busca-acessos d-none"
                                        onclick="window.limparBuscaAcessos()" title="Limpar busca">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>

                            <div class="acessos-role-pills" role="group" aria-label="Filtrar por papel">
                                <button type="button" class="acessos-role-pill active" data-papel="TODOS"
                                        onclick="window.definirFiltroPapelAcessos('TODOS')">Todos</button>
                                <button type="button" class="acessos-role-pill" data-papel="Coroinha"
                                        onclick="window.definirFiltroPapelAcessos('Coroinha')">Coroinha</button>
                                <button type="button" class="acessos-role-pill" data-papel="Cerimoniário"
                                        onclick="window.definirFiltroPapelAcessos('Cerimoniário')">Cerimoniário</button>
                                <button type="button" class="acessos-role-pill" data-papel="Coordenação"
                                        onclick="window.definirFiltroPapelAcessos('Coordenação')">Coordenação</button>
                            </div>
                        </div>

                        <!-- Dica Mobile de Rolagem Lateral -->
                        <div class="acessos-scroll-hint">
                            <span><i class="fa-solid fa-arrows-left-right text-wine me-1"></i>Deslize a tabela para o lado para editar e-mail, papel e senha</span>
                        </div>

                        <!-- Tabela Compacta com Rolagem Lateral e Vertical Controladas -->
                        <div class="acessos-table-scroll">
                            <table class="table align-middle mb-0 small" id="tabela-controle-credenciais">
                                <thead>
                                    <tr>
                                        <th>Usuário</th>
                                        <th>E-mail Pessoal</th>
                                        <th>Papel</th>
                                        <th>Senha</th>
                                        <th class="text-end">Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="tbody-admin-credenciais"></tbody>
                            </table>
                        </div>

                        <div class="acessos-footer">
                            <span id="texto-resumo-acessos">Carregando perfis...</span>
                            <span class="d-none d-sm-inline">Alterações salvas individualmente por linha</span>
                        </div>
                    </div>
                `;
            }

            // Renderização compacta preservando integralmente regras, IDs e handlers
            window.renderizarTabelaCredenciaisAdmin = function () {
                refatorarEstruturaPainelAcessos();

                const tbody = document.getElementById("tbody-admin-credenciais");
                if (!tbody) return;

                const inputBusca = document.getElementById("filtro-busca-credenciais");
                const termoRaw = (inputBusca?.value || "").trim();
                const termo = normalizarTextoBusca(termoRaw);

                document.getElementById("btn-limpar-busca-acessos")?.classList.toggle("d-none", termoRaw === "");

                const todos = Array.isArray(listaCredenciaisAdmin) ? listaCredenciaisAdmin : [];

                const filtrados = todos.filter(u => {
                    const nomeUpper = String(u.nome || "").trim().toUpperCase();
                    const papelEfetivo = NOMES_COORD_E_CERIM.includes(nomeUpper)
                        ? "Coordenação / Cerimoniário"
                        : (NOMES_SOMENTE_COORD.includes(nomeUpper) ? "Coordenação" : (u.papel || "Coroinha"));

                    const matchTexto = !termo ||
                        normalizarTextoBusca(u.nome).includes(termo) ||
                        normalizarTextoBusca(u.email).includes(termo) ||
                        normalizarTextoBusca(papelEfetivo).includes(termo);

                    let matchPapel = true;
                    if (filtroPapelAcessos === "Coroinha") {
                        matchPapel = papelEfetivo === "Coroinha";
                    } else if (filtroPapelAcessos === "Cerimoniário") {
                        matchPapel = papelEfetivo.includes("Cerimoniário");
                    } else if (filtroPapelAcessos === "Coordenação") {
                        matchPapel = papelEfetivo.includes("Coordenação");
                    }

                    return matchTexto && matchPapel;
                });

                const badgeCont = document.getElementById("badge-contador-acessos");
                const resumoFooter = document.getElementById("texto-resumo-acessos");
                if (badgeCont) badgeCont.textContent = `${filtrados.length} de ${todos.length}`;
                if (resumoFooter) {
                    resumoFooter.textContent = filtrados.length === todos.length
                        ? `Exibindo todos os ${todos.length} perfis`
                        : `Exibindo ${filtrados.length} de ${todos.length} perfis filtrados`;
                }

                if (filtrados.length === 0) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="5" class="text-center py-4 text-muted">
                                Nenhum perfil encontrado para o filtro aplicado.
                            </td>
                        </tr>
                    `;
                    return;
                }

                tbody.innerHTML = filtrados.map(u => {
                    const nomeUpper = String(u.nome || "").trim().toUpperCase();
                    const papelAtual = NOMES_COORD_E_CERIM.includes(nomeUpper)
                        ? "Coordenação / Cerimoniário"
                        : (NOMES_SOMENTE_COORD.includes(nomeUpper) ? "Coordenação" : u.papel);

                    return `
                        <tr id="row-cred-${u.id}">
                            <td>
                                <input type="text" id="cred-nome-${u.id}" class="form-control form-control-sm fw-bold text-dark" value="${u.nome}">
                            </td>
                            <td>
                                <input type="email" id="cred-email-${u.id}" class="form-control form-control-sm" value="${u.email}">
                            </td>
                            <td>
                                <select id="cred-papel-${u.id}" class="form-select form-select-sm fw-semibold">
                                    <option value="Coroinha" ${papelAtual === "Coroinha" ? "selected" : ""}>Coroinha</option>
                                    <option value="Cerimoniário" ${papelAtual === "Cerimoniário" ? "selected" : ""}>Cerimoniário</option>
                                    <option value="Coordenação / Cerimoniário" ${papelAtual === "Coordenação / Cerimoniário" ? "selected" : ""}>Coordenação / Cerimoniário</option>
                                    <option value="Coordenação" ${papelAtual === "Coordenação" ? "selected" : ""}>Somente Coordenação</option>
                                </select>
                            </td>
                            <td>
                                <div class="input-group input-group-sm">
                                    <input type="text" id="cred-senha-${u.id}" class="form-control fw-bold text-wine" value="${u.senha_visivel || ''}">
                                    <button type="button" class="btn btn-outline-secondary" onclick="gerarSenhaAleatoriaLinha(${u.id})" title="Gerar senha aleatória">
                                        <i class="fa-solid fa-key"></i>
                                    </button>
                                </div>
                            </td>
                            <td class="text-end">
                                <div class="acessos-row-actions">
                                    <button type="button" class="btn btn-sm btn-outline-wine" onclick="copiarAcessoMembroWhatsApp(${u.id})" title="Copiar credenciais">
                                        <i class="fa-regular fa-copy"></i>
                                    </button>
                                    <button type="button" class="btn btn-sm btn-success fw-bold" onclick="salvarCredenciaisMembroAdmin(${u.id})">
                                        Salvar
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join("");
            };
            renderizarTabelaCredenciaisAdmin = window.renderizarTabelaCredenciaisAdmin;

            ganchosAlternarAbaAdmin.push(aba => {
                if (aba === "credenciais") {
                    refatorarEstruturaPainelAcessos();
                }
            });

            window.addEventListener("DOMContentLoaded", () => {
                setTimeout(() => {
                    refatorarEstruturaPainelAcessos();
                    if (Array.isArray(listaCredenciaisAdmin) && listaCredenciaisAdmin.length > 0) {
                        window.renderizarTabelaCredenciaisAdmin();
                    }
                }, 520);
            });
        })();

