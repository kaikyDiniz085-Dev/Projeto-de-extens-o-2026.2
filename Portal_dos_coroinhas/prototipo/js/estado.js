// ============================================================================
// ESTADO, SESSÃO E PERMISSÕES
// O estado de cada comunidade fica salvo separadamente no localStorage do
// navegador (Ajuste 12): todas as abas enxergam os mesmos dados, então dá para
// abrir o coroinha numa aba e a coordenação em outra e ver a aprovação chegar.
// A sessão (quem está logado) continua por aba, no sessionStorage.
// "Restaurar dados" volta tudo ao estado inicial.
// ============================================================================
(function () {
    "use strict";

    const CHAVE_SESSAO = "prototipo:sessao";
    const prefixoEstado = id => `prototipo:estado:${id}`;
    const PREFIXO_POLITICA = "prototipo:politica:";
    // Muda quando a estrutura do estado muda: estados salvos de versões
    // anteriores do protótipo são descartados automaticamente.
    const VERSAO_ESTADO = 3;
    const cacheEstados = {};

    function clonar(objeto) {
        return JSON.parse(JSON.stringify(objeto));
    }

    function criarEstadoInicial(comunidadeId) {
        const base = clonar(window.COMUNIDADES[comunidadeId].dadosIniciais);
        return {
            versao: VERSAO_ESTADO,
            membros: base.membros,
            missas: base.missas,
            disponibilidades: base.disponibilidades,
            regras: base.regras,
            formulario: base.formulario,
            folha: base.folha,
            trocas: base.trocas || [],
            candidaturas: [],
            relatorios: [],
            faltas: [],
            avisosDispensados: {},
            rascunho: null,
            sequencia: 1
        };
    }

    // ------------------------------------------------------------------------
    // Estado por comunidade
    // ------------------------------------------------------------------------
    function obterEstado(comunidadeId) {
        if (cacheEstados[comunidadeId]) return cacheEstados[comunidadeId];
        let estado = null;
        try {
            const salvo = localStorage.getItem(prefixoEstado(comunidadeId));
            if (salvo) estado = JSON.parse(salvo);
            if (estado && estado.versao !== VERSAO_ESTADO) estado = null;
        } catch (erro) {
            estado = null;
        }
        cacheEstados[comunidadeId] = estado || criarEstadoInicial(comunidadeId);
        return cacheEstados[comunidadeId];
    }

    function salvarEstado(comunidadeId) {
        try {
            localStorage.setItem(prefixoEstado(comunidadeId), JSON.stringify(obterEstado(comunidadeId)));
        } catch (erro) {
            // Sem armazenamento disponível (ex.: modo restrito): segue só em memória.
        }
    }

    // Outra aba salvou: descarta a cópia em memória e redesenha a tela atual
    window.addEventListener("storage", evento => {
        if (!evento.key || !evento.key.startsWith("prototipo:estado:")) return;
        const comunidadeId = evento.key.slice("prototipo:estado:".length);
        delete cacheEstados[comunidadeId];
        if (obterSessao() && window.App && typeof window.App.atualizar === "function") window.App.atualizar();
    });

    function restaurarDados() {
        Object.keys(window.COMUNIDADES).forEach(id => {
            delete cacheEstados[id];
            try { localStorage.removeItem(prefixoEstado(id)); sessionStorage.removeItem(prefixoEstado(id)); } catch (erro) { /* sem armazenamento */ }
        });
        try {
            Object.keys(localStorage)
                .filter(chave => chave.startsWith(PREFIXO_POLITICA))
                .forEach(chave => localStorage.removeItem(chave));
        } catch (erro) {
            // Sem armazenamento local: nada a limpar.
        }
    }

    // ------------------------------------------------------------------------
    // Ciência da Política de Privacidade (uma vez por membro e versão do texto)
    // ------------------------------------------------------------------------
    const VERSAO_POLITICA = "2026-11";

    function politicaAceita(comunidadeId, membroId) {
        try {
            return localStorage.getItem(`${PREFIXO_POLITICA}${comunidadeId}:${membroId}`) === VERSAO_POLITICA;
        } catch (erro) {
            return true;
        }
    }

    function registrarAceitePolitica(comunidadeId, membroId) {
        try {
            localStorage.setItem(`${PREFIXO_POLITICA}${comunidadeId}:${membroId}`, VERSAO_POLITICA);
        } catch (erro) {
            // Sem armazenamento local: o aviso volta a aparecer no próximo login.
        }
    }

    function novoId(estado, prefixo) {
        estado.sequencia = (estado.sequencia || 1) + 1;
        return `${prefixo}-${Date.now().toString(36)}-${estado.sequencia}`;
    }

    // ------------------------------------------------------------------------
    // Sessão
    // ------------------------------------------------------------------------
    function obterSessao() {
        try {
            return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO) || "null");
        } catch (erro) {
            return null;
        }
    }

    function iniciarSessao(comunidadeId, membroId) {
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({
            comunidadeOrigem: comunidadeId,
            comunidadeAtiva: comunidadeId,
            membroId
        }));
    }

    function alternarComunidadeAtiva(comunidadeId) {
        const sessao = obterSessao();
        if (!sessao) return;
        sessao.comunidadeAtiva = comunidadeId;
        sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    }

    function encerrarSessao() {
        sessionStorage.removeItem(CHAVE_SESSAO);
    }

    // ------------------------------------------------------------------------
    // Papéis e permissões
    // ------------------------------------------------------------------------
    function grupoLiturgico(papel) {
        const texto = String(papel || "");
        if (texto === "Coroinha") return "coroinha";
        if (texto.includes("Cerimoniário")) return "cerimoniario";
        return null; // Coordenação exclusiva não serve no altar
    }

    // Contexto da pessoa logada na comunidade que está sendo exibida.
    function obterContexto() {
        const sessao = obterSessao();
        if (!sessao) return null;
        const estadoOrigem = obterEstado(sessao.comunidadeOrigem);
        const membro = estadoOrigem.membros.find(m => m.id === sessao.membroId);
        if (!membro) return null;

        const suporte = sessao.comunidadeAtiva !== sessao.comunidadeOrigem;
        const papel = suporte ? "Suporte técnico" : membro.papel;
        const comunidade = window.COMUNIDADES[sessao.comunidadeAtiva];

        return {
            sessao,
            membro,
            comunidade,
            estado: obterEstado(sessao.comunidadeAtiva),
            papel,
            suporte,
            tecnico: membro.id === window.ADMIN_TECNICO_ID,
            serveAltar: !suporte && grupoLiturgico(membro.papel) !== null,
            cerimoniario: !suporte && String(membro.papel).includes("Cerimoniário"),
            coordenacao: suporte || String(membro.papel).includes("Coordenação"),
            salvar: () => salvarEstado(sessao.comunidadeAtiva)
        };
    }

    // ------------------------------------------------------------------------
    // Consultas de apoio
    // ------------------------------------------------------------------------
    function hoje() {
        return new Date(window.DATA_SIMULADA);
    }

    // Momento atual dentro da data simulada (dia simulado + hora real),
    // usado para registrar quando cada ação aconteceu.
    function agora() {
        const base = hoje();
        const relogio = new Date();
        base.setHours(relogio.getHours(), relogio.getMinutes(), relogio.getSeconds());
        const deslocamento = base.getTimezoneOffset() * 60000;
        return new Date(base.getTime() - deslocamento).toISOString().slice(0, 19);
    }

    function dataDaMissa(missa) {
        return new Date(`${missa.data}T${missa.horario}:00`);
    }

    function missaJaAconteceu(missa) {
        return dataDaMissa(missa) <= hoje();
    }

    function buscarMembro(estado, membroId) {
        return estado.membros.find(m => m.id === membroId) || null;
    }

    function localizarPosicao(estado, posicaoId) {
        for (const missa of estado.missas) {
            const posicao = missa.posicoes.find(p => p.id === posicaoId);
            if (posicao) return { missa, posicao };
        }
        return null;
    }

    function missasOrdenadas(estado) {
        return [...estado.missas].sort((a, b) => dataDaMissa(a) - dataDaMissa(b));
    }

    function minhasPosicoes(estado, membroId) {
        const resultado = [];
        missasOrdenadas(estado).forEach(missa => {
            missa.posicoes.forEach(posicao => {
                if (posicao.membroId === membroId) resultado.push({ missa, posicao });
            });
        });
        return resultado;
    }

    window.Estado = {
        obterEstado,
        salvarEstado,
        restaurarDados,
        politicaAceita,
        registrarAceitePolitica,
        novoId,
        obterSessao,
        iniciarSessao,
        alternarComunidadeAtiva,
        encerrarSessao,
        obterContexto,
        grupoLiturgico,
        hoje,
        agora,
        dataDaMissa,
        missaJaAconteceu,
        buscarMembro,
        localizarPosicao,
        missasOrdenadas,
        minhasPosicoes
    };
})();
