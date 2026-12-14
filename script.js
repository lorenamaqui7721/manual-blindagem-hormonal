/**
 * Interatividade da Landing Page
 * Parallax lateral sutil, Timer em tempo real (America/Sao_Paulo), Upsell Recall Modal, FAQ, Scroll Reveal e Links Institucionais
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
      <p>Ao adquirir e acessar este material digital, você concorda que todo o conteúdo disponibilizado possui finalidade exclusivamente educativa, informativa e voltada à redução de danos.</p>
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
  syncScarcityBarOffset();
  initAmbientFrame();
  initBrasiliaCountdown();
  initPreviewCarousel();
  initFaqAccordion();
  initScrollReveal();
  initUpsellRecallModal();
  initLegalModal();
});

/**
 * Mantém o padding-top do body sincronizado com a altura exata da barra fixa do topo,
 * evitando que cubra a Hero em telas Android/iOS de 360px-430px.
 */
function syncScarcityBarOffset() {
  const bar = document.querySelector('.scarcity-bar');
  if (!bar) return;

  const applyOffset = () => {
    document.body.style.paddingTop = `${bar.offsetHeight}px`;
  };

  applyOffset();
  window.addEventListener('resize', applyOffset, { passive: true });
}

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

/**
 * Carrossel horizontal de Preview do Material por Dentro:
 * 3 slides no desktop, 1 slide centralizado com preview das bordas no mobile,
 * loop infinito, autoplay rápido (2.8s), pausa no hover/touch e swipe fluido.
 */
function initPreviewCarousel() {
  const carousel = document.getElementById('previewCarousel');
  const viewport = document.getElementById('previewViewport');
  const track = document.getElementById('previewTrack');
  const prevBtn = document.getElementById('previewPrevBtn');
  const nextBtn = document.getElementById('previewNextBtn');
  const dotsContainer = document.getElementById('previewDots');

  if (!carousel || !viewport || !track || !dotsContainer) return;

  const originalSlides = Array.from(track.children);
  const realCount = originalSlides.length;
  if (realCount === 0) return;

  const cloneCount = Math.min(3, realCount);

  // Clones no fim para loop infinito contínuo à direita
  for (let i = 0; i < cloneCount; i += 1) {
    const clone = originalSlides[i].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  }

  // Clones no início para loop infinito contínuo à esquerda
  for (let i = realCount - cloneCount; i < realCount; i += 1) {
    const clone = originalSlides[i].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.insertBefore(clone, track.firstChild);
  }

  const allSlides = Array.from(track.children);
  let index = cloneCount;
  let currentOffset = 0;
  let autoplayId = null;
  let isPaused = false;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let dragDeltaX = 0;
  let lockHorizontal = false;

  // Paginação (dots)
  const dots = [];
  for (let i = 0; i < realCount; i += 1) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'preview-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Ir para preview ${i + 1}`);
    dot.addEventListener('click', () => {
      goTo(cloneCount + i);
      restartAutoplay();
    });
    dotsContainer.appendChild(dot);
    dots.push(dot);
  }

  const getOffsetForIndex = (targetIdx) => {
    const slide = allSlides[targetIdx];
    if (!slide) return 0;
    return slide.offsetLeft - (viewport.clientWidth - slide.offsetWidth) / 2;
  };

  const updateDots = () => {
    const logical = ((index - cloneCount) % realCount + realCount) % realCount;
    allSlides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
    });
    dots.forEach((dot, i) => {
      const active = i === logical;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  };

  const renderPosition = (animate = true, extraPx = 0) => {
    currentOffset = getOffsetForIndex(index);
    track.style.transition = animate ? '' : 'none';
    track.style.transform = `translate3d(${-(currentOffset - extraPx)}px, 0, 0)`;
    if (!animate) {
      // Garante aplicação imediata sem transição antes da próxima interação
      void track.offsetHeight;
    }
    updateDots();
  };

  const normalizeIndexIfCloned = () => {
    if (index >= cloneCount + realCount) {
      index -= realCount;
      renderPosition(false);
    } else if (index < cloneCount) {
      index += realCount;
      renderPosition(false);
    }
  };

  const goTo = (nextIndex) => {
    let target = nextIndex;
    if (target > cloneCount + realCount) {
      index -= realCount;
      renderPosition(false);
      target = index + 1;
    } else if (target < 0) {
      index += realCount;
      renderPosition(false);
      target = index - 1;
    }
    index = target;
    renderPosition(true);
  };

  const nextSlide = () => goTo(index + 1);
  const prevSlide = () => goTo(index - 1);

  track.addEventListener('transitionend', (event) => {
    if (event.target !== track || event.propertyName !== 'transform') return;
    normalizeIndexIfCloned();
  });

  const stopAutoplay = () => {
    if (autoplayId !== null) {
      window.clearInterval(autoplayId);
      autoplayId = null;
    }
  };

  const startAutoplay = () => {
    if (isPaused || isDragging || document.hidden) return;
    stopAutoplay();
    autoplayId = window.setInterval(() => {
      nextSlide();
    }, 2500);
  };

  const restartAutoplay = () => {
    stopAutoplay();
    startAutoplay();
  };

  prevBtn?.addEventListener('click', () => {
    prevSlide();
    restartAutoplay();
  });

  nextBtn?.addEventListener('click', () => {
    nextSlide();
    restartAutoplay();
  });

  carousel.addEventListener('mouseenter', () => {
    isPaused = true;
    stopAutoplay();
  });

  carousel.addEventListener('mouseleave', () => {
    isPaused = false;
    startAutoplay();
  });

  carousel.addEventListener('focusin', () => {
    isPaused = true;
    stopAutoplay();
  });

  carousel.addEventListener('focusout', () => {
    isPaused = false;
    startAutoplay();
  });

  // Touch swipe fluido no mobile e desktop touch
  viewport.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length !== 1) return;
      normalizeIndexIfCloned();
      isDragging = true;
      lockHorizontal = false;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      dragDeltaX = 0;
      stopAutoplay();
    },
    { passive: true }
  );

  viewport.addEventListener(
    'touchmove',
    (event) => {
      if (!isDragging || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;

      if (!lockHorizontal) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          lockHorizontal = true;
        } else if (Math.abs(dy) > 10) {
          isDragging = false;
          return;
        } else {
          return;
        }
      }

      dragDeltaX = dx;
      renderPosition(false, dragDeltaX);
    },
    { passive: true }
  );

  const finishTouch = () => {
    if (!isDragging) return;
    isDragging = false;
    if (lockHorizontal && Math.abs(dragDeltaX) > 40) {
      if (dragDeltaX < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    } else {
      renderPosition(true, 0);
    }
    dragDeltaX = 0;
    lockHorizontal = false;
    startAutoplay();
  };

  viewport.addEventListener('touchend', finishTouch, { passive: true });
  viewport.addEventListener('touchcancel', finishTouch, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  window.addEventListener(
    'resize',
    () => {
      renderPosition(false);
    },
    { passive: true }
  );

  window.addEventListener(
    'load',
    () => {
      renderPosition(false);
    },
    { passive: true }
  );

  renderPosition(false);
  startAutoplay();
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
 * Parallax magnético/elástico sutil na estrutura molecular lateral e luz suave acompanhando o cursor.
 * Sem DNA/genes, sem malha ou grade de fundo. Desativado em mobile/touch e preferência de movimento reduzido.
 */
function initAmbientFrame() {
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
