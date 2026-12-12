// ============================================================================
// APLICAÇÃO: roteamento por hash, permissões por rota e estrutura da tela
// Celular: topo compacto + barra de navegação inferior fixa.
// Desktop (>= 1024px): barra lateral fixa com a navegação e o usuário.
// ============================================================================
(function () {
    "use strict";

    const { icone, esc } = UI;
    window.Telas = window.Telas || {};

    // ------------------------------------------------------------------------
    // Rotas e permissões
    // ------------------------------------------------------------------------
    const ROTAS = {
        painel: { tela: "painel", permitido: ctx => ctx.serveAltar },
        escala: { tela: "escala", permitido: () => true },
        disponibilidade: { tela: "disponibilidade", permitido: ctx => ctx.serveAltar || ctx.coordenacao },
        chamada: { tela: "chamada", permitido: ctx => ctx.cerimoniario || (ctx.coordenacao && !ctx.suporte) },
        admin: { tela: "admin", permitido: ctx => ctx.coordenacao },
        imprimir: { tela: "imprimir", permitido: ctx => ctx.coordenacao }
    };

    function rotaInicial(ctx) {
        return ctx.serveAltar ? "painel" : "admin/validacoes";
    }

    function lerRota() {
        const caminho = (location.hash || "").replace(/^#\/?/, "");
        const [nome, ...parametros] = caminho.split("/");
        return { nome: nome || "", parametros, caminho };
    }

    function navegar(caminho) {
        if (location.hash === `#/${caminho}`) {
            renderizar(true);
        } else {
            location.hash = `#/${caminho}`;
        }
    }

    // ------------------------------------------------------------------------
    // Itens de navegação conforme o perfil
    // ------------------------------------------------------------------------
    function contarPendenciasAdmin(ctx) {
        const relatorios = ctx.estado.relatorios.filter(r => r.status === "PENDENTE_VALIDACAO").length;
        const trocas = ctx.estado.trocas.filter(t => t.status === "AGUARDANDO_COLEGA").length;
        return relatorios + trocas;
    }

    function itensNavegacao(ctx) {
        const itens = [];
        const coordenacao = { rota: "admin", destino: "admin/validacoes", rotulo: "Coordenação", rotuloCurto: "Gestão", icone: "painel", contador: contarPendenciasAdmin(ctx) };
        if (ctx.serveAltar) itens.push({ rota: "painel", rotulo: "Início", icone: "casa" });
        if (!ctx.serveAltar && ctx.coordenacao) itens.push(coordenacao);
        itens.push({ rota: "escala", rotulo: "Escala geral", rotuloCurto: "Escala", icone: "calendario" });
        if (ctx.serveAltar) itens.push({ rota: "disponibilidade", rotulo: "Disponibilidade", rotuloCurto: "Formulário", icone: "prancheta" });
        if (ROTAS.chamada.permitido(ctx)) itens.push({ rota: "chamada", rotulo: "Chamada", icone: "chamada" });
        if (ctx.serveAltar && ctx.coordenacao) itens.push(coordenacao);
        return itens;
    }

    // ------------------------------------------------------------------------
    // Barra lateral (desktop)
    // ------------------------------------------------------------------------
    function htmlSubitensAdmin(rota) {
        const abaAtual = rota.parametros[0] || "validacoes";
        return `<ul class="mb-1 ml-[22px] mt-1 space-y-0.5 border-l border-slate-200 pl-3">
                    ${Telas.admin.abas.map(([id, rotulo]) => {
                        const ativo = rota.nome === "admin" && abaAtual === id;
                        return `<li><a href="#/admin/${id}" class="flex min-h-[32px] items-center rounded-md px-2.5 text-[13px] transition ${ativo ? "bg-slate-100 font-semibold text-slate-900" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}" ${ativo ? 'aria-current="page"' : ""}>${esc(rotulo)}</a></li>`;
                    }).join("")}
                </ul>`;
    }

    function htmlBarraLateral(ctx, itens, rota) {
        const nome = UI.nomeExibicao(ctx.membro.nome);
        const emAdmin = rota.nome === "admin" || rota.nome === "imprimir";
        return `
            <aside class="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
                <a href="#/${rotaInicial(ctx)}" class="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                    ${UI.brasao(ctx.comunidade, "h-10 w-10")}
                    <span class="min-w-0">
                        <strong class="block text-sm font-bold leading-tight text-slate-900">Portal do Coroinha</strong>
                        <span class="block truncate text-xs text-slate-500">${esc(ctx.comunidade.nome)}</span>
                    </span>
                </a>
                <nav class="flex-1 overflow-y-auto px-3 py-4" aria-label="Navegação principal">
                    <p class="sobretitulo px-3 pb-2">Menu</p>
                    <ul class="space-y-0.5">
                        ${itens.map(item => {
                            const ativo = rota.nome === item.rota || (item.rota === "admin" && rota.nome === "imprimir");
                            return `<li>
                                <a href="#/${item.destino || item.rota}" class="flex min-h-[40px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${ativo ? "bg-primaria-50 text-primaria-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}" ${ativo ? 'aria-current="page"' : ""}>
                                    <span class="${ativo ? "text-primaria" : "text-slate-400"}">${icone(item.icone, "h-[18px] w-[18px]")}</span>
                                    <span class="flex-1">${esc(item.rotulo)}</span>
                                    ${item.contador ? UI.contagem(item.contador, "perigo") : ""}
                                </a>
                                ${item.rota === "admin" && emAdmin ? htmlSubitensAdmin(rota) : ""}
                            </li>`;
                        }).join("")}
                    </ul>
                </nav>
                <div class="space-y-3 border-t border-slate-100 p-4">
                    ${ctx.tecnico ? htmlSeletorComunidade(ctx) : ""}
                    <div class="flex items-center gap-3">
                        ${UI.avatar(ctx.membro.nome)}
                        <span class="min-w-0 flex-1">
                            <strong class="block truncate text-sm font-semibold text-slate-900">${esc(nome)}</strong>
                            <span class="block truncate text-xs text-slate-500">${esc(ctx.papel)}</span>
                        </span>
                        <button type="button" class="btn btn-fantasma btn-icone btn-sm" data-acao="sair" aria-label="Sair" title="Sair">${icone("sair", "h-[18px] w-[18px]")}</button>
                    </div>
                </div>
            </aside>`;
    }

    // Seletor de comunidade: exclusivo do administrador técnico
    function htmlSeletorComunidade(ctx) {
        return `
            <div class="rounded-lg border ${ctx.suporte ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"} p-2.5">
                <label for="troca-comunidade-${ctx.suporte ? "s" : "n"}" class="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] ${ctx.suporte ? "text-amber-800" : "text-slate-500"}">
                    ${icone("escudo", "h-3.5 w-3.5")}${ctx.suporte ? "Modo suporte técnico" : "Administrador técnico"}
                </label>
                <select id="troca-comunidade-${ctx.suporte ? "s" : "n"}" class="entrada min-h-[38px] text-[13px]" data-ao-mudar="trocar-comunidade">
                    ${Object.values(window.COMUNIDADES).map(c =>
                        `<option value="${c.id}" ${c.id === ctx.comunidade.id ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}
                </select>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Topo e barra inferior (celular)
    // ------------------------------------------------------------------------
    function htmlTopoCelular(ctx) {
        return `
            <header class="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
                <div class="flex h-14 items-center gap-3 px-4">
                    <a href="#/${rotaInicial(ctx)}" class="flex min-w-0 flex-1 items-center gap-2.5">
                        ${UI.brasao(ctx.comunidade, "h-9 w-9")}
                        <span class="min-w-0">
                            <strong class="block text-[13px] font-bold leading-tight text-slate-900">Portal do Coroinha</strong>
                            <span class="block truncate text-xs text-slate-500">${esc(ctx.comunidade.nome)}${ctx.suporte ? " · suporte" : ""}</span>
                        </span>
                    </a>
                    <button type="button" class="flex min-h-[44px] items-center gap-2 rounded-full pl-1 pr-1" data-acao="abrir-menu-usuario" aria-label="Menu do usuário">
                        ${UI.avatar(ctx.membro.nome)}
                    </button>
                </div>
            </header>`;
    }

    function htmlBarraInferior(itens, rota) {
        return `
            <nav class="seguro-inferior fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden" aria-label="Navegação principal">
                <div class="grid" style="grid-template-columns:repeat(${itens.length},minmax(0,1fr))">
                    ${itens.map(item => {
                        const ativo = rota.nome === item.rota || (item.rota === "admin" && rota.nome === "imprimir");
                        return `<a href="#/${item.destino || item.rota}" class="relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition ${ativo ? "text-primaria" : "text-slate-500 hover:text-slate-900"}" ${ativo ? 'aria-current="page"' : ""}>
                                    ${ativo ? '<span class="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primaria"></span>' : ""}
                                    <span class="relative">${icone(item.icone, "h-[22px] w-[22px]")}
                                        ${item.contador ? `<span class="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">${item.contador}</span>` : ""}
                                    </span>
                                    <span class="max-w-full truncate">${esc(item.rotuloCurto || item.rotulo)}</span>
                                </a>`;
                    }).join("")}
                </div>
            </nav>`;
    }

    function htmlFaixaPrototipo() {
        return `<div class="nao-imprimir relative z-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-ambar-200/70 bg-ambar-50 px-4 py-1.5 text-center text-xs text-ambar-800">
                    <span><strong class="font-semibold">Protótipo</strong> · dados simulados · hoje: ${UI.dataCurta(window.DATA_SIMULADA)}/2026</span>
                    <button type="button" class="font-semibold underline decoration-ambar-300 underline-offset-2 hover:text-ambar-900" data-acao="restaurar-dados">Restaurar dados</button>
                </div>`;
    }

    // ------------------------------------------------------------------------
    // Renderização
    // ------------------------------------------------------------------------
    let ultimaRota = null;

    function renderizar(forcarTopo) {
        const raiz = document.getElementById("app");
        const ctx = Estado.obterContexto();
        const rota = lerRota();

        if (!ctx) {
            document.title = "Entrar | Portal do Coroinha";
            // A entrada fica limpa: a faixa do protótipo só aparece dentro do sistema.
            raiz.innerHTML = Telas.login.render();
            if (Telas.login.depois) Telas.login.depois();
            UI.desenharIcones();
            return;
        }

        const definicao = ROTAS[rota.nome];
        if (!definicao || !definicao.permitido(ctx)) {
            navegar(rotaInicial(ctx));
            return;
        }

        const tela = Telas[definicao.tela];
        const conteudo = tela.render(ctx, rota.parametros);
        document.title = `${tela.titulo || "Portal"} | ${ctx.comunidade.nome}`;

        const itens = itensNavegacao(ctx);
        raiz.innerHTML = `
            ${htmlBarraLateral(ctx, itens, rota)}
            <div class="min-h-screen lg:pl-64">
                ${htmlFaixaPrototipo()}
                ${htmlTopoCelular(ctx)}
                <main id="conteudo" class="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">${conteudo}</main>
            </div>
            ${htmlBarraInferior(itens, rota)}`;

        if (tela.depois) tela.depois(ctx, rota.parametros);
        UI.desenharIcones();
        if (forcarTopo || ultimaRota !== rota.caminho) window.scrollTo(0, 0);
        ultimaRota = rota.caminho;
    }

    // Re-renderiza a rota atual mantendo a posição de rolagem.
    function atualizar() {
        const rolagem = window.scrollY;
        renderizar(false);
        window.scrollTo(0, rolagem);
    }

    // ------------------------------------------------------------------------
    // Política de Privacidade (mesmo texto e regra do portal atual:
    // aparece após o login, uma vez por membro e por versão do texto)
    // ------------------------------------------------------------------------
    function exibirPoliticaSeNecessario() {
        const ctx = Estado.obterContexto();
        if (!ctx || Estado.politicaAceita(ctx.sessao.comunidadeOrigem, ctx.membro.id)) return;
        const topico = (titulo, texto) => `<h3 class="mt-4 text-sm font-semibold text-primaria-900">${titulo}</h3><div class="mt-1 text-sm leading-relaxed text-slate-600">${texto}</div>`;
        UI.abrirModal({
            titulo: "Política de Privacidade",
            subtitulo: "Antes de continuar, confira como suas informações são utilizadas nesta plataforma.",
            largura: "max-w-2xl",
            fixo: true,
            corpo: `
                ${topico("1. Resumo em poucas palavras", "Esta política trata de quais dados o sistema usa, para quê eles servem, quem pode vê-los dentro da plataforma e como você pode corrigi-los ou tirar dúvidas sobre eles.")}
                ${topico("2. Quais informações tratamos", `<ul class="list-disc space-y-1 pl-5">
                    <li>Dados de identificação e contato: nome completo, e-mail pessoal e, quando informado, telefone.</li>
                    <li>Perfil e função no serviço (coroinha, cerimoniário ou coordenação).</li>
                    <li>Disponibilidade mensal informada por você.</li>
                    <li>Escalas atribuídas, presenças, faltas e substituições.</li>
                    <li>Solicitações de troca/substituição, incluindo aprovações e recusas quando aplicável.</li>
                    <li>Histórico básico de uso do sistema, para fins de organização e consulta.</li></ul>`)}
                ${topico("3. Para que usamos essas informações", "Exclusivamente para montar e organizar as escalas mensais, comunicar horários e alterações, controlar presenças/faltas/substituições e permitir a gestão administrativa do serviço. Nenhuma informação é usada para fins comerciais ou repassada a terceiros fora da organização da comunidade.")}
                ${topico("4. Quem pode ver suas informações", "Outros membros envolvidos em uma escala ou troca veem apenas o nome e a função ligados àquela situação; a coordenação tem acesso mais amplo, necessário para montar escalas e aprovar trocas; cerimoniários veem dados de presença durante a chamada sob sua responsabilidade.")}
                ${topico("5. Segurança e tempo de guarda dos dados", "Mantenha sua senha em sigilo e encerre a sessão em dispositivos compartilhados. Os dados de escala, presença e trocas são mantidos enquanto necessários para o histórico operacional do serviço, podendo ser removidos ou arquivados pela coordenação quando não forem mais necessários.")}
                ${topico("6. Seus direitos", "Você pode consultar, solicitar correção de dados desatualizados ou relatar inconsistências a qualquer momento, procurando o responsável técnico pelo portal: Kaiky Oliveira Soares Diniz.")}
                <label class="mt-5 flex cursor-pointer items-start gap-3 border-t border-slate-100 pt-4 text-sm font-semibold text-slate-800">
                    <input type="checkbox" id="ciencia-politica" class="marcador mt-0.5" data-ao-mudar="ciencia-politica">
                    Li e estou ciente da Política de Privacidade da plataforma.
                </label>`,
            rodape: `<button type="button" id="aceitar-politica" class="btn btn-primario sm:min-w-[160px]" data-acao="aceitar-politica" disabled>Continuar</button>`
        });
    }

    UI.registrarAcao("ciencia-politica", alvo => {
        document.getElementById("aceitar-politica").disabled = !alvo.checked;
    });

    UI.registrarAcao("aceitar-politica", () => {
        const ctx = Estado.obterContexto();
        if (!document.getElementById("ciencia-politica").checked) return;
        Estado.registrarAceitePolitica(ctx.sessao.comunidadeOrigem, ctx.membro.id);
        UI.fecharModal();
    });

    // ------------------------------------------------------------------------
    // Ações globais
    // ------------------------------------------------------------------------
    UI.registrarAcao("sair", () => {
        UI.fecharModal();
        Estado.encerrarSessao();
        location.hash = "";
        renderizar(true);
    });

    UI.registrarAcao("abrir-menu-usuario", () => {
        const ctx = Estado.obterContexto();
        UI.abrirModal({
            titulo: "Sua conta",
            corpo: `
                <div class="space-y-4">
                    <div class="flex items-center gap-3">
                        ${UI.avatar(ctx.membro.nome, "h-12 w-12 text-sm")}
                        <div class="min-w-0">
                            <strong class="block truncate text-base font-semibold text-slate-900">${esc(UI.nomeExibicao(ctx.membro.nome))}</strong>
                            <span class="block text-sm text-slate-500">${esc(ctx.papel)} · ${esc(ctx.comunidade.nome)}</span>
                        </div>
                    </div>
                    ${ctx.tecnico ? htmlSeletorComunidade(ctx) : ""}
                </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="restaurar-dados">${icone("reiniciar")}Restaurar dados</button>
                     <button type="button" class="btn btn-perigo" data-acao="sair">${icone("sair")}Sair</button>`
        });
    });

    UI.registrarAcao("trocar-comunidade", alvo => {
        UI.fecharModal();
        Estado.alternarComunidadeAtiva(alvo.value);
        const ctx = Estado.obterContexto();
        UI.avisar(ctx.suporte ? `Modo suporte: exibindo ${ctx.comunidade.nome}` : `Exibindo ${ctx.comunidade.nome}`);
        navegar(rotaInicial(ctx));
    });

    UI.registrarAcao("restaurar-dados", () => {
        UI.abrirModal({
            titulo: "Restaurar dados do protótipo",
            corpo: `<p class="text-sm leading-relaxed text-slate-600">Todas as ações feitas nesta apresentação (faltas, trocas, chamadas, formulários, regras e cadastros) serão desfeitas nas duas comunidades. A sessão também será encerrada.</p>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-restauracao">Restaurar</button>`
        });
    });

    UI.registrarAcao("confirmar-restauracao", () => {
        Estado.restaurarDados();
        Estado.encerrarSessao();
        UI.fecharModal();
        location.hash = "";
        renderizar(true);
        UI.avisar("Dados do protótipo restaurados.");
    });

    window.App = { navegar, atualizar, renderizar, rotaInicial, exibirPoliticaSeNecessario };

    window.addEventListener("hashchange", () => renderizar(true));
    window.addEventListener("DOMContentLoaded", () => {
        renderizar(true);
        // Sessão já aberta (página recarregada) sem aceite: mostra a política de novo.
        exibirPoliticaSeNecessario();
    });
})();
