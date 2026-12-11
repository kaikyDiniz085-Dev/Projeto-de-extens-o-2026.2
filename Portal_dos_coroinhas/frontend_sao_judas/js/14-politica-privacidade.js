// ============================================================================
// MÓDULO: POLÍTICA DE PRIVACIDADE PÓS-LOGIN
// Exibe, uma única vez por usuário (por versão do texto), um modal de ciência
// da Política de Privacidade logo após o login bem-sucedido.
// Não altera fluxos de autenticação, rotas ou regras de negócio existentes:
// apenas observa o sucesso do login (via wrapper) e injeta sua própria
// marcação no DOM, seguindo o mesmo padrão dos demais módulos do projeto.
// ============================================================================
(function () {
    const VERSAO_POLITICA_PRIVACIDADE = "2026-11";

    function chaveAceitePolitica(usuario) {
        return `saojudas_politica_aceite_${usuario.id}`;
    }

    // 1. Garante a existência do modal no DOM (injetado uma única vez)
    function garantirModalPoliticaPrivacidadeNoDOM() {
        if (document.getElementById("modalPoliticaPrivacidade")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div class="modal fade" id="modalPoliticaPrivacidade" tabindex="-1"
                 aria-labelledby="modalPoliticaPrivacidadeLabel" aria-hidden="true"
                 data-bs-backdrop="static" data-bs-keyboard="false">
                <div class="modal-dialog modal-dialog-scrollable modal-lg">
                    <div class="modal-content privacy-modal-content">
                        <div class="modal-header privacy-modal-header">
                            <h5 class="modal-title fw-bold" id="modalPoliticaPrivacidadeLabel">
                                Política de Privacidade
                            </h5>
                        </div>
                        <div class="modal-body privacy-modal-body">
                            <p class="small text-muted mb-3">
                                Antes de continuar, confira como suas informações são utilizadas nesta plataforma.
                            </p>

                            <h6 class="fw-bold text-wine mb-1">1. Resumo em poucas palavras</h6>
                            <p class="small mb-3">
                                Esta política trata de quais dados o sistema usa, para quê eles servem, quem pode
                                vê-los dentro da plataforma e como você pode corrigi-los ou tirar dúvidas sobre eles.
                            </p>

                            <h6 class="fw-bold text-wine mb-1">2. Quais informações tratamos</h6>
                            <ul class="small mb-3 ps-3">
                                <li>Dados de identificação e contato: nome completo, e-mail pessoal e, quando informado, telefone.</li>
                                <li>Perfil e função no serviço (coroinha, cerimoniário ou coordenação).</li>
                                <li>Disponibilidade mensal informada por você.</li>
                                <li>Escalas atribuídas, presenças, faltas e substituições.</li>
                                <li>Solicitações de troca/substituição, incluindo aprovações e recusas quando aplicável.</li>
                                <li>Histórico básico de uso do sistema, para fins de organização e consulta.</li>
                            </ul>

                            <h6 class="fw-bold text-wine mb-1">3. Para que usamos essas informações</h6>
                            <p class="small mb-3">
                                Exclusivamente para montar e organizar as escalas mensais, comunicar horários e
                                alterações, controlar presenças/faltas/substituições e permitir a gestão
                                administrativa do serviço. Nenhuma informação é usada para fins comerciais ou
                                repassada a terceiros fora da organização da comunidade.
                            </p>

                            <h6 class="fw-bold text-wine mb-1">4. Quem pode ver suas informações</h6>
                            <p class="small mb-3">
                                Outros membros envolvidos em uma escala ou troca veem apenas o nome e a função
                                ligados àquela situação; a coordenação tem acesso mais amplo,
                                necessário para montar escalas e aprovar trocas; cerimoniários veem dados de
                                presença durante a chamada sob sua responsabilidade.
                            </p>

                            <h6 class="fw-bold text-wine mb-1">5. Segurança e tempo de guarda dos dados</h6>
                            <p class="small mb-3">
                                Mantenha sua senha em sigilo e encerre a sessão em dispositivos compartilhados.
                                Os dados de escala, presença e trocas são mantidos enquanto necessários para o
                                histórico operacional do serviço, podendo ser removidos ou arquivados pela
                                coordenação quando não forem mais necessários.
                            </p>

                            <h6 class="fw-bold text-wine mb-1">6. Seus direitos</h6>
                            <p class="small mb-0">
                                Você pode consultar, solicitar correção de dados desatualizados ou relatar
                                inconsistências a qualquer momento, procurando o responsável técnico pelo portal: Kaiky Oliveira Soares Diniz.
                            </p>

                            <div class="form-check mt-4 pt-3 border-top">
                                <input class="form-check-input" type="checkbox" id="check-ciencia-politica-privacidade"
                                       onchange="document.getElementById('btn-aceitar-politica-privacidade').disabled = !this.checked;">
                                <label class="form-check-label small fw-semibold" for="check-ciencia-politica-privacidade">
                                    Li e estou ciente da Política de Privacidade da plataforma.
                                </label>
                            </div>
                        </div>
                        <div class="modal-footer privacy-modal-footer">
                            <button type="button" id="btn-aceitar-politica-privacidade" class="btn btn-wine w-100" disabled
                                    onclick="aceitarPoliticaPrivacidade()">
                                Continuar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    // 2. Decide se o modal deve ser exibido para o usuário recém-logado
    function verificarEExibirPoliticaPrivacidade() {
        if (!usuarioLogado || !usuarioLogado.id) return;

        const aceiteRegistrado = localStorage.getItem(chaveAceitePolitica(usuarioLogado));
        if (aceiteRegistrado === VERSAO_POLITICA_PRIVACIDADE) return;

        garantirModalPoliticaPrivacidadeNoDOM();

        const checkbox = document.getElementById("check-ciencia-politica-privacidade");
        const botaoContinuar = document.getElementById("btn-aceitar-politica-privacidade");
        if (checkbox) checkbox.checked = false;
        if (botaoContinuar) botaoContinuar.disabled = true;

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById("modalPoliticaPrivacidade"),
            { backdrop: "static", keyboard: false }
        ).show();
    }

    // 3. Confirma a ciência, registra o aceite (por usuário e por versão) e fecha o modal
    window.aceitarPoliticaPrivacidade = function () {
        if (!usuarioLogado || !usuarioLogado.id) return;

        const checkbox = document.getElementById("check-ciencia-politica-privacidade");
        if (!checkbox || !checkbox.checked) return;

        localStorage.setItem(chaveAceitePolitica(usuarioLogado), VERSAO_POLITICA_PRIVACIDADE);

        const modalEl = document.getElementById("modalPoliticaPrivacidade");
        if (modalEl) {
            bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        }
    };
    aceitarPoliticaPrivacidade = window.aceitarPoliticaPrivacidade;

    // 4. Observa o sucesso do login sem alterar a função original
    // (realizarLogin só atribui `usuarioLogado` dentro do bloco try, após o
    // sucesso do apiFetch; em caso de erro de credenciais ela permanece
    // indefinida e o guard acima impede a exibição indevida do modal).
    const _realizarLoginAnt = window.realizarLogin;
    window.realizarLogin = async function (event) {
        await _realizarLoginAnt(event);
        verificarEExibirPoliticaPrivacidade();
    };
    realizarLogin = window.realizarLogin;
})();
