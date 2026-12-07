// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('main-nav');

if (navToggle && mainNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// FAQ accordion
document.querySelectorAll('.faq-item').forEach((item) => {
  const question = item.querySelector('.faq-question');
  question.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) {
      item.classList.add('open');
      question.setAttribute('aria-expanded', 'true');
    }
  });
});

// Song players. The audio is only fetched when someone presses play, so the
// demo MP3s (several MB) don't slow down the first page load.
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function stopOtherPlayers(current) {
  document.querySelectorAll('.play-btn.is-playing').forEach((other) => {
    if (other !== current) other.click();
  });
}

document.querySelectorAll('[data-demo-player]').forEach((button) => {
  const card = button.closest('.player-controls');
  const fill = card.querySelector('.progress-fill');
  const timeLabel = card.querySelector('.player-time');
  let totalLabel = timeLabel ? timeLabel.textContent.split('/')[1].trim() : '';
  let audio = null;

  function createAudio() {
    audio = new Audio();
    audio.preload = 'none';
    audio.src = button.dataset.audioSrc;

    audio.addEventListener('loadedmetadata', () => {
      if (isFinite(audio.duration)) totalLabel = formatTime(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      fill.style.width = `${pct}%`;
      if (timeLabel) timeLabel.textContent = `${formatTime(audio.currentTime)} / ${totalLabel}`;
    });

    audio.addEventListener('ended', () => {
      button.classList.remove('is-playing');
      fill.style.width = '0%';
      if (timeLabel) timeLabel.textContent = `0:00 / ${totalLabel}`;
    });
  }

  button.addEventListener('click', () => {
    if (!button.dataset.audioSrc) return;
    if (!audio) createAudio();
    stopOtherPlayers(button);
    if (audio.paused) {
      audio.play().catch(() => button.classList.remove('is-playing'));
      button.classList.add('is-playing');
    } else {
      audio.pause();
      button.classList.remove('is-playing');
    }
  });
});

// Mobile sticky "order" button: shown once the visitor has scrolled past the
// hero, hidden again while the pricing card or the order form is on screen.
const mobileCta = document.getElementById('mobileCta');
const heroSection = document.querySelector('.hero');
if (mobileCta && heroSection && 'IntersectionObserver' in window) {
  const visible = new Set();
  const update = () => {
    const hide = visible.has('hero') || visible.has('pricing') || visible.has('order');
    mobileCta.classList.toggle('is-hidden', hide);
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const key = entry.target.dataset.ctaKey;
      if (entry.isIntersecting) visible.add(key); else visible.delete(key);
    });
    update();
  }, { threshold: 0.15 });
  [[heroSection, 'hero'], [document.getElementById('pricing'), 'pricing'], [document.getElementById('order'), 'order']]
    .forEach(([el, key]) => {
      if (!el) return;
      el.dataset.ctaKey = key;
      observer.observe(el);
    });
  mobileCta.classList.add('is-hidden');
  mobileCta.hidden = false;
}

// Order wizard - one question at a time, submitted to Netlify Forms on completion
const orderForm = document.getElementById('order-form');

if (orderForm) {
  const steps = Array.from(orderForm.querySelectorAll('.wizard-step'));
  const progressFill = document.getElementById('wizardProgressFill');
  const stepLabel = document.getElementById('wizardStepLabel');
  const backBtn = document.getElementById('wizardBack');
  const nextBtn = document.getElementById('wizardNext');

  let current = 0;

  // A short order reference that ties this Netlify Forms submission to its
  // Stripe payment (sent along as client_reference_id), so the two can be
  // matched up without collecting the customer's name/email ourselves.
  const referenceInput = document.getElementById('hiddenReference');
  function generateReference() {
    const stamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `LH-${stamp}-${random}`;
  }
  referenceInput.value = generateReference();

  // Chip-group answers aren't real form fields, so their resolved value is
  // mirrored into a hidden input under a fixed name - that's what actually
  // gets submitted to Netlify Forms.
  const hiddenFieldMap = {
    chipKellele: { hiddenId: 'hiddenKellele', otherId: 'kelleleOther' },
    chipGenre: { hiddenId: 'hiddenGenre', otherId: 'genreOther' },
    chipVoice: { hiddenId: 'hiddenVoice', otherId: null },
    chipLanguage: { hiddenId: 'hiddenLanguage', otherId: null },
  };

  function syncHiddenField(group) {
    const map = hiddenFieldMap[group.id];
    if (!map) return;
    const hiddenInput = document.getElementById(map.hiddenId);
    const value = group.dataset.value;
    hiddenInput.value = value === 'muu' && map.otherId
      ? document.getElementById(map.otherId).value.trim()
      : (value || '');
  }

  // There's a single product, so the order goes straight to its Stripe
  // Payment Link after the last step (add-ons are offered on the Stripe page).
  const ORDER = {
    name: 'Personaalne laul',
    price: '29,95',
    stripeUrl: 'https://buy.stripe.com/5kQbJ172y9KI7d65oW1oI08',
  };
  document.getElementById('hiddenPackage').value = ORDER.name;
  document.getElementById('hiddenPrice').value = ORDER.price;

  // Chip groups behave as single-select buttons that store their value on the group itself.
  orderForm.querySelectorAll('.chip-group').forEach((group) => {
    const otherInput = group.parentElement.querySelector('.chip-other-input');
    group.querySelectorAll('.chip-option').forEach((chip) => {
      chip.addEventListener('click', () => {
        group.querySelectorAll('.chip-option').forEach((c) => c.classList.remove('is-selected'));
        chip.classList.add('is-selected');
        group.dataset.value = chip.dataset.value;
        if (otherInput) {
          otherInput.hidden = !chip.dataset.other;
          if (chip.dataset.other) otherInput.focus();
        }
        syncHiddenField(group);
        refreshNav();
      });
    });
    if (otherInput) {
      otherInput.addEventListener('input', () => syncHiddenField(group));
    }
  });

  orderForm.querySelectorAll('input[type="text"], input[type="email"], textarea').forEach((field) => {
    field.addEventListener('input', refreshNav);
  });

  // Enter in a one-line field moves on, like pressing "Edasi".
  orderForm.querySelectorAll('input[type="text"], input[type="email"]').forEach((field) => {
    field.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (!nextBtn.disabled) nextBtn.click();
    });
  });

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isStepValid(index) {
    const step = steps[index];
    if (step.dataset.required !== 'true') return true;

    switch (Number(step.dataset.step)) {
      case 0: {
        const group = document.getElementById('chipKellele');
        if (!group.dataset.value) return false;
        if (group.dataset.value === 'muu') return document.getElementById('kelleleOther').value.trim() !== '';
        return true;
      }
      case 1:
        return document.getElementById('field-person-name').value.trim() !== '';
      case 2:
        return document.getElementById('field-character').value.trim() !== '';
      case 4: {
        const group = document.getElementById('chipGenre');
        if (!group.dataset.value) return false;
        if (group.dataset.value === 'muu') return document.getElementById('genreOther').value.trim() !== '';
        return true;
      }
      case 5:
        return Boolean(document.getElementById('chipVoice').dataset.value);
      case 6:
        return (
          document.getElementById('field-your-name').value.trim() !== '' &&
          isValidEmail(document.getElementById('field-email').value.trim())
        );
      default:
        return true;
    }
  }

  function refreshNav() {
    nextBtn.disabled = !isStepValid(current);
  }

  function showStep(index) {
    steps.forEach((step, i) => { step.hidden = i !== index; });
    backBtn.hidden = index === 0;

    const isLast = index === steps.length - 1;
    nextBtn.textContent = isLast ? 'Jätka maksele →' : 'Edasi';

    progressFill.style.width = `${((index + 1) / steps.length) * 100}%`;
    stepLabel.textContent = `Samm ${index + 1}/${steps.length}`;
    refreshNav();
  }

  function submitToNetlify() {
    const body = new URLSearchParams(new FormData(orderForm)).toString();
    return fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  }

  // On required questions that need typing, put the cursor in the (first
  // empty) field right away so the customer can just start writing. Optional
  // questions are left alone. Runs inside the click handler, so phones open
  // the keyboard too.
  function focusRequiredField() {
    const step = steps[current];
    if (step.dataset.required !== 'true') return;
    const fields = Array.from(step.querySelectorAll('input[type="text"], input[type="email"], textarea'))
      .filter((f) => !f.hidden && !f.classList.contains('chip-other-input'));
    const target = fields.find((f) => f.value.trim() === '') || fields[0];
    if (target) target.focus({ preventScroll: true });
  }

  // Phones: once the keyboard is open there's only room for about half the
  // screen, so the question goes to the top (just under the header) and the
  // field sits below it, both above the keyboard. Larger screens keep the
  // question centred.
  const isPhone = window.matchMedia('(max-width: 720px)');
  let keyboardTimer = null;

  function opensKeyboard(step) {
    return step.dataset.required === 'true' &&
      Boolean(step.querySelector('input[type="text"]:not(.chip-other-input), input[type="email"], textarea'));
  }

  function scrollWizardIntoView() {
    clearTimeout(keyboardTimer);
    const activeStep = steps[current];
    const question = activeStep.querySelector('.wizard-question') || activeStep;
    if (isPhone.matches && opensKeyboard(activeStep)) {
      // Keyboard is about to open: question to the top, field under it.
      question.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // No keyboard (optional or button questions): show the whole form card,
    // progress bar and buttons included, in the middle of the screen.
    const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
    if (orderForm.offsetHeight <= window.innerHeight - headerHeight - 24) {
      const rect = orderForm.getBoundingClientRect();
      const free = window.innerHeight - headerHeight - rect.height;
      const top = window.scrollY + rect.top - headerHeight - free / 2;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } else {
      question.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // When a field gets focus on a phone, the browser scrolls just enough to
  // show the field and the keyboard can push the question out of view. Put the
  // question back at the top once the keyboard has finished opening.
  function keepQuestionVisible() {
    if (!isPhone.matches) return;
    clearTimeout(keyboardTimer);
    keyboardTimer = setTimeout(() => {
      // Only if the visitor is still typing in this step's field.
      const step = steps[current];
      if (!step.contains(document.activeElement)) return;
      // First field: question at the top with the field under it. A field
      // further down (steps with several fields): centre that field instead,
      // so it isn't pushed under the keyboard.
      const fields = step.querySelectorAll('input[type="text"]:not(.chip-other-input), input[type="email"], textarea');
      const question = step.querySelector('.wizard-question');
      if (document.activeElement === fields[0] && question) {
        question.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        document.activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 350);
  }
  orderForm.querySelectorAll('.wizard-step input, .wizard-step textarea').forEach((field) => {
    field.addEventListener('focus', keepQuestionVisible);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      const active = document.activeElement;
      if (active && orderForm.contains(active) && active.matches('input, textarea')) keepQuestionVisible();
    });
  }


  backBtn.addEventListener('click', () => {
    if (current > 0) {
      current -= 1;
      showStep(current);
      scrollWizardIntoView();
      focusRequiredField();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (!isStepValid(current)) return;

    if (current === 0) {
      window.lhTrack?.('TellimusAlustatud', {}, { custom: true });
    }

    if (current < steps.length - 1) {
      current += 1;
      showStep(current);
      scrollWizardIntoView();
      focusRequiredField();
      return;
    }

    const stripeUrl = new URL(ORDER.stripeUrl);
    stripeUrl.searchParams.set('client_reference_id', referenceInput.value);
    const email = document.getElementById('field-email').value.trim();
    if (email) stripeUrl.searchParams.set('prefilled_email', email);
    window.lhTrack?.('InitiateCheckout', { value: 29.95, currency: 'EUR', content_name: ORDER.name },
      { eventID: referenceInput.value });
    // Remember that this visitor went to pay, so the thank-you page can report
    // the purchase even if Stripe's redirect doesn't carry a session id.
    try {
      localStorage.setItem('lh-checkout', JSON.stringify({ ref: referenceInput.value, at: Date.now() }));
    } catch (e) { /* private mode */ }
    // Best-effort: don't let a failed/slow form submission block payment.
    submitToNetlify().catch(() => {}).finally(() => {
      window.location.href = stripeUrl.toString();
    });
  });

  showStep(current);
}
