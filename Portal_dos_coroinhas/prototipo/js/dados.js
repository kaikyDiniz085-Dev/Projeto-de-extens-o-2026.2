// ============================================================================
// DADOS DO PROTÓTIPO
// Cada comunidade tem o próprio conjunto de dados, sem nenhum vínculo com a
// outra. Isso simula o isolamento lógico que existirá no banco definitivo.
// ============================================================================
(function () {
    "use strict";

    // Data simulada do protótipo: as missas de 01 e 02/11 já aconteceram
    // (servem para testar a chamada) e as demais estão por vir.
    window.DATA_SIMULADA = "2026-11-03T08:00:00";

    // Perfil de responsável técnico: único que pode alternar entre comunidades.
    window.ADMIN_TECNICO_ID = "sjt-4"; // KAIKY DINIZ

    const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const DIAS_ORDEM = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

    // Conversão dos templates do backend atual (weekday do Python: 0 = segunda)
    // para o padrão do JavaScript (getDay: 0 = domingo).
    function converterDiaPython(diaPython) {
        return (Number(diaPython) + 1) % 7;
    }

    function iso(ano, mes, dia) {
        return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    }

    function turnoDoHorario(horario) {
        const hora = Number(String(horario).slice(0, 2));
        if (hora < 12) return "Manhã";
        if (hora < 18) return "Tarde";
        return "Noite";
    }

    // ------------------------------------------------------------------------
    // Missas do formulário mensal (mesma estrutura do config_formulario.json)
    // categoria: DOMINGO | SABADO | SEMANA | ESPECIAL
    // ------------------------------------------------------------------------
    function categoriaDoDia(diaSemana) {
        if (diaSemana === 0) return "DOMINGO";
        if (diaSemana === 6) return "SABADO";
        return "SEMANA";
    }

    function rotuloOrdem(categoria, diaSemana, ordem) {
        if (categoria === "DOMINGO") return `${ordem}º Domingo`;
        if (categoria === "SABADO") return `${ordem}º Sábado`;
        return `${ordem}ª ${DIAS_ORDEM[diaSemana]}`;
    }

    // Gera as missas regulares do mês a partir dos horários fixos.
    function missasDoMesPelosHorarios(mesIso, horarios, ignorar = []) {
        const [ano, mes] = mesIso.split("-").map(Number);
        const ultimoDia = new Date(ano, mes, 0).getDate();
        const contagem = {};
        const lista = [];
        for (let dia = 1; dia <= ultimoDia; dia++) {
            const data = iso(ano, mes, dia);
            const diaSemana = new Date(ano, mes - 1, dia).getDay();
            const doDia = horarios.filter(h => Number(h.diaSemana) === diaSemana).sort((a, b) => a.horario.localeCompare(b.horario));
            if (!doDia.length) continue;
            const categoria = categoriaDoDia(diaSemana);
            contagem[diaSemana] = (contagem[diaSemana] || 0) + 1;
            doDia.forEach(h => {
                if (ignorar.includes(`${data} ${h.horario}`)) return;
                lista.push({
                    id: `f-${data}-${h.horario.replace(":", "")}`,
                    categoria,
                    data,
                    ordemLabel: rotuloOrdem(categoria, diaSemana, contagem[diaSemana]),
                    turno: turnoDoHorario(h.horario),
                    horario: h.horario,
                    liturgia: Liturgia.tituloDaData(data, categoria === "SEMANA" ? `${DIAS[diaSemana].toUpperCase()} DO TEMPO COMUM` : "DOMINGO")
                });
            });
        }
        return lista;
    }

    function missaEspecial(data, horario) {
        return {
            id: `f-${data}-${horario.replace(":", "")}`,
            categoria: "ESPECIAL",
            data,
            ordemLabel: "Missa especial",
            turno: turnoDoHorario(horario),
            horario,
            liturgia: Liturgia.tituloDaData(data)
        };
    }

    function ordenarMissas(lista) {
        return lista.sort((a, b) => `${a.data} ${a.horario}`.localeCompare(`${b.data} ${b.horario}`));
    }

    const sjt = window.DADOS_SJT || { membros: [], missas: [], disponibilidades: [], templates: [] };

    // ------------------------------------------------------------------------
    // SÃO JUDAS TADEU: dados reais (nome e papel) + formulário de dezembro
    // ------------------------------------------------------------------------
    // Horários fixos do banco (sábado 19h, domingo 7h e 17h) mais as quintas
    // às 19h, que constam do formulário real de novembro.
    const horariosSjt = sjt.templates.map(t => ({ diaSemana: converterDiaPython(t.diaSemana), horario: t.horario }))
        .concat([{ diaSemana: 4, horario: "19:00" }]);

    const formularioSjt = {
        mes: "2026-12",
        prazoISO: "2026-11-28T23:59",
        mensagemBloqueio: "O prazo para preenchimento da disponibilidade deste mês foi encerrado.\nAguarde a abertura do formulário do próximo mês.\nEm caso de dúvidas, procure a coordenação.",
        avisos: [
            {
                id: "aviso-1",
                titulo: "Missas de Natal",
                texto: "As missas da noite de 24/12 e da manhã de 25/12 aparecem como perguntas individuais no fim do formulário. (Aviso de exemplo do protótipo.)"
            },
            {
                id: "aviso-2",
                titulo: "Ensaio geral",
                texto: "Ensaio para as celebrações de Natal no sábado, 19/12, às 15h, na igreja. (Aviso de exemplo do protótipo.)"
            },
            {
                id: "aviso-3",
                titulo: "Túnicas",
                texto: "Confira se a sua túnica está limpa e passada antes das missas de dezembro. (Aviso de exemplo do protótipo.)"
            }
        ],
        // Perguntas extras copiadas da configuração real do formulário
        perguntas: [
            { id: "perg-1", titulo: "Pode ir para a reunião?", tipo: "UNICA_RESPOSTA", obrigatoria: true, ajuda: "", opcoes: ["Sim", "Não"] },
            { id: "perg-2", titulo: "Em que horário poderá?", tipo: "HORARIO", obrigatoria: true, ajuda: "", opcoes: [] },
            { id: "perg-3", titulo: "Qual data?", tipo: "DATA", obrigatoria: true, ajuda: "", opcoes: [] }
        ],
        missas: ordenarMissas(missasDoMesPelosHorarios("2026-12", horariosSjt, ["2026-12-24 19:00"]).concat([
            missaEspecial("2026-12-08", "19:00"),
            missaEspecial("2026-12-24", "19:00"),
            missaEspecial("2026-12-25", "07:00")
        ]))
    };

    // ------------------------------------------------------------------------
    // MATRIZ: apenas contas de teste, claramente identificadas
    // ------------------------------------------------------------------------
    const membrosMatriz = [
        { id: "mat-1", nome: "[TESTE] COORDENAÇÃO MATRIZ", papel: "Coordenação", teste: true },
        { id: "mat-2", nome: "[TESTE] CERIMONIÁRIO MATRIZ", papel: "Cerimoniário", teste: true },
        { id: "mat-3", nome: "[TESTE] COROINHA MATRIZ 1", papel: "Coroinha", teste: true },
        { id: "mat-4", nome: "[TESTE] COROINHA MATRIZ 2", papel: "Coroinha", teste: true }
    ];

    const horariosMatriz = [
        { diaSemana: 0, horario: "08:00" },
        { diaSemana: 0, horario: "18:00" },
        { diaSemana: 3, horario: "19:00" }
    ];

    function gerarMissasMatriz() {
        const missas = [];
        const datas = [];
        for (let dia = 1; dia <= 30; dia++) {
            const diaSemana = new Date(2026, 10, dia).getDay();
            const data = iso(2026, 11, dia);
            if (diaSemana === 0) {
                datas.push({ data, diaSemana, horario: "08:00" });
                datas.push({ data, diaSemana, horario: "18:00" });
            } else if (diaSemana === 3) {
                datas.push({ data, diaSemana, horario: "19:00" });
            }
        }
        datas.forEach((item, indice) => {
            const coroinhaA = indice % 2 === 0 ? "mat-3" : "mat-4";
            const coroinhaB = indice % 2 === 0 ? "mat-4" : "mat-3";
            missas.push({
                id: `mat-m${indice + 1}`,
                data: item.data,
                diaSemana: DIAS[item.diaSemana],
                titulo: Liturgia.tituloDaData(item.data, "QUARTA-FEIRA DO TEMPO COMUM"),
                turno: turnoDoHorario(item.horario),
                horario: item.horario,
                posicoes: [
                    { id: `mat-e${indice + 1}a`, funcao: "MESTRE", membroId: "mat-2", status: "CONFIRMADO", detalhe: "Presença confirmada" },
                    { id: `mat-e${indice + 1}b`, funcao: "CRUZ", membroId: coroinhaA, status: "CONFIRMADO", detalhe: "Presença confirmada" },
                    { id: `mat-e${indice + 1}c`, funcao: "MISSAL", membroId: coroinhaB, status: "CONFIRMADO", detalhe: "Presença confirmada" }
                ]
            });
        });
        return missas;
    }

    const formularioMatriz = {
        mes: "2026-12",
        prazoISO: "2026-11-25T23:59",
        mensagemBloqueio: "[TESTE] O prazo do formulário da Matriz foi encerrado. Procure a coordenação.",
        avisos: [
            { id: "aviso-1", titulo: "[TESTE] Aviso da Matriz", texto: "Formulário de teste da comunidade Matriz. Nenhum dado real." },
            { id: "aviso-2", titulo: "[TESTE] Segundo aviso", texto: "Aviso de teste para conferir a lista de avisos. Nenhum dado real." },
            { id: "aviso-3", titulo: "[TESTE] Terceiro aviso", texto: "Aviso de teste: a partir deste, a lista de avisos rola por dentro. Nenhum dado real." }
        ],
        perguntas: [
            { id: "perg-1", titulo: "[TESTE] Pode participar do ensaio de Natal?", tipo: "UNICA_RESPOSTA", obrigatoria: true, ajuda: "Pergunta de teste.", opcoes: ["Sim", "Não"] }
        ],
        missas: ordenarMissas(missasDoMesPelosHorarios("2026-12", horariosMatriz).concat([missaEspecial("2026-12-25", "08:00")]))
    };

    // ------------------------------------------------------------------------
    // Pedido de troca antigo (mais de 1 hora sem resposta), para demonstrar o
    // aviso ao remetente. Escolhe a primeira posição futura de um coroinha.
    // ------------------------------------------------------------------------
    function trocaDeExemplo(membros, missas, prefixo) {
        const coroinhas = membros.filter(m => m.papel === "Coroinha");
        for (const missa of missas) {
            if (missa.data < "2026-11-05") continue;
            for (const posicao of missa.posicoes) {
                const solicitante = coroinhas.find(c => c.id === posicao.membroId);
                if (!solicitante || posicao.status !== "CONFIRMADO") continue;
                const substituto = coroinhas.find(c => c.id !== solicitante.id &&
                    !missas.some(m => m.data === missa.data && m.posicoes.some(p => p.membroId === c.id)));
                if (!substituto) continue;
                return [{
                    id: `${prefixo}-troca-exemplo`,
                    tipo: "Substituição",
                    solicitanteId: solicitante.id,
                    substitutoId: substituto.id,
                    posicaoOrigemId: posicao.id,
                    posicaoDestinoId: null,
                    comentario: "Compromisso escolar nesse horário.",
                    status: "AGUARDANDO_COLEGA",
                    criadoEm: "2026-11-02T19:30:00",
                    decididoPorId: null,
                    decididoEm: null
                }];
            }
        }
        return [];
    }

    const missasMatriz = gerarMissasMatriz();

    // ------------------------------------------------------------------------
    // Definição das comunidades
    // ------------------------------------------------------------------------
    window.COMUNIDADES = {
        sjt: {
            id: "sjt",
            nome: "São Judas Tadeu",
            nomeCompleto: "Ministério dos Coroinhas da São Judas Tadeu",
            local: "Maracanaú/Timbó",
            sigla: "SJT",
            imagem: "../frontend_sao_judas/img/sao-judas-melhorada-transparente.png",
            // Foto da igreja (tela de entrada). A posição ajusta o enquadramento.
            foto: "img/igreja-sao-judas.webp",
            fotoPosicao: "center 35%",
            dadosIniciais: {
                membros: sjt.membros,
                missas: sjt.missas,
                disponibilidades: sjt.disponibilidades,
                trocas: trocaDeExemplo(sjt.membros, sjt.missas, "sjt"),
                formulario: formularioSjt,
                folha: { aniversariantes: [], observacoes: [] },
                regras: {
                    funcoes: [
                        { nome: "MESTRE", quantidade: 1 },
                        { nome: "CRUZ", quantidade: 1 },
                        { nome: "TOCHA", quantidade: 2 },
                        { nome: "AUXILIAR", quantidade: 1 },
                        { nome: "MISSAL", quantidade: 1 }
                    ],
                    tetoMensal: 5,
                    mestreExclusivoCerimoniario: true,
                    templates: horariosSjt
                }
            }
        },
        matriz: {
            id: "matriz",
            nome: "Matriz",
            nomeCompleto: "Ministério dos Coroinhas da Matriz",
            local: "Nossa Senhora do Perpétuo Socorro",
            sigla: "NSPS",
            // A Matriz é a igreja-sede: usa o brasão da paróquia
            imagem: "img/logo-paroquia.png",
            foto: "img/igreja-matriz.jpg",
            fotoPosicao: "center 35%",
            dadosIniciais: {
                membros: membrosMatriz,
                missas: missasMatriz,
                disponibilidades: [],
                trocas: trocaDeExemplo(membrosMatriz, missasMatriz, "mat"),
                formulario: formularioMatriz,
                folha: { aniversariantes: ["[TESTE] COROINHA MATRIZ 1 12/11"], observacoes: ["[TESTE] Observação de exemplo da folha da Matriz"] },
                regras: {
                    funcoes: [
                        { nome: "MESTRE", quantidade: 1 },
                        { nome: "CRUZ", quantidade: 1 },
                        { nome: "MISSAL", quantidade: 1 }
                    ],
                    tetoMensal: 8,
                    mestreExclusivoCerimoniario: true,
                    templates: horariosMatriz
                }
            }
        }
    };

    // Utilitários compartilhados com o construtor do formulário
    // ------------------------------------------------------------------------
    // E-mail simulado de cada membro (login com Google/Outlook/Hotmail).
    // Os dados reais do protótipo não trazem e-mails: estes endereços são
    // fictícios, marcados com ".exemplo" (ou "teste" na Matriz). Na Fase 2 o
    // vínculo usa o e-mail cadastrado no banco.
    // ------------------------------------------------------------------------
    const DOMINIOS_SIMULADOS = ["gmail.com", "outlook.com", "hotmail.com"];

    function baseEmail(membro) {
        const palavras = membro.nome.normalize("NFD").replace(/[̀-ͯ]/g, "")
            .toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean)
            .filter(p => !["de", "da", "do", "dos", "das", "e"].includes(p));
        if (membro.teste) return palavras.join(".");
        const partes = palavras.length > 1 ? [palavras[0], palavras[palavras.length - 1]] : palavras;
        return `${partes.join(".")}.exemplo`;
    }

    function emailSimulado(membro, membros = []) {
        // E-mail principal alterado pelo próprio membro no perfil
        if (membro.perfil && membro.perfil.email) return membro.perfil.email;
        const numero = Number(String(membro.id).replace(/\D/g, "")) || 0;
        const repetido = membros.some(m => m.id !== membro.id && baseEmail(m) === baseEmail(membro));
        return `${baseEmail(membro)}${repetido ? numero : ""}@${DOMINIOS_SIMULADOS[numero % 3]}`;
    }

    window.Dados = { emailSimulado, DOMINIOS_SIMULADOS, missasDoMesPelosHorarios, missaEspecial, categoriaDoDia, rotuloOrdem, turnoDoHorario, ordenarMissas };
})();
