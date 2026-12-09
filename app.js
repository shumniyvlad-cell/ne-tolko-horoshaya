(() => {
  'use strict';

  /* ── 0. Motion Flag (?motion=1) & Reduced Motion Helper ── */
  const params = new URLSearchParams(window.location.search);
  const motionParam = params.get('motion');
  if (motionParam === '1') {
    try { localStorage.setItem('val_motion', '1'); } catch (_) {}
  } else if (motionParam === '0') {
    try { localStorage.removeItem('val_motion'); } catch (_) {}
  }
  try {
    if (localStorage.getItem('val_motion') === '1') {
      document.documentElement.classList.add('force-motion');
    }
  } catch (_) {}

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

  /* ── 1. Three-Title Switcher (?name=1|2|3 + localStorage) ── */
  const TITLE_MODES = [
    {
      docTitle: 'Не только хорошая, группа Валерии Валь',
      glass: 'Снаружи всё правильно.',
      day: 'Не только хорошая.',
      name: 'Не только хорошая'
    },
    {
      docTitle: 'На своей стороне, группа Валерии Валь',
      glass: 'Сначала для всех.',
      day: 'На своей стороне.',
      name: 'На своей стороне'
    },
    {
      docTitle: 'Тебе можно, группа Валерии Валь',
      glass: 'Всем можно, тебе нельзя.',
      day: 'Тебе можно.',
      name: 'Тебе можно'
    }
  ];

  const heroGlassTitle = document.getElementById('heroGlassTitle');
  const heroTitle = document.getElementById('heroTitle');
  const footerTitleLine = document.getElementById('footerTitleLine');
  const titlePills = document.querySelectorAll('.title-pill');

  let activeTitleIdx = 0;

  function applyTitleMode(idx, persist) {
    const safeIdx = idx >= 0 && idx < TITLE_MODES.length ? idx : 0;
    activeTitleIdx = safeIdx;
    const mode = TITLE_MODES[safeIdx];

    document.title = mode.docTitle;
    if (heroGlassTitle) heroGlassTitle.textContent = mode.glass;
    if (heroTitle) heroTitle.textContent = mode.day;
    if (footerTitleLine) {
      footerTitleLine.textContent = `Группа «${mode.name}», 4 недели в Telegram, 8–25 участниц`;
    }

    titlePills.forEach((pill, i) => {
      const active = i === safeIdx;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (persist) {
      try { localStorage.setItem('val_title_idx', String(safeIdx)); } catch (_) {}
    }

    refreshDoneDraftView();
  }

  let initTitleIdx = 0;
  const nameParam = params.get('name');
  if (nameParam === '1' || nameParam === '2' || nameParam === '3') {
    initTitleIdx = Number(nameParam) - 1;
  } else {
    try {
      const savedIdx = localStorage.getItem('val_title_idx');
      if (savedIdx === '0' || savedIdx === '1' || savedIdx === '2') {
        initTitleIdx = Number(savedIdx);
      }
    } catch (_) {}
  }

  titlePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = Number(pill.dataset.titleIdx);
      applyTitleMode(idx, true);
    });
  });

  /* ── 2. Zone 1: Threshold Hero (Scroll + Pointer Drag + Mobile Latch) ── */
  const heroTrack = document.getElementById('aperture-hero');
  const heroStage = heroTrack ? heroTrack.querySelector('.hero-stage') : null;
  const doorHandle = document.getElementById('doorHandle');
  const mobileLatch = document.getElementById('mobileLatch');

  let manualOpen = null;
  let mobileOpenState = false;
  let rafHeroId = null;

  function isMobileLayout() {
    return window.innerWidth <= 768;
  }

  function setHeroOpen(val) {
    if (!heroTrack) return;
    const clamped = Math.max(0, Math.min(1, val));
    heroTrack.style.setProperty('--open', clamped.toFixed(4));
    if (doorHandle) {
      doorHandle.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
    }
  }

  function syncHeroFromScroll() {
    rafHeroId = null;
    if (!heroTrack) return;

    if (isMobileLayout()) {
      setHeroOpen(mobileOpenState ? 1.0 : 0.25);
      return;
    }

    if (window.scrollY < 36 && manualOpen !== null) {
      setHeroOpen(manualOpen);
      return;
    }

    if (window.scrollY >= 36) {
      manualOpen = null;
    }

    const pin = heroTrack.querySelector('.hero-pin');
    const pinH = pin ? pin.offsetHeight : window.innerHeight;
    const maxScroll = Math.max(1, heroTrack.offsetHeight - pinH);
    const rawProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    setHeroOpen(0.25 + rawProgress * 0.75);
  }

  function requestHeroScrollSync() {
    if (rafHeroId !== null) return;
    rafHeroId = window.requestAnimationFrame(syncHeroFromScroll);
  }

  window.addEventListener('scroll', requestHeroScrollSync, { passive: true });
  window.addEventListener('resize', requestHeroScrollSync, { passive: true });
  syncHeroFromScroll();

  if (doorHandle && heroStage) {
    let draggingHero = false;

    doorHandle.addEventListener('pointerdown', (e) => {
      if (isMobileLayout()) return;
      draggingHero = true;
      doorHandle.setPointerCapture(e.pointerId);
    });

    doorHandle.addEventListener('pointermove', (e) => {
      if (!draggingHero) return;
      const rect = heroStage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const relX = (e.clientX - rect.left) / rect.width;
      const nextOpen = Math.max(0, Math.min(1, 1 - relX / 0.40));
      manualOpen = nextOpen;
      setHeroOpen(nextOpen);
    });

    const stopHeroDrag = (e) => {
      if (!draggingHero) return;
      draggingHero = false;
      if (doorHandle.hasPointerCapture(e.pointerId)) {
        doorHandle.releasePointerCapture(e.pointerId);
      }
    };

    doorHandle.addEventListener('pointerup', stopHeroDrag);
    doorHandle.addEventListener('pointercancel', stopHeroDrag);

    doorHandle.addEventListener('keydown', (e) => {
      const current = manualOpen !== null
        ? manualOpen
        : parseFloat(heroTrack.style.getPropertyValue('--open') || '0.25');
      let next = null;
      if (e.key === 'ArrowLeft') next = Math.min(1, current + 0.15);
      else if (e.key === 'ArrowRight') next = Math.max(0, current - 0.15);
      else if (e.key === 'Home') next = 1;
      else if (e.key === 'End') next = 0;
      if (next === null) return;
      e.preventDefault();
      manualOpen = next;
      setHeroOpen(next);
    });
  }

  if (mobileLatch) {
    mobileLatch.addEventListener('click', () => {
      mobileOpenState = !mobileOpenState;
      mobileLatch.setAttribute('aria-pressed', mobileOpenState ? 'true' : 'false');
      mobileLatch.textContent = mobileOpenState ? 'Прикрыть стекло' : 'Сдвинуть стекло';
      setHeroOpen(mobileOpenState ? 1.0 : 0.25);
    });
  }

  /* ── Shared Zone 5 Context Chip Store ── */
  const contextStrip = document.getElementById('contextStrip');
  const contextChipsEl = document.getElementById('contextChips');
  const fNote = document.getElementById('fNote');
  const contextTags = new Map();
  let userEditedNote = false;

  if (fNote) {
    fNote.addEventListener('input', () => {
      userEditedNote = fNote.value.trim().length > 0;
    });
  }

  function syncContextStrip() {
    if (!contextStrip || !contextChipsEl) return;
    contextChipsEl.textContent = '';

    if (contextTags.size === 0) {
      contextStrip.hidden = true;
      if (fNote && !userEditedNote) fNote.value = '';
      return;
    }

    contextStrip.hidden = false;
    const summaryLabels = [];

    contextTags.forEach((label, id) => {
      summaryLabels.push(label);

      const chip = document.createElement('span');
      chip.className = 'context-chip';

      const textSpan = document.createElement('span');
      textSpan.textContent = label;

      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'chip-remove';
      rmBtn.setAttribute('aria-label', 'Убрать этот пункт из заявки');
      rmBtn.textContent = '×';
      rmBtn.addEventListener('click', () => {
        contextTags.delete(id);
        syncContextStrip();
      });

      chip.append(textSpan, rmBtn);
      contextChipsEl.appendChild(chip);
    });

    if (fNote && !userEditedNote) {
      fNote.value = summaryLabels.join('; ');
    }
  }

  function upsertContextTag(id, label) {
    contextTags.set(id, label);
    syncContextStrip();
  }

  function removeContextTag(id) {
    if (contextTags.has(id)) {
      contextTags.delete(id);
      syncContextStrip();
    }
  }

  /* ── 3. Zone 2A: Sliding Frosted Habit Bays ── */
  const bays = document.querySelectorAll('.bay');
  const louverCountEl = document.getElementById('louverCount');
  const louverHintEl = document.getElementById('louverHint');

  function updateLouverSummary() {
    const openCount = document.querySelectorAll('.louver.is-open').length;
    if (louverCountEl) louverCountEl.textContent = String(openCount);
    if (louverHintEl) {
      louverHintEl.textContent = openCount === 0
        ? 'Потяни матовую створку вправо или нажми на неё'
        : openCount === bays.length
          ? 'Все три сценария открыты и добавлены в твой фокус'
          : 'Отмеченные створки уже добавлены в черновик предзаписи';
    }
  }

  function setBayOpen(bay, open) {
    const louver = bay.querySelector('.louver');
    if (!louver) return;
    louver.classList.toggle('is-open', open);
    louver.setAttribute('aria-checked', open ? 'true' : 'false');

    const tagId = `bay-${bay.dataset.bayId}`;
    const focusTag = bay.dataset.focusTag;
    if (open && focusTag) {
      upsertContextTag(tagId, focusTag);
    } else {
      removeContextTag(tagId);
    }
    updateLouverSummary();
  }

  bays.forEach((bay) => {
    const louver = bay.querySelector('.louver');
    if (!louver) return;

    let startX = 0;
    let startY = 0;
    let suppressClickUntil = 0;

    louver.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      startX = e.clientX;
      startY = e.clientY;
    });

    louver.addEventListener('pointerup', (e) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        suppressClickUntil = Date.now() + 120;
        setBayOpen(bay, dx > 0);
      }
    });

    louver.addEventListener('click', () => {
      if (Date.now() < suppressClickUntil) return;
      setBayOpen(bay, !louver.classList.contains('is-open'));
    });

    const revealed = bay.querySelector('.bay-revealed');
    if (revealed) {
      revealed.addEventListener('click', (e) => {
        if (e.target.closest('button, a')) return;
        if (louver.classList.contains('is-open')) {
          setBayOpen(bay, false);
        }
      });
    }
  });

  /* ── 4. Zone 2B: Apology-Stripping Boundary Cleaner ── */
  const TRIM_SCENARIOS = [
    {
      clauses: [
        { text: 'Извини, что дёргаю в пятницу вечером.', feedback: 'Извиняешься за обычный рабочий разговор.' },
        { text: 'Я бы правда с радостью тебя подхватила.', feedback: 'Обещаешь готовность, которой на деле нет.' },
        { text: 'Просто сил к концу недели совсем не осталось.', feedback: 'Отчитываешься за усталость, будто сдаёшь больничный.' },
        { text: 'Ты только не подумай, что мне всё равно.', feedback: 'Оправдываешься перед человеком, который пошёл дальше по своим делам.' }
      ],
      core: 'На выходных я не смогу взять эту задачу.'
    },
    {
      clauses: [
        { text: 'Слушай, я понимаю, что лишние траты сейчас ни к чему.', feedback: 'Ставишь чужое одобрение выше своего состояния.' },
        { text: 'Я честно старалась всё успевать и с делами, и по квартире.', feedback: 'Доказываешь, что ты старательная жена и честно заслужила передышку.' },
        { text: 'Просто к вечеру уже валюсь с ног, хотя вроде дома.', feedback: 'Обесцениваешь домашнюю нагрузку словом «вроде».' },
        { text: 'Если ты против, я конечно как-нибудь сама дотяну.', feedback: 'Сама отменяешь свою просьбу раньше ответа мужа.' }
      ],
      core: 'Раз в неделю вызываем домработницу. Я устала вывозить весь быт сама.'
    },
    {
      clauses: [
        { text: 'Спасибо большое, что так переживаешь и хочешь как лучше.', feedback: 'Благодаришь за непрошеную оценку твоей жизни.' },
        { text: 'Я прекрасно понимаю, что со стороны виднее и у тебя больше опыта.', feedback: 'Отдаёшь другому человеку право решать за тебя.' },
        { text: 'Может быть потом я прислушаюсь и всё переделаю.', feedback: 'Даёшь пустое обещание, лишь бы быстрее закрыть разговор.' },
        { text: 'Только не обижайся пожалуйста, ладно?', feedback: 'Бережёшь чужое настроение в момент, когда продавливают твоё.' }
      ],
      core: 'В своей жизни я буду решать сама.'
    },
    {
      clauses: [
        { text: 'Если по бюджету сейчас тяжело, я всё прекрасно понимаю.', feedback: 'Начинаешь оправдывать цену раньше, чем собеседник вообще открыл рот.' },
        { text: 'У меня просто уходит много времени на такие проекты, отсюда сумма.', feedback: 'Защищаешься за свой труд, будто просишь в долг.' },
        { text: 'Можем конечно как-нибудь упростить или подумать о скидке.', feedback: 'Сама сбиваешь себе ставку до начала переговоров.' },
        { text: 'Если не подойдёт, вообще без проблем, ничего страшного.', feedback: 'Сразу подкладываешь путь к отступлению вместо спокойной паузы.' }
      ],
      core: 'Работа стоит этой суммы. Если условия подходят, можем начинать.'
    }
  ];

  const SOFTENERS = [
    'буду очень признательна',
    'ничего страшного',
    'если не сложно',
    'не обижайтесь',
    'не обижайся',
    'если честно',
    'если можно',
    'может быть',
    'как-нибудь',
    'пожалуйста',
    'постараюсь',
    'наверное',
    'извините',
    'простите',
    'конечно',
    'извини',
    'прости',
    'просто',
    'вроде'
  ];

  const SOFTENER_REGEX = new RegExp(
    `(^|[\\s,.;:!?()«»"'])(${SOFTENERS.join('|')})(?=$|[\\s,.;:!?()«»"'])`,
    'gi'
  );

  const trimmerRoot = document.getElementById('boundaryTrimmer');
  const trimmerTabs = document.querySelectorAll('.trimmer-tab');
  const trimmerCustomBox = document.getElementById('trimmerCustomBox');
  const customPhraseInput = document.getElementById('customPhraseInput');
  const trimmerClausesEl = document.getElementById('trimmerClauses');
  const trimmerNoteEl = document.getElementById('trimmerNote');
  const trimSlider = document.getElementById('trimSlider');
  const trimStepBtn = document.getElementById('trimStepBtn');
  const trimResetBtn = document.getElementById('trimResetBtn');
  const trimCopyBtn = document.getElementById('trimCopyBtn');
  const trimSendBtn = document.getElementById('trimSendBtn');

  let activeScenario = 0; // 0..3 or 'custom'
  let struckSet = new Set();
  let lastStruckFeedback = '';
  let customSegments = []; // { type: 'plain'|'softener', text, tokenIndex? }
  let customTokenCount = 0;

  function countWords(text) {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }

  function formatRemovedCount(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `Убрано ${n} лишнее слово`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `Убрано ${n} лишних слова`;
    return `Убрано ${n} лишних слов`;
  }

  function parseCustomPhrase(raw) {
    const input = raw.trim() || 'Извини пожалуйста, может быть получится перенести, я просто совсем не успеваю, не обижайся';
    const segments = [];
    let lastIndex = 0;
    let tokenIdx = 0;
    SOFTENER_REGEX.lastIndex = 0;

    let match;
    while ((match = SOFTENER_REGEX.exec(input)) !== null) {
      const leadSep = match[1];
      const word = match[2];
      const wordStart = match.index + leadSep.length;

      if (wordStart > lastIndex) {
        segments.push({ type: 'plain', text: input.slice(lastIndex, wordStart) });
      }
      segments.push({ type: 'softener', text: word, tokenIdx: tokenIdx++ });
      lastIndex = wordStart + word.length;
    }

    if (lastIndex < input.length) {
      segments.push({ type: 'plain', text: input.slice(lastIndex) });
    }

    customSegments = segments;
    customTokenCount = tokenIdx;
  }

  function getCleanPhrase() {
    if (activeScenario === 'custom') {
      const joined = customSegments
        .filter((seg) => seg.type === 'plain' || !struckSet.has(seg.tokenIdx))
        .map((seg) => seg.text)
        .join('')
        .replace(/\s+([,.!?])/g, '$1')
        .replace(/([,.])\s*([,.])+/g, '$1')
        .replace(/^[\s,.;:]+/, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (!joined) return '';
      return joined.charAt(0).toUpperCase() + joined.slice(1);
    }

    const sc = TRIM_SCENARIOS[activeScenario];
    const parts = [];
    sc.clauses.forEach((cl, idx) => {
      if (!struckSet.has(idx)) parts.push(cl.text);
    });
    parts.push(sc.core);
    return parts.join(' ').trim();
  }

  function updateTrimmerMetrics() {
    const totalRemovable = activeScenario === 'custom'
      ? customTokenCount
      : TRIM_SCENARIOS[activeScenario].clauses.length;

    const struckCount = struckSet.size;
    const ratio = totalRemovable > 0 ? struckCount / totalRemovable : 1;
    const wdth = 100 + ratio * 22;

    if (trimmerRoot) {
      trimmerRoot.style.setProperty('--trim-wdth', wdth.toFixed(1));
    }

    if (trimSlider) {
      trimSlider.max = String(totalRemovable);
      trimSlider.value = String(struckCount);
      trimSlider.disabled = totalRemovable === 0;
    }

    if (trimStepBtn) {
      trimStepBtn.disabled = totalRemovable === 0 || struckCount >= totalRemovable;
    }

    if (!trimmerNoteEl) return;

    if (activeScenario === 'custom') {
      if (customTokenCount === 0) {
        trimmerNoteEl.textContent =
          'Здесь уже нет оправданий. Добавь «извини», «просто» или «не обижайся», чтобы проверить разницу.';
      } else if (struckCount >= customTokenCount) {
        trimmerNoteEl.textContent = 'Лишняя вежливость снята. Фраза звучит коротко и спокойно.';
      } else {
        trimmerNoteEl.textContent =
          'Нашли мягкие оговорки. Нажми на подсвеченное слово или двигай ползунок, чтобы оставить суть.';
      }
      return;
    }

    const sc = TRIM_SCENARIOS[activeScenario];
    let removedWords = 0;
    sc.clauses.forEach((cl, idx) => {
      if (struckSet.has(idx)) removedWords += countWords(cl.text);
    });

    if (struckCount === 0) {
      trimmerNoteEl.textContent =
        'Перед главной мыслью стоят четыре страховки вежливости. Нажми на любую или сдвинь ползунок.';
    } else if (struckCount >= sc.clauses.length) {
      trimmerNoteEl.textContent =
        `${formatRemovedCount(removedWords)}. Осталась одна спокойная мысль без отчётов и извинений.`;
    } else {
      const noteTail = lastStruckFeedback ? ` ${lastStruckFeedback}` : '';
      trimmerNoteEl.textContent = `${formatRemovedCount(removedWords)}.${noteTail}`;
    }
  }

  function renderTrimmer() {
    if (!trimmerClausesEl) return;
    trimmerClausesEl.textContent = '';

    if (trimmerCustomBox) {
      trimmerCustomBox.hidden = activeScenario !== 'custom';
    }

    if (activeScenario === 'custom') {
      parseCustomPhrase(customPhraseInput ? customPhraseInput.value : '');
      customSegments.forEach((seg) => {
        if (seg.type === 'plain') {
          const span = document.createElement('span');
          span.className = customTokenCount === struckSet.size ? 'trimmer-core' : 'trimmer-plain-chunk';
          span.textContent = seg.text;
          trimmerClausesEl.appendChild(span);
        } else {
          const isStruck = struckSet.has(seg.tokenIdx);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `clause-btn${isStruck ? ' is-struck' : ''}`;
          btn.setAttribute('aria-pressed', isStruck ? 'true' : 'false');
          btn.textContent = seg.text;
          btn.addEventListener('click', () => {
            if (struckSet.has(seg.tokenIdx)) {
              struckSet.delete(seg.tokenIdx);
            } else {
              struckSet.add(seg.tokenIdx);
            }
            renderTrimmer();
          });
          trimmerClausesEl.appendChild(btn);
        }
      });
    } else {
      const sc = TRIM_SCENARIOS[activeScenario];
      sc.clauses.forEach((cl, idx) => {
        const isStruck = struckSet.has(idx);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `clause-btn${isStruck ? ' is-struck' : ''}`;
        btn.setAttribute('aria-pressed', isStruck ? 'true' : 'false');
        btn.textContent = cl.text;
        btn.addEventListener('click', () => {
          if (struckSet.has(idx)) {
            struckSet.delete(idx);
          } else {
            struckSet.add(idx);
            lastStruckFeedback = cl.feedback;
          }
          renderTrimmer();
        });
        trimmerClausesEl.appendChild(btn);
      });

      const coreSpan = document.createElement('span');
      coreSpan.className = 'trimmer-core';
      coreSpan.textContent = sc.core;
      trimmerClausesEl.appendChild(coreSpan);
    }

    updateTrimmerMetrics();
  }

  trimmerTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const next = tab.dataset.scenario === 'custom' ? 'custom' : Number(tab.dataset.scenario);
      activeScenario = next;
      struckSet = new Set();
      lastStruckFeedback = '';
      trimmerTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      renderTrimmer();
    });
  });

  if (customPhraseInput) {
    customPhraseInput.addEventListener('input', () => {
      struckSet = new Set();
      renderTrimmer();
    });
  }

  if (trimSlider) {
    trimSlider.addEventListener('input', () => {
      const count = Number(trimSlider.value);
      struckSet = new Set();
      for (let i = 0; i < count; i += 1) {
        struckSet.add(i);
      }
      if (activeScenario !== 'custom' && count > 0) {
        lastStruckFeedback = TRIM_SCENARIOS[activeScenario].clauses[count - 1].feedback;
      } else {
        lastStruckFeedback = '';
      }
      renderTrimmer();
    });
  }

  if (trimStepBtn) {
    trimStepBtn.addEventListener('click', () => {
      const total = activeScenario === 'custom'
        ? customTokenCount
        : TRIM_SCENARIOS[activeScenario].clauses.length;
      for (let i = 0; i < total; i += 1) {
        if (!struckSet.has(i)) {
          struckSet.add(i);
          if (activeScenario !== 'custom') {
            lastStruckFeedback = TRIM_SCENARIOS[activeScenario].clauses[i].feedback;
          }
          break;
        }
      }
      renderTrimmer();
    });
  }

  if (trimResetBtn) {
    trimResetBtn.addEventListener('click', () => {
      struckSet = new Set();
      lastStruckFeedback = '';
      renderTrimmer();
    });
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && window.isSecureContext) {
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

  if (trimCopyBtn) {
    let copyTimer = null;
    trimCopyBtn.addEventListener('click', async () => {
      const clean = getCleanPhrase();
      if (!clean) return;
      try {
        await copyTextSafe(clean);
        trimCopyBtn.textContent = 'Фраза скопирована';
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          trimCopyBtn.textContent = 'Скопировать чистую фразу';
        }, 2000);
      } catch (_) {}
    });
  }

  if (trimSendBtn) {
    trimSendBtn.addEventListener('click', () => {
      const clean = getCleanPhrase();
      if (!clean) return;
      upsertContextTag('trimmer', `Моя фраза без оправданий: «${clean}»`);
      scrollToElement(document.getElementById('exit'));
    });
  }

  renderTrimmer();

  /* ── 5. Zone 3: Doorway Threshold Simulator («Девочка на пороге») ── */
  const DOOR_ACTS = [
    {
      title: 'Акт 1 из 3: опека у двери',
      prompt:
        'Открывается дверь. На пороге стоит сотрудница опеки с маленькой девочкой, которая смотрит настороженно. Это ты сама, просто в детстве. Теперь нет мамы, папы и подружек, которые решают за тебя. Ответственность за неё передали в твои руки. Что ты скажешь ей первой фразой?',
      choiceA: 'Подожди пока в коридоре, я доделаю срочные дела',
      openA: 0.12,
      feedbackA:
        'Привычка снова оставляет тебя ждать за порогом, пока ты закрываешь чужие списки. Безопасность начинается с простого обещания не бросать себя.',
      choiceB: 'Заходи. Я всегда буду на твоей стороне',
      openB: 0.55
    },
    {
      title: 'Акт 2 из 3: чем накормить',
      prompt:
        'Время обеда. Почти все взрослые женщины отвечают одинаково: надо покормить ребёнка чем-то полезным, сварить суп. Подвох в том, что у неё раньше вообще никто не спрашивал, чего хочет она.',
      choiceA: 'Сварить полезный суп, как положено',
      openA: 0.42,
      feedbackA:
        'Полезный суп звучит правильно, только он снова вырос из слова «надо». Если один раз она выберет чипсы и шоколадку, катастрофы не случится. Зато она впервые окажется услышанной.',
      choiceB: 'Спросить прямо: чего хочешь ты прямо сейчас?',
      openB: 0.78
    },
    {
      title: 'Акт 3 из 3: звонок из садика',
      prompt:
        'Ребёнок пошёл в детский сад. Посреди дня звонит воспитательница: «Ваша девочка укусила мальчика, срочно приходите разбираться». Как реагируешь в первую секунду?',
      choiceA: 'Сразу отчитаю её при всех, чтобы перед взрослыми не было стыдно',
      openA: 0.50,
      feedbackA:
        'Снова выбираешь чужой взгляд вместо защиты своей границы. Разбираться, кто прав и кто виноват, спокойно пойдёте домой. Сначала за неё надо встать стеной.',
      choiceB: 'Сначала встать перед ней стеной, вопросы задам уже дома',
      openB: 1.0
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

  let currentAct = 0;

  function setDoorOpen(openRatio, unlocked) {
    if (!doorChamber) return;
    doorChamber.style.setProperty('--door-open', String(openRatio));
    doorChamber.dataset.doorState = unlocked ? 'unlocked' : 'locked';
  }

  function renderDoorAct(idx, showFeedback) {
    currentAct = idx;
    const act = DOOR_ACTS[idx];
    if (!act) return;

    doorActPips.forEach((pip, i) => {
      pip.classList.toggle('is-done', i < idx);
      pip.classList.toggle('is-active', i === idx);
    });

    if (doorActTitle) doorActTitle.textContent = act.title;
    if (doorActPrompt) {
      doorActPrompt.textContent = act.prompt;
      doorActPrompt.hidden = false;
    }
    if (doorChoiceA) doorChoiceA.textContent = act.choiceA;
    if (doorChoiceB) doorChoiceB.textContent = act.choiceB;

    if (doorChoices) doorChoices.hidden = false;
    if (doorFinale) doorFinale.hidden = true;
    if (doorFeedback) {
      doorFeedback.hidden = !showFeedback;
      if (!showFeedback) doorFeedback.textContent = '';
    }
  }

  if (doorChoiceA) {
    doorChoiceA.addEventListener('click', () => {
      const act = DOOR_ACTS[currentAct];
      setDoorOpen(act.openA, false);
      if (doorFeedback) {
        doorFeedback.textContent = act.feedbackA;
        doorFeedback.hidden = false;
      }
    });
  }

  if (doorChoiceB) {
    doorChoiceB.addEventListener('click', () => {
      const act = DOOR_ACTS[currentAct];
      if (currentAct < DOOR_ACTS.length - 1) {
        setDoorOpen(act.openB, false);
        renderDoorAct(currentAct + 1, false);
      } else {
        setDoorOpen(act.openB, true);
        doorActPips.forEach((pip) => {
          pip.classList.remove('is-active');
          pip.classList.add('is-done');
        });
        if (doorActTitle) doorActTitle.textContent = 'Порог пройден: ты встала на свою сторону';
        if (doorActPrompt) doorActPrompt.hidden = true;
        if (doorChoices) doorChoices.hidden = true;
        if (doorFeedback) doorFeedback.hidden = true;
        if (doorFinale) doorFinale.hidden = false;
      }
    });
  }

  if (doorApplyBtn) {
    doorApplyBtn.addEventListener('click', () => {
      upsertContextTag('door', 'Девочка на пороге: сначала встаю на свою сторону');
      scrollToElement(document.getElementById('exit'));
    });
  }

  if (doorReplayBtn) {
    doorReplayBtn.addEventListener('click', () => {
      setDoorOpen(0.28, false);
      renderDoorAct(0, false);
    });
  }

  /* ── 6. Zone 4: Program Stages & Voice Card ── */
  const stageRows = document.querySelectorAll('.stage-row');
  stageRows.forEach((row) => {
    const btn = row.querySelector('.stage-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      stageRows.forEach((other) => {
        const isCurrent = other === row;
        other.classList.toggle('is-active', isCurrent);
        const otherBtn = other.querySelector('.stage-btn');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', isCurrent ? 'true' : 'false');
      });
    });
  });

  const voiceToggle = document.getElementById('voiceToggle');
  const voiceDrawer = document.getElementById('voiceDrawer');
  if (voiceToggle && voiceDrawer) {
    voiceToggle.addEventListener('click', () => {
      const nextOpen = voiceDrawer.hidden;
      voiceDrawer.hidden = !nextOpen;
      voiceToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });
  }

  /* ── 7. Zone 5: Stateful Pre-Registration Draft Form ── */
  const DRAFT_KEY = 'val_v6_draft';
  const preForm = document.getElementById('preForm');
  const fName = document.getElementById('fName');
  const fContact = document.getElementById('fContact');
  const formError = document.getElementById('formError');
  const formDone = document.getElementById('formDone');
  const formDoneHeadline = document.getElementById('formDoneHeadline');
  const formDoneTemplate = document.getElementById('formDoneTemplate');
  const copyDraftBtn = document.getElementById('copyDraftBtn');
  const tgDirectLink = document.getElementById('tgDirectLink');
  const editDraftBtn = document.getElementById('editDraftBtn');

  let savedDraft = null;

  function buildDraftTemplateText(draft) {
    const titleName = TITLE_MODES[activeTitleIdx].name;
    const focus = draft.note && draft.note.trim() ? draft.note.trim() : 'пока без уточнения';
    return `Привет, Валерия. Хочу в ближайший поток группы «${titleName}». Меня зовут ${draft.name}, контакт: ${draft.contact}. Мой фокус: ${focus}.`;
  }

  function refreshDoneDraftView() {
    if (!savedDraft || !formDone || formDone.hidden) return;
    if (formDoneHeadline) {
      formDoneHeadline.textContent = `${savedDraft.name}, черновик заявки сохранён для контакта ${savedDraft.contact}.`;
    }
    if (formDoneTemplate) {
      formDoneTemplate.textContent = buildDraftTemplateText(savedDraft);
    }
  }

  function showFormDone(draft) {
    savedDraft = draft;
    if (preForm) preForm.hidden = true;
    if (formDone) formDone.hidden = false;
    if (formError) formError.hidden = true;
    refreshDoneDraftView();

    if (tgDirectLink && preForm) {
      const handle = (preForm.dataset.tgHandle || '').trim().replace(/^@/, '');
      if (handle) {
        tgDirectLink.href = `https://t.me/${encodeURIComponent(handle)}`;
        tgDirectLink.hidden = false;
      } else {
        tgDirectLink.hidden = true;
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
        tags: Array.from(contextTags.entries())
      };

      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch (_) {}

      showFormDone(draft);
    });
  }

  if (copyDraftBtn) {
    let draftCopyTimer = null;
    copyDraftBtn.addEventListener('click', async () => {
      if (!savedDraft) return;
      try {
        await copyTextSafe(buildDraftTemplateText(savedDraft));
        copyDraftBtn.textContent = 'Текст заявки скопирован';
        clearTimeout(draftCopyTimer);
        draftCopyTimer = setTimeout(() => {
          copyDraftBtn.textContent = 'Скопировать текст заявки';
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

  // Restore saved draft & apply initial title mode
  try {
    const rawDraft = localStorage.getItem(DRAFT_KEY);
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
              contextTags.set(k, v);
            }
          });
          syncContextStrip();
        }
        showFormDone(parsed);
      }
    }
  } catch (_) {}

  applyTitleMode(initTitleIdx, false);
})();
