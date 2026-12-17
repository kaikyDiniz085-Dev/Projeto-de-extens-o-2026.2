// ============================================================================
// REGRAS DE NEGÓCIO (camada de serviço do protótipo)
// Reproduz as regras do portal atual (backend FastAPI + frontend). Na Fase 2
// essas funções viram serviços no Flask; as telas só chamam estas operações e
// exibem o resultado. Cada operação devolve { ok: boolean, mensagem: string }.
// ============================================================================
(function () {
    "use strict";

    const falha = mensagem => ({ ok: false, mensagem });
    const sucesso = mensagem => ({ ok: true, mensagem });
    const nome = membro => (membro ? UI.nomeExibicao(membro.nome) : "colega");
    const TAMANHO_MINIMO_JUSTIFICATIVA = 3;
    const UMA_HORA_MS = 60 * 60 * 1000;

    function mesmoDia(estado, membroId, data, ignorarPosicaoId) {
        return estado.missas.some(missa => missa.data === data &&
            missa.posicoes.some(p => p.membroId === membroId && p.id !== ignorarPosicaoId));
    }

    // ------------------------------------------------------------------------
    // Falta informada pelo próprio membro: abre a vaga na escala geral.
    // Igual ao portal atual: a justificativa é obrigatória (mínimo 3 letras).
    // ------------------------------------------------------------------------
    function informarFalta(estado, posicaoId, membroId, motivo) {
        const local = Estado.localizarPosicao(estado, posicaoId);
        if (!local || local.posicao.membroId !== membroId) return falha("Esta posição não está mais com você.");
        if (Estado.missaJaAconteceu(local.missa)) return falha("Esta missa já aconteceu.");
        const justificativa = String(motivo || "").trim();
        if (justificativa.length < TAMANHO_MINIMO_JUSTIFICATIVA) return falha("Preencha a justificativa para continuar.");

        local.posicao.status = "PENDENTE";
        local.posicao.detalhe = `Falta informada (${justificativa})`;
        estado.faltas.push({
            id: Estado.novoId(estado, "falta"),
            tipo: "INFORMADA",
            membroId,
            missaId: local.missa.id,
            posicaoId,
            funcao: local.posicao.funcao,
            motivo: justificativa,
            registradoEm: Estado.agora()
        });
        return sucesso("Falta registrada. A vaga foi aberta na escala geral.");
    }

    // ------------------------------------------------------------------------
    // Assumir vaga aberta (mesmo grupo litúrgico do titular original)
    // ------------------------------------------------------------------------
    function podeAssumir(estado, local, membro) {
        const grupoMembro = Estado.grupoLiturgico(membro.papel);
        if (!grupoMembro) return falha("Perfis exclusivos de coordenação não servem no altar.");
        if (local.posicao.status !== "PENDENTE") return falha("Esta vaga já foi preenchida.");
        if (Estado.missaJaAconteceu(local.missa)) return falha("Esta missa já aconteceu.");
        if (local.posicao.membroId === membro.id) return falha("Esta vaga é sua.");
        if (mesmoDia(estado, membro.id, local.missa.data, local.posicao.id)) return falha("Você já está escalado neste dia.");

        const titular = Estado.buscarMembro(estado, local.posicao.membroId);
        const grupoExigido = titular
            ? Estado.grupoLiturgico(titular.papel)
            : (local.posicao.funcao === "MESTRE" && estado.regras.mestreExclusivoCerimoniario ? "cerimoniario" : "coroinha");
        if (grupoExigido && grupoExigido !== grupoMembro) {
            const rotulo = grupoExigido === "cerimoniario" ? "cerimoniário" : "coroinha";
            return falha(`Esta vaga só pode ser assumida por outro ${rotulo}.`);
        }
        return sucesso("");
    }

    function assumirVaga(estado, posicaoId, membro) {
        const local = Estado.localizarPosicao(estado, posicaoId);
        if (!local) return falha("Vaga não encontrada.");
        if (!membro) return falha("Selecione o membro.");
        const verificacao = podeAssumir(estado, local, membro);
        if (!verificacao.ok) return verificacao;

        const titular = Estado.buscarMembro(estado, local.posicao.membroId);
        const falta = estado.faltas.find(f => f.posicaoId === posicaoId && f.tipo === "INFORMADA" && !f.assumidoPorId);
        if (falta) falta.assumidoPorId = membro.id;

        local.posicao.membroId = membro.id;
        local.posicao.status = "CONFIRMADO";
        local.posicao.detalhe = titular
            ? `Assumida por ${nome(membro)} no lugar de ${nome(titular)}`
            : `Assumida por ${nome(membro)}`;
        // Pedidos de outros membros para a mesma vaga deixam de valer
        listaCandidaturas(estado).forEach(c => {
            if (c.posicaoId === posicaoId && c.status === "AGUARDANDO_COORDENACAO") {
                c.status = "CANCELADO_VAGA_PREENCHIDA";
                c.decididoEm = Estado.agora();
            }
        });
        return sucesso("Vaga assumida. Ela já aparece no painel.");
    }

    // ------------------------------------------------------------------------
    // Candidatura a vaga aberta (Ajuste 12): o membro pede a vaga e a escala
    // só muda quando a coordenação aprova. Vários membros podem pedir a mesma
    // vaga; ao aprovar um, os demais pedidos são encerrados.
    // A designação direta feita pela coordenação continua usando assumirVaga.
    // ------------------------------------------------------------------------
    function listaCandidaturas(estado) {
        if (!Array.isArray(estado.candidaturas)) estado.candidaturas = [];
        return estado.candidaturas;
    }

    function candidaturaPendente(estado, posicaoId, membroId) {
        return listaCandidaturas(estado).find(c => c.posicaoId === posicaoId && c.membroId === membroId &&
            c.status === "AGUARDANDO_COORDENACAO") || null;
    }

    function candidatarVaga(estado, posicaoId, membro) {
        const local = Estado.localizarPosicao(estado, posicaoId);
        if (!local) return falha("Vaga não encontrada.");
        if (!membro) return falha("Selecione o membro.");
        const verificacao = podeAssumir(estado, local, membro);
        if (!verificacao.ok) return verificacao;
        if (candidaturaPendente(estado, posicaoId, membro.id)) return falha("Você já pediu esta vaga. Aguarde a coordenação.");

        listaCandidaturas(estado).push({
            id: Estado.novoId(estado, "vaga"),
            posicaoId,
            membroId: membro.id,
            titularId: local.posicao.membroId || null,
            status: "AGUARDANDO_COORDENACAO",
            criadoEm: Estado.agora(),
            decididoPorId: null,
            decididoEm: null
        });
        return sucesso("Pedido enviado. A vaga será sua depois da aprovação da coordenação.");
    }

    function aprovarCandidatura(estado, candidaturaId, coordenadorId) {
        const candidatura = listaCandidaturas(estado).find(c => c.id === candidaturaId);
        if (!candidatura || candidatura.status !== "AGUARDANDO_COORDENACAO") return falha("Este pedido não está aguardando a coordenação.");
        const membro = Estado.buscarMembro(estado, candidatura.membroId);
        const resultado = assumirVaga(estado, candidatura.posicaoId, membro);
        if (!resultado.ok) return resultado;
        candidatura.status = "APROVADO";
        candidatura.decididoPorId = coordenadorId;
        candidatura.decididoEm = Estado.agora();
        // Pedidos de troca ainda abertos do titular antigo para esta missa perdem o sentido
        estado.trocas.forEach(t => {
            if (t.posicaoOrigemId === candidatura.posicaoId && trocaAberta(t)) {
                t.status = "REPROVADO";
                t.etapaRecusa = "COORDENACAO";
                t.decididoPorId = coordenadorId;
                t.decididoEm = Estado.agora();
                t.motivoRecusa = "A vaga foi assumida por outro membro";
            }
        });
        return sucesso(`Vaga aprovada. A missa já está na escala de ${nome(membro)}.`);
    }

    function reprovarCandidatura(estado, candidaturaId, coordenadorId, motivo) {
        const candidatura = listaCandidaturas(estado).find(c => c.id === candidaturaId);
        if (!candidatura || candidatura.status !== "AGUARDANDO_COORDENACAO") return falha("Este pedido não está mais pendente.");
        candidatura.status = "REPROVADO";
        candidatura.decididoPorId = coordenadorId;
        candidatura.decididoEm = Estado.agora();
        candidatura.motivoRecusa = String(motivo || "Reprovada pela coordenação").trim();
        return sucesso("Pedido de vaga reprovado.");
    }

    function vagasCompativeis(estado, membro) {
        return Estado.missasOrdenadas(estado)
            .filter(m => !Estado.missaJaAconteceu(m))
            .flatMap(missa => missa.posicoes
                .filter(posicao => posicao.status === "PENDENTE")
                .map(posicao => ({ missa, posicao })))
            .filter(local => local.posicao.membroId !== membro.id && podeAssumir(estado, local, membro).ok);
    }

    // ------------------------------------------------------------------------
    // Trocas e substituições
    // Regras: só dentro do mesmo grupo (coroinha com coroinha, cerimoniário
    // com cerimoniário); coordenação exclusiva não participa.
    // Fluxo em duas etapas (Ajuste 11, decisão do usuário):
    //   1) o colega aceita ou recusa (AGUARDANDO_COLEGA);
    //   2) a coordenação aprova ou reprova (AGUARDANDO_COORDENACAO).
    // A escala só muda quando a coordenação aprova. O aceite do colega
    // cancela os outros pedidos do mesmo solicitante para a mesma missa.
    // A coordenação pode reprovar um pedido em qualquer etapa pendente.
    // ------------------------------------------------------------------------
    const STATUS_TROCA_ABERTA = ["AGUARDANDO_COLEGA", "AGUARDANDO_COORDENACAO"];
    const trocaAberta = troca => STATUS_TROCA_ABERTA.includes(troca.status);

    function colegasCompativeis(estado, membro) {
        const grupo = Estado.grupoLiturgico(membro.papel);
        if (!grupo) return [];
        return estado.membros
            .filter(m => m.id !== membro.id && Estado.grupoLiturgico(m.papel) === grupo)
            .sort((a, b) => nome(a).localeCompare(nome(b), "pt-BR"));
    }

    function criarTroca(estado, dados) {
        const solicitante = Estado.buscarMembro(estado, dados.solicitanteId);
        const substituto = Estado.buscarMembro(estado, dados.substitutoId);
        if (!solicitante || !substituto) return falha("Selecione o colega.");
        const grupoSolicitante = Estado.grupoLiturgico(solicitante.papel);
        const grupoSubstituto = Estado.grupoLiturgico(substituto.papel);
        if (!grupoSolicitante || !grupoSubstituto) return falha("Perfis exclusivos de coordenação não participam de trocas ou escalas de altar.");
        if (grupoSolicitante !== grupoSubstituto) {
            return falha("Trocas só podem ser feitas entre membros do mesmo grupo (coroinha com coroinha, cerimoniário com cerimoniário).");
        }
        const origem = Estado.localizarPosicao(estado, dados.posicaoOrigemId);
        if (!origem || origem.posicao.membroId !== solicitante.id) return falha("A missa de origem não está mais com você.");
        if (dados.tipo === "Troca" && !dados.posicaoDestinoId) return falha("Escolha a missa do colega que você assumirá.");

        const emCoordenacao = estado.trocas.some(t => t.status === "AGUARDANDO_COORDENACAO" && t.posicaoOrigemId === dados.posicaoOrigemId);
        if (emCoordenacao) return falha("Esta missa já tem um pedido aceito pelo colega aguardando a coordenação.");
        const duplicada = estado.trocas.some(t => t.status === "AGUARDANDO_COLEGA" &&
            t.solicitanteId === solicitante.id && t.substitutoId === substituto.id &&
            t.posicaoOrigemId === dados.posicaoOrigemId);
        if (duplicada) return falha(`Você já enviou uma solicitação para ${nome(substituto)} nesta missa. Escolha outro colega.`);

        estado.trocas.push({
            id: Estado.novoId(estado, "troca"),
            tipo: dados.tipo,
            solicitanteId: solicitante.id,
            substitutoId: substituto.id,
            posicaoOrigemId: dados.posicaoOrigemId,
            posicaoDestinoId: dados.tipo === "Troca" ? dados.posicaoDestinoId : null,
            comentario: (dados.comentario || "").trim(),
            status: "AGUARDANDO_COLEGA",
            criadoEm: Estado.agora(),
            colegaRespondeuEm: null,
            etapaRecusa: null,
            decididoPorId: null,
            decididoEm: null
        });
        return sucesso(`Pedido enviado para ${nome(substituto)}.`);
    }

    // Confere se as missas envolvidas continuam com as mesmas pessoas
    function validarTitulares(estado, troca) {
        const origem = Estado.localizarPosicao(estado, troca.posicaoOrigemId);
        if (!origem || origem.posicao.membroId !== troca.solicitanteId) return falha("A missa de origem mudou de titular.");
        const solicitante = Estado.buscarMembro(estado, troca.solicitanteId);
        const substituto = Estado.buscarMembro(estado, troca.substitutoId);
        if (!solicitante || !substituto || Estado.grupoLiturgico(solicitante.papel) !== Estado.grupoLiturgico(substituto.papel)) {
            return falha("Os perfis litúrgicos não são compatíveis para esta troca.");
        }
        let destino = null;
        if (troca.tipo === "Troca") {
            destino = Estado.localizarPosicao(estado, troca.posicaoDestinoId);
            if (!destino || destino.posicao.membroId !== troca.substitutoId) return falha("A missa do colega mudou de titular.");
        }
        return { ok: true, origem, destino, solicitante, substituto };
    }

    // Etapa 1: o colega aceita. A escala ainda não muda.
    function aceitarTroca(estado, trocaId, decididoPorId) {
        const troca = estado.trocas.find(t => t.id === trocaId);
        if (troca && troca.status === "CANCELADO_POR_ACEITE") return falha("Outro colega já aceitou esta solicitação antes de você.");
        if (!troca || troca.status !== "AGUARDANDO_COLEGA") return falha("Este pedido não está mais aguardando resposta.");
        const verificacao = validarTitulares(estado, troca);
        if (!verificacao.ok) return verificacao;

        troca.status = "AGUARDANDO_COORDENACAO";
        troca.colegaRespondeuEm = Estado.agora();

        // Outros pedidos do mesmo solicitante para a mesma missa são cancelados.
        estado.trocas.forEach(outra => {
            if (outra.id !== troca.id && outra.status === "AGUARDANDO_COLEGA" &&
                outra.solicitanteId === troca.solicitanteId && outra.posicaoOrigemId === troca.posicaoOrigemId) {
                outra.status = "CANCELADO_POR_ACEITE";
                // O motivo escrito pelo solicitante é preservado; o cancelamento fica em campo próprio
                outra.motivoCancelamento = `Cancelada automaticamente pois ${nome(verificacao.substituto)} já aceitou assumir esta missa.`;
            }
        });
        return sucesso("Pedido aceito. Agora ele aguarda a aprovação da coordenação.");
    }

    // Etapa 1: o colega recusa.
    function recusarTroca(estado, trocaId, decididoPorId, motivo) {
        const troca = estado.trocas.find(t => t.id === trocaId);
        if (!troca || troca.status !== "AGUARDANDO_COLEGA") return falha("Este pedido não está mais aguardando resposta.");
        troca.status = "REPROVADO";
        troca.etapaRecusa = "COLEGA";
        troca.colegaRespondeuEm = Estado.agora();
        troca.decididoPorId = decididoPorId;
        troca.decididoEm = Estado.agora();
        if (motivo) troca.motivoRecusa = String(motivo).trim();
        return sucesso("Pedido recusado.");
    }

    // Etapa 2: a coordenação aprova e a escala é atualizada.
    function aprovarTrocaCoordenacao(estado, trocaId, coordenadorId) {
        const troca = estado.trocas.find(t => t.id === trocaId);
        if (!troca || troca.status !== "AGUARDANDO_COORDENACAO") return falha("Este pedido não está aguardando a coordenação.");
        const verificacao = validarTitulares(estado, troca);
        if (!verificacao.ok) return verificacao;
        const { origem, destino, solicitante, substituto } = verificacao;

        if (destino) {
            destino.posicao.membroId = solicitante.id;
            destino.posicao.status = "CONFIRMADO";
            destino.posicao.detalhe = `Nova missa assumida em troca com ${nome(substituto)}`;
        }
        // Se o solicitante já tinha informado falta nesta missa, a vaga fica coberta.
        const falta = estado.faltas.find(f => f.posicaoId === origem.posicao.id && f.tipo === "INFORMADA" && !f.assumidoPorId);
        if (origem.posicao.status === "PENDENTE" && falta) falta.assumidoPorId = substituto.id;
        origem.posicao.membroId = substituto.id;
        origem.posicao.status = "CONFIRMADO";
        origem.posicao.detalhe = `Assumida no lugar de ${nome(solicitante)}`;

        troca.status = "APROVADO";
        troca.decididoPorId = coordenadorId;
        troca.decididoEm = Estado.agora();
        // Se a missa era uma vaga aberta, os pedidos de vaga pendentes deixam de valer
        listaCandidaturas(estado).forEach(c => {
            if (c.posicaoId === origem.posicao.id && c.status === "AGUARDANDO_COORDENACAO") {
                c.status = "CANCELADO_VAGA_PREENCHIDA";
                c.decididoEm = Estado.agora();
            }
        });
        return sucesso("Troca aprovada. A escala foi atualizada.");
    }

    // A coordenação reprova (pedido ainda com o colega ou já aceito por ele).
    // O motivo é obrigatório (mínimo 3 letras) e aparece para quem pediu.
    function reprovarTrocaCoordenacao(estado, trocaId, coordenadorId, motivo) {
        const troca = estado.trocas.find(t => t.id === trocaId);
        if (!troca || !trocaAberta(troca)) return falha("Este pedido não está mais pendente.");
        const texto = String(motivo || "").trim();
        if (texto.length < TAMANHO_MINIMO_JUSTIFICATIVA) return falha("Preencha o motivo antes de confirmar a reprovação.");
        troca.status = "REPROVADO";
        troca.etapaRecusa = "COORDENACAO";
        troca.decididoPorId = coordenadorId;
        troca.decididoEm = Estado.agora();
        troca.motivoRecusa = texto;
        return sucesso("Pedido reprovado. O motivo foi enviado a quem pediu.");
    }
    // Pedido aguardando resposta há mais de 1 hora (aviso ao remetente).
    function semRespostaHaMaisDeUmaHora(troca) {
        if (troca.status !== "AGUARDANDO_COLEGA") return false;
        const criado = new Date(troca.criadoEm).getTime();
        const agora = new Date(Estado.agora()).getTime();
        return Number.isFinite(criado) && agora - criado >= UMA_HORA_MS;
    }

    // ------------------------------------------------------------------------
    // Formulário de disponibilidade mensal
    // Estrutura igual à do config_formulario.json do portal atual.
    // ------------------------------------------------------------------------
    const TIPOS_PERGUNTA = {
        TEXTO_CURTO: "Texto curto",
        TEXTO_LONGO: "Parágrafo",
        UNICA_RESPOSTA: "Múltipla escolha (uma resposta)",
        CAIXA_SELECAO: "Caixas de seleção",
        LISTA_SUSPENSA: "Lista suspensa",
        DATA: "Data",
        HORARIO: "Horário"
    };
    const TIPOS_COM_OPCOES = ["UNICA_RESPOSTA", "CAIXA_SELECAO", "LISTA_SUSPENSA"];

    function prazoAberto(formulario) {
        return Estado.hoje() <= new Date(formulario.prazoISO);
    }

    function respostaDoMembro(estado, membroId) {
        return estado.disponibilidades.find(d => d.membroId === membroId && d.mes === estado.formulario.mes) || null;
    }

    function enviarDisponibilidade(estado, membroId, resposta) {
        const formulario = estado.formulario;
        if (!prazoAberto(formulario)) return falha(formulario.mensagemBloqueio || "O prazo deste formulário foi encerrado.");

        const especiais = formulario.missas.filter(m => m.categoria === "ESPECIAL");
        const semResposta = especiais.find(m => !["Sim", "Não"].includes((resposta.especiais || {})[m.id]));
        if (semResposta) return falha(`Responda se poderá servir na missa especial de ${UI.dataCurta(semResposta.data)}.`);

        const obrigatoriaVazia = formulario.perguntas.find(p => {
            if (!p.obrigatoria) return false;
            const valor = (resposta.extras || {})[p.id];
            return Array.isArray(valor) ? !valor.length : !String(valor || "").trim();
        });
        if (obrigatoriaVazia) return falha(`Responda a pergunta obrigatória: "${obrigatoriaVazia.titulo}".`);

        const registro = {
            membroId,
            mes: formulario.mes,
            missas: resposta.missas || [],
            especiais: resposta.especiais || {},
            extras: resposta.extras || {},
            comentario: String(resposta.comentario || "").trim(),
            enviadoEm: Estado.agora()
        };
        const existente = respostaDoMembro(estado, membroId);
        if (existente) {
            Object.keys(existente).forEach(chave => delete existente[chave]);
            Object.assign(existente, registro);
            return sucesso("Disponibilidade atualizada. A resposta anterior foi substituída.");
        }
        estado.disponibilidades.push(registro);
        return sucesso("Disponibilidade enviada. Obrigado!");
    }

    // Estender ou atualizar o prazo sem apagar as respostas já enviadas.
    function definirPrazo(estado, novoPrazoISO) {
        if (!novoPrazoISO) return falha("Informe a nova data e hora limite.");
        const estavaEncerrado = !prazoAberto(estado.formulario);
        estado.formulario.prazoISO = novoPrazoISO.slice(0, 16);
        const reaberto = estavaEncerrado && prazoAberto(estado.formulario);
        const preservadas = estado.disponibilidades.filter(d => d.mes === estado.formulario.mes).length;
        return sucesso(`${reaberto ? "Prazo estendido e formulário reaberto" : "Prazo atualizado"}: ${UI.dataHora(estado.formulario.prazoISO)}. ${preservadas} resposta(s) anterior(es) preservada(s).`);
    }

    function definirMensagemBloqueio(estado, texto) {
        const mensagem = String(texto || "").trim();
        if (!mensagem) return falha("Escreva a mensagem exibida após o prazo.");
        estado.formulario.mensagemBloqueio = mensagem;
        return sucesso("Mensagem de bloqueio atualizada.");
    }

    function iniciarMesFormulario(estado, mesIso) {
        if (!/^\d{4}-\d{2}$/.test(mesIso || "")) return falha("Escolha o mês.");
        if (mesIso === estado.formulario.mes) return falha("O formulário já é deste mês.");
        estado.formulario.mes = mesIso;
        estado.formulario.missas = Dados.missasDoMesPelosHorarios(mesIso, estado.regras.templates);
        return sucesso(`Formulário de ${UI.nomeMes(mesIso)} iniciado com ${estado.formulario.missas.length} missas dos horários fixos. As respostas dos meses anteriores continuam guardadas.`);
    }

    function adicionarAviso(estado, titulo, texto) {
        if (!String(titulo || "").trim() || !String(texto || "").trim()) return falha("Informe o título e o texto do aviso.");
        estado.formulario.avisos.push({ id: Estado.novoId(estado, "aviso"), titulo: titulo.trim(), texto: texto.trim() });
        return sucesso("Aviso adicionado ao formulário.");
    }

    function removerAviso(estado, avisoId) {
        estado.formulario.avisos = estado.formulario.avisos.filter(a => a.id !== avisoId);
        return sucesso("Aviso removido.");
    }

    function adicionarMissaFormulario(estado, dados) {
        const { data, categoria, ordemLabel, horario, liturgia } = dados;
        if (!data || !horario || !String(liturgia || "").trim() || !String(ordemLabel || "").trim()) {
            return falha("Informe a data, o horário, o identificador de ordem e a liturgia da missa.");
        }
        if (!data.startsWith(estado.formulario.mes)) return falha(`A data precisa estar em ${UI.nomeMes(estado.formulario.mes)}.`);
        const id = `f-${data}-${horario.replace(":", "")}`;
        if (estado.formulario.missas.some(m => m.id === id)) return falha("Já existe uma missa nesta data e horário.");
        estado.formulario.missas.push({
            id,
            categoria,
            data,
            ordemLabel: ordemLabel.trim(),
            turno: Dados.turnoDoHorario(horario),
            horario,
            liturgia: liturgia.trim().toUpperCase()
        });
        Dados.ordenarMissas(estado.formulario.missas);
        return sucesso("Missa adicionada ao formulário.");
    }

    function removerMissaFormulario(estado, missaId) {
        estado.formulario.missas = estado.formulario.missas.filter(m => m.id !== missaId);
        return sucesso("Missa removida do formulário. As respostas já enviadas foram mantidas.");
    }

    function preencherMissasPelosHorarios(estado) {
        const geradas = Dados.missasDoMesPelosHorarios(estado.formulario.mes, estado.regras.templates);
        const existentes = new Set(estado.formulario.missas.map(m => m.id));
        const novas = geradas.filter(m => !existentes.has(m.id));
        if (!novas.length) return falha("Todas as missas dos horários fixos já estão no formulário.");
        estado.formulario.missas.push(...novas);
        Dados.ordenarMissas(estado.formulario.missas);
        return sucesso(`${novas.length} missa(s) adicionada(s) a partir dos horários fixos.`);
    }

    function adicionarPergunta(estado, dados) {
        const titulo = String(dados.titulo || "").trim();
        if (!titulo) return falha("Escreva o enunciado da pergunta.");
        if (!TIPOS_PERGUNTA[dados.tipo]) return falha("Escolha o tipo da pergunta.");
        const opcoes = TIPOS_COM_OPCOES.includes(dados.tipo)
            ? String(dados.opcoes || "").split("\n").map(o => o.trim()).filter(Boolean)
            : [];
        if (TIPOS_COM_OPCOES.includes(dados.tipo) && opcoes.length < 2) return falha("Informe pelo menos duas opções (uma por linha).");
        estado.formulario.perguntas.push({
            id: Estado.novoId(estado, "perg"),
            titulo,
            tipo: dados.tipo,
            obrigatoria: Boolean(dados.obrigatoria),
            ajuda: String(dados.ajuda || "").trim(),
            opcoes
        });
        return sucesso("Pergunta adicionada ao formulário.");
    }

    function removerPergunta(estado, perguntaId) {
        estado.formulario.perguntas = estado.formulario.perguntas.filter(p => p.id !== perguntaId);
        return sucesso("Pergunta removida.");
    }

    function moverPergunta(estado, perguntaId, delta) {
        const lista = estado.formulario.perguntas;
        const indice = lista.findIndex(p => p.id === perguntaId);
        const destino = indice + delta;
        if (indice < 0 || destino < 0 || destino >= lista.length) return falha("");
        [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
        return sucesso("");
    }

    // ------------------------------------------------------------------------
    // Chamada de presença (cerimoniário) e validação (coordenação)
    // ------------------------------------------------------------------------
    function enviarChamada(estado, dados) {
        const missa = estado.missas.find(m => m.id === dados.missaId);
        if (!missa) return falha("Missa não encontrada.");
        const existente = estado.relatorios.find(r => r.missaId === missa.id);
        if (existente && existente.status === "VALIDADO") return falha("A chamada desta missa já foi validada pela coordenação.");

        const relatorio = {
            id: existente ? existente.id : Estado.novoId(estado, "rel"),
            missaId: missa.id,
            cerimoniarioId: dados.cerimoniarioId,
            enviadoEm: Estado.agora(),
            status: "PENDENTE_VALIDACAO",
            observacao: (dados.observacao || "").trim(),
            foto: dados.foto || (existente ? existente.foto : null),
            itens: dados.itens,
            motivoRecusa: null
        };
        if (existente) Object.assign(existente, relatorio);
        else estado.relatorios.push(relatorio);
        return sucesso("Chamada enviada para validação da coordenação.");
    }

    function validarRelatorio(estado, relatorioId, coordenadorId) {
        const relatorio = estado.relatorios.find(r => r.id === relatorioId);
        if (!relatorio || relatorio.status !== "PENDENTE_VALIDACAO") return falha("Esta chamada não está aguardando validação.");
        const missa = estado.missas.find(m => m.id === relatorio.missaId);
        const cerimoniario = Estado.buscarMembro(estado, relatorio.cerimoniarioId);

        relatorio.itens.forEach(item => {
            const local = Estado.localizarPosicao(estado, item.posicaoId);
            if (!local) return;
            if (item.presente) {
                local.posicao.status = "PRESENCA_VALIDADA";
                local.posicao.detalhe = `Presença validada (chamada de ${nome(cerimoniario)})`;
            } else {
                local.posicao.status = "FALTA_CONFIRMADA";
                local.posicao.detalhe = `Falta confirmada na chamada de ${nome(cerimoniario)}${item.obs ? `: ${item.obs}` : ""}`;
                const jaRegistrada = estado.faltas.some(f => f.tipo === "CONFIRMADA" && f.posicaoId === item.posicaoId);
                if (!jaRegistrada) {
                    estado.faltas.push({
                        id: Estado.novoId(estado, "falta"),
                        tipo: "CONFIRMADA",
                        membroId: item.membroId,
                        missaId: missa.id,
                        posicaoId: item.posicaoId,
                        funcao: local.posicao.funcao,
                        motivo: item.obs || relatorio.observacao || "Ausência constatada na chamada.",
                        registradoEm: Estado.agora()
                    });
                }
            }
        });
        relatorio.status = "VALIDADO";
        relatorio.validadoPorId = coordenadorId;
        relatorio.validadoEm = Estado.agora();
        return sucesso("Chamada validada. Faltas registradas no histórico.");
    }

    // Igual ao portal atual: recusar exige o motivo (mínimo 3 letras), que
    // fica visível para o cerimoniário corrigir e reenviar.
    function recusarRelatorio(estado, relatorioId, coordenadorId, motivo) {
        const relatorio = estado.relatorios.find(r => r.id === relatorioId);
        if (!relatorio || relatorio.status !== "PENDENTE_VALIDACAO") return falha("Esta chamada não está aguardando validação.");
        const texto = String(motivo || "").trim();
        if (texto.length < TAMANHO_MINIMO_JUSTIFICATIVA) return falha("Preencha o motivo antes de confirmar a recusa.");
        relatorio.status = "RECUSADO";
        relatorio.validadoPorId = coordenadorId;
        relatorio.validadoEm = Estado.agora();
        relatorio.motivoRecusa = texto;
        return sucesso("Chamada recusada. O motivo foi enviado ao cerimoniário.");
    }

    // ------------------------------------------------------------------------
    // Histórico mensal do membro
    // ------------------------------------------------------------------------
    function historicoMensal(estado, membroId, mesIso) {
        const posicoes = Estado.minhasPosicoes(estado, membroId).filter(item => item.missa.data.startsWith(mesIso));
        const porFuncao = {};
        posicoes.forEach(({ posicao }) => { porFuncao[posicao.funcao] = (porFuncao[posicao.funcao] || 0) + 1; });
        const faltas = estado.faltas.filter(f => f.membroId === membroId &&
            (estado.missas.find(m => m.id === f.missaId) || { data: "" }).data.startsWith(mesIso));
        const trocas = estado.trocas.filter(t => (t.solicitanteId === membroId || t.substitutoId === membroId) &&
            String(t.criadoEm).startsWith(mesIso));
        return {
            posicoes,
            porFuncao,
            validadas: posicoes.filter(p => p.posicao.status === "PRESENCA_VALIDADA").length,
            faltasInformadas: faltas.filter(f => f.tipo === "INFORMADA").length,
            faltasConfirmadas: faltas.filter(f => f.tipo === "CONFIRMADA").length,
            trocas
        };
    }

    function mesesComMissas(estado) {
        return [...new Set(estado.missas.map(m => m.data.slice(0, 7)))].sort();
    }

    // ------------------------------------------------------------------------
    // Motor de escala (rascunho determinístico) a partir do formulário do mês
    // ------------------------------------------------------------------------
    function hashTexto(texto) {
        let hash = 0;
        for (let i = 0; i < texto.length; i++) hash = (hash * 31 + texto.charCodeAt(i)) >>> 0;
        return hash;
    }

    function gerarRascunho(estado) {
        const regras = estado.regras;
        const formulario = estado.formulario;
        const mes = formulario.mes;
        const slots = formulario.missas.map(m => ({ ...m, diaSemana: UI.partesData(m.data).getDay() }));
        if (!slots.length) return falha("Cadastre as missas do mês no formulário de disponibilidade.");

        const respostas = estado.disponibilidades.filter(d => d.mes === mes);
        const servidores = estado.membros.filter(m => Estado.grupoLiturgico(m.papel));
        const carga = Object.fromEntries(servidores.map(m => [m.id, 0]));
        const cargaFuncao = {};
        const diasOcupados = {};

        const disponivel = (membro, slot) => {
            const resposta = respostas.find(r => r.membroId === membro.id);
            if (!resposta) return true; // no protótipo, quem não respondeu é considerado disponível
            if (slot.categoria === "ESPECIAL") return (resposta.especiais || {})[slot.id] === "Sim";
            return (resposta.missas || []).includes(slot.id);
        };

        // Missas de semana primeiro (regra atual), depois fins de semana.
        const ordem = [...slots].sort((a, b) => {
            const fdsA = a.diaSemana === 0 || a.diaSemana === 6 ? 1 : 0;
            const fdsB = b.diaSemana === 0 || b.diaSemana === 6 ? 1 : 0;
            return fdsA - fdsB || `${a.data} ${a.horario}`.localeCompare(`${b.data} ${b.horario}`);
        });

        const missas = ordem.map((slot, indice) => {
            const posicoes = [];
            regras.funcoes.forEach(funcao => {
                for (let n = 0; n < funcao.quantidade; n++) {
                    const exigeCerimoniario = funcao.nome === "MESTRE" && regras.mestreExclusivoCerimoniario;
                    const candidatos = servidores.filter(m => {
                        const grupo = Estado.grupoLiturgico(m.papel);
                        if (regras.mestreExclusivoCerimoniario) {
                            if (exigeCerimoniario && grupo !== "cerimoniario") return false;
                            if (!exigeCerimoniario && grupo !== "coroinha") return false;
                        }
                        return carga[m.id] < regras.tetoMensal &&
                            !(diasOcupados[slot.data] || []).includes(m.id) &&
                            disponivel(m, slot);
                    }).sort((a, b) =>
                        carga[a.id] - carga[b.id] ||
                        (cargaFuncao[`${a.id}:${funcao.nome}`] || 0) - (cargaFuncao[`${b.id}:${funcao.nome}`] || 0) ||
                        hashTexto(a.id + slot.id) - hashTexto(b.id + slot.id));

                    const escolhido = candidatos[0] || null;
                    if (escolhido) {
                        carga[escolhido.id] += 1;
                        cargaFuncao[`${escolhido.id}:${funcao.nome}`] = (cargaFuncao[`${escolhido.id}:${funcao.nome}`] || 0) + 1;
                        (diasOcupados[slot.data] = diasOcupados[slot.data] || []).push(escolhido.id);
                    }
                    posicoes.push({
                        id: `rasc-${indice}-${funcao.nome}-${n}`,
                        funcao: funcao.nome,
                        membroId: escolhido ? escolhido.id : null,
                        status: escolhido ? "CONFIRMADO" : "PENDENTE",
                        detalhe: escolhido ? "Presença confirmada" : "Sem candidato disponível (consertar)"
                    });
                }
            });
            return {
                id: `rasc-m${indice}`,
                data: slot.data,
                diaSemana: UI.DIAS_LONGOS[slot.diaSemana],
                titulo: slot.liturgia,
                turno: slot.turno,
                horario: slot.horario,
                posicoes
            };
        }).sort((a, b) => `${a.data} ${a.horario}`.localeCompare(`${b.data} ${b.horario}`));

        estado.rascunho = { mes, geradoEm: Estado.agora(), respostasConsideradas: respostas.length, missas };
        const semTitular = missas.reduce((total, m) => total + m.posicoes.filter(p => !p.membroId).length, 0);
        return sucesso(semTitular
            ? `Rascunho gerado com ${missas.length} missas. ${semTitular} posições ficaram marcadas para ajuste manual.`
            : `Rascunho gerado com ${missas.length} missas, todas as posições preenchidas.`);
    }

    function alterarTitularRascunho(estado, posicaoId, membroId) {
        if (!estado.rascunho) return falha("Não há rascunho em edição.");
        for (const missa of estado.rascunho.missas) {
            const posicao = missa.posicoes.find(p => p.id === posicaoId);
            if (posicao) {
                posicao.membroId = membroId || null;
                posicao.status = membroId ? "CONFIRMADO" : "PENDENTE";
                posicao.detalhe = membroId ? "Presença confirmada" : "Sem candidato disponível (consertar)";
                return sucesso("Titular alterado no rascunho.");
            }
        }
        return falha("Posição não encontrada no rascunho.");
    }

    function publicarRascunho(estado) {
        const rascunho = estado.rascunho;
        if (!rascunho) return falha("Não há rascunho para publicar.");
        estado.missas = estado.missas.filter(m => !m.data.startsWith(rascunho.mes));
        rascunho.missas.forEach(missa => {
            const idMissa = Estado.novoId(estado, "m");
            estado.missas.push({
                ...missa,
                id: idMissa,
                posicoes: missa.posicoes.map(p => ({ ...p, id: Estado.novoId(estado, "e") }))
            });
        });
        estado.rascunho = null;
        return sucesso(`Escala de ${UI.nomeMes(rascunho.mes)} publicada.`);
    }

    window.Regras = {
        TIPOS_PERGUNTA,
        TIPOS_COM_OPCOES,
        informarFalta,
        podeAssumir,
        assumirVaga,
        candidatarVaga,
        candidaturaPendente,
        aprovarCandidatura,
        reprovarCandidatura,
        listaCandidaturas,
        vagasCompativeis,
        colegasCompativeis,
        criarTroca,
        aceitarTroca,
        recusarTroca,
        aprovarTrocaCoordenacao,
        reprovarTrocaCoordenacao,
        trocaAberta,
        semRespostaHaMaisDeUmaHora,
        prazoAberto,
        respostaDoMembro,
        enviarDisponibilidade,
        definirPrazo,
        definirMensagemBloqueio,
        iniciarMesFormulario,
        adicionarAviso,
        removerAviso,
        adicionarMissaFormulario,
        removerMissaFormulario,
        preencherMissasPelosHorarios,
        adicionarPergunta,
        removerPergunta,
        moverPergunta,
        enviarChamada,
        validarRelatorio,
        recusarRelatorio,
        historicoMensal,
        mesesComMissas,
        gerarRascunho,
        alterarTitularRascunho,
        publicarRascunho
    };
})();
