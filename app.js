/* ==========================================================================
   Интерактив для сайта Валерии Валь:
   1. Переключатель 3 вариантов названия в черновой панели
   2. Живой разлом (Split-Curtain) на первом экране с drag/touch + автодыханием
   3. Баланс «Фасад 88% / Тень 12% → 50% / 50%» в шапке от прокрутки
   4. Кинетическая подсветка вопроса Валерии при прокрутке
   5. Живой мини-тест (5 сцен -> тип + шкала перекоса)
   6. Переворот карточек «Чужое правило ↔ Своя ценность»
   7. Симулятор упражнения «Девочка на пороге» (3 шага с разборами Валерии)
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- 1. DRAFT TITLE VARIANTS ---------- */
  const VARIANTS = [
    {
      titleHtml: 'Не только<br>хорошая',
      titlePlain: 'Не только хорошая',
      docTitle: 'Не только хорошая — группа Валерии Валь',
      lead: 'Месячное сопровождение с клиническим психологом и судебным экспертом Валерией Валь. Для женщин 30+ с работой и доходом, которым стало тесно в роли удобной и правильной.'
    },
    {
      titleHtml: 'На своей<br>стороне',
      titlePlain: 'На своей стороне',
      docTitle: 'На своей стороне — группа Валерии Валь',
      lead: 'Месячная группа в Telegram с клиническим психологом Валерией Валь. Как перестать обслуживать чужие правила, подружиться со своей теневой стороной и спокойно защищать свои границы.'
    },
    {
      titleHtml: 'Тебе<br>можно',
      titlePlain: 'Тебе можно',
      docTitle: 'Тебе можно — группа Валерии Валь',
      lead: 'Месячное сопровождение с Валерией Валь для женщин 30+, у которых снаружи всё прилично, а внутри живёт запрет на злость, свои деньги и жизнь на своих условиях.'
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

  /* ---------- 2. HERO SPLIT-CURTAIN ---------- */
  const hero = document.getElementById('hero');
  const stage = document.getElementById('heroStage');
  const handle = document.getElementById('heroHandle');

  let splitPct = 56;
  let dragging = false;
  let interacted = false;

  function setSplit(pct) {
    splitPct = Math.max(14, Math.min(86, pct));
    hero.style.setProperty('--split', splitPct.toFixed(2) + '%');
  }

  function clientXToPct(clientX) {
    const rect = stage.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 100;
  }

  function startDrag(e) {
    dragging = true;
    interacted = true;
    hero.classList.add('is-dragging', 'has-interacted');
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    setSplit(clientXToPct(cx));
  }

  function moveDrag(e) {
    if (!dragging) return;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    setSplit(clientXToPct(cx));
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    hero.classList.remove('is-dragging');
  }

  handle.addEventListener('mousedown', startDrag);
  handle.addEventListener('touchstart', startDrag, { passive: true });
  window.addEventListener('mousemove', moveDrag);
  window.addEventListener('touchmove', moveDrag, { passive: true });
  window.addEventListener('mouseup', endDrag);
  window.addEventListener('touchend', endDrag);

  // Subtle hover response on desktop when not clicking links/buttons
  stage.addEventListener('mousemove', (e) => {
    if (dragging || window.innerWidth < 721) return;
    if (e.target.closest('a, button')) return;
    const targetPct = clientXToPct(e.clientX);
    if (targetPct > 36 && targetPct < 84) {
      interacted = true;
      hero.classList.add('has-interacted');
      setSplit(splitPct + (targetPct - splitPct) * 0.14);
    }
  });

  // Gentle breathing motion before user touches the curtain
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let breathStart = performance.now();
  function breathLoop(now) {
    if (!interacted && !reduceMotion) {
      const t = (now - breathStart) / 1000;
      setSplit(56 + Math.sin(t * 0.85) * 6);
      requestAnimationFrame(breathLoop);
    }
  }
  if (!reduceMotion) requestAnimationFrame(breathLoop);

  /* ---------- 3. SCROLL-DRIVEN BALANCE METER & HEADER THEME ---------- */
  const header = document.getElementById('siteHeader');
  const meterLeft = document.getElementById('meterLeft');
  const meterRight = document.getElementById('meterRight');
  const meterFill = document.getElementById('meterFill');
  const darkSections = Array.from(document.querySelectorAll('[data-header="dark"]'));

  /* ---------- 4. KINETIC QUOTE SETUP ---------- */
  const kqEl = document.getElementById('kqText');
  const emWords = new Set(['хорошей', 'девочки?', 'решила,']);
  const kqWords = [];
  if (kqEl) {
    const words = kqEl.dataset.text.split(' ');
    kqEl.innerHTML = words
      .map((w) => {
        const cls = emWords.has(w) ? 'kq-word is-em' : 'kq-word';
        return `<span class="${cls}">${w}</span>`;
      })
      .join(' ');
    kqWords.push(...kqEl.querySelectorAll('.kq-word'));
  }

  function onScroll() {
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docH > 0 ? Math.max(0, Math.min(1, window.scrollY / docH)) : 0;

    // Balance shifts from 88/12 -> 50/50
    const shadow = Math.round(12 + progress * 38);
    const facade = 100 - shadow;
    meterLeft.textContent = `Фасад ${facade}%`;
    meterRight.textContent = shadow >= 50 ? 'Баланс 50%' : `Тень ${shadow}%`;
    meterFill.style.width = `${shadow}%`;

    // Adaptive header dark/light depending on section under header
    const probeY = window.scrollY + 110;
    let isDark = false;
    for (const sec of darkSections) {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      if (probeY >= top && probeY < bottom) {
        isDark = true;
        break;
      }
    }
    header.classList.toggle('is-dark', isDark);

    // Kinetic quote word reveal
    if (kqWords.length && !reduceMotion) {
      const rect = kqEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const kp = Math.max(0, Math.min(1, (vh * 0.85 - rect.top) / (vh * 0.55)));
      const litCount = Math.ceil(kp * kqWords.length);
      kqWords.forEach((w, idx) => {
        w.classList.toggle('is-lit', idx < litCount);
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- REVEAL ON INTERSECTION ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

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
        if (qIdx < QUESTIONS.length) {
          renderQuestion();
        } else {
          showTestResult();
        }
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
    document.getElementById('resFacadeLbl').textContent = `Фасад ${facadePct}%`;
    document.getElementById('resShadowLbl').textContent = `Тень ${shadowPct}%`;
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

  /* ---------- 6. RULES <-> VALUES CARDS ---------- */
  document.querySelectorAll('.rule-card').forEach((card) => {
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('is-flipped');
      card.querySelector('.rule-card__tag').textContent = flipped ? 'Своя ценность' : 'Чужое правило';
      card.querySelector('.rule-card__action').textContent = flipped ? 'Вернуть правило ↺' : 'Нажми, чтобы сменить ↻';
      card.querySelector('.rule-card__text').textContent = flipped ? card.dataset.val : card.dataset.rule;
      card.querySelector('.rule-card__note').textContent = flipped ? card.dataset.vnote : card.dataset.rnote;
    });
  });

  /* ---------- 7. SIMULATOR "GIRL AT THE DOOR" ---------- */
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
        simChoices.querySelectorAll('.sim-choice').forEach((b) => {
          b.disabled = true;
        });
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
