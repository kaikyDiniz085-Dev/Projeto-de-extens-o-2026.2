// ============================================================================
// APLICAÇÃO: roteamento por hash, permissões por rota e estrutura da tela
// Celular: topo compacto + barra de navegação inferior fixa.
// Desktop (>= 1024px): barra de navegação superior fixa, na cor da comunidade, com a
// comunidade à esquerda, as seções no centro e o usuário à direita.
// O tema (cores) acompanha a comunidade ativa: vinho na São Judas Tadeu e
// azul-marinho na Matriz.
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
    // Tema por comunidade
    // ------------------------------------------------------------------------
    const COR_NAVEGADOR = { sjt: "#881337", matriz: "#1E3A8A" };

    function aplicarTema(comunidadeId) {
        document.body.dataset.tema = comunidadeId === "sjt" ? "sjt" : (comunidadeId ? "matriz" : "");
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", COR_NAVEGADOR[comunidadeId] || "#1E3A8A");
    }

    // ------------------------------------------------------------------------
    // Itens de navegação conforme o perfil
    // ------------------------------------------------------------------------
    function contarPendenciasAdmin(ctx) {
        const relatorios = ctx.estado.relatorios.filter(r => r.status === "PENDENTE_VALIDACAO").length;
        const trocas = ctx.estado.trocas.filter(t => t.status === "AGUARDANDO_COORDENACAO").length;
        const vagas = Regras.listaCandidaturas(ctx.estado).filter(c => c.status === "AGUARDANDO_COORDENACAO").length;
        return relatorios + trocas + vagas;
    }

    function itensNavegacao(ctx) {
        const itens = [];
        const coordenacao = { rota: "admin", destino: "admin/validacoes", rotulo: "Coordenação", rotuloCurto: "Gestão", icone: "painel", contador: contarPendenciasAdmin(ctx) };
        if (ctx.serveAltar) itens.push({ rota: "painel", rotulo: "Início", icone: "casa" });
        if (!ctx.serveAltar && ctx.coordenacao) itens.push(coordenacao);
        itens.push({ rota: "escala", rotulo: "Escala geral", rotuloCurto: "Escala", rotuloTopo: "Escala", icone: "calendario" });
        if (ctx.serveAltar) itens.push({ rota: "disponibilidade", rotulo: "Disponibilidade", rotuloCurto: "Formulário", icone: "prancheta" });
        if (ROTAS.chamada.permitido(ctx)) itens.push({ rota: "chamada", rotulo: "Chamada", icone: "chamada" });
        if (ctx.serveAltar && ctx.coordenacao) itens.push(coordenacao);
        return itens;
    }

    const itemAtivo = (item, rota) => rota.nome === item.rota || (item.rota === "admin" && rota.nome === "imprimir");

    // ------------------------------------------------------------------------
    // Seletor de comunidade: exclusivo do administrador técnico
    // ------------------------------------------------------------------------
    function htmlSeletorComunidade(ctx, compacto = false) {
        const id = `troca-comunidade-${compacto ? "topo" : "gaveta"}`;
        if (compacto) {
            return `
                <label class="relative flex items-center" title="${ctx.suporte ? "Modo suporte técnico" : "Administrador técnico"}">
                    <span class="sr-only">Comunidade exibida</span>
                    <span class="pointer-events-none absolute left-2.5 ${ctx.suporte ? "text-amber-600" : "text-slate-400"}">${icone("escudo", "h-4 w-4")}</span>
                    <select id="${id}" class="entrada min-h-[36px] w-48 py-0 pl-8 text-[13px] ${ctx.suporte ? "border-amber-300 bg-amber-50" : ""}" data-ao-mudar="trocar-comunidade">
                        ${Object.values(window.COMUNIDADES).map(c =>
                            `<option value="${c.id}" ${c.id === ctx.comunidade.id ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}
                    </select>
                </label>`;
        }
        return `
            <div class="rounded-xl border ${ctx.suporte ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"} p-3">
                <label for="${id}" class="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] ${ctx.suporte ? "text-amber-800" : "text-slate-500"}">
                    ${icone("escudo", "h-3.5 w-3.5")}${ctx.suporte ? "Modo suporte técnico" : "Administrador técnico"}
                </label>
                <select id="${id}" class="entrada min-h-[40px] text-[13px]" data-ao-mudar="trocar-comunidade">
                    ${Object.values(window.COMUNIDADES).map(c =>
                        `<option value="${c.id}" ${c.id === ctx.comunidade.id ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}
                </select>
            </div>`;
    }

    // ------------------------------------------------------------------------
    // Barra superior: completa no desktop, compacta no celular
    // ------------------------------------------------------------------------
    // textoSoNoXl: no desktop estreito (1024–1279px) mostra só o brasão, para
    // sobrar espaço aos links da navegação.
    function htmlMarca(ctx, tamanho, textoSoNoXl = false) {
        return `
            <a href="#/${rotaInicial(ctx)}" class="flex min-w-0 items-center gap-2.5" aria-label="Ir para o início" title="${esc(ctx.comunidade.nomeCompleto)}">
                ${UI.brasao(ctx.comunidade, tamanho)}
                <span class="min-w-0 ${textoSoNoXl ? "hidden xl:block" : ""}">
                    <strong class="block text-[13px] font-bold leading-tight text-white lg:text-sm">Portal do Coroinha</strong>
                    <span class="block truncate text-xs font-medium text-white/80">${esc(ctx.comunidade.nome)}${ctx.suporte ? " · suporte" : ""}</span>
                </span>
            </a>`;
    }

    function htmlTopo(ctx, itens, rota, troca) {
        const nome = UI.nomeSobrenome(ctx.membro.nome);
        const foto = UI.fotoDe(ctx.membro);
        return `
            <header class="topo-vidro sticky top-0 z-30" x-ignore>
                <!-- Celular -->
                <div class="flex h-14 items-center gap-2 px-4 lg:hidden">
                    <div class="min-w-0 flex-1">${htmlMarca(ctx, "h-9 w-9")}</div>
                    <button type="button" class="flex min-h-[44px] items-center rounded-full p-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95" data-acao="abrir-perfil" aria-label="Abrir meu perfil">
                        ${UI.avatar(ctx.membro.nome, "h-9 w-9 text-xs ring-2 ring-white/40", foto)}
                    </button>
                    <button type="button" class="-mr-1.5 inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95" data-acao="sair" aria-label="Sair" title="Sair">${icone("sair", "h-5 w-5")}</button>
                </div>
                <!-- Desktop -->
                <div class="mx-auto hidden h-16 max-w-7xl items-center gap-4 px-6 lg:flex xl:gap-6 xl:px-8">
                    <div class="shrink-0">${htmlMarca(ctx, "h-10 w-10", true)}</div>
                    <nav class="nav-topo flex min-w-0 flex-1 items-center justify-center gap-1" aria-label="Navegação principal">
                        ${itens.map(item => {
                            const ativo = itemAtivo(item, rota);
                            return `<a href="#/${item.destino || item.rota}" class="link-topo flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold" ${ativo ? 'aria-current="page"' : ""} ${marcaTroca(item, ativo, troca)}>
                                        <span class="aba-icone hidden 2xl:inline-flex">${icone(item.icone, "h-[18px] w-[18px]")}</span>
                                        ${esc(item.rotuloTopo || item.rotulo)}
                                        ${item.contador ? `<span class="inline-flex min-w-[22px] items-center justify-center rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-primaria-900">${item.contador}</span>` : ""}
                                    </a>`;
                        }).join("")}
                        <span class="indicador-topo" aria-hidden="true"></span>
                    </nav>
                    <div class="flex shrink-0 items-center gap-2">
                        ${ctx.tecnico ? htmlSeletorComunidade(ctx, true) : ""}
                        <button type="button" class="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" data-acao="abrir-perfil" aria-label="Abrir meu perfil">
                            ${UI.avatar(ctx.membro.nome, "h-9 w-9 text-xs ring-2 ring-white/40", foto)}
                            <span class="hidden min-w-0 text-left ${ctx.tecnico ? "2xl:block" : "xl:block"}">
                                <strong class="block max-w-[140px] truncate text-[13px] font-semibold leading-tight text-white">${esc(nome)}</strong>
                                <span class="block max-w-[140px] truncate text-[11px] text-white/75">${esc(ctx.papel)}</span>
                            </span>
                            <span class="text-white/60 transition group-hover:text-white">${icone("baixo", "h-4 w-4")}</span>
                        </button>
                        <button type="button" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" data-acao="sair" aria-label="Sair" title="Sair">${icone("sair", "h-[18px] w-[18px]")}</button>
                    </div>
                </div>
            </header>`;
    }

    // Navegação principal (topo no desktop e barra inferior no celular).
    // Topo: ícone inativo em traço fino e neutro; ativo preenchido em tom leve.
    // Barra do celular: o contorno preto (.aba-traco) e, por cima, a figura
    // ativa (.aba-preenchimento), que sobe de baixo para cima por clip-path
    // enquanto a preta se recolhe. A figura ativa tem duas cópias do ícone:
    // .aba-moldura (silhueta cheia na cor viva, com borda grossa da mesma cor)
    // e .aba-linhas (todos os traços em branco por cima). Nos dois, um filete
    // desliza da aba anterior até a nova. Estilos em css/estilo.css.
    //
    // troca: rota da aba que estava ativa antes desta navegação (ou null).
    // A aba nova nasce com data-chegando (ainda com cara de inativa) e a
    // anterior com data-saindo (ainda com cara de ativa); animarTrocaDeAba()
    // tira as marcas no quadro seguinte para a transição de 200ms acontecer.
    // Atributos, não classes, para não acionar o Tailwind CDN.
    function marcaTroca(item, ativo, troca) {
        if (!troca) return "";
        if (ativo) return "data-chegando";
        return item.rota === troca ? "data-saindo" : "";
    }

    function htmlBarraInferior(itens, rota, troca) {
        const indice = itens.findIndex(item => itemAtivo(item, rota));
        const anterior = troca ? itens.findIndex(item => item.rota === troca) : -1;
        return `
            <nav class="barra-inferior-vidro seguro-inferior fixed inset-x-0 bottom-0 z-30 lg:hidden" aria-label="Navegação principal" x-ignore>
                <div class="nav-inferior" style="--abas:${itens.length};--aba-ativa:${anterior >= 0 ? anterior : Math.max(indice, 0)}" data-aba-nova="${indice}" ${indice < 0 ? "data-sem-ativa" : ""}>
                    <span class="indicador-nav" aria-hidden="true"></span>
                    ${itens.map(item => {
                        const ativo = itemAtivo(item, rota);
                        return `<a href="#/${item.destino || item.rota}" class="aba-nav" ${ativo ? 'aria-current="page"' : ""} ${marcaTroca(item, ativo, troca)}>
                                    <span class="aba-icone">
                                        <span class="aba-traco">${icone(item.icone, "h-[22px] w-[22px]")}</span>
                                        <span class="aba-preenchimento" aria-hidden="true">
                                            <span class="aba-moldura">${icone(item.icone, "h-[22px] w-[22px]")}</span>
                                            <span class="aba-linhas">${icone(item.icone, "h-[22px] w-[22px]")}</span>
                                        </span>
                                        ${item.contador ? `<span class="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">${item.contador}</span>` : ""}
                                    </span>
                                    <span class="aba-rotulo">${esc(item.rotuloCurto || item.rotulo)}</span>
                                </a>`;
                    }).join("")}
                </div>
            </nav>`;
    }

    // Filete do topo: acompanha a largura do link ativo (só transform).
    // x e largura vêm do próprio link; a 1ª medida é síncrona para não piscar.
    const RECUO_FILETE = 14;
    function geometriaFilete(link) {
        return link && link.offsetWidth
            ? { x: link.offsetLeft + RECUO_FILETE, escala: Math.max(0, link.offsetWidth - 2 * RECUO_FILETE) / 100 }
            : null;
    }
    function aplicarFilete(indicador, geo) {
        if (!indicador) return;
        if (!geo) { indicador.removeAttribute("data-visivel"); return; }
        indicador.style.setProperty("--x", `${geo.x}px`);
        indicador.style.setProperty("--escala", geo.escala);
        indicador.setAttribute("data-visivel", "");
    }
    function posicionarFileteTopo() {
        const nav = document.querySelector(".nav-topo");
        if (!nav) return;
        const inicio = nav.querySelector(".link-topo[data-saindo]") || nav.querySelector('.link-topo[aria-current="page"]');
        aplicarFilete(nav.querySelector(".indicador-topo"), geometriaFilete(inicio));
    }

    function animarTrocaDeAba() {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            document.querySelectorAll("[data-chegando], [data-saindo]").forEach(el => {
                el.removeAttribute("data-chegando");
                el.removeAttribute("data-saindo");
            });
            const barra = document.querySelector(".nav-inferior");
            if (barra && Number(barra.dataset.abaNova) >= 0) {
                barra.setAttribute("data-deslizando", "");
                barra.style.setProperty("--aba-ativa", barra.dataset.abaNova);
            }
            const nav = document.querySelector(".nav-topo");
            const indicador = nav && nav.querySelector(".indicador-topo");
            if (indicador && indicador.hasAttribute("data-visivel")) {
                indicador.setAttribute("data-deslizando", "");
                aplicarFilete(indicador, geometriaFilete(nav.querySelector('.link-topo[aria-current="page"]')));
            }
        }));
    }

    function htmlFaixaPrototipo() {
        return `<div x-ignore class="nao-imprimir relative z-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-ambar-200/70 bg-ambar-50 px-4 py-1.5 text-center text-xs text-ambar-800">
                    <span><strong class="font-semibold">Protótipo</strong> · dados simulados · hoje: ${UI.dataCurta(window.DATA_SIMULADA)}/2026</span>
                    <button type="button" class="font-semibold underline decoration-ambar-300 underline-offset-2 hover:text-ambar-900" data-acao="restaurar-dados">Restaurar dados</button>
                </div>`;
    }

    // ------------------------------------------------------------------------
    // Gesto de arrastar entre as telas (só no celular)
    // ------------------------------------------------------------------------
    // Arrastar da direita para a esquerda avança para a próxima tela, e da
    // esquerda para a direita volta, na mesma ordem dos ícones da barra
    // inferior; nas pontas não há volta automática. A troca usa navegar(), o
    // mesmo caminho do toque no ícone (hash -> renderizar(true)): a nova tela
    // começa no topo e o ícone da barra anima igual. Só conta um gesto
    // horizontal claro e rápido, começado no conteúdo da tela e fora de
    // campos de formulário, de áreas com rolagem horizontal própria (carteira
    // das missas, abas roláveis) e com nenhuma camada aberta por cima
    // (modal, perfil, comprovante em destaque).
    const GESTO = { minimo: 55, dominancia: 1.5, duracaoMaxima: 600 };
    const CELULAR = window.matchMedia("(max-width: 1023.98px)");
    const BLOQUEIA_GESTO = "input, select, textarea, [contenteditable], .rolagem-x, [x-ref=\"carteira\"], [data-sem-gesto]";
    const CAMADA_ABERTA = "#modal-ativo, #gaveta-perfil, #destaque-folha, [aria-modal=\"true\"]";
    let direcaoGesto = null; // "avancar" | "voltar": anima a entrada da tela pelo lado certo
    let toqueInicial = null;

    // Algum ancestral (até o conteúdo) rola na horizontal de verdade?
    function rolaNaHorizontal(el, limite) {
        for (let atual = el; atual && atual !== limite; atual = atual.parentElement) {
            if (atual.scrollWidth > atual.clientWidth + 1) {
                const { overflowX } = getComputedStyle(atual);
                if (overflowX === "auto" || overflowX === "scroll") return true;
            }
        }
        return false;
    }

    function podeIniciarGesto(evento) {
        if (!CELULAR.matches || evento.touches.length !== 1) return false;
        const conteudo = document.getElementById("conteudo");
        const alvo = evento.target;
        if (!conteudo || !(alvo instanceof Element) || !conteudo.contains(alvo)) return false;
        if (document.querySelector(CAMADA_ABERTA)) return false;
        if (alvo.closest(BLOQUEIA_GESTO)) return false;
        return !rolaNaHorizontal(alvo, conteudo);
    }

    // Aba vizinha na ordem da barra inferior (null nas pontas ou fora dela)
    function telaVizinha(passo) {
        const ctx = Estado.obterContexto();
        if (!ctx) return null;
        const itens = itensNavegacao(ctx);
        const atual = itens.findIndex(item => itemAtivo(item, lerRota()));
        if (atual < 0) return null;
        return itens[atual + passo] || null;
    }

    function trocarTelaPorGesto(passo) {
        const destino = telaVizinha(passo);
        if (!destino) return false;
        direcaoGesto = passo > 0 ? "avancar" : "voltar";
        navegar(destino.destino || destino.rota);
        return true;
    }

    const toquePassivo = { passive: true };
    document.addEventListener("touchstart", evento => {
        toqueInicial = podeIniciarGesto(evento)
            ? { x: evento.touches[0].clientX, y: evento.touches[0].clientY, t: performance.now() }
            : null;
    }, toquePassivo);
    document.addEventListener("touchmove", evento => {
        // segundo dedo (pinça) cancela; a rolagem vertical segue livre (ouvinte passivo)
        if (toqueInicial && evento.touches.length !== 1) toqueInicial = null;
    }, toquePassivo);
    document.addEventListener("touchcancel", () => { toqueInicial = null; }, toquePassivo);
    document.addEventListener("touchend", evento => {
        const inicio = toqueInicial;
        toqueInicial = null;
        if (!inicio || !evento.changedTouches.length) return;
        const fim = evento.changedTouches[0];
        const dx = fim.clientX - inicio.x, dy = fim.clientY - inicio.y;
        const rapido = performance.now() - inicio.t <= GESTO.duracaoMaxima;
        if (!rapido || Math.abs(dx) < GESTO.minimo || Math.abs(dx) <= GESTO.dominancia * Math.abs(dy)) return;
        trocarTelaPorGesto(dx < 0 ? 1 : -1);
    }, toquePassivo);

    // ------------------------------------------------------------------------
    // Estilos das outras telas preparados com antecedência
    // ------------------------------------------------------------------------
    // O Tailwind (Play CDN) só gera a classe quando ela aparece no documento:
    // na 1ª visita a cada tela ele regerava a folha de estilos inteira no meio
    // da troca (e o navegador recalculava o estilo da página toda), o que
    // atrasava a passagem. Com o navegador ocioso, logo depois do 1º desenho,
    // as telas da barra são montadas só como texto e as classes delas passam
    // por um elemento oculto e passageiro: o Tailwind as registra e gera antes
    // da 1ª visita. O Início não entra (o render dele prepara a fila da
    // impressora) e x-ignore deixa o Alpine de fora. Uma vez por usuário e
    // comunidade.
    let estilosPreparados = "";
    function prepararEstilosDasTelas(ctx, rotaAtual) {
        const chave = `${ctx.comunidade.id}|${ctx.membro.id}`;
        if (estilosPreparados === chave) return;
        estilosPreparados = chave;
        const ocioso = window.requestIdleCallback || (fn => setTimeout(fn, 400));
        ocioso(() => {
            const atual = Estado.obterContexto();
            if (!atual || `${atual.comunidade.id}|${atual.membro.id}` !== chave) return;
            const classes = new Set();
            itensNavegacao(atual).forEach(item => {
                const [nome, ...parametros] = (item.destino || item.rota).split("/");
                const definicao = ROTAS[nome];
                if (nome === "painel" || nome === rotaAtual || !definicao || !definicao.permitido(atual)) return;
                try {
                    const html = Telas[definicao.tela].render(atual, parametros);
                    for (const [, lista] of html.matchAll(/class="([^"]*)"/g)) lista.split(/\s+/).forEach(c => c && !c.includes("${") && classes.add(c));
                } catch (e) { /* só preparação: nunca atrapalha a navegação */ }
            });
            if (!classes.size) return;
            // Fica no documento só até o observador do Tailwind registrar as
            // classes (ele roda logo após esta tarefa); depois sai, para nenhum
            // querySelector por classe encontrar este elemento no lugar do real.
            const reserva = document.createElement("div");
            reserva.hidden = true;
            reserva.setAttribute("aria-hidden", "true");
            reserva.setAttribute("x-ignore", "");
            reserva.setAttribute("data-estilos-das-telas", "");
            reserva.className = [...classes].join(" ");
            document.body.appendChild(reserva);
            setTimeout(() => reserva.remove(), 0);
        }, { timeout: 2000 });
    }

    // ------------------------------------------------------------------------
    // Renderização
    // ------------------------------------------------------------------------
    let ultimaRota = null;
    let abaAnterior = null; // rota da aba ativa no último desenho (anima a troca)

    function renderizar(forcarTopo) {
        const raiz = document.getElementById("app");
        const ctx = Estado.obterContexto();
        const rota = lerRota();

        if (!ctx) {
            document.title = "Entrar | Portal do Coroinha";
            aplicarTema("");
            if (window.Perfil) window.Perfil.fechar(true);
            // A entrada fica limpa: a faixa do protótipo só aparece dentro do sistema.
            raiz.innerHTML = Telas.login.render();
            if (Telas.login.depois) Telas.login.depois();
            UI.desenharIcones();
            abaAnterior = null;
            ultimaRota = null;
            return;
        }

        const definicao = ROTAS[rota.nome];
        if (!definicao || !definicao.permitido(ctx)) {
            navegar(rotaInicial(ctx));
            return;
        }

        aplicarTema(ctx.comunidade.id);
        const tela = Telas[definicao.tela];
        const conteudo = tela.render(ctx, rota.parametros);
        document.title = `${tela.titulo || "Portal"} | ${ctx.comunidade.nome}`;
        const novaTela = ultimaRota !== rota.caminho;
        const gesto = novaTela && direcaoGesto ? direcaoGesto : null;
        direcaoGesto = null;

        // O Alpine só é usado em "Minhas escalas" (Início). Sem x-data, a tela
        // inteira leva x-ignore: o Alpine não percorre elemento por elemento
        // atrás de diretivas a cada troca de tela (o topo, a barra e a faixa do
        // protótipo também levam x-ignore).
        const usaAlpine = /\bx-data\b/.test(conteudo);
        const itens = itensNavegacao(ctx);
        const abaAtual = (itens.find(item => itemAtivo(item, rota)) || {}).rota || null;
        const troca = abaAnterior && abaAtual && abaAnterior !== abaAtual && itens.some(item => item.rota === abaAnterior) ? abaAnterior : null;
        raiz.innerHTML = `
            ${htmlFaixaPrototipo()}
            ${htmlTopo(ctx, itens, rota, troca)}
            <main id="conteudo" class="isolate mx-auto w-full max-w-7xl px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-14 lg:pt-8 xl:px-8 ${novaTela ? "animar-entrada" : ""}" ${gesto ? `data-gesto="${gesto}"` : ""} ${usaAlpine ? "" : "x-ignore"}>${conteudo}</main>
            ${htmlBarraInferior(itens, rota, troca)}`;

        if (tela.depois) tela.depois(ctx, rota.parametros, { novaTela });
        UI.desenharIcones();
        posicionarFileteTopo();
        if (troca) animarTrocaDeAba();
        abaAnterior = abaAtual;
        if (forcarTopo || novaTela) window.scrollTo(0, 0);
        ultimaRota = rota.caminho;
        prepararEstilosDasTelas(ctx, rota.nome);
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
    // Sair pede confirmação antes de encerrar a sessão.
    UI.registrarAcao("sair", () => {
        UI.abrirModal({
            titulo: "Encerrar sessão?",
            largura: "max-w-sm",
            corpo: `
                <div class="flex items-start gap-3">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaria-50 text-primaria">${icone("sair", "h-5 w-5")}</span>
                    <p class="pt-0.5 text-sm leading-relaxed text-slate-600">Tem certeza de que deseja sair do Portal do Coroinha? Para voltar, será preciso entrar novamente.</p>
                </div>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-sair">${icone("sair")}Sim, sair</button>`
        });
    });

    UI.registrarAcao("confirmar-sair", () => {
        UI.fecharModal();
        if (window.Perfil) window.Perfil.fechar(true);
        Estado.encerrarSessao();
        location.hash = "";
        renderizar(true);
    });

    UI.registrarAcao("trocar-comunidade", alvo => {
        UI.fecharModal();
        if (window.Perfil) window.Perfil.fechar(true);
        Estado.alternarComunidadeAtiva(alvo.value);
        const ctx = Estado.obterContexto();
        UI.avisar(ctx.suporte ? `Modo suporte: exibindo ${ctx.comunidade.nome}` : `Exibindo ${ctx.comunidade.nome}`);
        navegar(rotaInicial(ctx));
    });

    UI.registrarAcao("restaurar-dados", () => {
        UI.abrirModal({
            titulo: "Restaurar dados do protótipo",
            corpo: `<p class="text-sm leading-relaxed text-slate-600">Todas as ações feitas nesta apresentação (faltas, trocas, chamadas, formulários, perfis, regras e cadastros) serão desfeitas nas duas comunidades. A sessão também será encerrada.</p>`,
            rodape: `<button type="button" class="btn btn-secundario" data-acao="fechar-modal">Cancelar</button>
                     <button type="button" class="btn btn-primario" data-acao="confirmar-restauracao">Restaurar</button>`
        });
    });

    UI.registrarAcao("confirmar-restauracao", () => {
        Estado.restaurarDados();
        Estado.encerrarSessao();
        UI.fecharModal();
        if (window.Perfil) window.Perfil.fechar(true);
        location.hash = "";
        renderizar(true);
        UI.avisar("Dados do protótipo restaurados.");
    });

    window.App = { trocarTelaPorGesto, navegar, atualizar, renderizar, rotaInicial, exibirPoliticaSeNecessario, htmlSeletorComunidade };

    window.addEventListener("hashchange", () => renderizar(true));
    window.addEventListener("resize", () => {
        const indicador = document.querySelector(".indicador-topo");
        if (indicador) indicador.removeAttribute("data-deslizando");
        posicionarFileteTopo();
    }, { passive: true });
    window.addEventListener("DOMContentLoaded", () => {
        renderizar(true);
        // Sessão já aberta (página recarregada) sem aceite: mostra a política de novo.
        exibirPoliticaSeNecessario();
    });
})();
