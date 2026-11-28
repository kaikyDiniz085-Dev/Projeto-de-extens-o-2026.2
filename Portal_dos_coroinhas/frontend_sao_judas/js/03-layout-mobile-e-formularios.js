       // ============================================================================
        // CORREÇÃO GLOBAL E DEFINITIVA DE LAYOUT MOBILE (< 992px) + FOLHA A4 + MODAIS
        // ============================================================================

        let modoVisaoA4Mobile = "AJUSTADO"; // "AJUSTADO" | "LEITURA_VERTICAL" | "ZOOM_100"

        /**
         * Controla a exibição da Folha Resumida A4 no Celular/Tablet sem cortar o lado esquerdo!
         * Oferece 3 modos:
         * - "AJUSTADO": Folha A4 inteira reduzida proporcionalmente cabendo 100% na tela
         * - "LEITURA_VERTICAL": Colunas empilhadas verticalmente com letra grande para leitura no celular
         * - "ZOOM_100": Folha em tamanho real alinhada à esquerda para deslizar pro lado
         */
        function ajustarZoomFolhaA4Seguro() {
            const folhaA4 = document.getElementById("folha-a4-oficial");
            const wrapperA4 = document.querySelector(".a4-preview-wrapper");
            if (!folhaA4 || !wrapperA4) return;

            // Cria a barra de seleção de modo para telas menores que 1100px
            let barraZoomMobile = document.getElementById("barra-zoom-a4-mobile");
            if (!barraZoomMobile && window.innerWidth < 1100) {
                barraZoomMobile = document.createElement("div");
                barraZoomMobile.id = "barra-zoom-a4-mobile";
                barraZoomMobile.className = "d-flex flex-wrap align-items-center justify-content-between gap-2 bg-white border rounded-3 px-3 py-2 mb-2 shadow-sm";
                wrapperA4.insertAdjacentElement("beforebegin", barraZoomMobile);
            }

            if (barraZoomMobile) {
                barraZoomMobile.classList.toggle("d-none", window.innerWidth >= 1100);
                barraZoomMobile.innerHTML = `
                    <span class="small fw-bold text-wine">
                        <i class="fa-solid fa-mobile-screen-button me-1"></i>Visualização da Folha A4:
                    </span>
                    <div class="btn-group btn-group-sm flex-fill" role="group">
                        <button type="button" class="btn ${modoVisaoA4Mobile === 'AJUSTADO' ? 'btn-wine' : 'btn-outline-wine'}"
                                onclick="definirModoVisaoA4Mobile('AJUSTADO')">
                            Folha Inteira
                        </button>
                        <button type="button" class="btn ${modoVisaoA4Mobile === 'LEITURA_VERTICAL' ? 'btn-wine' : 'btn-outline-wine'}"
                                onclick="definirModoVisaoA4Mobile('LEITURA_VERTICAL')">
                            Leitura Vertical
                        </button>
                        <button type="button" class="btn ${modoVisaoA4Mobile === 'ZOOM_100' ? 'btn-wine' : 'btn-outline-wine'}"
                                onclick="definirModoVisaoA4Mobile('ZOOM_100')">
                            Zoom 100% (Deslizar)
                        </button>
                    </div>
                `;
            }

            // Se estiver no Desktop largo (>= 1100px) ou gerando o PDF oficial, mantém escala 1:1
            if (window.innerWidth >= 1100 || folhaA4.classList.contains("pdf-capture-active")) {
                folhaA4.classList.remove("a4-modo-leitura-mobile");
                folhaA4.style.transform = "none";
                wrapperA4.style.height = "auto";
                return;
            }

            // Modo 1: Leitura Vertical adaptada ao celular (1 coluna com letra grande)
            if (modoVisaoA4Mobile === "LEITURA_VERTICAL") {
                folhaA4.classList.add("a4-modo-leitura-mobile");
                folhaA4.style.transform = "none";
                wrapperA4.style.height = "auto";
                wrapperA4.scrollLeft = 0;
                return;
            }

            folhaA4.classList.remove("a4-modo-leitura-mobile");

            // Modo 2: Zoom 100% (alinhado na margem esquerda 0px para deslizar sem cortar nada!)
            if (modoVisaoA4Mobile === "ZOOM_100") {
                folhaA4.style.transform = "none";
                wrapperA4.style.height = "auto";
                wrapperA4.scrollLeft = 0;
                return;
            }

            // Modo 3 (Padrão): Folha A4 Inteira encaixada 100% na largura da tela do celular
            const larguraContainer = wrapperA4.clientWidth ? (wrapperA4.clientWidth - 16) : (window.innerWidth - 40);
            const larguraDisp = Math.max(larguraContainer, 270);
            const escala = Math.min(larguraDisp / 1060, 1);

            folhaA4.style.transformOrigin = "top left";
            folhaA4.style.transform = `scale(${escala})`;
            wrapperA4.scrollLeft = 0;

            setTimeout(() => {
                const alturaReal = folhaA4.offsetHeight || folhaA4.scrollHeight || 720;
                wrapperA4.style.height = `${Math.ceil(alturaReal * escala) + 20}px`;
            }, 60);
        }

        function definirModoVisaoA4Mobile(novoModo) {
            modoVisaoA4Mobile = novoModo;
            ajustarZoomFolhaA4Seguro();
        }

        // Garante que ao clicar em "Visualizar Escala Resumida" o ajuste da Folha A4 execute imediatamente!
        const _alternarModoEscalaResumidaBase = alternarModoEscalaResumida;
        alternarModoEscalaResumida = function (forcarEstado) {
            _alternarModoEscalaResumidaBase(forcarEstado);
            if (modoEscalaResumidaAtivo) {
                setTimeout(ajustarZoomFolhaA4Seguro, 50);
            }
        };

        // Garante que durante a exportação para PDF a Folha A4 saia sempre no formato Paisagem Oficial 1:1
        const _exportarPDFOriginalMob = exportarEscalaParaPDF;
        exportarEscalaParaPDF = function () {
            const folhaA4 = document.getElementById("folha-a4-oficial");
            const wrapperA4 = document.querySelector(".a4-preview-wrapper");
            if (folhaA4) {
                folhaA4.classList.remove("a4-modo-leitura-mobile");
                folhaA4.style.transform = "none";
            }
            if (wrapperA4) wrapperA4.style.height = "auto";

            _exportarPDFOriginalMob();

            setTimeout(ajustarZoomFolhaA4Seguro, 1800);
        };

        window.addEventListener("DOMContentLoaded", () => {
            setTimeout(ajustarZoomFolhaA4Seguro, 250);
        });

        window.addEventListener("resize", () => {
            ajustarZoomFolhaA4Seguro();
        });

        // ============================================================================
        // MÓDULO DE CONTROLE DE ACESSOS (ADMIN), E-MAIL PESSOAL E LOGIN SEM SENHA EXPOSTA
        // ============================================================================

        let listaCredenciaisAdmin = [];

        // 1. Configura a Tela de Login (Remove senhas pré-preenchidas e pede E-mail Pessoal)
        function configurarTelaLoginSegura() {
            const inputSenhaLogin = document.getElementById("login-password");
            if (inputSenhaLogin) {
                inputSenhaLogin.value = "";
                inputSenhaLogin.removeAttribute("value");
                inputSenhaLogin.placeholder = "Digite sua senha de acesso";
            }

            const inputEmailLogin = document.getElementById("login-email");
            if (inputEmailLogin) {
                inputEmailLogin.placeholder = "seu.nome@gmail.com";
            }

            const labelEmailLogin = document.querySelector('label[for="login-email"]');
            if (labelEmailLogin) {
                labelEmailLogin.textContent = "E-mail Pessoal";
            }

            const inputDispEmail = document.getElementById("disp-email");
            if (inputDispEmail) {
                inputDispEmail.placeholder = "seu.email.pessoal@gmail.com";
            }
            const labelDispEmail = document.querySelector('label[for="disp-email"]');
            if (labelDispEmail) {
                labelDispEmail.innerHTML = `1. Seu E-mail Pessoal <span class="text-danger">*</span>`;
            }
        }

        // 3. Atualiza o formulário "Incluir Membro" (Imagem 2) para pedir E-mail Pessoal + Senha criada pelo Admin
        function aprimorarFormularioInclusaoMembroAdmin() {
            const inputNovoEmail = document.getElementById("novo-membro-email");
            if (!inputNovoEmail) return;

            inputNovoEmail.placeholder = "E-mail pessoal (ex: nome@gmail.com)";

            const formIncluir = inputNovoEmail.closest("form");
            if (!formIncluir || document.getElementById("novo-membro-senha")) return;

            formIncluir.innerHTML = `
                <div class="col-12 col-md-3">
                    <input type="text" id="novo-membro-nome" class="form-control form-control-sm" placeholder="Nome do Usuário" required>
                </div>
                <div class="col-12 col-md-3">
                    <input type="email" id="novo-membro-email" class="form-control form-control-sm" placeholder="E-mail pessoal (ex: @gmail.com)" required>
                </div>
                <div class="col-6 col-md-2">
                    <input type="text" id="novo-membro-senha" class="form-control form-control-sm fw-bold text-wine" placeholder="Criar Senha *" required>
                </div>
                <div class="col-6 col-md-2">
                    <select id="novo-membro-papel" class="form-select form-select-sm" required>
                        <option value="Coroinha">Coroinha</option>
                        <option value="Cerimoniário">Cerimoniário</option>
                        <option value="Coordenação">Coordenação</option>
                    </select>
                </div>
                <div class="col-12 col-md-2 d-grid">
                    <button type="submit" class="btn btn-sm btn-wine fw-bold">
                        <i class="fa-solid fa-plus me-1"></i> Incluir
                    </button>
                </div>
            `;
        }

        // Sobrescreve a função de adicionar membro para enviar a senha criada pelo Admin
        async function adicionarNovoMembroAdmin(event) {
            event.preventDefault();
            const nome = (document.getElementById("novo-membro-nome")?.value || "").trim().toUpperCase();
            const email = (document.getElementById("novo-membro-email")?.value || "").trim().toLowerCase();
            const senha = (document.getElementById("novo-membro-senha")?.value || "").trim();
            const papel = document.getElementById("novo-membro-papel")?.value || "Coroinha";

            if (!nome || !email || !senha) {
                mostrarToast("Campos Obrigatórios", "Informe o Nome, o E-mail Pessoal e a Senha de acesso.", "warning");
                return;
            }

            try {
                await apiFetch("/membros/", {
                    method: "POST",
                    body: JSON.stringify({ nome, email, papel, senha })
                });
                document.getElementById("novo-membro-nome").value = "";
                document.getElementById("novo-membro-email").value = "";
                document.getElementById("novo-membro-senha").value = "";

                await sincronizarDadosComAPI();
                await carregarTabelaCredenciaisAdmin();
                renderizarPainelAdministrador();
                popularSelectSubstitutos();
                mostrarToast("Usuário Cadastrado!", `${nome} foi incluído com a senha definida pelo Admin.`, "success");
            } catch (err) {
                mostrarToast("Erro ao Incluir", err.message, "warning");
            }
        }

        // 4. Injeta a Nova Aba 7 no Painel Admin: "7. Usuários e Senhas (Controle de Acesso)"
        function injetarAbaControleSenhasAdmin() {
            const ulTabs = document.getElementById("adminTabs");
            const sectionAdmin = document.getElementById("view-admin");
            if (!ulTabs || !sectionAdmin || document.getElementById("tab-btn-credenciais")) return;

            const li = document.createElement("li");
            li.className = "nav-item";
            li.setAttribute("role", "presentation");
            li.innerHTML = `
                <button class="nav-link" id="tab-btn-credenciais" type="button" onclick="alternarAbaAdmin('credenciais')">
                    <i class="fa-solid fa-key me-1 text-warning"></i> 7. Usuários e Senhas
                </button>
            `;
            ulTabs.appendChild(li);

            const pane = document.createElement("div");
            pane.id = "admin-pane-credenciais";
            pane.className = "d-none";
            pane.innerHTML = `
                <div class="card border-0 shadow-sm rounded-4 mb-4" style="border-top: 5px solid var(--liturgical-wine) !important;">
                    <div class="card-header bg-white border-bottom p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div>
                            <span class="badge bg-dark text-warning fw-bold mb-1">
                                <i class="fa-solid fa-user-lock me-1"></i> Controle de Acesso
                            </span>
                            <h5 class="h6 fw-bold mb-0 text-dark">
                                Usuários, E-mails e Senhas
                            </h5>
                            <small class="text-muted">
                                Visualize e altere a qualquer momento o nome de usuário, o e-mail pessoal e a senha fornecida a cada membro da pastoral.
                            </small>
                        </div>
                        <div class="d-flex flex-wrap gap-2">
                            <input type="text" id="filtro-busca-credenciais" class="form-control form-control-sm" style="min-width: 210px;"
                                   placeholder="Buscar usuário ou e-mail..." oninput="renderizarTabelaCredenciaisAdmin()">
                            <button type="button" class="btn btn-sm btn-gold fw-bold" onclick="gerarSenhasIndividuaisParaTodosAdmin()">
                                <i class="fa-solid fa-wand-magic-sparkles me-1"></i> Gerar Senhas Individuais Automáticas
                            </button>
                        </div>
                    </div>

                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover align-middle mb-0 small" id="tabela-controle-credenciais">
                                <thead class="table-light text-uppercase" style="font-size: 0.74rem;">
                                    <tr>
                                        <th class="ps-3">Usuário / Nome no Perfil</th>
                                        <th>E-mail Pessoal do Usuário</th>
                                        <th>Papel Interno</th>
                                        <th>Senha de Acesso (Admin)</th>
                                        <th class="text-end pe-3">Ações de Controle</th>
                                    </tr>
                                </thead>
                                <tbody id="tbody-admin-credenciais">
                                    <!-- Populado via JS -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;

            sectionAdmin.appendChild(pane);
        }

        async function carregarTabelaCredenciaisAdmin() {
            const possuiPermissaoAdmin = Boolean(usuarioLogado && (usuarioLogado.isAdmin || usuarioLogado.papel === "Coordenação"));
            if (!possuiPermissaoAdmin) return;

            try {
                listaCredenciaisAdmin = await apiFetch("/membros/credenciais");
                renderizarTabelaCredenciaisAdmin();
            } catch (e) {
                console.warn("Erro ao carregar credenciais:", e);
            }
        }

        function gerarSenhaAleatoriaLinha(userId) {
            const inputNome = document.getElementById(`cred-nome-${userId}`)?.value || "SJT";
            const prefixo = inputNome.trim().substring(0, 3).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const num = Math.floor(100 + Math.random() * 900);
            const inputSenha = document.getElementById(`cred-senha-${userId}`);
            if (inputSenha) {
                inputSenha.value = `${prefixo}${num}`;
            }
        }

        async function salvarCredenciaisMembroAdmin(userId) {
            const nome = (document.getElementById(`cred-nome-${userId}`)?.value || "").trim().toUpperCase();
            const email = (document.getElementById(`cred-email-${userId}`)?.value || "").trim().toLowerCase();
            const papel = document.getElementById(`cred-papel-${userId}`)?.value || "Coroinha";
            const senha = (document.getElementById(`cred-senha-${userId}`)?.value || "").trim();

            if (!nome || !email || !senha) {
                mostrarToast("Atenção", "O Usuário, o E-mail Pessoal e a Senha não podem ficar vazios.", "warning");
                return;
            }

            try {
                await apiFetch(`/membros/${userId}/credenciais`, {
                    method: "PUT",
                    body: JSON.stringify({ nome, email, papel, senha })
                });

                await sincronizarDadosComAPI();
                await carregarTabelaCredenciaisAdmin();
                atualizarSelectLoginComMembrosReais();

                mostrarToast(
                    "Credenciais Atualizadas!",
                    `Os dados de acesso e senha de ${nome} foram alterados com sucesso.`,
                    "success"
                );
            } catch (err) {
                mostrarToast("Erro ao Salvar", err.message, "warning");
            }
        }

        async function gerarSenhasIndividuaisParaTodosAdmin() {
            if (!confirm("Deseja gerar uma senha única e individual para cada membro (ex: ali482, rob915) e salvar no banco de dados?")) return;

            try {
                for (const u of listaCredenciaisAdmin) {
                    if (u.nome === "KAIKY DINIZ") continue; // Mantém a senha atual do Admin principal
                    const prefixo = u.nome.trim().substring(0, 3).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    const codigoNum = 100 + ((u.id * 37) % 899);
                    const novaSenhaUnica = `${prefixo}${codigoNum}`;

                    await apiFetch(`/membros/${u.id}/credenciais`, {
                        method: "PUT",
                        body: JSON.stringify({
                            nome: u.nome,
                            email: u.email,
                            papel: u.papel,
                            senha: novaSenhaUnica
                        })
                    });
                }

                await carregarTabelaCredenciaisAdmin();
                mostrarToast("Senhas Individuais Geradas!", "Cada membro agora possui sua própria senha exclusiva na tabela.", "success");
            } catch (err) {
                mostrarToast("Erro", err.message, "warning");
            }
        }

        function copiarAcessoMembroWhatsApp(userId) {
            const nome = document.getElementById(`cred-nome-${userId}`)?.value || "";
            const email = document.getElementById(`cred-email-${userId}`)?.value || "";
            const senha = document.getElementById(`cred-senha-${userId}`)?.value || "";

            const texto = `*Pastoral dos Coroinhas - São Judas Tadeu*\nOlá, *${nome}*! Seguem seus dados de acesso ao sistema:\n\n👤 *Perfil:* ${nome}\n✉️ *E-mail:* ${email}\n🔑 *Senha:* ${senha}`;
            navigator.clipboard?.writeText(texto);
            mostrarToast("Copiado para o WhatsApp!", `As credenciais de ${nome} foram copiadas para a área de transferência.`, "info");
        }

        function atualizarSelectLoginComMembrosReais() {
            const selectLogin = document.getElementById("quick-user-select");
            if (!selectLogin || coroinhasDB.length === 0) return;

            const membrosVisiveis = coroinhasDB
                .filter(m => m.nome !== "consertar")
                .sort((a, b) => a.nome.localeCompare(b.nome));

            selectLogin.innerHTML = `<option value="" disabled selected>Escolha seu nome na lista...</option>` +
                membrosVisiveis.map(m => `<option value="${m.id}">${m.nome}</option>`).join("");
        }

        // Alterna as abas do painel Admin (inclui 'credenciais') e memoriza a aba atual
        function alternarAbaAdminBase(aba) {
            const todasAbas = ["validacoes", "overview", "faltas-trocas", "disponibilidades", "gestao", "construtor-forms", "credenciais"];
            todasAbas.forEach(item => {
                const pane = document.getElementById(`admin-pane-${item}`);
                const btn = document.getElementById(`tab-btn-${item}`);
                if (pane) pane.classList.toggle("d-none", item !== aba);
                if (btn) btn.classList.toggle("active", item === aba);
            });
            if (aba === "credenciais") {
                carregarTabelaCredenciaisAdmin();
            }
            localStorage.setItem("saojudas_aba_admin_atual", aba);
        }

        function alternarAbaAdmin(aba) {
            alternarAbaAdminBase(aba);
            ganchosAlternarAbaAdmin.forEach(etapa => etapa(aba));
        }

        ganchosRenderAdmin.antes.unshift(
            () => injetarAbaControleSenhasAdmin(),
            () => aprimorarFormularioInclusaoMembroAdmin()
        );
        ganchosRenderAdmin.depois.push(() => carregarTabelaCredenciaisAdmin());

       window.addEventListener("DOMContentLoaded", () => {
            configurarTelaLoginSegura();
            injetarAbaControleSenhasAdmin();
            aprimorarFormularioInclusaoMembroAdmin();
            setTimeout(() => {
                configurarTelaLoginSegura();
            }, 350);
        });

        // ============================================================================
        // REMOÇÃO DE "ESQUECEU SENHA?" NA TELA DE LOGIN
        // ============================================================================

        function aplicarAjustesFinaisLoginECredenciais() {
            // 1. Remove definitivamente o botão/link "Esqueceu?" da tela de login
            const spansLogin = document.querySelectorAll("#form-login span");
            spansLogin.forEach(sp => {
                if ((sp.textContent || "").trim().toLowerCase().includes("esqueceu")) {
                    sp.remove();
                }
            });
        }

        window.addEventListener("DOMContentLoaded", () => {
            aplicarAjustesFinaisLoginECredenciais();
        });

        // ============================================================================
        // AJUSTES SOLICITADOS:
        // 1. Tabela da Aba 5 apenas com Nome, Papel Inalterável e Histórico (Sem E-mail)
        // 2. Cadastro de Novo Usuário movido da Aba 5 para a Aba 7 (Usuários e Senhas)
        // 3. Adição do Horário Limite junto à Data Limite no Construtor do Forms (Aba 6)
      
        // ============================================================================

        // Garante que o horário limite exista na configuração ativa do formulário
        if (!configFormularioAtivo.horarioLimite) {
            configFormularioAtivo.horarioLimite = "23:59";
        }

        /**
         * 2º Ajuste: Coloca o formulário de Cadastramento de Novo Usuário dentro da Aba 7 (Usuários e Senhas)
         */
        function transferirCadastroParaAbaUsuariosESenhas() {
            const paneCredenciais = document.getElementById("admin-pane-credenciais");
            if (!paneCredenciais) return;

            const cardCredenciais = paneCredenciais.querySelector(".card");
            if (!cardCredenciais || document.getElementById("box-cadastro-novo-usuario-aba7")) return;

            const cardHeader = cardCredenciais.querySelector(".card-header");
            if (!cardHeader) return;

            const formCadastroHTML = `
                <div id="box-cadastro-novo-usuario-aba7" class="p-3 bg-light border-bottom">
                    <label class="form-label small fw-bold text-wine text-uppercase mb-2 d-block">
                        <i class="fa-solid fa-user-plus me-1"></i> Cadastrar Novo Usuário e Senha de Acesso
                    </label>
                    <form class="row g-2 align-items-center" onsubmit="adicionarNovoMembroAdmin(event)">
                        <div class="col-12 col-md-3">
                            <input type="text" id="novo-membro-nome" class="form-control form-control-sm"
                                   placeholder="Nome do Usuário" required>
                        </div>
                        <div class="col-12 col-md-3">
                            <input type="email" id="novo-membro-email" class="form-control form-control-sm"
                                   placeholder="E-mail pessoal (ex: nome@gmail.com)" required>
                        </div>
                        <div class="col-6 col-md-2">
                            <input type="text" id="novo-membro-senha" class="form-control form-control-sm fw-bold text-wine"
                                   placeholder="Criar Senha *" required>
                        </div>
                        <div class="col-6 col-md-2">
                            <select id="novo-membro-papel" class="form-select form-select-sm fw-semibold" required>
                                <option value="Coroinha">Coroinha</option>
                                <option value="Cerimoniário">Cerimoniário</option>
                                <option value="Coordenação">Coordenação</option>
                            </select>
                        </div>
                        <div class="col-12 col-md-2 d-grid">
                            <button type="submit" class="btn btn-sm btn-wine fw-bold py-2">
                                <i class="fa-solid fa-plus me-1"></i> Incluir Usuário
                            </button>
                        </div>
                    </form>
                </div>
            `;

            cardHeader.insertAdjacentHTML("afterend", formCadastroHTML);
        }

        // Atualiza a exibição do Prazo + Horário Limite na página oficial do Formulário (#view-disponibilidade)
        const _atualizarInterfaceDispHorario = atualizarInterfaceFormularioDisponibilidade;
        atualizarInterfaceFormularioDisponibilidade = function () {
            _atualizarInterfaceDispHorario();

            const prazoCompleto = obterTextoPrazoComHorario(configFormularioAtivo);

            const badgePrazo = document.getElementById("status-envio-disponibilidade");
            if (badgePrazo) {
                badgePrazo.innerHTML = `<i class="fa-regular fa-clock me-1"></i> Prazo limite: ${prazoCompleto}`;
            }

            const viewDisp = document.getElementById("view-disponibilidade");
            if (viewDisp) {
                const cardsPerguntas = viewDisp.querySelectorAll(".forms-question-card");
                if (cardsPerguntas[1]) {
                    const pPrazo = cardsPerguntas[1].querySelector("p.fw-semibold");
                    if (pPrazo) {
                        pPrazo.textContent = `O formulário ficará disponível até ${prazoCompleto}.`;
                    }
                }
            }
        };

        // Atualiza também o Modal de Pré-visualização ("Visualizar e Testar Forms") com a Data e Horário Limite
        const _abrirModalPreviewBaseHorario = abrirModalPreviewTesteForms;
        abrirModalPreviewTesteForms = function () {
            _abrirModalPreviewBaseHorario();
            const dataLim = (document.getElementById("cfg-form-prazo")?.value || "28 do mês").trim();
            const horaLim = (document.getElementById("cfg-form-horario-limite")?.value || "23:59").trim();
            const prazoCompletoPreview = horaLim ? `${dataLim} às ${horaLim}h` : dataLim;

            const containerPreview = document.getElementById("corpo-simulacao-preview-forms");
            const smallPrazo = containerPreview?.querySelector(".forms-section-card small.text-danger");
            if (smallPrazo) {
                smallPrazo.innerHTML = `* Indica uma pergunta obrigatória • Prazo limite: <strong>${prazoCompletoPreview}</strong>`;
            }
        };

        // Conecta as atualizações ao ciclo de renderização do Painel Admin
        ganchosRenderAdmin.depois.push(() => {
            simplificarTabelaMembrosAba5();
            transferirCadastroParaAbaUsuariosESenhas();
            injetarCampoHorarioLimiteNoConstrutorForms();
        });

        window.addEventListener("DOMContentLoaded", () => {
            setTimeout(() => {
                simplificarTabelaMembrosAba5();
                transferirCadastroParaAbaUsuariosESenhas();
                injetarCampoHorarioLimiteNoConstrutorForms();
                atualizarInterfaceFormularioDisponibilidade();
            }, 380);
        });

