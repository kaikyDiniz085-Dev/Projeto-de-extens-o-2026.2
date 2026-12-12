// ============================================================================
// TELA: LOGIN EM DUAS ETAPAS
// 1) escolha da comunidade (cartões com prévia da igreja);
// 2) acesso rápido por conta de e-mail (Google ou Microsoft: simulado)
//    ou acesso manual com nome (só nomes da comunidade) e senha.
// ============================================================================
(function () {
    "use strict";

    const { icone, esc } = UI;
    let comunidadeEscolhida = null;
    let mensagemErro = "";
    let membroSelecionado = "";

    // Comunidade em destaque (foto da igreja ao fundo). No computador vem do
    // mouse ou do teclado; no celular, do primeiro toque (o segundo confirma).
    let previa = "";

    function etapaComunidade() {
        return `<div class="space-y-1.5">${Object.values(window.COMUNIDADES).map(c => `
            <button type="button" data-acao="escolher-comunidade" data-id="${c.id}" data-ativo="${previa === c.id ? "1" : "0"}"
                class="opcao-comunidade flex w-full items-center gap-3 rounded-xl border border-white/70 bg-white/75 p-2 text-left transition duration-200 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaria/40">
                <img src="${esc(c.foto)}" alt="" class="h-11 w-11 shrink-0 rounded-lg object-cover" style="object-position:${esc(c.fotoPosicao)}">
                <span class="min-w-0 flex-1">
                    <strong class="block text-[15px] font-semibold leading-tight text-slate-900">${esc(c.nome)}</strong>
                    ${c.id === "matriz" ? `<span class="mt-0.5 block text-[13px] leading-snug text-slate-500">${esc(c.local)}</span>` : ""}
                </span>
                <span class="seta-comunidade flex h-8 min-w-[2rem] shrink-0 items-center justify-center gap-1 rounded-full bg-slate-100 px-2 text-xs font-semibold text-slate-500 transition duration-200">
                    <span class="entrar-comunidade pl-1">Entrar</span>${icone("direita", "h-4 w-4")}
                </span>
            </button>`).join("")}</div>`;
    }

    // Identidade visual por comunidade: São Judas em vinho e branco; Matriz
    // mantém o azul-marinho institucional. O atributo fica no <body> para
    // alcançar também as janelas (modais) abertas na tela de entrada.
    function aplicarTema() {
        document.body.dataset.temaLogin = (comunidadeEscolhida || previa) === "sjt" ? "sjt" : "";
    }

    function definirPrevia(id) {
        previa = id || "";
        aplicarTema();
        const tela = document.getElementById("login-tela");
        if (tela) tela.dataset.previa = previa;
        document.querySelectorAll(".opcao-comunidade").forEach(opcao => {
            opcao.dataset.ativo = opcao.dataset.id === previa ? "1" : "0";
        });
    }

    // ------------------------------------------------------------------------
    // Acesso rápido com contas de e-mail (simulação de OAuth no protótipo).
    // Microsoft cobre as contas Outlook e Hotmail (mesma integração na Fase 2).
    // ------------------------------------------------------------------------
    const SVG = {
        google: `<svg viewBox="0 0 48 48" class="h-5 w-5 shrink-0" aria-hidden="true"><path fill="#FBBC05" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#EA4335" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#34A853" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#4285F4" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`,
        microsoft: `<svg viewBox="0 0 24 24" class="h-[18px] w-[18px] shrink-0" aria-hidden="true"><rect x="1" y="1" width="10.5" height="10.5" fill="#F25022"/><rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00"/><rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900"/></svg>`
    };
    const PROVEDORES = {
        google: { nome: "Google", dominios: ["gmail.com"], pagina: "do Google" },
        microsoft: { nome: "Microsoft", dominios: ["outlook.com", "hotmail.com"], pagina: "da Microsoft" }
    };

    function botaoProvedor(id, rotulo, classeExtra = "") {
        return `<button type="button" class="btn btn-secundario gap-2.5 font-semibold text-slate-700 ${classeExtra}" data-acao="login-social" data-provedor="${id}">${SVG[id]}<span>${rotulo}</span></button>`;
    }

    function membroPorEmail(comunidadeId, email) {
        const membros = Estado.obterEstado(comunidadeId).membros;
        const alvo = String(email || "").trim().toLowerCase();
        return membros.find(m => Dados.emailSimulado(m, membros) === alvo) || null;
    }

    function corpoEscolhaConta(provedorId, erro = "") {
        const provedor = PROVEDORES[provedorId];
        const comunidade = window.COMUNIDADES[comunidadeEscolhida];
        const membros = Estado.obterEstado(comunidadeEscolhida).membros;
        const contas = membros
            .map(m => ({ nome: UI.nomeExibicao(m.nome), email: Dados.emailSimulado(m, membros) }))
            .filter(c => provedor.dominios.some(d => c.email.endsWith("@" + d)))
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
            .slice(0, 4);
        // Conta sem cadastro, para demonstrar o aviso de e-mail não vinculado
        contas.push({ nome: "Visitante", email: `visitante.exemplo@${provedor.dominios[0]}`, semCadastro: true });

        const linhaConta = c => `
            <li>
                <button type="button" class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50" data-acao="login-social-conta" data-provedor="${provedorId}" data-email="${esc(c.email)}">
                    ${UI.avatar(c.nome, "h-9 w-9 text-xs")}
                    <span class="min-w-0 flex-1">
                        <strong class="block truncate text-sm font-semibold text-slate-900">${esc(c.nome)}</strong>
                        <span class="block truncate text-xs text-slate-500">${esc(c.email)}</span>
                    </span>
                    ${c.semCadastro ? UI.pilula("sem cadastro", "neutro") : ""}
                </button>
            </li>`;

        return `
            <div class="space-y-4">
                ${erro}
                <div>
                    <p class="text-sm text-slate-600">Escolha uma conta para continuar em <strong class="font-semibold text-slate-900">${esc(comunidade.nome)}</strong>.</p>
                    <ul class="-mx-3 mt-2">${contas.map(linhaConta).join("")}</ul>
                </div>
                <form class="space-y-2 border-t border-slate-100 pt-4" data-ao-enviar="login-social-outro" data-provedor="${provedorId}" novalidate>
                    <label for="social-email" class="rotulo">Usar outra conta</label>
                    <div class="flex gap-2">
                        <input id="social-email" type="email" class="entrada" placeholder="seu.email@${provedor.dominios[0]}" autocomplete="email">
                        <button type="submit" class="btn btn-primario shrink-0">Continuar</button>
                    </div>
                </form>
                <p class="flex items-start gap-2 text-xs leading-relaxed text-slate-500">${icone("info", "mt-0.5 h-3.5 w-3.5")}<span>Simulação do protótipo: nenhuma conta real é acessada. No sistema definitivo, esta etapa acontece na página ${provedor.pagina}.</span></p>
            </div>`;
    }

    function abrirEscolhaConta(provedorId, erro = "") {
        UI.abrirModal({
            titulo: `Entrar com ${PROVEDORES[provedorId].nome}`,
            subtitulo: "Acesso rápido pelo e-mail cadastrado no portal",
            corpo: corpoEscolhaConta(provedorId, erro),
            largura: "max-w-md"
        });
        const cabecalho = document.querySelector("#modal-ativo #modal-titulo");
        if (cabecalho) cabecalho.insertAdjacentHTML("afterbegin", `<span class="mr-2 inline-flex align-[-3px]">${SVG[provedorId]}</span>`);
    }

    function autenticarPorEmail(provedorId, email) {
        const endereco = String(email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(endereco)) {
            UI.atualizarCorpoModal(corpoEscolhaConta(provedorId, UI.alerta("erro", "Informe um endereço de e-mail válido.")));
            return;
        }
        UI.atualizarCorpoModal(`
            <div class="flex flex-col items-center gap-3 py-8 text-center">
                <i data-lucide="loader-circle" class="h-7 w-7 animate-spin text-primaria"></i>
                <p class="text-sm font-medium text-slate-700">Conectando com ${esc(PROVEDORES[provedorId].nome)}...</p>
                <p class="text-xs text-slate-500">${esc(endereco)}</p>
            </div>`);
        setTimeout(() => {
            if (!document.getElementById("modal-ativo")) return;
            const membro = membroPorEmail(comunidadeEscolhida, endereco);
            if (!membro) {
                const comunidade = window.COMUNIDADES[comunidadeEscolhida];
                UI.atualizarCorpoModal(corpoEscolhaConta(provedorId, UI.alerta("erro",
                    `<strong class="font-semibold">${esc(endereco)}</strong> não está vinculado a nenhum cadastro da ${esc(comunidade.nome)}. Confira se escolheu a comunidade certa, use outra conta ou entre com seu nome e senha. Se precisar, peça à coordenação para vincular este e-mail.`)));
                return;
            }
            UI.fecharModal();
            concluirLogin(membro.id);
        }, 700);
    }

    function concluirLogin(membroId) {
        Estado.iniciarSessao(comunidadeEscolhida, membroId);
        comunidadeEscolhida = null;
        previa = "";
        aplicarTema();
        membroSelecionado = "";
        mensagemErro = "";
        App.navegar(App.rotaInicial(Estado.obterContexto()));
        App.exibirPoliticaSeNecessario();
    }

    function etapaCredenciais() {
        const comunidade = window.COMUNIDADES[comunidadeEscolhida];
        const estado = Estado.obterEstado(comunidadeEscolhida);
        const membros = [...estado.membros].sort((a, b) =>
            UI.nomeExibicao(a.nome).localeCompare(UI.nomeExibicao(b.nome), "pt-BR"));

        return `
            <div class="flex items-center gap-2.5">
                <button type="button" class="login-voltar btn btn-fantasma btn-icone btn-sm -ml-1.5 shrink-0" data-acao="voltar-comunidades" aria-label="Trocar comunidade" title="Trocar comunidade">${icone("esquerda", "h-5 w-5")}</button>
                <span class="login-brasao shrink-0 rounded-xl">${UI.brasao(comunidade, "h-9 w-9")}</span>
                <div class="min-w-0">
                    <h2 class="login-nome text-base font-bold leading-tight tracking-tight">${esc(comunidade.nome)}</h2>
                    <p class="login-local text-xs leading-snug">${esc(comunidade.local)}</p>
                </div>
            </div>
            ${comunidadeEscolhida === "matriz" ? `<p class="login-aviso mt-3 flex items-center gap-1.5 text-xs font-medium">${icone("info", "h-3.5 w-3.5 shrink-0")}Por enquanto, a Matriz só tem contas de teste.</p>` : ""}
            <div class="mt-3.5 space-y-2">
                ${botaoProvedor("google", "Continuar com Google", "w-full")}
                ${botaoProvedor("microsoft", "Continuar com Microsoft", "w-full")}
            </div>
            <div class="login-divisoria my-3 flex items-center gap-3 text-xs font-medium">
                <span class="login-linha h-px flex-1"></span>ou entre com seu acesso<span class="login-linha h-px flex-1"></span>
            </div>
            <form class="space-y-2" data-ao-enviar="entrar" novalidate>
                <div>
                    <label for="login-membro" class="sr-only">Seu nome</label>
                    <select id="login-membro" class="entrada" required>
                        <option value="">Selecione seu nome</option>
                        ${membros.map(m => `<option value="${m.id}" ${m.id === membroSelecionado ? "selected" : ""}>${esc(UI.nomeExibicao(m.nome))}</option>`).join("")}
                    </select>
                </div>
                <div>
                    <label for="login-senha" class="sr-only">Senha</label>
                    <div class="flex gap-2">
                        <input id="login-senha" type="password" class="entrada" autocomplete="current-password" placeholder="Senha (no protótipo, qualquer uma)">
                        <button type="button" class="btn btn-secundario btn-icone" data-acao="alternar-senha-login" aria-label="Mostrar ou ocultar a senha">${icone("olho")}</button>
                    </div>
                </div>
                ${mensagemErro ? UI.alerta("erro", esc(mensagemErro)) : ""}
                <button type="submit" class="btn btn-primario !mt-3 w-full">Entrar</button>
            </form>`;
    }

    Telas.login = {
        titulo: "Entrar",
        render() {
            // Na etapa da senha, a foto da igreja escolhida continua ao fundo.
            const destaque = comunidadeEscolhida || previa;
            const fotos = Object.values(window.COMUNIDADES).map(c =>
                `<div class="login-foto" data-igreja="${c.id}" style="background-image:url('${esc(c.foto)}');background-position:${esc(c.fotoPosicao)}"></div>`).join("");
            return `
                <section id="login-tela" class="login-tela relative isolate flex min-h-[100dvh] flex-col items-center px-4 pb-5 pt-6 sm:pb-10" data-previa="${destaque}">
                    <div class="login-fundo fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
                        ${fotos}
                        <div class="login-veu"></div>
                    </div>
                    <div class="flex w-full flex-1 flex-col items-center justify-center pb-5">
                        <img src="img/logo-paroquia.png" alt="Brasão da Paróquia Nossa Senhora do Perpétuo Socorro" class="login-logo h-[24vh] max-h-[240px] min-h-[130px] w-auto ${comunidadeEscolhida ? "hidden" : ""}">
                        <h1 class="login-titulo mt-4 text-center text-2xl font-extrabold tracking-tight text-white sm:text-[28px]">Portal do Coroinha</h1>
                    </div>
                    <div class="w-full max-w-[22rem]">
                        <div class="login-cartao rounded-2xl ${comunidadeEscolhida ? "p-4 sm:p-5" : "p-2"}">
                            ${comunidadeEscolhida ? etapaCredenciais() : etapaComunidade()}
                        </div>
                    </div>
                </section>`;
        },
        depois() {
            aplicarTema();
            // Destaque por mouse (sem efeito no toque) e por teclado (foco visível).
            document.querySelectorAll(".opcao-comunidade").forEach(opcao => {
                opcao.addEventListener("pointerenter", evento => {
                    if (evento.pointerType === "mouse") definirPrevia(opcao.dataset.id);
                });
                opcao.addEventListener("focus", () => {
                    if (opcao.matches(":focus-visible")) definirPrevia(opcao.dataset.id);
                });
            });
            const lista = document.querySelector(".opcao-comunidade");
            if (lista) {
                lista.parentElement.addEventListener("pointerleave", evento => {
                    if (evento.pointerType === "mouse") definirPrevia("");
                });
            }
        }
    };

    // Primeiro toque destaca a igreja; com o destaque ativo, o clique entra.
    UI.registrarAcao("escolher-comunidade", alvo => {
        if (previa !== alvo.dataset.id) {
            definirPrevia(alvo.dataset.id);
            return;
        }
        comunidadeEscolhida = alvo.dataset.id;
        mensagemErro = "";
        App.renderizar(true);
    });

    UI.registrarAcao("voltar-comunidades", () => {
        comunidadeEscolhida = null;
        previa = "";
        mensagemErro = "";
        App.renderizar(true);
    });

    UI.registrarAcao("alternar-senha-login", alvo => {
        const campo = document.getElementById("login-senha");
        const mostrar = campo.type === "password";
        campo.type = mostrar ? "text" : "password";
        alvo.innerHTML = icone(mostrar ? "olhoFechado" : "olho");
        UI.desenharIcones();
    });

    UI.registrarAcao("entrar", () => {
        const membroId = document.getElementById("login-membro").value;
        const senha = document.getElementById("login-senha").value.trim();
        if (!membroId || !senha) {
            membroSelecionado = membroId;
            mensagemErro = "Selecione seu nome e informe a senha.";
            App.renderizar(false);
            return;
        }
        concluirLogin(membroId);
    });

    UI.registrarAcao("login-social", alvo => abrirEscolhaConta(alvo.dataset.provedor));
    UI.registrarAcao("login-social-conta", alvo => autenticarPorEmail(alvo.dataset.provedor, alvo.dataset.email));
    UI.registrarAcao("login-social-outro", formulario => {
        autenticarPorEmail(formulario.dataset.provedor, document.getElementById("social-email").value);
    });
})();
