(() => {
  'use strict';

  const NBSP = '\u00A0';

  /* ── 0. Motion Flag (?motion=1|0) & Smooth Scroll ── */
  const params = new URLSearchParams(window.location.search);
  const mqlReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function prefersReduced() {
    return mqlReduced.matches && !document.documentElement.classList.contains('force-motion');
  }

  function scrollToElement(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      scrollToElement(target);
    });
  });

  /* ── 1. Passive IntersectionObserver Section Reveals ── */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReduced()) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ── 2. Three-Title Switcher (?name=1|2|3 + localStorage) ── */
  const TITLE_MODES = [
    {
      docTitle: 'Не только хорошая, закрытая группа Валерии Валь',
      name: `Не${NBSP}только хорошая`,
      heroTitle: `Не${NBSP}только хорошая.`,
      hook:
        `«Что${NBSP}случилось такого с${NBSP}тобой, что${NBSP}ты${NBSP}решила, будто добьёшься всего ролью хорошей девочки?»`,
      lead:
        `Четыре недели в${NBSP}закрытом Telegram-канале с${NBSP}клиническим психологом и${NBSP}судебным экспертом, чтобы наконец разрешить себе быть неудобной: быть не${NBSP}только надёжной, ответственной и${NBSP}правильной, а${NBSP}живой, со${NBSP}своими границами, своей ценностью и${NBSP}своим «нет» без${NBSP}привычного чувства вины.`
    },
    {
      docTitle: 'На своей стороне, закрытая группа Валерии Валь',
      name: `На${NBSP}своей стороне`,
      heroTitle: `На${NBSP}своей стороне.`,
      hook:
        `«Кого угодно ты прикроешь и${NBSP}вытащишь. А${NBSP}когда ты в${NBSP}последний раз точно так${NBSP}же вставала на${NBSP}свою сторону?»`,
      lead:
        `Четыре недели в${NBSP}закрытом Telegram с${NBSP}клиническим психологом и${NBSP}судебным экспертом. Учимся перестраивать старые привычки, слышать собственные желания и${NBSP}отстаивать границы без${NBSP}лишних отчётов.`
    },
    {
      docTitle: 'Тебе можно, закрытая группа Валерии Валь',
      name: 'Тебе можно',
      heroTitle: 'Тебе можно.',
      hook:
        `«Ты давно сама себе всё доказала. Откуда внутри до${NBSP}сих пор запрет просто хотеть, просить помощи и${NBSP}брать своё?»`,
      lead:
        `Четыре недели в${NBSP}закрытом Telegram с${NBSP}клиническим психологом и${NBSP}судебным экспертом. Чтобы отделить свои настоящие ценности от${NBSP}чужих «положено» и${NBSP}разрешить себе выбирать деньги, время и${NBSP}отношения без${NBSP}чувства вины.`
    }
  ];

  const heroHook = document.getElementById('heroHook');
  const heroTitle = document.getElementById('heroTitle');
  const heroLead = document.getElementById('heroLead');
  const footerTitleLine = document.getElementById('footerTitleLine');
  const titleTabs = document.querySelectorAll('.title-tab');

  let activeTitleIdx = 0;

  function applyTitleMode(idx, persist) {
    const safeIdx = idx >= 0 && idx < TITLE_MODES.length ? idx : 0;
    const modeChanged = safeIdx !== activeTitleIdx;
    activeTitleIdx = safeIdx;
    const mode = TITLE_MODES[safeIdx];

    if (modeChanged || persist) {
      document.title = mode.docTitle;
      if (heroHook) heroHook.textContent = mode.hook;
      if (heroTitle) heroTitle.textContent = mode.heroTitle;
      if (heroLead) heroLead.textContent = mode.lead;
      if (footerTitleLine) {
        footerTitleLine.textContent = `Группа «${mode.name}», 4${NBSP}недели в${NBSP}закрытом Telegram, 8–25${NBSP}участниц`;
      }
    }

    titleTabs.forEach((tab, i) => {
      const active = i === safeIdx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (persist) {
      try {
        window.localStorage.setItem('val_title_idx', String(safeIdx));
      } catch (_) {}
    }

    refreshDoneDraftView();
  }

  let initTitleIdx = 0;
  const nameParam = params.get('name');
  if (nameParam === '1' || nameParam === '2' || nameParam === '3') {
    initTitleIdx = Number(nameParam) - 1;
  } else {
    try {
      const savedIdx = window.localStorage.getItem('val_title_idx');
      if (savedIdx === '0' || savedIdx === '1' || savedIdx === '2') {
        initTitleIdx = Number(savedIdx);
      }
    } catch (_) {}
  }

  titleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      applyTitleMode(Number(tab.dataset.titleIdx), true);
    });
  });

  /* ── 3. Block 1: Hero Optical Lens (GPU-only crossfade & scale) ── */
  const heroMedia = document.getElementById('heroMedia');
  const lensTabs = document.querySelectorAll('.lens-tab');
  const lensPanels = document.querySelectorAll('.hero-lens-layer');

  function setHeroLens(target) {
    if (!heroMedia) return;
    const mode = target === 'inside' ? 'inside' : 'outside';
    heroMedia.dataset.lens = mode;

    lensTabs.forEach((tab) => {
      const active = tab.dataset.lensTarget === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    lensPanels.forEach((panel) => {
      const active = panel.dataset.lensPanel === mode;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
  }

  lensTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setHeroLens(tab.dataset.lensTarget);
    });
  });

  /* ── 4. Block 2: Host Voice Quote Drawer ── */
  const voiceToggle = document.getElementById('voiceToggle');
  const voiceDrawer = document.getElementById('voiceDrawer');
  if (voiceToggle && voiceDrawer) {
    voiceToggle.addEventListener('click', () => {
      const nextOpen = voiceDrawer.hidden;
      voiceDrawer.hidden = !nextOpen;
      voiceDrawer.classList.toggle('is-open', nextOpen);
      voiceToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });
  }

  /* ── 5. Focus Tag Store (Keeps both #preForm and #formDone in sync) ── */
  const DRAFT_KEY = 'val_v7_draft';
  const preForm = document.getElementById('preForm');
  const fName = document.getElementById('fName');
  const fContact = document.getElementById('fContact');
  const fNote = document.getElementById('fNote');
  const formError = document.getElementById('formError');
  const formSubmitBtn = document.getElementById('formSubmitBtn');
  const formDone = document.getElementById('formDone');
  const formDoneHeadline = document.getElementById('formDoneHeadline');
  const formDoneSub = document.getElementById('formDoneSub');
  const formDoneTemplate = document.getElementById('formDoneTemplate');
  const relayError = document.getElementById('relayError');
  const copyDraftBtn = document.getElementById('copyDraftBtn');
  const retrySubmitBtn = document.getElementById('retrySubmitBtn');
  const tgDirectLink = document.getElementById('tgDirectLink');
  const editDraftBtn = document.getElementById('editDraftBtn');

  const focusTags = new Map();
  let userEditedNote = false;
  let savedDraft = null;
  let lastSubmitMode = 'draft';

  if (fNote) {
    fNote.addEventListener('input', () => {
      userEditedNote = fNote.value.trim().length > 0;
    });
  }

  function syncDraftStorage() {
    if (!savedDraft) return;
    savedDraft.note = fNote ? fNote.value.trim() : savedDraft.note;
    savedDraft.tags = Array.from(focusTags.entries());
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(savedDraft));
    } catch (_) {}
  }

  function setFocusTag(id, label, active, options = {}) {
    const { explicitAction = false, reopenForm = false } = options;

    if (active && label) {
      focusTags.set(id, label);
    } else {
      focusTags.delete(id);
    }

    if (fNote) {
      if (!userEditedNote) {
        fNote.value = Array.from(focusTags.values()).join('; ');
      } else if (explicitAction && active && label) {
        const current = fNote.value.trim();
        if (!current) {
          fNote.value = label;
        } else if (!current.includes(label)) {
          fNote.value = `${current}; ${label}`;
        }
      }
    }

    if (savedDraft) {
      syncDraftStorage();
      if (reopenForm && formDone && preForm && !formDone.hidden) {
        formDone.hidden = true;
        preForm.hidden = false;
      } else {
        refreshDoneDraftView();
      }
    }
  }

  /* ── 6. Block 3: Recognition Folios ── */
  const focusButtons = document.querySelectorAll('.focus-toggle');
  focusButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isNextActive = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', isNextActive ? 'true' : 'false');

      const offLabel = btn.querySelector('.focus-btn-label--off');
      const onLabel = btn.querySelector('.focus-btn-label--on');
      if (offLabel) offLabel.setAttribute('aria-hidden', isNextActive ? 'true' : 'false');
      if (onLabel) onLabel.setAttribute('aria-hidden', isNextActive ? 'false' : 'true');

      const card = btn.closest('.folio-card');
      if (card) card.classList.toggle('is-focused', isNextActive);

      setFocusTag(btn.dataset.focusId || 'pattern', btn.dataset.focusTag || '', isNextActive, {
        explicitAction: isNextActive
      });
    });
  });

  /* ── 7. Block 4: 1-Tap Boundary Trimmer (Zero-CLS Grid Stack) ── */
  const TRIM_FOCUS_TAGS = [
    `Фокус из${NBSP}практики: «Моя работа стоит этой суммы. Если условия подходят, начинаем во${NBSP}вторник.»`,
    `Фокус из${NBSP}практики: «На${NBSP}выходных я${NBSP}не${NBSP}смогу взять эту задачу. Вернусь к${NBSP}ней в${NBSP}понедельник.»`,
    `Фокус из${NBSP}практики: «Я${NBSP}устала вывозить весь быт одна. С${NBSP}этой недели вызываем помощь по${NBSP}дому.»`
  ];

  const trimCard = document.getElementById('trimmerCard');
  const trimStage = document.getElementById('trimStage');
  const trimTabs = document.querySelectorAll('.trim-tab');
  const trimPanels = document.querySelectorAll('.trim-scenario');
  const trimToggleBtn = document.getElementById('trimToggleBtn');
  const trimTakeBtn = document.getElementById('trimTakeBtn');

  let activeTrimIdx = 0;
  let isTrimmed = false;
  let trimTakeTimer = null;

  function setTrimTakeAdded(added) {
    if (!trimTakeBtn) return;
    trimTakeBtn.classList.toggle('is-added', added);
    const idleEl = trimTakeBtn.querySelector('.trim-take-label--idle');
    const doneEl = trimTakeBtn.querySelector('.trim-take-label--done');
    if (idleEl) idleEl.setAttribute('aria-hidden', added ? 'true' : 'false');
    if (doneEl) doneEl.setAttribute('aria-hidden', added ? 'false' : 'true');
  }

  function renderTrimState() {
    if (!trimStage) return;
    trimStage.dataset.trimmed = isTrimmed ? 'true' : 'false';
    if (trimCard) trimCard.dataset.trimmed = isTrimmed ? 'true' : 'false';

    trimTabs.forEach((tab, i) => {
      const active = i === activeTrimIdx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    trimPanels.forEach((panel, i) => {
      const active = i === activeTrimIdx;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', active ? 'false' : 'true');

      const softLayer = panel.querySelector('.trim-layer--soft');
      const firmLayer = panel.querySelector('.trim-layer--firm');
      if (softLayer) softLayer.setAttribute('aria-hidden', active && !isTrimmed ? 'false' : 'true');
      if (firmLayer) firmLayer.setAttribute('aria-hidden', active && isTrimmed ? 'false' : 'true');
    });

    if (trimToggleBtn) {
      trimToggleBtn.setAttribute('aria-pressed', isTrimmed ? 'true' : 'false');
      const softBtnLabel = trimToggleBtn.querySelector('.trim-btn-label--soft');
      const firmBtnLabel = trimToggleBtn.querySelector('.trim-btn-label--firm');
      if (softBtnLabel) softBtnLabel.setAttribute('aria-hidden', isTrimmed ? 'true' : 'false');
      if (firmBtnLabel) firmBtnLabel.setAttribute('aria-hidden', isTrimmed ? 'false' : 'true');
    }

    if (trimTakeBtn) {
      trimTakeBtn.classList.toggle('is-visible', isTrimmed);
      trimTakeBtn.tabIndex = isTrimmed ? 0 : -1;
      trimTakeBtn.setAttribute('aria-hidden', isTrimmed ? 'false' : 'true');
    }
  }

  trimTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextIdx = Number(tab.dataset.trimIdx);
      if (nextIdx >= 0 && nextIdx < trimPanels.length) {
        activeTrimIdx = nextIdx;
        isTrimmed = false;
        setTrimTakeAdded(false);
        renderTrimState();
      }
    });
  });

  if (trimToggleBtn) {
    trimToggleBtn.addEventListener('click', () => {
      isTrimmed = !isTrimmed;
      setTrimTakeAdded(false);
      renderTrimState();
    });
  }

  if (trimTakeBtn) {
    trimTakeBtn.addEventListener('click', () => {
      const tag = TRIM_FOCUS_TAGS[activeTrimIdx];
      if (tag) {
        setFocusTag('trimmer', tag, true, { explicitAction: true, reopenForm: true });
      }
      setTrimTakeAdded(true);
      window.clearTimeout(trimTakeTimer);
      trimTakeTimer = window.setTimeout(() => {
        setTrimTakeAdded(false);
      }, 2200);
    });
  }

  /* ── 8. Block 5: Girl on the Threshold (#door-chamber) ── */
  const DOOR_ACTS = [
    {
      title: `Акт 1 из${NBSP}3: опека у${NBSP}двери`,
      prompt:
        `Открывается дверь. Сотрудница опеки передаёт маленькую девочку под${NBSP}твою полную ответственность. Это${NBSP}ты${NBSP}сама в${NBSP}детстве. Мамы, папы и${NBSP}подружек, которые решали за${NBSP}тебя, больше рядом нет. Что${NBSP}скажешь ей${NBSP}первой фразой?`,
      choiceA: `Подожди пока в${NBSP}коридоре, я${NBSP}доделаю срочные дела`,
      feedbackA:
        `Привычка снова ставит чужие списки впереди. Базовая безопасность начинается с${NBSP}обещания не${NBSP}бросать себя.`,
      choiceB: `Заходи. Я${NBSP}всегда буду на${NBSP}твоей стороне`,
      stepB: '1'
    },
    {
      title: `Акт 2 из${NBSP}3: суп или чипсы`,
      prompt:
        `Пора кормить ребёнка. Почти все взрослые женщины отвечают одинаково: надо сварить полезный суп. Подвох в${NBSP}том, что раньше у${NBSP}этой девочки вообще никто не${NBSP}спрашивал, чего хочет она.`,
      choiceA: 'Сварить полезный суп, как положено',
      feedbackA:
        `Правильно, только снова выросло из${NBSP}чужого слова «надо». Если один раз она выберет чипсы и${NBSP}шоколадку, катастрофы не${NBSP}случится, зато её${NBSP}впервые услышат.`,
      choiceB: `Спросить прямо: чего хочешь ты${NBSP}сейчас?`,
      stepB: '2'
    },
    {
      title: `Акт 3 из${NBSP}3: звонок из${NBSP}садика`,
      prompt:
        `Девочка пошла в${NBSP}детский сад. Посреди дня звонит воспитательница: «Ваша девочка укусила мальчика, срочно приходите разбираться». Как${NBSP}реагируешь в${NBSP}первую секунду?`,
      choiceA: `Сразу отчитаю её${NBSP}при всех, чтобы перед взрослыми не${NBSP}было стыдно`,
      feedbackA:
        `Снова выбираешь чужой взгляд. Выяснять, что${NBSP}произошло, вы${NBSP}спокойно будете уже дома. Сначала за${NBSP}неё нужно встать стеной.`,
      choiceB: 'Сначала встать перед ней стеной, вопросы задам уже дома',
      stepB: '3'
    }
  ];

  const doorChamber = document.getElementById('door-chamber');
  const doorActPips = document.querySelectorAll('.door-act-pip');
  const doorActTitle = document.getElementById('doorActTitle');
  const doorActPrompt = document.getElementById('doorActPrompt');
  const doorChoices = document.getElementById('doorChoices');
  const doorChoiceA = document.getElementById('doorChoiceA');
  const doorChoiceB = document.getElementById('doorChoiceB');
  const doorFeedback = document.getElementById('doorFeedback');
  const doorFinale = document.getElementById('doorFinale');
  const doorApplyBtn = document.getElementById('doorApplyBtn');
  const doorReplayBtn = document.getElementById('doorReplayBtn');

  let currentDoorAct = 0;
  let maxCompletedAct = -1;

  function renderDoorAct(idx) {
    currentDoorAct = idx;
    const act = DOOR_ACTS[idx];
    if (!act) return;

    doorActPips.forEach((pip, i) => {
      const done = i <= maxCompletedAct && i !== idx;
      pip.classList.toggle('is-done', done);
      pip.classList.toggle('is-active', i === idx);
      pip.disabled = i > maxCompletedAct + 1 || i === idx;
    });

    if (doorActTitle) doorActTitle.textContent = act.title;
    if (doorActPrompt) {
      doorActPrompt.textContent = act.prompt;
      doorActPrompt.hidden = false;
    }
    if (doorChoiceA) {
      doorChoiceA.textContent = act.choiceA;
      doorChoiceA.classList.remove('is-habit-picked');
    }
    if (doorChoiceB) doorChoiceB.textContent = act.choiceB;
    if (doorChoices) doorChoices.hidden = false;
    if (doorFinale) doorFinale.hidden = true;
    if (doorFeedback) {
      doorFeedback.hidden = true;
      doorFeedback.textContent = '';
    }
  }

  doorActPips.forEach((pip) => {
    pip.addEventListener('click', () => {
      const targetIdx = Number(pip.dataset.actPip);
      if (targetIdx <= maxCompletedAct + 1 && targetIdx < DOOR_ACTS.length) {
        if (doorChamber) doorChamber.dataset.doorStep = String(targetIdx);
        renderDoorAct(targetIdx);
      }
    });
  });

  if (doorChoiceA) {
    doorChoiceA.addEventListener('click', () => {
      const act = DOOR_ACTS[currentDoorAct];
      if (!act || !doorFeedback) return;
      doorChoiceA.classList.add('is-habit-picked');
      doorFeedback.textContent = act.feedbackA;
      doorFeedback.hidden = false;
    });
  }

  if (doorChoiceB) {
    doorChoiceB.addEventListener('click', () => {
      const act = DOOR_ACTS[currentDoorAct];
      if (!act) return;
      if (currentDoorAct > maxCompletedAct) {
        maxCompletedAct = currentDoorAct;
      }
      if (doorChamber) doorChamber.dataset.doorStep = act.stepB;

      if (currentDoorAct < DOOR_ACTS.length - 1) {
        renderDoorAct(currentDoorAct + 1);
      } else {
        doorActPips.forEach((pip) => {
          pip.classList.remove('is-active');
          pip.classList.add('is-done');
          pip.disabled = false;
        });
        if (doorActTitle) doorActTitle.textContent = 'Порог пройден: ты встала на\u00A0свою сторону';
        if (doorActPrompt) doorActPrompt.hidden = true;
        if (doorChoices) doorChoices.hidden = true;
        if (doorFeedback) doorFeedback.hidden = true;
        if (doorFinale) doorFinale.hidden = false;
      }
    });
  }

  if (doorApplyBtn) {
    doorApplyBtn.addEventListener('click', () => {
      setFocusTag('door', `Девочка на${NBSP}пороге: сначала встаю на${NBSP}свою сторону`, true, {
        explicitAction: true,
        reopenForm: true
      });
      scrollToElement(document.getElementById('exit'));
      if (fName && !fName.value.trim()) {
        window.setTimeout(() => fName.focus(), 320);
      }
    });
  }

  if (doorReplayBtn) {
    doorReplayBtn.addEventListener('click', () => {
      maxCompletedAct = -1;
      if (doorChamber) doorChamber.dataset.doorStep = '0';
      renderDoorAct(0);
    });
  }

  /* ── 9. Block 7: Relay-Ready Pre-Registration & Draft ── */
  function buildDraftTemplateText(draft) {
    const titleName = TITLE_MODES[activeTitleIdx].name;
    const focusText = draft.note && draft.note.trim()
      ? draft.note.trim()
      : 'хочу обсудить запрос на\u00A0знакомстве';
    return `Привет, Валерия. Хочу записаться на${NBSP}знакомство в${NBSP}ближайший поток группы «${titleName}». Меня зовут ${draft.name}, контакт: ${draft.contact}. Мой фокус: ${focusText}.`;
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  function refreshDoneDraftView() {
    if (!savedDraft || !formDone || formDone.hidden) return;
    if (lastSubmitMode === 'relay-ok') {
      if (formDoneHeadline) formDoneHeadline.textContent = `${savedDraft.name}, заявка отправлена.`;
      if (formDoneSub) {
        formDoneSub.textContent = `Валерия напишет на${NBSP}${savedDraft.contact}, чтобы познакомиться и${NBSP}прислать стоимость с${NBSP}расписанием ближайшего потока.`;
      }
      if (formDoneTemplate) formDoneTemplate.hidden = true;
      if (copyDraftBtn) copyDraftBtn.hidden = true;
      if (retrySubmitBtn) retrySubmitBtn.hidden = true;
      if (relayError) relayError.hidden = true;
      if (tgDirectLink) tgDirectLink.hidden = true;
      return;
    }

    const templateText = buildDraftTemplateText(savedDraft);
    const handle = preForm ? (preForm.dataset.tgHandle || '').trim().replace(/^@/, '') : '';

    if (lastSubmitMode === 'relay-error') {
      if (formDoneHeadline) formDoneHeadline.textContent = 'Не\u00A0удалось отправить заявку';
      if (formDoneSub) {
        formDoneSub.textContent = `Попробуй повторить отправку или${NBSP}скопируй готовое сообщение.`;
      }
      if (relayError) {
        relayError.textContent = 'Сервер временно не\u00A0отвечает.';
        relayError.hidden = false;
      }
      if (retrySubmitBtn) retrySubmitBtn.hidden = false;
    } else if (handle) {
      if (formDoneHeadline) {
        formDoneHeadline.textContent = `${savedDraft.name}, текст заявки готов.`;
      }
      if (formDoneSub) {
        formDoneSub.textContent = `Скопируй сообщение ниже и${NBSP}отправь Валерии в${NBSP}Telegram по${NBSP}кнопке под${NBSP}формой. Валерия ответит лично, познакомится и${NBSP}пришлёт дату старта с${NBSP}условиями.`;
      }
      if (relayError) relayError.hidden = true;
      if (retrySubmitBtn) retrySubmitBtn.hidden = true;
    } else {
      if (formDoneHeadline) {
        formDoneHeadline.textContent = `${savedDraft.name}, черновик заявки сохранён в${NBSP}этом браузере.`;
      }
      if (formDoneSub) {
        formDoneSub.textContent = `В${NBSP}тестовом предпросмотре автоотправка ещё не${NBSP}подключена. Скопируй готовое сообщение ниже, чтобы не${NBSP}потерять свой запрос и${NBSP}передать его Валерии в${NBSP}личной переписке, когда она откроет запись на${NBSP}поток.`;
      }
      if (relayError) relayError.hidden = true;
      if (retrySubmitBtn) retrySubmitBtn.hidden = true;
    }

    if (formDoneTemplate) {
      formDoneTemplate.textContent = templateText;
      formDoneTemplate.hidden = false;
    }
    if (copyDraftBtn) copyDraftBtn.hidden = false;

    if (tgDirectLink) {
      if (handle) {
        tgDirectLink.href = `https://t.me/${encodeURIComponent(handle)}?text=${encodeURIComponent(templateText)}`;
        tgDirectLink.hidden = false;
      } else {
        tgDirectLink.hidden = true;
      }
    }
  }

  function showFormDone(draft, mode) {
    savedDraft = draft;
    lastSubmitMode = mode;
    if (preForm) preForm.hidden = true;
    if (formDone) formDone.hidden = false;
    if (formError) formError.hidden = true;
    refreshDoneDraftView();
  }

  async function submitToRelay(relayUrl, draft) {
    if (formSubmitBtn) {
      formSubmitBtn.disabled = true;
      formSubmitBtn.textContent = 'Отправляем...';
    }

    const payload = {
      name: draft.name,
      contact: draft.contact,
      note: draft.note,
      titleChoice: TITLE_MODES[activeTitleIdx].name,
      selectedFocuses: Array.from(focusTags.values()),
      page: window.location.href
    };

    try {
      const res = await fetch(relayUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Relay error');
      showFormDone(draft, 'relay-ok');
    } catch (_) {
      showFormDone(draft, 'relay-error');
    } finally {
      if (formSubmitBtn) {
        formSubmitBtn.disabled = false;
        formSubmitBtn.textContent = `Отправить заявку в${NBSP}предзапись`;
      }
    }
  }

  if (preForm) {
    preForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = fName ? fName.value.trim() : '';
      const contactVal = fContact ? fContact.value.trim() : '';
      const noteVal = fNote ? fNote.value.trim() : '';

      if (!nameVal || !contactVal) {
        if (formError) formError.hidden = false;
        if (!nameVal && fName) fName.focus();
        else if (fContact) fContact.focus();
        return;
      }

      const draft = {
        name: nameVal,
        contact: contactVal,
        note: noteVal,
        tags: Array.from(focusTags.entries())
      };

      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch (_) {}

      const relayUrl = (preForm.dataset.relayUrl || '').trim();
      if (relayUrl) {
        submitToRelay(relayUrl, draft);
      } else {
        showFormDone(draft, 'draft');
      }
    });
  }

  if (retrySubmitBtn && preForm) {
    retrySubmitBtn.addEventListener('click', () => {
      const relayUrl = (preForm.dataset.relayUrl || '').trim();
      if (relayUrl && savedDraft) {
        submitToRelay(relayUrl, savedDraft);
      }
    });
  }

  if (copyDraftBtn) {
    let draftCopyTimer = null;
    copyDraftBtn.addEventListener('click', async () => {
      if (!savedDraft) return;
      try {
        await copyTextSafe(buildDraftTemplateText(savedDraft));
        copyDraftBtn.textContent = 'Сообщение скопировано';
        window.clearTimeout(draftCopyTimer);
        draftCopyTimer = window.setTimeout(() => {
          copyDraftBtn.textContent = 'Скопировать сообщение';
        }, 2000);
      } catch (_) {}
    });
  }

  if (editDraftBtn) {
    editDraftBtn.addEventListener('click', () => {
      if (formDone) formDone.hidden = true;
      if (preForm) preForm.hidden = false;
      if (fName) fName.focus();
    });
  }

  // Restore saved draft & mark corresponding Pattern focus buttons
  try {
    const rawDraft = window.localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      const parsed = JSON.parse(rawDraft);
      if (parsed && parsed.name && parsed.contact) {
        if (fName) fName.value = parsed.name;
        if (fContact) fContact.value = parsed.contact;
        if (fNote && parsed.note) {
          fNote.value = parsed.note;
          userEditedNote = true;
        }
        if (Array.isArray(parsed.tags)) {
          parsed.tags.forEach(([k, v]) => {
            if (typeof k === 'string' && typeof v === 'string') {
              focusTags.set(k, v);
            }
          });
          focusButtons.forEach((btn) => {
            const active = focusTags.has(btn.dataset.focusId || '');
            if (active) {
              btn.setAttribute('aria-pressed', 'true');
              const offLabel = btn.querySelector('.focus-btn-label--off');
              const onLabel = btn.querySelector('.focus-btn-label--on');
              if (offLabel) offLabel.setAttribute('aria-hidden', 'true');
              if (onLabel) onLabel.setAttribute('aria-hidden', 'false');
              const card = btn.closest('.folio-card');
              if (card) card.classList.add('is-focused');
            }
          });
        }
        showFormDone(parsed, 'draft');
      }
    }
  } catch (_) {}

  applyTitleMode(initTitleIdx, false);
})();
