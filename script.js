/**
 * Manual de Blindagem Hormonal — Interatividade da Landing Page
 * Timer em tempo real (America/Sao_Paulo), Upsell Recall Modal, FAQ, Scroll Reveal e Links Institucionais
 */

// Configure aqui as URLs reais do seu gateway de pagamento (Kiwify, Hotmart, Cakto, Stripe, etc.)
const CHECKOUT_URLS = {
  basico: '#checkout-basico',
  completo: '#checkout-completo',
  completoDesconto: '#checkout-completo-desconto',
};

const LEGAL_CONTENT = {
  termos: {
    title: 'Termos de Uso',
    body: `
      <p>Ao adquirir e acessar o <strong>Manual de Blindagem Hormonal</strong>, você concorda que todo o material disponibilizado possui finalidade exclusivamente educativa, informativa e voltada à redução de danos.</p>
      <p>É proibida a reprodução, distribuição, compartilhamento ou revenda do conteúdo digital sem autorização prévia por escrito.</p>
      <p>O acesso é individual e entregue no e-mail cadastrado no momento da compra, com garantia incondicional de 7 dias corridos a partir da confirmação do pagamento.</p>
    `,
  },
  privacidade: {
    title: 'Políticas de Privacidade',
    body: `
      <p>Respeitamos a sua privacidade. Os dados informados durante a aquisição (como nome e e-mail) são utilizados exclusivamente para liberação do acesso ao material digital, suporte ao aluno e comunicações relacionadas à sua compra.</p>
      <p>O processamento financeiro é realizado diretamente pela plataforma de pagamentos segura, não armazenando dados de cartão em nossos servidores.</p>
    `,
  },
  suporte: {
    title: 'Contato / Suporte',
    body: `
      <p>Precisa de ajuda com seu acesso, atualização de e-mail ou solicitação de garantia dentro do prazo de 7 dias?</p>
      <p>Entre em contato com nossa equipe de atendimento informando o e-mail utilizado na compra para agilizar o suporte.</p>
      <p><strong>Canal de suporte:</strong> suporte@manualblindagem.com.br</p>
    `,
  },
};

document.addEventListener('DOMContentLoaded', () => {
  initAmbientFrame();
  initBiomarkerPeriodSwitcher();
  initBrasiliaCountdown();
  initFaqAccordion();
  initScrollReveal();
  initMobileStickyCta();
  initUpsellRecallModal();
  initLegalModal();
});

/**
 * Cronômetro regressivo de 24h sincronizado com o horário oficial de Brasília (America/Sao_Paulo - UTC-3),
 * contando regressivamente até 23:59:59 do dia atual.
 */
function initBrasiliaCountdown() {
  const timerEl = document.getElementById('brasiliaTimer');
  if (!timerEl) return;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const getRemainingSecondsToMidnightBrasilia = () => {
    const parts = formatter.formatToParts(new Date());
    const map = {};
    parts.forEach((p) => {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    });

    const hour = (map.hour ?? 0) % 24;
    const minute = map.minute ?? 0;
    const second = map.second ?? 0;

    const elapsedToday = hour * 3600 + minute * 60 + second;
    return Math.max(0, 86399 - elapsedToday);
  };

  const pad = (n) => String(n).padStart(2, '0');

  const renderTimer = () => {
    const remaining = getRemainingSecondsToMidnightBrasilia();
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    const seconds = remaining % 60;
    timerEl.textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  };

  renderTimer();
  setInterval(renderTimer, 1000);
}

function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-question');
    const panel = item.querySelector('.faq-answer');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', () => {
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';

      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('is-open');
          const otherBtn = other.querySelector('.faq-question');
          const otherPanel = other.querySelector('.faq-answer');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (otherPanel) otherPanel.hidden = true;
        }
      });

      trigger.setAttribute('aria-expanded', String(!isExpanded));
      panel.hidden = isExpanded;
      item.classList.toggle('is-open', !isExpanded);
    });
  });
}

function initScrollReveal() {
  const revealElements = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || revealElements.length === 0) {
    revealElements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  revealElements.forEach((el) => observer.observe(el));
}

function initMobileStickyCta() {
  const stickyBar = document.getElementById('mobileStickyCta');
  const heroSection = document.getElementById('hero');
  const pricingSection = document.getElementById('planos');
  if (!stickyBar || !heroSection || !pricingSection) return;

  const updateVisibility = () => {
    const heroBottom = heroSection.getBoundingClientRect().bottom;
    const pricingRect = pricingSection.getBoundingClientRect();
    const isPricingVisible = pricingRect.top < window.innerHeight && pricingRect.bottom > 0;

    const shouldShow = heroBottom < 120 && !isPricingVisible;
    stickyBar.classList.toggle('is-visible', shouldShow);
    stickyBar.setAttribute('aria-hidden', String(!shouldShow));
  };

  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();
}

/**
 * Lógica obrigatória de Upsell Recall:
 * Ao clicar em Plano Básico (R$ 10,90), intercepta e abre o pop-up oferecendo
 * o Plano Completo por R$ 20,90 antes de seguir para o checkout.
 */
function initUpsellRecallModal() {
  const modal = document.getElementById('upsellModal');
  const closeBtn = document.getElementById('upsellCloseBtn');
  const basicBtn = document.getElementById('btnPlanoBasico');
  const fullBtn = document.getElementById('btnPlanoCompleto');
  const acceptLink = document.getElementById('upsellAcceptLink');
  const declineLink = document.getElementById('upsellDeclineLink');

  if (!modal || !basicBtn || !acceptLink || !declineLink) return;

  acceptLink.setAttribute('href', CHECKOUT_URLS.completoDesconto);
  declineLink.setAttribute('href', CHECKOUT_URLS.basico);
  if (fullBtn) {
    fullBtn.setAttribute('href', CHECKOUT_URLS.completo);
  }

  const openModal = () => {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  basicBtn.addEventListener('click', (event) => {
    event.preventDefault();
    openModal();
  });

  closeBtn?.addEventListener('click', closeModal);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });
}

function initLegalModal() {
  const modal = document.getElementById('legalModal');
  const closeBtn = document.getElementById('legalCloseBtn');
  const titleEl = document.getElementById('legalModalTitle');
  const bodyEl = document.getElementById('legalModalBody');
  const triggers = document.querySelectorAll('.js-legal-trigger');

  if (!modal || !titleEl || !bodyEl || triggers.length === 0) return;

  const openLegal = (key) => {
    const content = LEGAL_CONTENT[key];
    if (!content) return;
    titleEl.textContent = content.title;
    bodyEl.innerHTML = content.body;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  };

  const closeLegal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      openLegal(btn.dataset.legal || 'termos');
    });
  });

  closeBtn?.addEventListener('click', closeLegal);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeLegal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeLegal();
    }
  });
}

/**
 * Parallax magnético/elástico sutil nas moléculas laterais e luz suave acompanhando o cursor.
 * Sem malha ou grade de fundo. Desativado em mobile/touch e preferência de movimento reduzido.
 */
function initAmbientFrame() {
  const leftWrap = document.getElementById('ambientLeftWrap');
  const rightWrap = document.getElementById('ambientRightWrap');
  const cursorAura = document.getElementById('cursorAura');

  const isSmallOrTouch =
    window.innerWidth <= 1024 ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isSmallOrTouch || prefersReducedMotion) {
    return;
  }

  const LERP = 0.08;
  const AURA_HALF = 230;

  let targetNx = 0;
  let targetNy = 0;
  let currentNx = 0;
  let currentNy = 0;

  let targetAuraX = window.innerWidth * 0.5;
  let targetAuraY = window.innerHeight * 0.35;
  let currentAuraX = targetAuraX;
  let currentAuraY = targetAuraY;

  let targetScrollRatio = 0;
  let currentScrollRatio = 0;
  let rafId = null;

  const updateScrollTarget = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  };

  const step = () => {
    const dxN = targetNx - currentNx;
    const dyN = targetNy - currentNy;
    const dxA = targetAuraX - currentAuraX;
    const dyA = targetAuraY - currentAuraY;
    const dScroll = targetScrollRatio - currentScrollRatio;

    currentNx += dxN * LERP;
    currentNy += dyN * LERP;
    currentAuraX += dxA * LERP;
    currentAuraY += dyA * LERP;
    currentScrollRatio += dScroll * 0.12;

    if (leftWrap) {
      const lx = currentNx * -16;
      const ly = currentNy * -14 - currentScrollRatio * 28;
      leftWrap.style.transform = `translate3d(${lx.toFixed(2)}px, ${ly.toFixed(2)}px, 0)`;
    }

    if (rightWrap) {
      const rx = currentNx * 16;
      const ry = currentNy * -14 + currentScrollRatio * 24;
      rightWrap.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
    }

    if (cursorAura) {
      cursorAura.style.transform = `translate3d(${(currentAuraX - AURA_HALF).toFixed(1)}px, ${(currentAuraY - AURA_HALF).toFixed(1)}px, 0)`;
    }

    const settled =
      Math.abs(dxN) < 0.001 &&
      Math.abs(dyN) < 0.001 &&
      Math.abs(dxA) < 0.3 &&
      Math.abs(dyA) < 0.3 &&
      Math.abs(dScroll) < 0.001;

    if (!settled) {
      rafId = window.requestAnimationFrame(step);
    } else {
      rafId = null;
    }
  };

  const wake = () => {
    if (rafId === null && window.innerWidth > 1024) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  updateScrollTarget();
  wake();

  window.addEventListener(
    'mousemove',
    (event) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      targetNx = (event.clientX / w - 0.5) * 2;
      targetNy = (event.clientY / h - 0.5) * 2;
      targetAuraX = event.clientX;
      targetAuraY = event.clientY;
      cursorAura?.classList.add('is-active');
      wake();
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      updateScrollTarget();
      wake();
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    targetNx = 0;
    targetNy = 0;
    cursorAura?.classList.remove('is-active');
    wake();
  });

  window.addEventListener('blur', () => {
    targetNx = 0;
    targetNy = 0;
    cursorAura?.classList.remove('is-active');
    wake();
  });

  window.addEventListener(
    'resize',
    () => {
      updateScrollTarget();
      wake();
    },
    { passive: true }
  );
}

/**
 * Alternância interativa suave dos períodos ilustrativos (1M, 3M, 6M, 1A)
 * no gráfico "Acompanhamento Geral" do Painel de Biomarcadores.
 */
function initBiomarkerPeriodSwitcher() {
  const buttons = document.querySelectorAll('.period-btn[data-period]');
  const greenPath = document.getElementById('bmGreenPath');
  const greenArea = document.getElementById('bmGreenAreaPath');
  const goldPath = document.getElementById('bmGoldPath');
  const greenDotsGroup = document.getElementById('bmGreenDots');
  const goldDotsGroup = document.getElementById('bmGoldDots');
  const xLabelsGroup = document.getElementById('bmXLabels');

  if (!buttons.length || !greenPath || !greenArea || !goldPath || !greenDotsGroup || !goldDotsGroup || !xLabelsGroup) {
    return;
  }

  const X_COORDS = [52, 144, 236, 328];
  const Y_MIN = 18;   // valor 100
  const Y_MAX = 168;  // valor 0

  const PERIOD_DATA = {
    '1M': {
      labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
      green: [48, 62, 76, 92],
      gold: [33, 48, 41, 65],
    },
    '3M': {
      labels: ['Mês 1', 'Mês 2', 'Mês 3', 'Atual'],
      green: [42, 58, 73, 86],
      gold: [38, 46, 52, 59],
    },
    '6M': {
      labels: ['B1', 'B2', 'B3', 'B4'],
      green: [36, 54, 70, 84],
      gold: [44, 37, 49, 55],
    },
    '1A': {
      labels: ['T1', 'T2', 'T3', 'T4'],
      green: [34, 51, 69, 89],
      gold: [31, 45, 42, 62],
    },
  };

  const valueToY = (val) => Y_MAX - (val / 100) * (Y_MAX - Y_MIN);

  const buildSmoothSpline = (values) => {
    const pts = values.map((v, i) => ({ x: X_COORDS[i], y: valueToY(v) }));
    let d = `M ${pts[0].x} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midX = (p0.x + p1.x) * 0.5;
      d += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x} ${p1.y.toFixed(1)}`;
    }
    return { d, pts };
  };

  let currentGreen = [...PERIOD_DATA['1M'].green];
  let currentGold = [...PERIOD_DATA['1M'].gold];
  let animRaf = null;

  const renderChartValues = (gVals, yVals) => {
    const greenSpline = buildSmoothSpline(gVals);
    const goldSpline = buildSmoothSpline(yVals);

    greenPath.setAttribute('d', greenSpline.d);
    greenArea.setAttribute('d', `${greenSpline.d} L ${X_COORDS[3]} ${Y_MAX} L ${X_COORDS[0]} ${Y_MAX} Z`);
    goldPath.setAttribute('d', goldSpline.d);

    const gCircles = greenDotsGroup.querySelectorAll('circle');
    greenSpline.pts.forEach((pt, idx) => {
      if (gCircles[idx]) {
        gCircles[idx].setAttribute('cx', pt.x);
        gCircles[idx].setAttribute('cy', pt.y.toFixed(1));
      }
    });

    const yCircles = goldDotsGroup.querySelectorAll('circle');
    goldSpline.pts.forEach((pt, idx) => {
      if (yCircles[idx]) {
        yCircles[idx].setAttribute('cx', pt.x);
        yCircles[idx].setAttribute('cy', pt.y.toFixed(1));
      }
    });
  };

  const animateToPeriod = (periodKey) => {
    const target = PERIOD_DATA[periodKey];
    if (!target) return;

    const labelNodes = xLabelsGroup.querySelectorAll('text');
    target.labels.forEach((txt, idx) => {
      if (labelNodes[idx]) labelNodes[idx].textContent = txt;
    });

    if (animRaf !== null) {
      window.cancelAnimationFrame(animRaf);
      animRaf = null;
    }

    const startGreen = [...currentGreen];
    const startGold = [...currentGold];
    const duration = 340;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);

      currentGreen = startGreen.map((s, i) => s + (target.green[i] - s) * eased);
      currentGold = startGold.map((s, i) => s + (target.gold[i] - s) * eased);
      renderChartValues(currentGreen, currentGold);

      if (elapsed < 1) {
        animRaf = window.requestAnimationFrame(tick);
      } else {
        currentGreen = [...target.green];
        currentGold = [...target.gold];
        animRaf = null;
      }
    };

    animRaf = window.requestAnimationFrame(tick);
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const period = btn.dataset.period;
      if (!period || btn.classList.contains('is-active')) return;

      buttons.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      animateToPeriod(period);
    });
  });
}
