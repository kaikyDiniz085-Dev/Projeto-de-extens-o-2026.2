// ============================================================================
// PERFIL DO MEMBRO (gaveta lateral)
// Abre ao tocar no avatar do usuário. O próprio membro mantém os dados de
// CADASTRO (não os de login): foto, descrição, telefones (dele e do
// responsável), e-mail principal e secundário, nascimento (idade calculada),
// gênero, tipo sanguíneo, escolaridade e endereço.
// Nome e função continuam sendo definidos só pela coordenação, como no portal
// original. A coordenação consulta esses dados na "Ficha cadastral" (aba Gestão).
// ============================================================================
(function () {
    "use strict";

    const { icone, esc } = UI;

    const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR",
        "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];
    const GENEROS = ["Masculino", "Feminino"];
    const TIPOS_SANGUINEOS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Não sei informar"];
    const ESCOLARIDADES = [
        "Ensino Fundamental I (cursando)",
        "Ensino Fundamental II (cursando)",
        "Ensino Fundamental completo",
        "Ensino Médio (cursando)",
        "Ensino Médio completo",
        "Ensino Técnico",
        "Ensino Superior (cursando)",
        "Ensino Superior completo",
        "Pós-graduação"
    ];
    const LIMITE_DESCRICAO = 240;

    // undefined = foto sem alteração; "" = remover; texto = nova foto (data URL)
    let fotoPendente;

    // ------------------------------------------------------------------------
    // Utilitários
    // ------------------------------------------------------------------------
    const digitos = valor => String(valor || "").replace(/\D/g, "");

    function mascaraTelefone(valor) {
        const d = digitos(valor).slice(0, 11);
        if (d.length <= 2) return d ? `(${d}` : "";
        if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
        if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
        return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    }

    function calcularIdade(nascimentoIso) {
        if (!nascimentoIso) return null;
        const nascimento = UI.partesData(nascimentoIso);
        const hoje = Estado.hoje();
        let anos = hoje.getFullYear() - nascimento.getFullYear();
        const antesDoAniversario = hoje.getMonth() < nascimento.getMonth() ||
            (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());
        if (antesDoAniversario) anos--;
        return anos >= 0 ? anos : null;
    }

    const textoIdade = iso => {
        const anos = calcularIdade(iso);
        return anos === null ? "—" : `${anos} ${anos === 1 ? "ano" : "anos"}`;
    };

    const dataBR = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
    const emailValido = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const perfilDe = membro => membro.perfil || {};

    // Recorta a imagem em quadrado e reduz para 320 px (pré-visualização leve).
    function processarFoto(arquivo) {
        return new Promise((resolver, rejeitar) => {
            if (!arquivo || !/^image\//.test(arquivo.type)) return rejeitar("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
            if (arquivo.size > 10 * 1024 * 1024) return rejeitar("A imagem deve ter no máximo 10 MB.");
            const leitor = new FileReader();
            leitor.onerror = () => rejeitar("Não foi possível ler esta imagem.");
            leitor.onload = () => {
                const imagem = new Image();
                imagem.onerror = () => rejeitar("Não foi possível ler esta imagem.");
                imagem.onload = () => {
                    const lado = Math.min(imagem.width, imagem.height);
                    const tela = document.createElement("canvas");
                    tela.width = tela.height = 320;
                    tela.getContext("2d").drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, 320, 320);
                    resolver(tela.toDataURL("image/jpeg", 0.86));
                };
                imagem.src = leitor.result;
            };
            leitor.readAsDataURL(arquivo);
        });
    }

    // ------------------------------------------------------------------------
    // Campos do formulário
    // ------------------------------------------------------------------------
    function campoTexto({ id, rotulo, valor = "", tipo = "text", extra = "", ajuda = "", classe = "" }) {
        return `
            <div class="${classe}">
                <label for="${id}" class="rotulo">${rotulo}</label>
                <input id="${id}" type="${tipo}" class="entrada" value="${esc(valor)}" ${extra}>
                ${ajuda ? `<span class="ajuda">${ajuda}</span>` : ""}
            </div>`;
    }

    function campoSelecao({ id, rotulo, valor = "", opcoes, vazio = "Selecione", classe = "" }) {
        return `
            <div class="${classe}">
                <label for="${id}" class="rotulo">${rotulo}</label>
                <select id="${id}" class="entrada">
                    <option value="">${vazio}</option>
                    ${opcoes.map(o => `<option value="${esc(o)}" ${o === valor ? "selected" : ""}>${esc(o)}</option>`).join("")}
                </select>
            </div>`;
    }

    function blocoSecao(titulo, iconeNome, corpo) {
        return `
            <fieldset class="space-y-3">
                <legend class="mb-3 flex items-center gap-2 text-[13px] font-bold text-slate-900">
                    <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-primaria-50 text-primaria">${icone(iconeNome, "h-4 w-4")}</span>${titulo}
                </legend>
                ${corpo}
            </fieldset>`;
    }

    // ------------------------------------------------------------------------
    // Gaveta
    // ------------------------------------------------------------------------
    function htmlAvatarGrande(membro, foto) {
        return UI.avatar(membro.nome, "h-20 w-20 text-xl", foto);
    }

    function htmlGaveta(ctx) {
        const membro = ctx.membro;
        const p = perfilDe(membro);
        const membrosOrigem = Estado.obterEstado(ctx.sessao.comunidadeOrigem).membros;
        const emailPrincipal = Dados.emailSimulado(membro, membrosOrigem);
        const comunidadeOrigem = window.COMUNIDADES[ctx.sessao.comunidadeOrigem];
        const foto = UI.fotoDe(membro);

        return `
            <div class="gaveta-fundo absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]" data-acao="fechar-perfil"></div>
            <aside class="gaveta-painel absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-white" role="dialog" aria-modal="true" aria-labelledby="perfil-titulo">
                <header class="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                    <h2 id="perfil-titulo" class="text-base font-semibold text-slate-900">Meu perfil</h2>
                    <button type="button" class="btn btn-fantasma btn-icone btn-sm -mr-2" data-acao="fechar-perfil" aria-label="Fechar">${icone("fechar", "h-5 w-5")}</button>
                </header>

                <div class="min-h-0 flex-1 overflow-y-auto">
                    <!-- Identificação -->
                    <section class="relative overflow-hidden border-b border-slate-100 px-5 pb-5 pt-6">
                        <div class="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-primaria-50 to-transparent" aria-hidden="true"></div>
                        <div class="relative flex items-center gap-4">
                            <div class="relative shrink-0">
                                <span id="perfil-avatar" class="block rounded-full ring-4 ring-white" style="box-shadow:var(--sombra-2)">${htmlAvatarGrande(membro, foto)}</span>
                                <label for="perfil-foto" class="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primaria text-white ring-2 ring-white transition hover:bg-primaria-950 active:scale-95" title="Alterar foto">
                                    ${icone("camera", "h-4 w-4")}<span class="sr-only">Alterar foto de perfil</span>
                                </label>
                                <input id="perfil-foto" type="file" accept="image/*" class="sr-only" data-ao-mudar="perfil-foto">
                            </div>
                            <div class="min-w-0">
                                <strong class="block text-[17px] font-bold leading-tight text-slate-900">${esc(UI.nomeExibicao(membro.nome))}</strong>
                                <span class="mt-1 block text-sm text-slate-500">${esc(membro.papel)} · ${esc(comunidadeOrigem.nome)}</span>
                                <div class="mt-2 flex flex-wrap gap-2">
                                    <label for="perfil-foto" class="btn btn-secundario btn-sm cursor-pointer">${icone("imagem", "h-4 w-4")}Alterar foto</label>
                                    <button type="button" id="perfil-remover-foto" class="btn btn-fantasma btn-sm ${foto ? "" : "hidden"}" data-acao="perfil-remover-foto">Remover</button>
                                </div>
                            </div>
                        </div>
                        <p id="perfil-foto-erro" class="erro-campo hidden"></p>
                        <p class="relative mt-4 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
                            ${icone("cadeado", "mt-0.5 h-3.5 w-3.5 shrink-0")}
                            <span>Nome e função são definidos pela coordenação. Os dados abaixo ficam visíveis só para você e para a coordenação.</span>
                        </p>
                    </section>

                    <div id="perfil-erro" class="px-5 pt-5 empty:hidden"></div>
                    <form id="form-perfil" class="space-y-7 px-5 py-6" data-ao-enviar="salvar-perfil" novalidate>

                        ${blocoSecao("Sobre você", "usuario", `
                            <div>
                                <label for="perfil-descricao" class="rotulo">Descrição do perfil</label>
                                <textarea id="perfil-descricao" class="entrada" rows="3" maxlength="${LIMITE_DESCRICAO}" data-ao-digitar="perfil-contar"
                                    placeholder="Conte um pouco sobre você e o seu serviço no altar.">${esc(p.descricao || "")}</textarea>
                                <span class="ajuda text-right"><span id="perfil-contador">${(p.descricao || "").length}</span>/${LIMITE_DESCRICAO}</span>
                            </div>`)}

                        ${blocoSecao("Contato", "telefone", `
                            <div class="grid gap-3 sm:grid-cols-2">
                                ${campoTexto({ id: "perfil-telefone", rotulo: "Seu telefone", tipo: "tel", valor: p.telefone, extra: 'inputmode="tel" autocomplete="tel" placeholder="(85) 90000-0000" data-ao-digitar="perfil-mascara-telefone"' })}
                                ${campoTexto({ id: "perfil-telefone-responsavel", rotulo: "Telefone do responsável", tipo: "tel", valor: p.telefoneResponsavel, extra: 'inputmode="tel" placeholder="(85) 90000-0000" data-ao-digitar="perfil-mascara-telefone"' })}
                            </div>
                            ${campoTexto({ id: "perfil-email", rotulo: "E-mail principal", tipo: "email", valor: emailPrincipal, extra: 'autocomplete="email" inputmode="email"', ajuda: "Usado no acesso rápido com Google ou Microsoft." })}
                            ${campoTexto({ id: "perfil-email-secundario", rotulo: "E-mail secundário <span class=\"font-normal text-slate-400\">(opcional)</span>", tipo: "email", valor: p.emailSecundario, extra: 'inputmode="email"' })}`)}

                        ${blocoSecao("Dados pessoais", "ficha", `
                            <div class="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
                                ${campoTexto({ id: "perfil-nascimento", rotulo: "Data de nascimento", tipo: "date", valor: p.nascimento, extra: `max="${window.DATA_SIMULADA.slice(0, 10)}" min="1930-01-01" data-ao-digitar="perfil-idade" data-ao-mudar="perfil-idade"` })}
                                <div>
                                    <span class="rotulo">Idade</span>
                                    <span id="perfil-idade" class="flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700">${esc(textoIdade(p.nascimento))}</span>
                                </div>
                            </div>
                            <div class="grid gap-3 sm:grid-cols-2">
                                ${campoSelecao({ id: "perfil-genero", rotulo: "Gênero", valor: p.genero, opcoes: GENEROS })}
                                ${campoSelecao({ id: "perfil-sangue", rotulo: "Tipo sanguíneo", valor: p.tipoSanguineo, opcoes: TIPOS_SANGUINEOS })}
                            </div>
                            ${campoSelecao({ id: "perfil-escolaridade", rotulo: "Escolaridade", valor: p.escolaridade, opcoes: ESCOLARIDADES })}`)}

                        ${blocoSecao("Endereço", "mapa", `
                            <div class="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
                                ${campoSelecao({ id: "perfil-uf", rotulo: "Estado", valor: p.endereco && p.endereco.uf, opcoes: UFS, vazio: "UF" })}
                                ${campoTexto({ id: "perfil-municipio", rotulo: "Município", valor: p.endereco && p.endereco.municipio, extra: 'autocomplete="address-level2"' })}
                            </div>
                            ${campoTexto({ id: "perfil-bairro", rotulo: "Bairro", valor: p.endereco && p.endereco.bairro })}
                            <div class="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
                                ${campoTexto({ id: "perfil-rua", rotulo: "Rua", valor: p.endereco && p.endereco.rua, extra: 'autocomplete="address-line1"' })}
                                ${campoTexto({ id: "perfil-numero", rotulo: "Número", valor: p.endereco && p.endereco.numero, extra: 'placeholder="S/N"' })}
                            </div>
                            ${campoTexto({ id: "perfil-complemento", rotulo: "Complemento <span class=\"font-normal text-slate-400\">(opcional)</span>", valor: p.endereco && p.endereco.complemento, extra: 'placeholder="Apto, bloco, referência"' })}`)}
                    </form>

                    <!-- Conta -->
                    <section class="space-y-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5">
                        ${ctx.tecnico ? App.htmlSeletorComunidade(ctx) : ""}
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" class="btn btn-secundario btn-sm" data-acao="restaurar-dados">${icone("reiniciar")}Restaurar dados</button>
                            <button type="button" class="btn btn-perigo btn-sm" data-acao="sair">${icone("sair")}Sair</button>
                        </div>
                    </section>
                </div>

                <footer class="seguro-inferior flex gap-2 border-t border-slate-100 bg-white px-5 py-3">
                    <button type="button" class="btn btn-secundario flex-1" data-acao="fechar-perfil">Cancelar</button>
                    <button type="submit" form="form-perfil" class="btn btn-primario flex-[2]">${icone("check")}Salvar alterações</button>
                </footer>
            </aside>`;
    }

    function abrir() {
        const ctx = Estado.obterContexto();
        if (!ctx) return;
        fechar(true);
        fotoPendente = undefined;
        const gaveta = document.createElement("div");
        gaveta.id = "gaveta-perfil";
        gaveta.className = "gaveta fixed inset-0 z-40";
        gaveta.innerHTML = htmlGaveta(ctx);
        document.body.appendChild(gaveta);
        document.body.style.overflow = "hidden";
        UI.desenharIcones();
        // Dois quadros: garante que a transição de entrada aconteça.
        requestAnimationFrame(() => requestAnimationFrame(() => gaveta.classList.add("aberta")));
    }

    function fechar(imediato) {
        const gaveta = document.getElementById("gaveta-perfil");
        if (!gaveta) return;
        if (!document.getElementById("modal-ativo")) document.body.style.overflow = "";
        if (imediato) {
            gaveta.remove();
            document.body.style.overflow = "";
            return;
        }
        gaveta.classList.remove("aberta");
        setTimeout(() => gaveta.remove(), 330);
    }

    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape" && document.getElementById("gaveta-perfil") && !document.getElementById("modal-ativo")) fechar();
    });

    // ------------------------------------------------------------------------
    // Ações da gaveta
    // ------------------------------------------------------------------------
    UI.registrarAcao("abrir-perfil", () => abrir());
    UI.registrarAcao("fechar-perfil", () => fechar());

    UI.registrarAcao("perfil-foto", alvo => {
        const erro = document.getElementById("perfil-foto-erro");
        erro.classList.add("hidden");
        const arquivo = alvo.files && alvo.files[0];
        if (!arquivo) return;
        processarFoto(arquivo)
            .then(dataUrl => {
                fotoPendente = dataUrl;
                const ctx = Estado.obterContexto();
                document.getElementById("perfil-avatar").innerHTML = htmlAvatarGrande(ctx.membro, dataUrl);
                document.getElementById("perfil-remover-foto").classList.remove("hidden");
            })
            .catch(mensagem => {
                erro.textContent = mensagem;
                erro.classList.remove("hidden");
            })
            .finally(() => { alvo.value = ""; });
    });

    UI.registrarAcao("perfil-remover-foto", () => {
        const ctx = Estado.obterContexto();
        fotoPendente = "";
        document.getElementById("perfil-avatar").innerHTML = htmlAvatarGrande(ctx.membro, "");
        document.getElementById("perfil-remover-foto").classList.add("hidden");
    });

    UI.registrarAcao("perfil-mascara-telefone", alvo => {
        alvo.value = mascaraTelefone(alvo.value);
    });

    UI.registrarAcao("perfil-contar", alvo => {
        document.getElementById("perfil-contador").textContent = alvo.value.length;
    });

    UI.registrarAcao("perfil-idade", alvo => {
        document.getElementById("perfil-idade").textContent = textoIdade(alvo.value);
    });

    function mostrarErro(mensagem, campoId) {
        const caixa = document.getElementById("perfil-erro");
        caixa.innerHTML = UI.alerta("erro", esc(mensagem));
        UI.desenharIcones();
        document.querySelectorAll("#form-perfil [aria-invalid]").forEach(c => c.removeAttribute("aria-invalid"));
        const campo = campoId && document.getElementById(campoId);
        if (campo) {
            campo.setAttribute("aria-invalid", "true");
            campo.focus({ preventScroll: true });
            campo.scrollIntoView({ block: "center", behavior: "smooth" });
        } else {
            caixa.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
    }

    UI.registrarAcao("salvar-perfil", () => {
        const ctx = Estado.obterContexto();
        const valor = id => document.getElementById(id).value.trim();
        const membrosOrigem = Estado.obterEstado(ctx.sessao.comunidadeOrigem).membros;

        const email = valor("perfil-email").toLowerCase();
        const emailSecundario = valor("perfil-email-secundario").toLowerCase();
        const telefone = valor("perfil-telefone");
        const telefoneResponsavel = valor("perfil-telefone-responsavel");
        const nascimento = valor("perfil-nascimento");

        if (!email) return mostrarErro("Informe o e-mail principal.", "perfil-email");
        if (!emailValido(email)) return mostrarErro("O e-mail principal não é válido.", "perfil-email");
        const emUso = membrosOrigem.some(m => m.id !== ctx.membro.id && Dados.emailSimulado(m, membrosOrigem) === email);
        if (emUso) return mostrarErro("Este e-mail já está vinculado a outro membro da comunidade.", "perfil-email");
        if (emailSecundario && !emailValido(emailSecundario)) return mostrarErro("O e-mail secundário não é válido.", "perfil-email-secundario");
        if (emailSecundario && emailSecundario === email) return mostrarErro("O e-mail secundário deve ser diferente do principal.", "perfil-email-secundario");
        if (telefone && ![10, 11].includes(digitos(telefone).length)) return mostrarErro("Informe o seu telefone com DDD.", "perfil-telefone");
        if (telefoneResponsavel && ![10, 11].includes(digitos(telefoneResponsavel).length)) return mostrarErro("Informe o telefone do responsável com DDD.", "perfil-telefone-responsavel");
        if (nascimento && (nascimento > window.DATA_SIMULADA.slice(0, 10) || nascimento < "1930-01-01")) return mostrarErro("Confira a data de nascimento.", "perfil-nascimento");

        const anterior = perfilDe(ctx.membro);
        ctx.membro.perfil = {
            ...anterior,
            descricao: valor("perfil-descricao").slice(0, LIMITE_DESCRICAO),
            telefone,
            telefoneResponsavel,
            // Guarda o e-mail só quando difere do simulado, para não fixar o padrão.
            email: email === Dados.emailSimulado({ ...ctx.membro, perfil: null }, membrosOrigem) ? "" : email,
            emailSecundario,
            nascimento,
            genero: valor("perfil-genero"),
            tipoSanguineo: valor("perfil-sangue"),
            escolaridade: valor("perfil-escolaridade"),
            endereco: {
                uf: valor("perfil-uf"),
                municipio: valor("perfil-municipio"),
                bairro: valor("perfil-bairro"),
                rua: valor("perfil-rua"),
                numero: valor("perfil-numero"),
                complemento: valor("perfil-complemento")
            },
            atualizadoEm: Estado.agora()
        };
        if (fotoPendente !== undefined) ctx.membro.perfil.foto = fotoPendente;

        Estado.salvarEstado(ctx.sessao.comunidadeOrigem);
        fechar();
        UI.avisar("Perfil atualizado.");
        App.atualizar();
    });

    // ------------------------------------------------------------------------
    // Ficha cadastral (consulta da coordenação, só leitura)
    // ------------------------------------------------------------------------
    // eu = true quando a coordenação abre a própria ficha (textos em "você")
    function htmlFicha(membro, membros, eu = false) {
        const p = perfilDe(membro);
        const e = p.endereco || {};
        const vazio = '<span class="text-slate-400">Não informado</span>';
        const linha = (rotulo, conteudo) => `
            <div class="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:gap-3">
                <dt class="w-44 shrink-0 text-xs font-semibold text-slate-500 sm:pt-0.5">${rotulo}</dt>
                <dd class="min-w-0 break-words text-sm text-slate-800">${conteudo || vazio}</dd>
            </div>`;
        const endereco = [
            [e.rua, e.numero].filter(Boolean).join(", "),
            e.complemento,
            e.bairro,
            [e.municipio, e.uf].filter(Boolean).join(" - ")
        ].filter(Boolean).map(esc).join("<br>");

        return `
            <div class="space-y-4">
                <div class="flex items-center gap-3">
                    ${UI.avatar(membro.nome, "h-14 w-14 text-base", UI.fotoDe(membro))}
                    <div class="min-w-0">
                        <strong class="block text-base font-semibold text-slate-900">${esc(UI.nomeExibicao(membro.nome))}</strong>
                        <span class="text-sm text-slate-500">${esc(membro.papel)}</span>
                    </div>
                </div>
                ${p.descricao ? `<p class="rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm italic leading-relaxed text-slate-600">"${esc(p.descricao)}"</p>` : ""}
                <dl class="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    ${linha("Telefone", esc(p.telefone))}
                    ${linha("Telefone do responsável", esc(p.telefoneResponsavel))}
                    ${linha("E-mail principal", esc(Dados.emailSimulado(membro, membros)))}
                    ${linha("E-mail secundário", esc(p.emailSecundario))}
                    ${linha("Nascimento", p.nascimento ? `${esc(dataBR(p.nascimento))} <span class="text-slate-500">(${esc(textoIdade(p.nascimento))})</span>` : "")}
                    ${linha("Gênero", esc(p.genero))}
                    ${linha("Tipo sanguíneo", esc(p.tipoSanguineo))}
                    ${linha("Escolaridade", esc(p.escolaridade))}
                    ${linha("Endereço", endereco)}
                </dl>
                <p class="text-xs leading-relaxed text-slate-500">${p.atualizadoEm
                    ? `Atualizado ${eu ? "por você" : "pelo próprio membro"} em ${esc(UI.dataHora(p.atualizadoEm))}.`
                    : eu ? "Você ainda não preencheu o perfil." : "O membro ainda não preencheu o perfil."}</p>
            </div>`;
    }

    UI.registrarAcao("abrir-ficha", alvo => {
        const ctx = Estado.obterContexto();
        if (!ctx || !ctx.coordenacao) return;
        const membro = Estado.buscarMembro(ctx.estado, alvo.dataset.id);
        if (!membro) return;
        UI.abrirModal({
            titulo: "Ficha cadastral",
            subtitulo: membro.id === ctx.membro.id ? "Dados preenchidos por você no perfil" : "Dados preenchidos pelo membro no perfil",
            largura: "max-w-xl",
            corpo: htmlFicha(membro, ctx.estado.membros, membro.id === ctx.membro.id)
        });
    });

    window.Perfil = { abrir, fechar, calcularIdade, mascaraTelefone };
})();
