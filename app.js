/* ==========================================================================
   Интерактив v3 (100% GPU, ноль reflow, 60–120fps на любом экране):
   1. Переключатель 3 названий в черновой полосе
   2. Живой GPU-морф на первом экране: «Удобная хорошая» <-> «Не только хорошая»
      (только opacity + transform — никаких подвисаний!)
   3. Лёгкий 3D-наклон карточек за курсором
   4. Индикатор баланса в шапке + кинетический вопрос Валерии по скроллу
   5. Живой мини-тест (5 бытовых сцен)
   6. Переворот «Чужое правило <-> Своя ценность»
   7. Симулятор «Девочка на пороге» (3 шага)
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- 1. DRAFT TITLE VARIANTS ---------- */
  const VARIANTS = [
    {
      titleHtml: 'Не только<br>хорошая',
      titlePlain: 'Не только хорошая',
      docTitle: 'Не только хорошая — группа Валерии Валь',
      lead: 'Месячная группа в Telegram с клиническим психологом и судебным экспертом Валерией Валь. Для женщин 30+ с карьерой и доходом, которым стало тесно в роли удобной и правильной.'
    },
    {
      titleHtml: 'На своей<br>стороне',
      titlePlain: 'На своей стороне',
      docTitle: 'На своей стороне — группа Валерии Валь',
      lead: 'Месячное сопровождение в Telegram с клиническим психологом Валерией Валь. Как перестать обслуживать чужие правила, подружиться со своей теневой стороной и спокойно держать границы.'
    },
    {
      titleHtml: 'Тебе<br>можно',
      titlePlain: 'Тебе можно',
      docTitle: 'Тебе можно — группа Валерии Валь',
      lead: 'Месячная группа Валерии Валь для женщин 30+, у которых снаружи всё прилично, а внутри живёт запрет на здоровую злость, большие деньги и жизнь на своих условиях.'
    }
  ];

  const heroTitle = document.getElementById('heroTitle');
  const heroLead = document.getElementById('heroLead');
  const finalTitle = document.getElementById('finalTitle');

  document.querySelectorAll('.draft-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = VARIANTS[Number(btn.dataset.variant)] || VARIANTS[0];
      document.querySelectorAll('.draft-pill').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      heroTitle.innerHTML = v.titleHtml;
      heroLead.textContent = v.lead;
      finalTitle.textContent = v.titlePlain;
      document.title = v.docTitle;
    });
  });

  /* ---------- 2. ZERO-LAG GPU HERO MORPH (OPACITY ONLY, NO REFLOW!) ---------- */
  const morphRange = document.getElementById('morphRange');
  const morphPct = document.getElementById('morphPct');
  const morphCaption = document.getElementById('morphCaption');
  const morphTabs = document.querySelectorAll('.morph-tab');
  const realLayer = document.getElementById('heroImgReal');
  const heroStage = document.getElementById('heroStage');
  const stagePill = document.getElementById('stagePill');
  const stagePillTag = document.getElementById('stagePillTag');
  const stagePillText = document.getElementById('stagePillText');
  const stageBadge = document.getElementById('stageBadge');

  const CAPTIONS = [
    'Снаружи всё идеально: аккуратные папки, вежливая улыбка, «я сама справлюсь». Внутри тесно, как в узкой нише.',
    'Граница сдвигается: чужие ожидания перестают управлять твоим днём, появляется воздух и право выбирать.',
    'Не только хорошая: ум и тепло остаются, а чужие папки уходят со стола. Спокойная опора, свои деньги и своя жизнь.'
  ];

  const PILLS = [
    { tag: 'Режим «хорошей девочки»', text: '«Неудобно отказывать. Потерплю и сделаю сама»', real: false },
    { tag: 'Точка сдвига', text: '«Стоп. Чьи правила я сейчас вообще выполняю?»', real: true },
    { tag: 'На своей стороне', text: '«Мне так удобно. Моя цена и мои условия — вот такие»', real: true }
  ];

  let targetV = 0.0;
  let currentV = 0.0;
  let lastIdx = -1;
  let rafId = null;

  function applyMorphVisual(v) {
    // Pure GPU opacity change — zero layout recalculation!
    realLayer.style.opacity = v.toFixed(3);
    morphPct.textContent = `${Math.round(v * 100)}%`;

    const idx = v < 0.3 ? 0 : v > 0.7 ? 2 : 1;
    if (idx !== lastIdx) {
      lastIdx = idx;
      morphCaption.textContent = CAPTIONS[idx];
      stagePillTag.textContent = PILLS[idx].tag;
      stagePillText.textContent = PILLS[idx].text;
      stagePill.classList.toggle('is-real', PILLS[idx].real);
      stageBadge.textContent = idx === 0 ? 'До · Удобная' : idx === 2 ? 'После · Свободная' : 'Переход';
      morphTabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    }
  }

  function stepMorph() {
    currentV += (targetV - currentV) * 0.18;
    if (Math.abs(targetV - currentV) < 0.002) {
      currentV = targetV;
      applyMorphVisual(currentV);
      rafId = null;
      return;
    }
    applyMorphVisual(currentV);
    rafId = requestAnimationFrame(stepMorph);
  }

  function setMorphTarget(v01) {
    targetV = Math.max(0, Math.min(1, v01));
    if (!rafId) rafId = requestAnimationFrame(stepMorph);
  }

  morphRange.addEventListener('input', () => {
    setMorphTarget(Number(morphRange.value) / 100);
  });

  morphTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = Number(btn.dataset.open);
      morphRange.value = Math.round(v * 100);
      setMorphTarget(v);
    });
  });

  // Start crisp at 0% ("good girl" state), let user glide smoothly to 100%
  applyMorphVisual(0);

  /* ---------- 3. SUBTLE 3D TILT ON TYPE CARDS ---------- */
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 4.5).toFixed(2)}deg) rotateY(${(x * 4.5).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  /* ---------- 4. SCROLL BALANCE METER + KINETIC QUOTE ---------- */
  const header = document.getElementById('siteHeader');
  const headerCta = document.getElementById('headerCta');
  const meterLeft = document.getElementById('meterLeft');
  const meterRight = document.getElementById('meterRight');
  const meterFill = document.getElementById('meterFill');
  const darkSections = Array.from(document.querySelectorAll('[data-header="dark"]'));

  const kqEl = document.getElementById('kqText');
  const emWords = new Set(['хорошей', 'девочки?', 'решила,']);
  const kqWords = [];
  if (kqEl) {
    const words = kqEl.dataset.text.split(' ');
    kqEl.innerHTML = words
      .map((w) => `<span class="${emWords.has(w) ? 'kq-word is-em' : 'kq-word'}">${w}</span>`)
      .join(' ');
    kqWords.push(...kqEl.querySelectorAll('.kq-word'));
  }

  let scrollTicking = false;
  function handleScroll() {
    scrollTicking = false;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docH > 0 ? Math.max(0, Math.min(1, window.scrollY / docH)) : 0;

    const shadow = Math.round(12 + progress * 38);
    const facade = 100 - shadow;
    meterLeft.textContent = `Удобная ${facade}%`;
    meterRight.textContent = shadow >= 50 ? 'Баланс 50%' : `Своя ${shadow}%`;
    meterFill.style.transform = `scaleX(${(shadow / 100).toFixed(3)})`;

    const probeY = window.scrollY + 110;
    let isDark = false;
    for (const sec of darkSections) {
      if (probeY >= sec.offsetTop && probeY < sec.offsetTop + sec.offsetHeight) {
        isDark = true;
        break;
      }
    }
    header.classList.toggle('is-dark', isDark);
    headerCta.classList.toggle('btn--sage', isDark);
    headerCta.classList.toggle('btn--primary', !isDark);

    if (kqWords.length) {
      const rect = kqEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const kp = Math.max(0, Math.min(1, (vh * 0.88 - rect.top) / (vh * 0.52)));
      const litCount = Math.ceil(kp * kqWords.length);
      kqWords.forEach((w, idx) => w.classList.toggle('is-lit', idx < litCount));
    }
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(handleScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', handleScroll, { passive: true });
  handleScroll();

  /* ---------- 5. MINI-TEST (5 REAL SCENES) ---------- */
  const QUESTIONS = [
    {
      scene: 'Ситуация 1 · Работа',
      title: 'На тебя тихо повесили чужую задачу сверху, без доплаты и согласования.',
      options: [
        { letter: 'А', text: 'Промолчу и сделаю вечером, чтобы не портить отношения в команде.', type: 'auto', facade: 18 },
        { letter: 'Б', text: 'Возьму на себя, но внутри буду злиться и думать: «почему опять я?»', type: 'ceil', facade: 15 },
        { letter: 'В', text: 'Откажу резко и холодно, а потом полвечера буду переживать, не перегнула ли.', type: 'armor', facade: 12 }
      ]
    },
    {
      scene: 'Ситуация 2 · Дом и быт',
      title: 'Ты выжата после тяжёлой недели, дома бардак, а сил на уборку нет.',
      options: [
        { letter: 'А', text: 'Буду убираться ночью — неловко просить помощь или вызывать клининг.', type: 'auto', facade: 18 },
        { letter: 'Б', text: 'Могу оплатить помощницу, но всё равно слышу в голове «хорошая жена справится сама».', type: 'ceil', facade: 16 },
        { letter: 'В', text: 'Раздражаюсь на домашних и хожу с каменным лицом, вместо того чтобы прямо сказать.', type: 'armor', facade: 14 }
      ]
    },
    {
      scene: 'Ситуация 3 · Деньги',
      title: 'Нужно назвать новую, более высокую цену за свою работу или попросить прибавку.',
      options: [
        { letter: 'А', text: 'Оставлю старую цену — лишь бы клиент или руководитель не обиделись.', type: 'auto', facade: 18 },
        { letter: 'Б', text: 'Назову цифру, но сразу начну оправдываться и предлагать скидку или бонусы.', type: 'ceil', facade: 16 },
        { letter: 'В', text: 'Назову жёстко, как будто защищаюсь перед судом, заранее ожидая отказ.', type: 'armor', facade: 12 }
      ]
    },
    {
      scene: 'Ситуация 4 · Границы',
      title: 'Знакомая или родственница отпустила неприятную колкость в твой адрес «по-дружески».',
      options: [
        { letter: 'А', text: 'Улыбнусь и переведу тему, а идеальный ответ придумаю через два дня в душе.', type: 'auto', facade: 18 },
        { letter: 'Б', text: 'Проглочу, потому что «умная женщина выше этого».', type: 'ceil', facade: 16 },
        { letter: 'В', text: 'С чужими сразу поставлю на место, а если это мама или близкие — снова промолчу.', type: 'armor', facade: 15 }
      ]
    },
    {
      scene: 'Ситуация 5 · Обычный вторник',
      title: 'Снаружи у тебя всё прилично, но подруга спрашивает: «Чего ты сама сейчас хочешь?»',
      options: [
        { letter: 'А', text: 'Ловлю ступор: я точно знаю, что нужно семье и работе, а про себя не уверена.', type: 'auto', facade: 18 },
        { letter: 'Б', text: 'Хочу больше воздуха, денег и свободы, но будто жду чьего-то разрешения.', type: 'ceil', facade: 16 },
        { letter: 'В', text: 'Хочу, чтобы от меня отстали и можно было наконец снять броню.', type: 'armor', facade: 14 }
      ]
    }
  ];

  const RESULTS = {
    auto: {
      badge: 'Сценарий 01 · Терпение на автопилоте',
      title: 'Хорошая девочка за рулём',
      body: 'Ты привыкла быть удобной, мудрой и незаметной со своими желаниями. Окружающим с тобой легко, а тебе самой всё теснее. В группе начинаем с простого: возвращаем тебе право слышать собственные «хочу» и перестаём путать терпение с нормой.'
    },
    ceil: {
      badge: 'Сценарий 02 · Успешная без права на злость',
      title: 'Потолок из чужих правил',
      body: 'У тебя уже есть опора, мозги и доход, но ты давишь свою здоровую агрессию. А без неё тяжело спокойно называть высокую цену, просить помощь и жить на своих условиях. На 4-м этапе мы легализуем эту энергию — и она начинает работать на твои деньги и свободу.'
    },
    armor: {
      badge: 'Сценарий 03 · Броня снаружи, удобная дома',
      title: 'Двойная смена',
      body: 'Ты умеешь защищаться в мире, но чаще делаешь это из напряжения «ударю первой», а рядом с близкими снова включаешь хорошую девочку. В группе мы собираем две половины в одну целую опору: чтобы границы стояли спокойно, без войны и без отката назад.'
    }
  };

  let qIdx = 0;
  let scores = { auto: 0, ceil: 0, armor: 0 };
  let facadeSum = 0;

  const testQuiz = document.getElementById('testQuiz');
  const testResult = document.getElementById('testResult');
  const testStepLabel = document.getElementById('testStepLabel');
  const testBarFill = document.getElementById('testBarFill');
  const testScene = document.getElementById('testScene');
  const testTitle = document.getElementById('testTitle');
  const testOptions = document.getElementById('testOptions');

  function renderQuestion() {
    const q = QUESTIONS[qIdx];
    testStepLabel.textContent = `0${qIdx + 1} / 0${QUESTIONS.length}`;
    testBarFill.style.width = `${((qIdx + 1) / QUESTIONS.length) * 100}%`;
    testScene.textContent = q.scene;
    testTitle.textContent = q.title;
    testOptions.innerHTML = '';

    q.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'test-opt';
      btn.innerHTML = `<span class="test-opt__letter">${opt.letter}</span><span>${opt.text}</span>`;
      btn.addEventListener('click', () => {
        scores[opt.type] += 1;
        facadeSum += opt.facade;
        qIdx += 1;
        if (qIdx < QUESTIONS.length) renderQuestion();
        else showTestResult();
      });
      testOptions.appendChild(btn);
    });
  }

  function showTestResult() {
    const topType = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
    const r = RESULTS[topType];
    const facadePct = Math.max(64, Math.min(92, facadeSum));
    const shadowPct = 100 - facadePct;

    document.getElementById('resBadge').textContent = r.badge;
    document.getElementById('resTitle').textContent = r.title;
    document.getElementById('resFacadeLbl').textContent = `Удобная ${facadePct}%`;
    document.getElementById('resShadowLbl').textContent = `Своя сила ${shadowPct}%`;
    document.getElementById('resFacadeBar').style.width = `${facadePct}%`;
    document.getElementById('resShadowBar').style.width = `${shadowPct}%`;
    document.getElementById('resBody').textContent = r.body;

    testQuiz.style.display = 'none';
    testResult.classList.add('is-visible');
  }

  document.getElementById('testRestart').addEventListener('click', () => {
    qIdx = 0;
    scores = { auto: 0, ceil: 0, armor: 0 };
    facadeSum = 0;
    testResult.classList.remove('is-visible');
    testQuiz.style.display = 'block';
    renderQuestion();
  });
  renderQuestion();

  /* ---------- 6. RULES <-> VALUES ---------- */
  document.querySelectorAll('.rule-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.querySelector('.rule-card__tag').textContent = flipped ? 'Своя ценность' : 'Чужое правило';
      card.querySelector('.rule-card__action').textContent = flipped ? 'Вернуть правило ↺' : 'Нажми, чтобы сменить ↻';
      card.querySelector('.rule-card__text').textContent = flipped ? card.dataset.val : card.dataset.rule;
      card.querySelector('.rule-card__note').textContent = flipped ? card.dataset.vnote : card.dataset.rnote;
    });
  });

  /* ---------- 7. SIMULATOR "ДЕВОЧКА НА ПОРОГЕ" ---------- */
  const SIM_STEPS = [
    {
      kicker: 'Шаг 1 из 3 · Порог',
      scene: 'На пороге стоит женщина из опеки, а рядом маленькая ты.',
      context: 'Вышел указ: детей из неудобных семей передают в хорошие руки. Ребёнок напуган, ты сама в шоке. Женщина уходит — теперь ты отвечаешь за эту девочку сама. Что скажешь ей первой фразой?',
      choices: [
        {
          text: '«Не бойся, проходи. У нас тут порядок: веди себя хорошо и слушайся, тогда всё будет отлично».',
          feedback: 'Опять условия. Первая базовая потребность — безопасность без условий. Единственная рабочая фраза на этом пороге: «Я всегда буду на твоей стороне и никогда тебя не обижу».'
        },
        {
          text: '«Проходи. Я всегда буду на твоей стороне и больше никому не дам тебя обидеть».',
          feedback: 'Вот с этого обещания начинается терапия. Женщина из опеки закрыла дверь: нет мамы, папы и чужих оценок. С этой секунды ты сама определяешь свою жизнь.'
        }
      ]
    },
    {
      kicker: 'Шаг 2 из 3 · Кухня',
      scene: 'Девочка освоилась и проголодалась. Чем будешь её кормить?',
      context: 'На кухне есть продукты на суп, кашу и салат. Но рядом лежат чипсы и шоколадка. Какое решение примешь?',
      choices: [
        {
          text: '«Сварю нормальный полезный суп — ребёнку нужно правильное питание, чипсы вредно».',
          feedback: 'На этом вопросе сыпется большинство. Её всю жизнь кормили «полезным» и «нужным», и ни разу не спросили, чего хочет она сама. Она не будет есть чипсы круглосуточно, но один раз услышать «а чего ты хочешь?» меняет всё.'
        },
        {
          text: '«Сяду напротив и впервые спрошу: а чего ты сейчас сама хочешь на самом деле?»',
          feedback: 'Точно. Даже если она выберет чипсы с шоколадкой — один раз ничего страшного не случится. Зато она впервые в жизни поймёт, что её собственные желания вообще имеют значение.'
        }
      ]
    },
    {
      kicker: 'Шаг 3 из 3 · Звонок из садика',
      scene: 'Звонит воспитательница: «Приходите разбираться, ваша девочка укусила мальчика».',
      context: 'Ты приходишь в садик. Воспитательница недовольна и ждёт извинений. Девочка смотрит на тебя. Твой первый шаг?',
      choices: [
        {
          text: '«Извинюсь перед воспитательницей и сразу спрошу у девочки: зачем ты так сделала, это нехорошо».',
          feedback: 'Ты только что нарушила обещание из первого шага. Не надо устраивать допрос при посторонних. Сначала защити её и закрой разговор с садиком, а разбираться будете потом дома вдвоём.'
        },
        {
          text: '«Сначала встану на сторону девочки и закрою разговор с воспитательницей, а выяснять детали будем потом дома».',
          feedback: 'В яблочко. Это и есть навык границ: сначала защищаешь себя, а потом спокойно калибруешь, перегнула или нет. Поначалу получается чуть резко — это нормально, границы качаются как мышца в зале.'
        }
      ]
    }
  ];

  let simIdx = 0;
  const doorBanner = document.getElementById('doorBanner');
  const simKicker = document.getElementById('simKicker');
  const simScene = document.getElementById('simScene');
  const simContext = document.getElementById('simContext');
  const simChoices = document.getElementById('simChoices');
  const simFeedback = document.getElementById('simFeedback');
  const simFeedbackText = document.getElementById('simFeedbackText');
  const simNext = document.getElementById('simNext');
  const simRailItems = document.querySelectorAll('[data-sim-rail]');

  function renderSim() {
    const step = SIM_STEPS[simIdx];
    doorBanner.dataset.step = String(simIdx);
    simKicker.textContent = step.kicker;
    simScene.textContent = step.scene;
    simContext.textContent = step.context;
    simChoices.innerHTML = '';
    simFeedback.classList.remove('is-visible');

    simRailItems.forEach((el, i) => {
      el.classList.toggle('is-active', i === simIdx);
      el.classList.toggle('is-done', i < simIdx);
    });

    step.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sim-choice';
      btn.textContent = ch.text;
      btn.addEventListener('click', () => {
        simChoices.querySelectorAll('.sim-choice').forEach((b) => { b.disabled = true; });
        btn.classList.add('is-picked');
        simFeedbackText.textContent = ch.feedback;
        simNext.textContent = simIdx < SIM_STEPS.length - 1 ? 'Следующий шаг →' : 'Пройти упражнение заново ↺';
        simFeedback.classList.add('is-visible');
      });
      simChoices.appendChild(btn);
    });
  }

  simNext.addEventListener('click', () => {
    simIdx = simIdx < SIM_STEPS.length - 1 ? simIdx + 1 : 0;
    renderSim();
  });
  renderSim();

  /* ---------- 8. DRAFT FORM ---------- */
  const preForm = document.getElementById('preForm');
  const formDone = document.getElementById('formDone');
  const formDoneTitle = document.getElementById('formDoneTitle');

  preForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('fName').value.trim();
    formDoneTitle.textContent = name
      ? `${name}, контакт сохранён (режим черновика).`
      : 'Контакт сохранён (режим черновика).';
    preForm.style.display = 'none';
    formDone.classList.add('is-visible');
  });
})();
