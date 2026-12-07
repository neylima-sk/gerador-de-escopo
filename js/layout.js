/* ==========================================================================
   layout.js — Menu lateral (recolhível e gaveta no celular), subitens do
   Escopo com destaque conforme a rolagem e resumo de horas no topo.
   Não altera regras de cálculo: só lê os campos que o main.js preenche.
   ========================================================================== */

const CHAVE_MENU_RECOLHIDO = 'gerador-escopo-menu-recolhido';
const MOBILE = window.matchMedia('(max-width: 900px)');

/* ---------- Menu ---------- */
function alternarMenu() {
    if (MOBILE.matches) return fecharMenuMobile();
    const recolhido = document.body.classList.toggle('menu-recolhido');
    try { localStorage.setItem(CHAVE_MENU_RECOLHIDO, recolhido ? '1' : '0'); } catch { /* sem storage */ }
}

function abrirMenuMobile() { document.body.classList.add('menu-aberto'); }
function fecharMenuMobile() { document.body.classList.remove('menu-aberto'); }

/** Troca de aba pelo menu: abre a aba, volta ao topo e fecha a gaveta no celular. */
function irPara(tabId) {
    if (typeof openTab === 'function') openTab(tabId);
    window.scrollTo({ top: 0 });
    fecharMenuMobile();
}

function irParaSecao(ev) {
    ev.preventDefault();
    const id = ev.currentTarget.dataset.secao;
    if (typeof openTab === 'function') openTab('tab-escopo');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fecharMenuMobile();
}

/* ---------- Subitem ativo conforme a rolagem ---------- */
function observarSecoes() {
    const links = [...document.querySelectorAll('.menu-sub')];
    links.forEach(a => a.addEventListener('click', irParaSecao));

    // Acende a última seção cujo topo já passou da linha logo abaixo do resumo de horas
    let agendado = false;
    const marcar = () => {
        agendado = false;
        if (!document.getElementById('tab-escopo').classList.contains('active')) return;
        const linha = 200;
        let atual = links[0]?.dataset.secao;
        for (const a of links) {
            const sec = document.getElementById(a.dataset.secao);
            if (sec && sec.getBoundingClientRect().top <= linha) atual = a.dataset.secao;
        }
        // no fim da página, a última seção
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) atual = links[links.length - 1]?.dataset.secao;
        links.forEach(a => a.classList.toggle('ativo', a.dataset.secao === atual));
    };
    window.addEventListener('scroll', () => { if (!agendado) { agendado = true; setTimeout(marcar, 80); } }, { passive: true });
    marcar();
}

/* ---------- Resumo de horas ---------- */
const formatoHoras = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

function numeroCampo(id) {
    const v = parseFloat(String(document.getElementById(id)?.value || '').replace(',', '.'));
    return Number.isFinite(v) ? v : 0;
}

function atualizarResumo() {
    const calc = document.getElementById('resumo-calculadas');
    if (!calc) return;
    calc.textContent = formatoHoras.format(Math.round(numeroCampo('horas-calculadas'))) + ' h';
    document.getElementById('resumo-desejado').textContent = formatoHoras.format(Math.round(numeroCampo('horas'))) + ' h';
    document.getElementById('resumo-modulos').textContent =
        document.querySelectorAll('#modulos-container .modulo-box h3 input[type="checkbox"]:checked').length;
}

/** Faz o resumo acompanhar o cálculo do main.js sem alterá-lo. */
function envolverCalcularHoras() {
    if (typeof window.calcularHoras !== 'function' || window.calcularHoras.__resumo) return;
    const original = window.calcularHoras;
    const envolvida = function (...args) {
        const r = original.apply(this, args);
        atualizarResumo();
        return r;
    };
    envolvida.__resumo = true;
    window.calcularHoras = envolvida;
}

/* ---------- Início (chamado pelo auth.js depois de carregar o main.js) ---------- */
function iniciarLayout(email) {
    const ini = String(email || '').split('@')[0].split(/[._-]+/).filter(Boolean).slice(0, 2)
        .map(p => p[0].toUpperCase()).join('');
    document.getElementById('usuario-iniciais').textContent = ini || '?';
    document.getElementById('usuario-email').title = email || '';

    envolverCalcularHoras();
    const escopo = document.getElementById('tab-escopo');
    ['input', 'change'].forEach(ev => escopo.addEventListener(ev, () => setTimeout(atualizarResumo, 0)));
    observarSecoes();
    atualizarResumo();
}

/* Estado do menu e fechamento da gaveta (independem do login) */
try { if (localStorage.getItem(CHAVE_MENU_RECOLHIDO) === '1') document.body.classList.add('menu-recolhido'); } catch { /* sem storage */ }
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenuMobile(); });
MOBILE.addEventListener('change', fecharMenuMobile);
