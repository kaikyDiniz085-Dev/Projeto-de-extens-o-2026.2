// ============================================================================
// LITURGIA SIMULADA
// No sistema definitivo, cor litúrgica, título, prefácio e marcação do missal
// virão da API Liturgia Diária (com fallback quando ela estiver fora do ar).
// Aqui esses dados são deduzidos do título da celebração e servem apenas de
// exemplo para validar o layout.
// ============================================================================
(function () {
    "use strict";

    // Títulos litúrgicos por data (simulam a consulta à API para nov/dez 2026).
    // Sábados à noite recebem o título do domingo seguinte (missa da vigília).
    const TITULOS = {
        "2026-11-01": "TODOS OS SANTOS",
        "2026-11-02": "FIÉIS DEFUNTOS",
        "2026-11-07": "32 DOMINGO DO TEMPO COMUM", "2026-11-08": "32 DOMINGO DO TEMPO COMUM",
        "2026-11-14": "33 DOMINGO DO TEMPO COMUM", "2026-11-15": "33 DOMINGO DO TEMPO COMUM",
        "2026-11-21": "CRISTO REI", "2026-11-22": "CRISTO REI",
        "2026-11-28": "1 DOMINGO DO ADVENTO", "2026-11-29": "1 DOMINGO DO ADVENTO",

        "2026-12-02": "QUARTA-FEIRA DA 1 SEMANA DO ADVENTO",
        "2026-12-03": "SÃO FRANCISCO XAVIER, PRESBÍTERO",
        "2026-12-05": "2 DOMINGO DO ADVENTO", "2026-12-06": "2 DOMINGO DO ADVENTO",
        "2026-12-08": "IMACULADA CONCEIÇÃO DE NOSSA SENHORA",
        "2026-12-09": "QUARTA-FEIRA DA 2 SEMANA DO ADVENTO",
        "2026-12-10": "QUINTA-FEIRA DA 2 SEMANA DO ADVENTO",
        "2026-12-12": "3 DOMINGO DO ADVENTO (GAUDETE)", "2026-12-13": "3 DOMINGO DO ADVENTO (GAUDETE)",
        "2026-12-16": "QUARTA-FEIRA DA 3 SEMANA DO ADVENTO",
        "2026-12-17": "QUINTA-FEIRA DA 3 SEMANA DO ADVENTO",
        "2026-12-19": "4 DOMINGO DO ADVENTO", "2026-12-20": "4 DOMINGO DO ADVENTO",
        "2026-12-23": "QUARTA-FEIRA DA 4 SEMANA DO ADVENTO",
        "2026-12-24": "NATAL DO SENHOR (MISSA DA NOITE)",
        "2026-12-25": "NATAL DO SENHOR (MISSA DO DIA)",
        "2026-12-26": "SAGRADA FAMÍLIA DE JESUS, MARIA E JOSÉ", "2026-12-27": "SAGRADA FAMÍLIA DE JESUS, MARIA E JOSÉ",
        "2026-12-30": "6 DIA NA OITAVA DO NATAL",
        "2026-12-31": "7 DIA NA OITAVA DO NATAL"
    };

    function tituloDaData(iso, padrao) {
        return TITULOS[iso] || padrao || "DIA DE SEMANA DO TEMPO COMUM";
    }

    // ------------------------------------------------------------------------
    // Cor litúrgica a partir do título
    // ------------------------------------------------------------------------
    const CORES = {
        verde: { chave: "verde", nome: "Verde" },
        roxo: { chave: "roxo", nome: "Roxo" },
        rosa: { chave: "rosa", nome: "Rosa" },
        branco: { chave: "branco", nome: "Branco" },
        vermelho: { chave: "vermelho", nome: "Vermelho" }
    };

    function cor(titulo) {
        const t = String(titulo || "").toUpperCase();
        if (/3 DOMINGO DO ADVENTO|GAUDETE|4 DOMINGO DA QUARESMA/.test(t)) return CORES.rosa;
        if (/ADVENTO|QUARESMA|FINADOS|DEFUNTOS|CINZAS/.test(t)) return CORES.roxo;
        if (/MÁRTIR|MARTIR|PAIXÃO|RAMOS|PENTECOSTES|APÓSTOLO|JOSAFÁ/.test(t)) return CORES.vermelho;
        if (/TEMPO COMUM|SEMANO|SEMANA/.test(t) && !/OITAVA/.test(t)) return CORES.verde;
        if (/NATAL|CRISTO|SANT|SÃO |SAGRADA|NOSSA SENHORA|CORAÇÃO|VOTIVA|IMACULADA|OITAVA|PÁSCOA/.test(t)) return CORES.branco;
        return CORES.verde;
    }

    // ------------------------------------------------------------------------
    // Prefácio e marcação do missal (exemplos)
    // ------------------------------------------------------------------------
    function prefacio(titulo) {
        const t = String(titulo || "").toUpperCase();
        if (/TODOS OS SANTOS/.test(t)) return "Prefácio próprio: a glória da Jerusalém celeste";
        if (/FIÉIS DEFUNTOS|FINADOS/.test(t)) return "Prefácio dos fiéis defuntos I";
        if (/CRISTO REI/.test(t)) return "Prefácio próprio de Cristo, Rei do Universo";
        if (/IMACULADA/.test(t)) return "Prefácio próprio da Imaculada Conceição";
        if (/NATAL|SAGRADA FAMÍLIA|OITAVA/.test(t)) return "Prefácio do Natal I";
        if (/(3|4) DOMINGO DO ADVENTO|GAUDETE|(3|4) SEMANA DO ADVENTO/.test(t)) return "Prefácio do Advento II";
        if (/ADVENTO/.test(t)) return "Prefácio do Advento I";
        if (/MÁRTIR|MARTIR|JOSAFÁ/.test(t)) return "Prefácio dos santos mártires";
        if (/NOSSA SENHORA/.test(t)) return "Prefácio de Nossa Senhora";
        if (/CORAÇÃO/.test(t)) return "Prefácio próprio do Sagrado Coração de Jesus";
        if (/SANT|SÃO /.test(t)) return "Prefácio dos santos pastores";
        if (/DOMINGO DO TEMPO COMUM/.test(t)) return "Prefácio dos domingos do Tempo Comum";
        return "Prefácio comum";
    }

    function marcacaoMissal(titulo) {
        const t = String(titulo || "").toUpperCase();
        if (/TODOS OS SANTOS|IMACULADA|SÃO |SANT|MÁRTIR|JOSAFÁ/.test(t)) return "Missal Romano · Próprio dos Santos";
        if (/FIÉIS DEFUNTOS|FINADOS/.test(t)) return "Missal Romano · Missas pelos fiéis defuntos";
        if (/NATAL|SAGRADA FAMÍLIA|OITAVA/.test(t)) return "Missal Romano · Próprio do Tempo · Tempo do Natal";
        if (/ADVENTO/.test(t)) return "Missal Romano · Próprio do Tempo · Advento";
        if (/VOTIVA|CORAÇÃO|NOSSA SENHORA/.test(t)) return "Missal Romano · Missas votivas";
        return "Missal Romano · Próprio do Tempo · Tempo Comum";
    }

    function dados(titulo) {
        return { cor: cor(titulo), prefacio: prefacio(titulo), marcacao: marcacaoMissal(titulo) };
    }

    window.Liturgia = { tituloDaData, cor, prefacio, marcacaoMissal, dados, CORES };
})();
