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

    // Rajada curta de ruído filtrado (base do som de impressão térmica)
    let bufferRuido = null;
    function ruido({ dur = 0.03, vol = 0.012, freq = 2600, atraso = 0 }) {
        if (!bufferRuido) {
            bufferRuido = contexto.createBuffer(1, Math.floor(contexto.sampleRate * 0.1), contexto.sampleRate);
            const dados = bufferRuido.getChannelData(0);
            for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
        }
        const t = contexto.currentTime + atraso;
        const fonte = contexto.createBufferSource();
        const banda = contexto.createBiquadFilter();
        const ganho = contexto.createGain();
        fonte.buffer = bufferRuido;
        banda.type = "bandpass";
        banda.frequency.value = freq;
        banda.Q.value = 1.4;
        ganho.gain.setValueAtTime(0.0001, t);
        ganho.gain.exponentialRampToValueAtTime(vol, t + 0.004);
        ganho.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        fonte.connect(banda).connect(ganho).connect(saida);
        fonte.start(t);
        fonte.stop(t + dur + 0.02);
    }

    const SONS = {
        // impressora térmica (~2,5 s, volume baixo), no mesmo compasso da animação:
        // 11 avanços do rolo; em cada um, um pulso grave do motor de passo e três
        // linhas curtas do cabeçote térmico. Os últimos avanços soam mais fracos.
        impressao: () => {
            const passo = 2.5 / 11;
            for (let i = 0; i < 11; i++) {
                const inicio = i * passo;
                const forca = i < 8 ? 1 : 1 - (i - 7) * 0.2;
                tom({ freq: 150, fim: 135, dur: 0.15, vol: 0.005 * forca, tipo: "triangle", atraso: inicio });
                for (let l = 0; l < 3; l++) {
                    ruido({ dur: 0.04, vol: (0.010 + (l % 2) * 0.003) * forca, freq: 2300 + ((i + l) % 3) * 260, atraso: inicio + 0.02 + l * 0.05 });
                }
            }
        },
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

    // Rolagem em andamento: atributo data-rolando no <html> desde o início do gesto
    // (dedo na tela ou roda do mouse) até 250 ms depois do último movimento.
    // Enquanto ela existe, o CSS pausa os ícones que giram e suspende o hover
    // dos cartões (sem isso, cada quadro da rolagem redesenhava o papel da
    // impressora e as barras), e o som de hover não toca para cartões que
    // passam sob o mouse. Com o dedo na tela o atributo não sai: em celulares
    // lentos os eventos de rolagem chegam espaçados e ele ficaria piscando.
    // É atributo, não classe, para não acionar o Tailwind CDN (que observa
    // mudanças de classe e recompilaria o CSS na primeira rolagem).
    const raiz = document.documentElement;
    let fimRolagem = 0;
    let dedoNaTela = false;
    const rolando = () => raiz.hasAttribute("data-rolando");
    function rolagemAtiva() {
        if (!rolando()) raiz.setAttribute("data-rolando", "");
        clearTimeout(fimRolagem);
        if (!dedoNaTela) fimRolagem = setTimeout(() => raiz.removeAttribute("data-rolando"), 250);
    }
    const passivo = { passive: true, capture: true };
    document.addEventListener("scroll", rolagemAtiva, passivo);
    document.addEventListener("wheel", rolagemAtiva, passivo);
    document.addEventListener("touchstart", () => { dedoNaTela = true; }, passivo);
    document.addEventListener("touchmove", () => { if (!rolando()) rolagemAtiva(); }, passivo);
    ["touchend", "touchcancel"].forEach(tipo => document.addEventListener(tipo, () => {
        dedoNaTela = false;
        if (rolando()) rolagemAtiva(); // agenda a saída (a inércia renova)
    }, passivo));

    // Hover: apenas mouse (no toque não existe hover), sem repetir dentro do mesmo alvo
    document.addEventListener("pointerover", evento => {
        if (evento.pointerType !== "mouse" || rolando()) return;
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
        if (evento.animationName === "icone-pop" || evento.animationName === "pulso-confirmado") {
            const el = evento.target.closest(".icone-pop");
            if (el) el.classList.remove("icone-pop");
        }
    });

    window.Interacao = { tocar };
})();
