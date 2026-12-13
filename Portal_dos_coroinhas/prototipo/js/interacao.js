// ============================================================================
// MICRO-INTERAÇÕES: ícones animados e efeitos sonoros leves (Web Audio API)
// - Ícones interativos: os que ficam dentro de botões/links dos cartões da
//   tela de Início (#tela-inicio .superficie) e os marcados com .interativo.
// - Animação: micro-movimento no hover (CSS) e "pop" no clique (classe
//   .icone-pop, também via CSS). Respeita prefers-reduced-motion.
// - Sons: sintetizados na hora (sem arquivos .mp3), com volume baixo.
//   Pela política dos navegadores, o áudio só é liberado após a primeira
//   interação do usuário (clique ou tecla); antes disso, nada toca.
//   Para silenciar no protótipo: localStorage "prototipo:sons" = "0".
// ============================================================================
(function () {
    "use strict";

    const SELETOR = "#tela-inicio .superficie :is(button, a), .interativo";
    const VOLUME_GERAL = 0.9;
    let contexto = null;
    let saida = null;
    let ultimoHover = 0;

    const silenciado = () => {
        try { return localStorage.getItem("prototipo:sons") === "0"; } catch (e) { return false; }
    };

    // Cria/retoma o AudioContext somente depois de um gesto do usuário
    function liberarAudio() {
        const Classe = window.AudioContext || window.webkitAudioContext;
        if (!Classe) return;
        if (!contexto) {
            contexto = new Classe();
            const filtro = contexto.createBiquadFilter();
            filtro.type = "lowpass";
            filtro.frequency.value = 3800; // tira o brilho "eletrônico" do timbre
            saida = contexto.createGain();
            saida.gain.value = VOLUME_GERAL;
            saida.connect(filtro).connect(contexto.destination);
        }
        if (contexto.state === "suspended") contexto.resume();
    }

    // Um tom curto com envelope suave (ataque rápido, queda exponencial)
    function tom({ freq, fim = 0, dur = 0.08, vol = 0.03, tipo = "sine", atraso = 0 }) {
        const t = contexto.currentTime + atraso;
        const osc = contexto.createOscillator();
        const ganho = contexto.createGain();
        osc.type = tipo;
        osc.frequency.setValueAtTime(freq, t);
        if (fim) osc.frequency.exponentialRampToValueAtTime(fim, t + dur);
        ganho.gain.setValueAtTime(0.0001, t);
        ganho.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(ganho).connect(saida);
        osc.start(t);
        osc.stop(t + dur + 0.03);
    }

    const SONS = {
        // toque quase imperceptível ao passar o mouse
        hover: () => tom({ freq: 1320, fim: 1480, dur: 0.045, vol: 0.010 }),
        // clique limpo e curto
        clique: () => tom({ freq: 760, fim: 540, dur: 0.07, vol: 0.032, tipo: "triangle" }),
        // confirmação: duas notas ascendentes (quinta justa)
        confirmar: () => {
            tom({ freq: 660, dur: 0.09, vol: 0.028, tipo: "triangle" });
            tom({ freq: 990, dur: 0.16, vol: 0.024, tipo: "sine", atraso: 0.075 });
        }
    };

    function tocar(nome) {
        if (!contexto || contexto.state !== "running" || silenciado()) return;
        try { SONS[nome](); } catch (e) { /* áudio é opcional: nunca quebra a tela */ }
    }

    function animarPop(elemento) {
        elemento.classList.remove("icone-pop");
        void elemento.offsetWidth; // reinicia a animação em cliques seguidos
        elemento.classList.add("icone-pop");
    }

    // Só conta como "ícone interativo" o alvo que de fato tem um ícone
    function alvoInterativo(evento) {
        const el = evento.target.closest && evento.target.closest(SELETOR);
        return el && el.querySelector("svg") ? el : null;
    }

    // Libera o áudio no primeiro gesto (e mantém retomado depois)
    ["pointerdown", "keydown"].forEach(tipo => document.addEventListener(tipo, liberarAudio, true));

    // Hover: apenas mouse (no toque não existe hover), sem repetir dentro do mesmo alvo
    document.addEventListener("pointerover", evento => {
        if (evento.pointerType !== "mouse") return;
        const el = alvoInterativo(evento);
        if (!el || (evento.relatedTarget && el.contains(evento.relatedTarget))) return;
        const agora = performance.now();
        if (agora - ultimoHover < 90) return;
        ultimoHover = agora;
        tocar("hover");
    });

    // Clique (fase de captura: roda antes das ações, então o estado ainda é o anterior)
    document.addEventListener("click", evento => {
        const el = alvoInterativo(evento);
        if (!el) return;
        animarPop(el);
        const marcandoVisto = el.dataset.acao === "marcar-visto" && el.closest("[data-visto]") &&
            el.closest("[data-visto]").dataset.visto !== "sim";
        tocar(marcandoVisto ? "confirmar" : "clique");
        // Ícones marcados com data-isolar-clique (ex.: confirmação no Histórico):
        // só animam e tocam o som; o clique não chega à fileira nem abre o modal.
        if (el.hasAttribute("data-isolar-clique")) {
            evento.stopPropagation();
            evento.preventDefault();
        }
    }, true);

    document.addEventListener("animationend", evento => {
        if (evento.animationName === "icone-pop") {
            const el = evento.target.closest(".icone-pop");
            if (el) el.classList.remove("icone-pop");
        }
    });

    window.Interacao = { tocar };
})();
