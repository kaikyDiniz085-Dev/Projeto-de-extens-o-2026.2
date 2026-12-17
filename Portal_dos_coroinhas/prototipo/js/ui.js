// ============================================================================
// COMPONENTES DE INTERFACE E UTILITÁRIOS
// Ícones (Lucide), formatação, selos, cartões, modal, aviso rápido e registro
// de ações. Todo o visual usa classes utilitárias do Tailwind.
// ============================================================================
(function () {
    "use strict";

    // ------------------------------------------------------------------------
    // Ícones: <svg> do Lucide gerado como texto (com cache), já no desenho
    // ------------------------------------------------------------------------
    const ICONES = {
        casa: "house",
        calendario: "calendar-days",
        prancheta: "clipboard-list",
        chamada: "clipboard-check",
        painel: "layout-dashboard",
        sair: "log-out",
        direita: "chevron-right",
        esquerda: "chevron-left",
        baixo: "chevron-down",
        olho: "eye",
        olhoFechado: "eye-off",
        copiar: "copy",
        mais: "plus",
        menos: "minus",
        fechar: "x",
        troca: "arrow-left-right",
        usuarios: "users",
        ajustes: "sliders-horizontal",
        grafico: "bar-chart-3",
        check: "check",
        alerta: "circle-alert",
        aviso: "triangle-alert",
        info: "info",
        sucesso: "circle-check",
        escudo: "shield-check",
        reiniciar: "rotate-ccw",
        camera: "camera",
        relogio: "clock",
        livro: "book-open",
        impressora: "printer",
        arquivo: "file-text",
        lixeira: "trash-2",
        acima: "arrow-up",
        abaixo: "arrow-down",
        busca: "search",
        cadeado: "lock",
        sol: "sun",
        entardecer: "sunset",
        lua: "moon",
        historico: "history",
        megafone: "megaphone",
        varinha: "wand-sparkles",
        bolo: "cake",
        menu: "menu",
        enviar: "send",
        lista: "list-checks",
        chave: "key-round",
        mapa: "map-pin",
        usuario: "user-round",
        telefone: "phone",
        email: "mail",
        gota: "droplet",
        escola: "graduation-cap",
        imagem: "image-plus",
        ficha: "id-card",
        lapis: "pencil",
        mao: "hand",
        carregando: "loader-circle",
        xCirculo: "circle-x",
        repetir: "repeat",
        recebido: "arrow-down-to-line",
        enviado: "arrow-up-from-line",
        baixar: "download",
    };

    // O <svg> sai pronto, como texto, a partir dos dados do Lucide (lucide.icons),
    // com os mesmos atributos que o createIcons poria. Antes, cada desenho de
    // tela varria o documento e trocava cada <i data-lucide> por um <svg>: além
    // do custo da troca, as mutações acordavam de novo os observadores do Alpine
    // e do Tailwind (era boa parte da demora na passagem entre telas).
    // Sem os dados do Lucide (CDN fora do ar), cai no marcador <i> de antes.
    const ESPESSURA_ICONE = 1.9;
    const svgsProntos = new Map();
    const nomeLucide = nome => nome.replace(/(^|[-_\s]+)([a-z0-9])/gi, (_, __, letra) => letra.toUpperCase());
    const atributoSeguro = valor => String(valor).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const noSvg = ([tag, atributos, filhos]) =>
        `<${tag}${Object.entries(atributos || {}).map(([k, v]) => ` ${k}="${atributoSeguro(v)}"`).join("")}>${(filhos || []).map(noSvg).join("")}</${tag}>`;

    function svgLucide(lucide, classe) {
        const chave = `${lucide}|${classe}`;
        if (svgsProntos.has(chave)) return svgsProntos.get(chave);
        const dados = window.lucide && window.lucide.icons && window.lucide.icons[nomeLucide(lucide)];
        if (!dados) return null;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${ESPESSURA_ICONE}" stroke-linecap="round" stroke-linejoin="round" data-lucide="${lucide}" aria-hidden="true" class="${atributoSeguro(`lucide lucide-${lucide} ${classe}`.trim())}">${dados.map(noSvg).join("")}</svg>`;
        svgsProntos.set(chave, svg);
        return svg;
    }

    function icone(nome, classe = "h-4 w-4") {
        const lucide = ICONES[nome] || nome;
        return svgLucide(lucide, classe) || `<i data-lucide="${lucide}" class="${classe}" aria-hidden="true"></i>`;
    }

    // Ícone que gira sem parar (ex.: "Aguardando"). O giro fica no invólucro
    // <span class="giro"> e não no <svg>: animação de transform em elemento HTML
    // roda na GPU, enquanto no <svg> o navegador recalcula estilos a cada quadro
    // (era a principal causa do atraso na rolagem).
    function iconeGiro(nome, classe = "h-4 w-4") {
        return `<span class="giro">${icone(nome, classe)}</span>`;
    }

    // Só converte o que ainda vier como marcador <i data-lucide> (ex.: ícone
    // escrito à mão numa tela, ou Lucide carregado depois do desenho)
    function desenharIcones() {
        if (window.lucide && typeof window.lucide.createIcons === "function" && document.querySelector("i[data-lucide]")) {
            window.lucide.createIcons({ attrs: { "stroke-width": ESPESSURA_ICONE } });
        }
        vigiarAnimacoes();
        vigiarListasInternas();
    }

    // Animações contínuas (giro e mão da carteira) ficam pausadas enquanto
    // estão fora da tela; voltam a rodar quando aparecem (css: [data-fora-da-tela]).
    // Atributo, não classe, para não acionar o Tailwind CDN.
    let observadorAnimacoes = null;
    function vigiarAnimacoes() {
        if (!("IntersectionObserver" in window)) return;
        if (observadorAnimacoes) observadorAnimacoes.disconnect();
        observadorAnimacoes = new IntersectionObserver(entradas => {
            entradas.forEach(e => e.target.toggleAttribute("data-fora-da-tela", !e.isIntersecting));
        }, { rootMargin: "100px 0px" });
        document.querySelectorAll("#app .giro, #app .mao-deslize").forEach(el => observadorAnimacoes.observe(el));
    }

    // Listas internas da página (overscroll-contain): o Chrome segura a rolagem
    // na lista mesmo quando ela não tem o que rolar, e a página "trava" se o
    // gesto começa sobre ela. Lista que não transborda recebe data-sem-transbordo
    // e devolve a rolagem para a página (css). Reavalia quando o tamanho muda.
    let observadorListas = null;
    function vigiarListasInternas() {
        if (!("ResizeObserver" in window)) return;
        if (observadorListas) observadorListas.disconnect();
        observadorListas = new ResizeObserver(entradas => entradas.forEach(({ target: lista }) => {
            lista.toggleAttribute("data-sem-transbordo", lista.scrollHeight <= lista.clientHeight + 1);
        }));
        document.querySelectorAll("#conteudo .overscroll-contain").forEach(lista => observadorListas.observe(lista));
    }

    // ------------------------------------------------------------------------
    // Texto e formatação
    // ------------------------------------------------------------------------
    function esc(valor) {
        return String(valor == null ? "" : valor)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    const PARTICULAS = ["de", "da", "do", "das", "dos", "e", "na", "no"];

    function capitalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean)
            .map((palavra, indice) => {
                if (indice > 0 && PARTICULAS.includes(palavra)) return palavra;
                const inicio = palavra.search(/[a-zà-ú]/i);
                if (inicio < 0) return palavra;
                return palavra.slice(0, inicio) + palavra.charAt(inicio).toUpperCase() + palavra.slice(inicio + 1);
            })
            .join(" ");
    }

    // Nomes vêm em maiúsculas do banco; na tela ficam em formato de leitura.
    function nomeExibicao(nome) {
        const texto = String(nome || "");
        if (texto.startsWith("[TESTE]")) {
            return `[TESTE] ${capitalizar(texto.replace("[TESTE]", ""))}`;
        }
        return capitalizar(texto);
    }

    // Nome e sobrenome para saudações: "KAIKY OLIVEIRA DINIZ" -> "Kaiky Diniz".
    // Contas de teste mostram o nome completo (sem o marcador [TESTE]).
    function nomeSobrenome(nome) {
        const texto = nomeExibicao(nome);
        if (texto.startsWith("[TESTE]")) return texto.replace("[TESTE] ", "");
        const palavras = texto.split(" ").filter(Boolean);
        if (palavras.length <= 2) return texto;
        const sobrenomes = palavras.slice(1).filter(p => !PARTICULAS.includes(p.toLowerCase()));
        return `${palavras[0]} ${sobrenomes[sobrenomes.length - 1] || ""}`.trim();
    }

    function primeiroNome(nome) {
        return nomeExibicao(nome).replace("[TESTE] ", "").split(" ")[0];
    }

    function iniciais(nome) {
        const partes = String(nome || "").replace("[TESTE]", "").trim().split(/\s+/);
        if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
        return (partes[0] || "?").slice(0, 2).toUpperCase();
    }

    // "32 DOMINGO DO TEMPO COMUM" -> "32º Domingo do Tempo Comum"
    function tituloLiturgico(titulo) {
        return capitalizar(titulo)
            .replace(/(\d+)\s(Semana)/g, "$1ª $2")
            .replace(/(\d+)\s(Domingo|Dia)/g, "$1º $2");
    }

    const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const DIAS_LONGOS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

    function partesData(iso) {
        const [ano, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
        return new Date(ano, mes - 1, dia);
    }

    function dataCurta(iso) {
        const d = partesData(iso);
        return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    }

    function dataComDia(iso) {
        return `${DIAS_CURTOS[partesData(iso).getDay()]}, ${dataCurta(iso)}`;
    }

    function diaDaSemana(iso) {
        return DIAS_LONGOS[partesData(iso).getDay()];
    }

    function nomeMes(mesIso) {
        const [ano, mes] = String(mesIso).split("-").map(Number);
        const nome = MESES[mes - 1] || "";
        return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}/${ano}`;
    }

    function dataHora(isoCompleto) {
        const d = new Date(isoCompleto);
        if (Number.isNaN(d.getTime())) return String(isoCompleto || "");
        const dia = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
        return `${dia} às ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }

    function normalizarBusca(texto) {
        return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
    }

    // ------------------------------------------------------------------------
    // Selos e pílulas
    // ------------------------------------------------------------------------
    const TONS = {
        ok: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
        perigo: "bg-rose-50 text-rose-700 ring-rose-600/20",
        espera: "bg-primaria-50 text-primaria-800 ring-primaria-700/20",
        aviso: "bg-amber-50 text-amber-800 ring-amber-600/25",
        neutro: "bg-slate-100 text-slate-600 ring-slate-500/15",
        teste: "bg-violet-50 text-violet-700 ring-violet-600/20"
    };

    const STATUS = {
        CONFIRMADO: ["ok", "Confirmado"],
        PENDENTE: ["perigo", "Vaga aberta"],
        FALTA_CONFIRMADA: ["perigo", "Falta confirmada"],
        PRESENCA_VALIDADA: ["ok", "Presença validada"],
        AGUARDANDO_COLEGA: ["espera", "Aguardando colega"],
        AGUARDANDO_COORDENACAO: ["aviso", "Aguardando coordenação"],
        APROVADO: ["ok", "Aprovada"],
        REPROVADO: ["perigo", "Recusada"],
        CANCELADO_POR_ACEITE: ["neutro", "Cancelada"],
        PENDENTE_VALIDACAO: ["espera", "Aguardando validação"],
        VALIDADO: ["ok", "Validada"],
        RECUSADO: ["perigo", "Recusada"]
    };

    function pilula(texto, tom = "neutro", iconeNome = "") {
        return `<span class="pilula ${TONS[tom] || TONS.neutro}">${iconeNome ? icone(iconeNome, "h-3.5 w-3.5") : ""}${esc(texto)}</span>`;
    }

    // Marca pequena de identificação ("Você", "Novo") e de situação da posição na
    // escala ("Vaga aberta", "Falta informada", "Falta confirmada"): um só padrão
    // visual, nas cores da comunidade ativa (classe .marca em css/estilo.css)
    function marca(texto, classe = "") {
        return `<span class="marca ${classe}">${esc(texto)}</span>`;
    }

    // Situações da posição na escala que usam a marca em vez da pílula colorida
    const STATUS_MARCA = { PENDENTE: "marca-vaga", FALTA_CONFIRMADA: "marca-falta" };

    function selo(status, rotuloAlternativo) {
        const [tom, rotulo] = STATUS[status] || ["neutro", status];
        if (STATUS_MARCA[status]) return marca(rotuloAlternativo || rotulo, STATUS_MARCA[status]);
        return pilula(rotuloAlternativo || rotulo, tom);
    }

    function tagFuncao(funcao) {
        const classes = funcao === "MESTRE"
            ? "text-primaria-800"
            : "text-slate-700";
        return `<span class="tag-funcao inline-flex shrink-0 items-center text-[11px] font-bold tracking-wide ${classes}">${esc(funcao)}</span>`;
    }

    const ICONES_TURNO = { "Manhã": "sol", "Tarde": "entardecer", "Noite": "lua" };

    function pilulaTurno(turno) {
        return `<span class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500">${icone(ICONES_TURNO[turno] || "relogio", "h-3.5 w-3.5")}${esc(turno)}</span>`;
    }

    // Pílula da cor litúrgica (suave, com ponto de cor)
    const ESTILO_LITURGICO = {
        verde: ["bg-emerald-50 text-emerald-800 ring-emerald-600/20", "bg-emerald-600"],
        roxo: ["bg-violet-50 text-violet-800 ring-violet-600/20", "bg-violet-600"],
        rosa: ["bg-pink-50 text-pink-800 ring-pink-500/25", "bg-pink-400"],
        branco: ["bg-white text-slate-700 ring-slate-300", "bg-white ring-2 ring-ambar-500"],
        vermelho: ["bg-rose-50 text-rose-800 ring-rose-600/20", "bg-rose-600"]
    };

    function seloLiturgico(titulo) {
        const cor = Liturgia.cor(titulo);
        const [classes, ponto] = ESTILO_LITURGICO[cor.chave];
        return `<span class="pilula ${classes}" title="Cor litúrgica (no sistema definitivo virá da API de liturgia)">
                    <span class="h-2 w-2 rounded-full ${ponto}" aria-hidden="true"></span>${esc(cor.nome)}</span>`;
    }

    // Marcador discreto da cor litúrgica (ponto + nome curto), para cartões compactos
    function pontoLiturgico(titulo) {
        const cor = Liturgia.cor(titulo);
        const [, ponto] = ESTILO_LITURGICO[cor.chave];
        return `<span class="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-500" title="Cor litúrgica: ${esc(cor.nome)}">
                    <span class="h-2.5 w-2.5 rounded-full ${ponto}" aria-hidden="true"></span>${esc(cor.nome)}</span>`;
    }

    // Bloco com prefácio e marcação do missal (dados de exemplo)
    function blocoLiturgia(titulo, compacto = false) {
        const dados = Liturgia.dados(titulo);
        return `
            <div class="rounded-lg border border-ambar-200/70 bg-ambar-50/60 ${compacto ? "px-3 py-2" : "px-3.5 py-3"}">
                <div class="flex items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ambar-700">${icone("livro", "h-3.5 w-3.5")}Liturgia</span>
                    <span class="text-[10px] font-medium text-ambar-700/80">dados de exemplo</span>
                </div>
                <dl class="mt-1.5 grid gap-1 text-xs leading-relaxed text-slate-700">
                    <div class="flex gap-1.5"><dt class="shrink-0 font-semibold text-slate-900">Prefácio:</dt><dd class="min-w-0">${esc(dados.prefacio)}</dd></div>
                    <div class="flex gap-1.5"><dt class="shrink-0 font-semibold text-slate-900">Missal:</dt><dd class="min-w-0">${esc(dados.marcacao)}</dd></div>
                </dl>
            </div>`;
    }

    // Bloco de data no estilo calendário (dia + mês abreviado)
    function blocoData(iso, destaque = false) {
        const d = partesData(iso);
        const classes = destaque
            ? "border-primaria-900 bg-primaria text-white"
            : "border-slate-200 bg-slate-50 text-slate-900";
        return `<div class="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border ${classes}" aria-hidden="true">
                    <span class="text-[17px] font-bold leading-none">${String(d.getDate()).padStart(2, "0")}</span>
                    <span class="mt-0.5 text-[10px] font-semibold uppercase tracking-wide ${destaque ? "text-primaria-100" : "text-slate-500"}">${MESES_CURTOS[d.getMonth()]}</span>
                </div>`;
    }

    // Avatar: foto de perfil quando houver; senão, as iniciais na cor da comunidade.
    function avatar(nome, tamanho = "h-9 w-9 text-xs", foto = "") {
        if (foto) {
            return `<img src="${esc(foto)}" alt="" class="${tamanho} shrink-0 rounded-full object-cover ring-1 ring-slate-900/10">`;
        }
        return `<span class="inline-flex ${tamanho} shrink-0 items-center justify-center rounded-full bg-primaria-50 font-bold text-primaria-800 ring-1 ring-inset ring-primaria-700/10">${esc(iniciais(nome))}</span>`;
    }

    const fotoDe = membro => (membro && membro.perfil && membro.perfil.foto) || "";

    // ------------------------------------------------------------------------
    // Estruturas de página
    // ------------------------------------------------------------------------
    function cabecalhoTela({ etiqueta = "", titulo, descricao = "", acoes = "" }) {
        return `
            <header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div class="min-w-0">
                    ${etiqueta ? `<p class="sobretitulo">${esc(etiqueta)}</p>` : ""}
                    <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">${titulo}</h1>
                    ${descricao ? `<p class="mt-1.5 text-sm leading-relaxed text-slate-500">${descricao}</p>` : ""}
                </div>
                ${acoes ? `<div class="flex shrink-0 flex-wrap gap-2">${acoes}</div>` : ""}
            </header>`;
    }

    function contagem(numero, tom = "neutro") {
        const classes = tom === "perigo" ? "bg-rose-600 text-white" : tom === "primaria" ? "bg-primaria text-white" : "bg-slate-100 text-slate-600";
        return `<span class="inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${classes}">${numero}</span>`;
    }

    // Cartão com cabeçalho (título, contador e ação opcional)
    function secao({ titulo, descricao = "", numero = null, tomNumero = "neutro", acao = "", corpo, semEspaco = false, id = "" }) {
        return `
            <section class="cartao overflow-hidden" ${id ? `id="${id}"` : ""}>
                <header class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                    <div class="min-w-0">
                        <div class="flex items-center gap-2">
                            <h2 class="text-[15px] font-semibold text-slate-900">${titulo}</h2>
                            ${numero !== null && numero !== undefined ? contagem(numero, tomNumero) : ""}
                        </div>
                        ${descricao ? `<p class="mt-0.5 text-xs leading-relaxed text-slate-500">${descricao}</p>` : ""}
                    </div>
                    ${acao ? `<div class="flex shrink-0 flex-wrap gap-2">${acao}</div>` : ""}
                </header>
                <div class="${semEspaco ? "" : "p-4 sm:p-5"}">${corpo}</div>
            </section>`;
    }

    function vazio(texto, iconeNome = "info") {
        return `<div class="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                    <span class="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">${icone(iconeNome, "h-5 w-5")}</span>
                    <p class="max-w-sm text-sm text-slate-500">${texto}</p>
                </div>`;
    }

    const ALERTAS = {
        info: ["border-primaria-100 bg-primaria-50/70 text-primaria-900", "info", "text-primaria-700"],
        aviso: ["border-amber-200 bg-amber-50 text-amber-900", "aviso", "text-amber-600"],
        erro: ["border-rose-200 bg-rose-50 text-rose-800", "alerta", "text-rose-600"],
        ok: ["border-emerald-200 bg-emerald-50 text-emerald-800", "sucesso", "text-emerald-600"]
    };

    function alerta(tipo, html) {
        const [classes, iconeNome, corIcone] = ALERTAS[tipo] || ALERTAS.info;
        return `<div class="flex gap-3 rounded-lg border px-3.5 py-3 text-sm leading-relaxed ${classes}" role="${tipo === "erro" ? "alert" : "status"}">
                    <span class="mt-0.5 ${corIcone}">${icone(iconeNome, "h-4 w-4")}</span>
                    <div class="min-w-0 flex-1">${html}</div>
                </div>`;
    }

    function indicador({ rotulo, valor, detalhe = "", tom = "", iconeNome = "" }) {
        const corValor = tom === "ok" ? "text-emerald-700" : tom === "perigo" ? "text-rose-600" : tom === "primaria" ? "text-primaria" : "text-slate-900";
        return `<div class="cartao p-4">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-semibold text-slate-500">${esc(rotulo)}</span>
                        ${iconeNome ? `<span class="text-slate-400">${icone(iconeNome, "h-4 w-4")}</span>` : ""}
                    </div>
                    <strong class="mt-1.5 block text-2xl font-bold tracking-tight ${corValor}">${valor}</strong>
                    ${detalhe ? `<span class="mt-0.5 block text-xs text-slate-500">${esc(detalhe)}</span>` : ""}
                </div>`;
    }

    // Controle segmentado (filtros curtos)
    function segmentos(opcoes, ativo, acao, rotuloAcessivel) {
        return `<div class="grid w-full gap-1 rounded-lg bg-slate-100 p-1 sm:inline-grid sm:w-auto" style="grid-template-columns:repeat(${opcoes.length},minmax(0,1fr))" role="group" aria-label="${esc(rotuloAcessivel)}">
                    ${opcoes.map(([valor, rotulo]) => `
                        <button type="button" data-acao="${acao}" data-valor="${esc(valor)}" aria-pressed="${valor === ativo}"
                            class="min-h-[36px] truncate rounded-md px-3 text-[13px] font-semibold transition ${valor === ativo ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}">${esc(rotulo)}</button>`).join("")}
                </div>`;
    }

    // Brasão da comunidade
    function brasao(comunidade, tamanho = "h-10 w-10") {
        if (comunidade.imagem) {
            return `<span class="flex ${tamanho} shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1" aria-hidden="true">
                        <img src="${esc(comunidade.imagem)}" alt="" class="h-full w-full object-contain"></span>`;
        }
        return `<span class="flex ${tamanho} shrink-0 items-center justify-center rounded-xl bg-primaria text-[10px] font-extrabold tracking-wider text-white" aria-hidden="true">${esc(comunidade.sigla)}</span>`;
    }

    function campoOpcao({ tipo = "checkbox", nome, valor, marcado = false, desativado = false, titulo, detalhe = "", extra = "" }) {
        return `
            <label class="group flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 transition hover:border-slate-300 has-[:checked]:border-primaria/50 has-[:checked]:bg-primaria-50/50 ${desativado ? "pointer-events-none opacity-60" : ""}">
                <input type="${tipo}" name="${esc(nome)}" value="${esc(valor)}" ${marcado ? "checked" : ""} ${desativado ? "disabled" : ""} ${extra}
                    class="marcador mt-0.5 ${tipo === "radio" ? "rounded-full" : ""}">
                <span class="min-w-0 text-sm leading-snug">
                    <span class="block font-semibold text-slate-900">${titulo}</span>
                    ${detalhe ? `<span class="mt-0.5 block text-xs text-slate-500">${detalhe}</span>` : ""}
                </span>
            </label>`;
    }

    // ------------------------------------------------------------------------
    // Aviso rápido
    // ------------------------------------------------------------------------
    let temporizadorAviso = null;

    function avisar(mensagem, duracao = 3600) {
        if (!mensagem) return;
        let elemento = document.getElementById("aviso-rapido");
        if (!elemento) {
            elemento = document.createElement("div");
            elemento.id = "aviso-rapido";
            elemento.className = "aviso-rapido oculto fixed bottom-24 left-1/2 z-[70] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg lg:bottom-6";
            elemento.setAttribute("role", "status");
            document.body.appendChild(elemento);
        }
        elemento.textContent = mensagem;
        requestAnimationFrame(() => elemento.classList.remove("oculto"));
        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => elemento.classList.add("oculto"), duracao);
    }

    // ------------------------------------------------------------------------
    // Modal: folha inferior no celular, janela central no desktop
    // ------------------------------------------------------------------------
    // rodapeDistribuido: os botões do rodapé dividem a largura por igual
    // (um botão sozinho ocupa a linha toda), no celular e no desktop
    // aoFechar (opcional): chamada quando este modal sai da tela por qualquer caminho
    // (X, Cancelar, Esc, clique fora, ação concluída ou outro modal no lugar);
    // recebe o elemento do modal (ex.: para ler dataset.confirmado)
    function abrirModal({ titulo, subtitulo = "", corpo, rodape = "", largura = "max-w-lg", fixo = false, rodapeDistribuido = false, aoFechar = null }) {
        fecharModal(true);
        const fundo = document.createElement("div");
        fundo.className = "modal-fundo fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4";
        fundo.id = "modal-ativo";
        if (fixo) fundo.dataset.fixo = "1";
        fundo.innerHTML = `
            <div class="modal-painel flex max-h-[92vh] w-full ${largura} flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
                <div class="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div class="min-w-0">
                        <h2 id="modal-titulo" class="text-base font-semibold text-slate-900">${esc(titulo)}</h2>
                        ${subtitulo ? `<p class="mt-0.5 text-xs text-slate-500">${subtitulo}</p>` : ""}
                    </div>
                    ${fixo ? "" : `<button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-2 -mt-1" data-acao="fechar-modal" aria-label="Fechar">${icone("fechar", "h-5 w-5")}</button>`}
                </div>
                <div class="modal-corpo min-h-0 flex-1 overflow-y-auto px-5 py-4">${corpo}</div>
                ${rodape ? (rodapeDistribuido
                    ? `<div class="modal-rodape-distribuido border-t border-slate-100 bg-slate-50/70 px-5 py-3">${rodape}</div>`
                    : `<div class="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">${rodape}</div>`) : ""}
            </div>`;
        fundo.addEventListener("click", evento => {
            if (evento.target === fundo && !fixo) fecharModal();
        });
        if (aoFechar) fundo._aoFechar = aoFechar;
        document.body.appendChild(fundo);
        document.body.style.overflow = "hidden";
        desenharIcones();
        requestAnimationFrame(() => fundo.classList.add("aberto"));
        const primeiroCampo = fundo.querySelector("textarea, select, input:not([type=checkbox]):not([type=radio])");
        if (primeiroCampo && window.matchMedia("(min-width: 1024px)").matches) primeiroCampo.focus();
        return fundo;
    }

    function fecharModal(imediato) {
        const atual = document.getElementById("modal-ativo");
        if (atual) atual.remove();
        if (!imediato) document.body.style.overflow = "";
        if (atual && atual._aoFechar) atual._aoFechar(atual);
    }

    function atualizarCorpoModal(html) {
        const corpo = document.querySelector("#modal-ativo .modal-corpo");
        if (corpo) {
            corpo.innerHTML = html;
            desenharIcones();
        }
    }

    document.addEventListener("keydown", evento => {
        const atual = document.getElementById("modal-ativo");
        if (evento.key === "Escape" && atual && !atual.dataset.fixo) fecharModal();
    });

    // ------------------------------------------------------------------------
    // Registro de ações (delegação de eventos por data-acao)
    // ------------------------------------------------------------------------
    const acoes = {};

    function registrarAcao(nome, funcao) {
        acoes[nome] = funcao;
    }

    document.addEventListener("click", evento => {
        const alvo = evento.target.closest("[data-acao]");
        if (!alvo || alvo.tagName === "SELECT" || alvo.tagName === "FORM") return;
        const funcao = acoes[alvo.dataset.acao];
        if (funcao) {
            evento.preventDefault();
            funcao(alvo, evento);
        }
    });

    document.addEventListener("change", evento => {
        const alvo = evento.target.closest("[data-ao-mudar]");
        if (!alvo) return;
        const funcao = acoes[alvo.dataset.aoMudar];
        if (funcao) funcao(alvo, evento);
    });

    document.addEventListener("input", evento => {
        const alvo = evento.target.closest("[data-ao-digitar]");
        if (!alvo) return;
        const funcao = acoes[alvo.dataset.aoDigitar];
        if (funcao) funcao(alvo, evento);
    });

    document.addEventListener("submit", evento => {
        const alvo = evento.target.closest("form[data-ao-enviar]");
        if (!alvo) return;
        evento.preventDefault();
        const funcao = acoes[alvo.dataset.aoEnviar];
        if (funcao) funcao(alvo, evento);
    });

    registrarAcao("fechar-modal", () => fecharModal());

    // Registro global das telas (cada arquivo em js/telas/ adiciona a sua).
    window.Telas = window.Telas || {};

    window.UI = {
        icone,
        desenharIcones,
        iconeGiro,
        esc,
        capitalizar,
        nomeExibicao,
        primeiroNome,
        nomeSobrenome,
        fotoDe,
        iniciais,
        tituloLiturgico,
        dataCurta,
        dataComDia,
        diaDaSemana,
        nomeMes,
        dataHora,
        partesData,
        normalizarBusca,
        DIAS_LONGOS,
        DIAS_CURTOS,
        pilula,
        marca,
        selo,
        tagFuncao,
        pilulaTurno,
        seloLiturgico,
        pontoLiturgico,
        blocoLiturgia,
        blocoData,
        avatar,
        cabecalhoTela,
        contagem,
        secao,
        vazio,
        alerta,
        indicador,
        segmentos,
        brasao,
        campoOpcao,
        avisar,
        abrirModal,
        fecharModal,
        atualizarCorpoModal,
        registrarAcao
    };
})();
