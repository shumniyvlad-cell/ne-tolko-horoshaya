(() => {
  'use strict';

  /* ── 1. Header scroll state ── */
  const topNav = document.getElementById('topNav');
  function syncNav() {
    if (!topNav) return;
    topNav.classList.toggle('is-scrolled', window.scrollY > 36);
  }
  window.addEventListener('scroll', syncNav, { passive: true });
  syncNav();

  /* ── 2. Hero: click state toggle + scroll opacity crossfade + 3-title switcher ── */
  const heroTrack = document.getElementById('heroTrack');
  const btnGood = document.getElementById('btnGood');
  const btnReal = document.getElementById('btnReal');
  const heroTitle = document.getElementById('heroTitle');
  const titleTabs = document.querySelectorAll('.title-tab');

  const HERO_TITLES = [
    'Ты стала удобной<br>до <em>неприличия</em>.',
    'Днём ты решаешь чужие дела.<br>Вечером <em>нет сил на себя</em>.',
    'Пора перестать оправдываться<br>и <em>встать на свою сторону</em>.'
  ];

  let manualProgress = null;
  let scrubTimer = null;

  function setHeroProgress(p) {
    if (!heroTrack) return;
    const clamped = Math.max(0, Math.min(1, p));
    heroTrack.style.setProperty('--p', clamped.toFixed(4));
    const isReal = clamped >= 0.5;
    if (btnGood) btnGood.classList.toggle('is-active', !isReal);
    if (btnReal) btnReal.classList.toggle('is-active', isReal);
  }

  function updateHeroFromScroll() {
    if (!heroTrack) return;
    if (window.innerWidth <= 720) {
      if (manualProgress === null) setHeroProgress(0);
      return;
    }
    const rect = heroTrack.getBoundingClientRect();
    const maxScroll = heroTrack.offsetHeight - window.innerHeight;
    if (maxScroll <= 0) return;

    const raw = -rect.top / maxScroll;
    if (window.scrollY < 16 && manualProgress !== null) {
      return;
    }
    if (window.scrollY >= 24) {
      manualProgress = null;
    }
    heroTrack.classList.add('is-scrubbing');
    clearTimeout(scrubTimer);
    scrubTimer = setTimeout(() => heroTrack.classList.remove('is-scrubbing'), 140);
    setHeroProgress(raw);
  }

  window.addEventListener('scroll', updateHeroFromScroll, { passive: true });
  window.addEventListener('resize', updateHeroFromScroll, { passive: true });

  if (btnGood) {
    btnGood.addEventListener('click', () => {
      manualProgress = 0;
      heroTrack.classList.remove('is-scrubbing');
      setHeroProgress(0);
    });
  }
  if (btnReal) {
    btnReal.addEventListener('click', () => {
      manualProgress = 1;
      heroTrack.classList.remove('is-scrubbing');
      setHeroProgress(1);
    });
  }

  titleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.title || 0);
      titleTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      if (!heroTitle) return;
      heroTitle.classList.add('is-switching');
      setTimeout(() => {
        heroTitle.innerHTML = HERO_TITLES[idx] || HERO_TITLES[0];
        heroTitle.classList.remove('is-switching');
      }, 170);
    });
  });

  /* ── 3. Kinetic quotes ── */
  const QUOTES = [
    {
      html: '«Мне даже не нужно кричать — я просто <em>улыбаюсь</em> и беру на себя ещё одну чужую задачу».',
      tag: 'Привычка нравиться ценой собственной спины'
    },
    {
      html: '«Стыдно лежать днём с книгой, пока в квартире осталась хоть одна <em>невымытая кружка</em>».',
      tag: 'Право на отдых только после полного истощения'
    },
    {
      html: '«Когда мне плохо, я начинаю <em>утешать того</em>, кто вообще-то обидел меня».',
      tag: 'Сглаживание углов вместо защиты себя'
    },
    {
      html: '«Проще сделать самой за пятнадцать минут, чем просить и <em>чувствовать себя должной</em>».',
      tag: 'Броня гиперответственности и одиночества'
    },
    {
      html: '«Мне тридцать пять, и я вдруг поняла, что всю жизнь сверяюсь с <em>невидимым контролёром</em>».',
      tag: 'Выход из чужих ожиданий к собственной жизни'
    }
  ];

  let kqIndex = 0;
  const kqText = document.getElementById('kqText');
  const kqTag = document.getElementById('kqTag');
  const kqCount = document.getElementById('kqCount');
  const kqNext = document.getElementById('kqNext');

  if (kqNext && kqText && kqTag && kqCount) {
    kqNext.addEventListener('click', () => {
      kqIndex = (kqIndex + 1) % QUOTES.length;
      kqText.classList.add('is-fading');
      setTimeout(() => {
        kqText.innerHTML = QUOTES[kqIndex].html;
        kqTag.textContent = QUOTES[kqIndex].tag;
        kqCount.textContent = `0${kqIndex + 1} / 0${QUOTES.length}`;
        kqText.classList.remove('is-fading');
      }, 220);
    });
  }

  /* ── 4. 5-question quiz ── */
  const QUESTIONS = [
    {
      q: 'Коллега или близкий человек просит тебя о срочной услуге, хотя у тебя уже нет сил и планов полон вечер.',
      a: [
        { k: 'A', t: 'Соглашаюсь сразу — мне проще перетерпеть усталость, чем видеть чужое недовольство.', s: 'good' },
        { k: 'B', t: 'Беру на себя и ещё проверяю потом: «всё ли в порядке, я всё успела?»', s: 'iron' },
        { k: 'C', t: 'Отказываю спокойно, но потом два часа прокручиваю оправдания в голове.', s: 'lost' }
      ]
    },
    {
      q: 'Что чаще всего происходит, когда ты остаёшься наедине с собой в свободный выходной?',
      a: [
        { k: 'A', t: 'Начинаю искать, кому помочь или что разобрать — просто лежать неловко.', s: 'good' },
        { k: 'B', t: 'Составляю список задач на неделю вперёд, иначе тревога не отпускает.', s: 'iron' },
        { k: 'C', t: 'Ловлю странную пустоту: вроде время есть, а чего хочется самой — непонятно.', s: 'lost' }
      ]
    },
    {
      q: 'Как ты реагируешь, если кто-то переходит твои границы или говорит обидную шутку?',
      a: [
        { k: 'A', t: 'Смеюсь вместе со всеми, чтобы не прослыть душной или слишком ранимой.', s: 'good' },
        { k: 'B', t: 'Леденею, закрываюсь броней и делаю вид, что мне абсолютно всё равно.', s: 'iron' },
        { k: 'C', t: 'Нахожу точный ответ только ночью в душе, через шесть часов после разговора.', s: 'lost' }
      ]
    },
    {
      q: 'Какая мысль звучит в твоей голове чаще всего перед важным решением для себя?',
      a: [
        { k: 'A', t: '«А что скажут родители, партнёр или близкие? Не задену ли я кого?»', s: 'good' },
        { k: 'B', t: '«Выдержу ли я это одна без чьей-либо помощи? На других надеяться нельзя».', s: 'iron' },
        { k: 'C', t: '«Может, мне вообще этого не нужно — всё ведь и так прилично устроено».', s: 'lost' }
      ]
    },
    {
      q: 'Какой результат после месяца бережной работы со специалистом ощущался бы как глоток воздуха?',
      a: [
        { k: 'A', t: 'Говорить «нет» твёрдо, тепло и не проваливаться после этого в чувство вины.', s: 'good' },
        { k: 'B', t: 'Снять броню вечного контроля и позволить себе опираться на живых людей.', s: 'iron' },
        { k: 'C', t: 'Снова слышать свои живые желания и злость и не бояться за них стоять.', s: 'lost' }
      ]
    }
  ];

  const RESULTS = {
    good: {
      title: 'Режим «Удобная до потери дыхания»',
      desc: 'Ты привыкла мерить свою ценность тем, насколько спокойно и удобно всем вокруг тебя. В группе мы разбираем страх отвержения и учимся возвращать себе голос без конфликтов ради конфликтов и без вечного самопожертвования.'
    },
    iron: {
      title: 'Броня «Выдержу всё сама»',
      desc: 'За твоей силой и собранностью скрывается старый запрет просить и уставать. На группе мы не ломаем твой стержень — мы учим отличать реальную ответственность от тревожного контроля, от которого садится батарейка.'
    },
    lost: {
      title: 'Сценарий «Жизнь за стеклом»',
      desc: 'Внешне всё благополучно, но внутри давно приглушён звук собственных желаний, злости и радости. На 3-й и 4-й неделе через практику «Девочка на пороге» мы возвращаем контакт с той живой частью, которой пришлось замолчать.'
    }
  };

  let qIdx = 0;
  const score = { good: 0, iron: 0, lost: 0 };
  const quizStepLabel = document.getElementById('quizStepLabel');
  const quizBar = document.getElementById('quizBar');
  const quizQ = document.getElementById('quizQ');
  const quizChoices = document.getElementById('quizChoices');
  const quizBody = document.getElementById('quizBody');
  const quizRes = document.getElementById('quizRes');
  const resTitle = document.getElementById('resTitle');
  const resDesc = document.getElementById('resDesc');
  const quizReset = document.getElementById('quizReset');

  function renderQuiz() {
    if (!quizQ || !quizChoices || !quizStepLabel || !quizBar) return;
    if (qIdx >= QUESTIONS.length) {
      let best = 'good';
      Object.keys(score).forEach((k) => {
        if (score[k] > score[best]) best = k;
      });
      if (quizBody) quizBody.style.display = 'none';
      if (quizRes) quizRes.classList.add('is-show');
      if (resTitle) resTitle.textContent = RESULTS[best].title;
      if (resDesc) resDesc.textContent = RESULTS[best].desc;
      quizStepLabel.textContent = 'Готово · твой фокус';
      quizBar.style.width = '100%';
      return;
    }

    const item = QUESTIONS[qIdx];
    quizStepLabel.textContent = `Вопрос ${qIdx + 1} из ${QUESTIONS.length}`;
    quizBar.style.width = `${((qIdx + 1) / QUESTIONS.length) * 100}%`;
    quizQ.textContent = item.q;
    quizChoices.innerHTML = '';

    item.a.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-choice';
      btn.innerHTML = `<strong>${opt.k}</strong><span>${opt.t}</span>`;
      btn.addEventListener('click', () => {
        score[opt.s] += 1;
        qIdx += 1;
        renderQuiz();
      });
      quizChoices.appendChild(btn);
    });
  }

  if (quizReset) {
    quizReset.addEventListener('click', () => {
      qIdx = 0;
      score.good = 0;
      score.iron = 0;
      score.lost = 0;
      if (quizBody) quizBody.style.display = 'block';
      if (quizRes) quizRes.classList.remove('is-show');
      renderQuiz();
    });
  }
  renderQuiz();

  /* ── 5. Strikethrough quiet bans ── */
  const strikeRows = document.querySelectorAll('.strike-row');
  const strikeCounter = document.getElementById('strikeCounter');
  function syncStrikes() {
    const count = document.querySelectorAll('.strike-row.is-struck').length;
    if (strikeCounter) {
      strikeCounter.textContent = `Разобрано ${count} из ${strikeRows.length} запретов`;
    }
  }
  strikeRows.forEach((row) => {
    row.addEventListener('click', () => {
      row.classList.toggle('is-struck');
      syncStrikes();
    });
  });

  /* ── 6. "Girl at the door" 3-step dialogue ── */
  const DOOR_STEPS = [
    {
      who: 'Внутренний страж · привычная защита',
      quote: '«Стой там. Если тебя услышат — будет скандал, слёзы или нас снова назовут неблагодарной».',
      note: 'С этого начинается работа: мы видим, как забота о безопасности превратилась в тюрьму, где живая часть тебя всё время остаётся снаружи.'
    },
    {
      who: 'Шаг второй · честный вопрос к себе',
      quote: '«Чего ты на самом деле хочешь прямо сейчас, когда рядом больше никому ничего не должна доказывать?»',
      note: 'В безопасном круге женщин впервые можно произнести вслух злость, усталость и желание жить своей жизнью без оценивающих взглядов.'
    },
    {
      who: 'Шаг третий · возвращение домой',
      quote: '«Я больше тебя не прячу. Мы обе поместимся в этой жизни — и спокойная, и настоящая».',
      note: 'Здесь складывается новая опора: исчезает вечный внутренний спор между "надо" и "хочу", появляются тёплые и твёрдые границы.'
    }
  ];

  const doorSteps = document.querySelectorAll('.door-step');
  const doorWho = document.getElementById('doorWho');
  const doorQuote = document.getElementById('doorQuote');
  const doorNote = document.getElementById('doorNote');

  doorSteps.forEach((step) => {
    step.addEventListener('click', () => {
      const idx = Number(step.dataset.door || 0);
      const data = DOOR_STEPS[idx] || DOOR_STEPS[0];
      doorSteps.forEach((s) => s.classList.toggle('is-active', s === step));
      if (doorWho) doorWho.textContent = data.who;
      if (doorQuote) doorQuote.textContent = data.quote;
      if (doorNote) doorNote.textContent = data.note;
    });
  });

  /* ── 7. Pre-registration draft form ── */
  const preForm = document.getElementById('preForm');
  const formDone = document.getElementById('formDone');
  if (preForm && formDone) {
    preForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = (document.getElementById('fName')?.value || '').trim();
      const contactVal = (document.getElementById('fContact')?.value || '').trim();
      if (!nameVal || !contactVal) return;
      preForm.style.display = 'none';
      formDone.textContent = `${nameVal}, заявка сохранена в черновик предзаписи (${contactVal}). Как только Валерия откроет набор потока, мы свяжемся с тобой первыми.`;
      formDone.classList.add('is-show');
    });
  }
})();
