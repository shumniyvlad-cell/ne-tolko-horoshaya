/* ==========================================================================
   Редакционная хореография v4 (ноль reflow, 60–120fps, чистый GPU):
   1. Sticky 210vh кино-переход на первом экране (До -> После по скроллу)
   2. Кинетическая подсветка вопроса Валерии по словам
   3. Лёгкий параллакс журнальных разворотов + раскрытие кадра «Девочка на пороге»
   4. Тихий переключатель 3 названий (01 / 02 / 03)
   5. Редакционная самопроверка (5 сцен)
   6. Зачёркивание чужих правил -> свои ценности
   7. Диалог «Девочка на пороге» (3 шага)
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- 1. TITLE VARIANTS (01 / 02 / 03) ---------- */
  const VARIANTS = [
    { html: 'Не только<br><span class="em-serif">хорошая</span>', plain: 'Не только <span class="em-serif">хорошая</span>', doc: 'Не только хорошая — Валерия Валь' },
    { html: 'На своей<br><span class="em-serif">стороне</span>', plain: 'На своей <span class="em-serif">стороне</span>', doc: 'На своей стороне — Валерия Валь' },
    { html: 'Тебе<br><span class="em-serif">можно</span>', plain: 'Тебе <span class="em-serif">можно</span>', doc: 'Тебе можно — Валерия Валь' }
  ];

  const heroTitle = document.getElementById('heroTitle');
  const finalTitle = document.getElementById('finalTitle');

  document.querySelectorAll('.title-index button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = VARIANTS[Number(btn.dataset.v)] || VARIANTS[0];
      document.querySelectorAll('.title-index button').forEach((b) => b.classList.remove('is-on'));
      btn.classList.add('is-on');
      heroTitle.innerHTML = v.html;
      finalTitle.innerHTML = v.plain;
      document.title = v.doc;
    });
  });

  /* ---------- 2. SCROLL CHOREOGRAPHY (SINGLE RAF LOOP, ZERO REFLOW) ---------- */
  const heroTrack = document.getElementById('heroTrack');
  const heroAfter = document.getElementById('heroAfter');
  const heroStateText = document.getElementById('heroStateText');
  const heroCue = document.getElementById('heroCue');
  const doorImg = document.getElementById('doorImg');
  const parallaxImgs = Array.from(document.querySelectorAll('[data-parallax]'));
  const siteNav = document.getElementById('siteNav');
  const darkSecs = Array.from(document.querySelectorAll('.dark-sec, .door-sec'));

  const kqEl = document.getElementById('kqText');
  const italicWords = new Set(['решила,', 'хорошей', 'девочки?']);
  const kqWords = [];
  if (kqEl) {
    kqEl.innerHTML = kqEl.dataset.text
      .split(' ')
      .map((w) => `<span class="kq-w${italicWords.has(w) ? ' it' : ''}">${w}</span>`)
      .join(' ');
    kqWords.push(...kqEl.querySelectorAll('.kq-w'));
  }

  let lastHeroPhase = 0;
  let ticking = false;

  function onScrollFrame() {
    ticking = false;
    const vh = window.innerHeight;

    // Adaptive header color over dark cinema sections
    if (siteNav) {
      const probeY = window.scrollY + 42;
      let overDark = false;
      for (const s of darkSecs) {
        if (probeY >= s.offsetTop && probeY < s.offsetTop + s.offsetHeight) {
          overDark = true;
          break;
        }
      }
      siteNav.classList.toggle('is-light', overDark);
    }

    // 1. Sticky Hero cinema crossfade (pure GPU opacity)
    if (heroTrack && heroAfter) {
      const rect = heroTrack.getBoundingClientRect();
      const travel = heroTrack.offsetHeight - vh;
      const p = travel > 0 ? Math.max(0, Math.min(1, -rect.top / travel)) : 0;
      heroAfter.style.opacity = p.toFixed(3);

      const phase = p > 0.52 ? 1 : 0;
      if (phase !== lastHeroPhase) {
        lastHeroPhase = phase;
        heroStateText.textContent = phase
          ? '«На своей стороне. Без чужих правил.»'
          : '«У меня всё хорошо. Я сама справлюсь.»';
        heroCue.textContent = phase ? 'Дальше ↓' : 'Листай вниз ↓';
      }
    }

    // 2. Kinetic question reveal
    if (kqWords.length) {
      const r = kqEl.getBoundingClientRect();
      const kp = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (vh * 0.58)));
      const lit = Math.ceil(kp * kqWords.length);
      kqWords.forEach((w, i) => w.classList.toggle('on', i < lit));
    }

    // 3. Subtle magazine parallax on the 3 spreads
    if (window.innerWidth > 680) {
      parallaxImgs.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const centerOffset = (r.top + r.height / 2 - vh / 2) / vh;
        img.style.transform = `scale(1.08) translate3d(0, ${(centerOffset * -28).toFixed(1)}px, 0)`;
      });
    }

    // 4. Expanding cinema window on «Девочка на пороге»
    if (doorImg && window.innerWidth > 680) {
      const r = doorImg.getBoundingClientRect();
      const dp = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.85)));
      const sc = 0.9 + dp * 0.1;
      doorImg.style.transform = `scale(${sc.toFixed(4)})`;
    }
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  window.addEventListener('resize', onScrollFrame, { passive: true });
  onScrollFrame();

  /* ---------- 3. EDITORIAL SELF-CHECK (5 SCENES) ---------- */
  const QUESTIONS = [
    {
      scene: 'Ситуация I · Работа',
      title: 'На тебя тихо повесили чужую задачу сверху, без доплаты и согласования.',
      options: [
        { txt: 'Промолчу и сделаю вечером, чтобы не портить отношения в команде.', type: 'auto', f: 18 },
        { txt: 'Возьму на себя, но внутри буду злиться и думать: «почему опять я?»', type: 'ceil', f: 16 },
        { txt: 'Откажу резко и холодно, а потом полвечера буду переживать, не перегнула ли.', type: 'armor', f: 14 }
      ]
    },
    {
      scene: 'Ситуация II · Дом и быт',
      title: 'Ты выжата после тяжёлой недели, дома бардак, а сил на уборку нет.',
      options: [
        { txt: 'Буду убираться ночью — неловко просить помощь или вызывать клининг.', type: 'auto', f: 18 },
        { txt: 'Могу оплатить помощницу, но всё равно слышу в голове «хорошая жена справится сама».', type: 'ceil', f: 16 },
        { txt: 'Раздражаюсь на домашних и хожу с каменным лицом, вместо того чтобы прямо сказать.', type: 'armor', f: 14 }
      ]
    },
    {
      scene: 'Ситуация III · Деньги',
      title: 'Нужно назвать новую, более высокую цену за свою работу или попросить прибавку.',
      options: [
        { txt: 'Оставлю старую цену — лишь бы клиент или руководитель не обиделись.', type: 'auto', f: 18 },
        { txt: 'Назову цифру, но сразу начну оправдываться и предлагать скидку или бонусы.', type: 'ceil', f: 16 },
        { txt: 'Назову жёстко, как будто защищаюсь перед судом, заранее ожидая отказ.', type: 'armor', f: 13 }
      ]
    },
    {
      scene: 'Ситуация IV · Границы',
      title: 'Знакомая или родственница отпустила неприятную колкость «по-дружески».',
      options: [
        { txt: 'Улыбнусь и переведу тему, а идеальный ответ придумаю через два дня в душе.', type: 'auto', f: 18 },
        { txt: 'Проглочу, потому что «умная женщина выше этого».', type: 'ceil', f: 16 },
        { txt: 'С чужими сразу поставлю на место, а если это мама или близкие — снова промолчу.', type: 'armor', f: 15 }
      ]
    },
    {
      scene: 'Ситуация V · Обычный вторник',
      title: 'Снаружи всё прилично, но подруга спрашивает: «Чего ты сама сейчас хочешь?»',
      options: [
        { txt: 'Ловлю ступор: я точно знаю, что нужно семье и работе, а про себя не уверена.', type: 'auto', f: 18 },
        { txt: 'Хочу больше воздуха, денег и свободы, но будто жду чьего-то разрешения.', type: 'ceil', f: 16 },
        { txt: 'Хочу, чтобы от меня отстали и можно было наконец снять броню.', type: 'armor', f: 14 }
      ]
    }
  ];

  const RESULTS = {
    auto: {
      title: 'Терпение на автопилоте',
      body: 'Ты привыкла быть удобной, мудрой и незаметной со своими желаниями. Окружающим с тобой легко, а тебе самой всё теснее. В группе возвращаем тебе право слышать собственные «хочу» и перестаём путать терпение с нормой.'
    },
    ceil: {
      title: 'Успешная без права на злость',
      body: 'У тебя есть опора, мозги и доход, но ты давишь свою здоровую агрессию. Без неё тяжело спокойно называть высокую цену, просить помощь и жить на своих условиях. На четвёртом этапе мы легализуем эту энергию — и она начинает работать на тебя.'
    },
    armor: {
      title: 'Броня снаружи, удобная дома',
      body: 'Ты умеешь защищаться в мире, но чаще делаешь это из напряжения «ударю первой», а рядом с близкими снова включаешь хорошую девочку. В группе собираем две половины в одну спокойную опору, без войны и отката назад.'
    }
  };

  let qi = 0, fSum = 0;
  let sc = { auto: 0, ceil: 0, armor: 0 };
  const edQuiz = document.getElementById('edQuiz');
  const edResult = document.getElementById('edResult');
  const qScene = document.getElementById('qScene');
  const qCount = document.getElementById('qCount');
  const qTitle = document.getElementById('qTitle');
  const qOpts = document.getElementById('qOpts');

  function renderQ() {
    const q = QUESTIONS[qi];
    qScene.textContent = q.scene;
    qCount.textContent = `0${qi + 1} / 0${QUESTIONS.length}`;
    qTitle.textContent = q.title;
    qOpts.innerHTML = '';
    q.options.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ed-opt';
      b.innerHTML = `<span class="ed-opt__num">0${i + 1}</span><span class="ed-opt__txt">${o.txt}</span><span class="ed-opt__arr">→</span>`;
      b.addEventListener('click', () => {
        sc[o.type] += 1;
        fSum += o.f;
        qi += 1;
        if (qi < QUESTIONS.length) renderQ();
        else showRes();
      });
      qOpts.appendChild(b);
    });
  }

  function showRes() {
    const top = Object.entries(sc).sort((a, b) => b[1] - a[1])[0][0];
    const r = RESULTS[top];
    const f = Math.max(66, Math.min(92, fSum));
    const s = 100 - f;
    document.getElementById('rRatio').innerHTML = `${f} / ${s}<small>Удобная роль / Своя сила</small>`;
    document.getElementById('rTitle').textContent = r.title;
    document.getElementById('rBody').textContent = r.body;
    edQuiz.style.display = 'none';
    edResult.classList.add('is-on');
  }

  document.getElementById('qReset').addEventListener('click', () => {
    qi = 0; fSum = 0; sc = { auto: 0, ceil: 0, armor: 0 };
    edResult.classList.remove('is-on');
    edQuiz.style.display = 'block';
    renderQ();
  });
  renderQ();

  /* ---------- 4. STRIKETHROUGH RULES ---------- */
  document.querySelectorAll('.strike-row').forEach((row) => {
    row.addEventListener('click', () => {
      const on = row.classList.toggle('is-struck');
      row.querySelector('.strike-row__cue').textContent = on ? 'Вернуть ↺' : 'Сменить →';
    });
  });

  /* ---------- 5. «ДЕВОЧКА НА ПОРОГЕ» DIALOGUE ---------- */
  const DOOR = [
    {
      title: 'На пороге женщина из опеки, а рядом маленькая ты.',
      ctx: 'Вышел указ: детей из неудобных семей передают в хорошие руки. Ребёнок напуган, ты сама в шоке. Женщина уходит — теперь ты отвечаешь за эту девочку сама. Что скажешь первой фразой?',
      choices: [
        {
          txt: '«Проходи. У нас тут порядок: веди себя хорошо и слушайся, тогда всё будет отлично».',
          reply: 'Опять условия. Первая базовая потребность — безопасность без условий. Единственная рабочая фраза на этом пороге: «Я всегда буду на твоей стороне и никогда тебя не обижу».'
        },
        {
          txt: '«Проходи. Я всегда буду на твоей стороне и больше никому не дам тебя обидеть».',
          reply: 'С этого обещания начинается терапия. Женщина из опеки закрыла дверь: нет мамы, папы и чужих оценок. С этой секунды ты сама определяешь свою жизнь.'
        }
      ]
    },
    {
      title: 'Девочка освоилась и проголодалась. Чем кормим?',
      ctx: 'На кухне есть продукты на суп, кашу и салат. Но рядом лежат чипсы и шоколадка. Что сделаешь?',
      choices: [
        {
          txt: '«Сварю нормальный полезный суп — ребёнку нужно правильное питание, чипсы вредно».',
          reply: 'На этом вопросе сыпется девять из десяти. Её всю жизнь кормили «полезным» и «нужным», и ни разу не спросили, чего хочет она сама. Она не будет есть чипсы круглосуточно, но один раз услышать «а чего ты хочешь?» меняет всё.'
        },
        {
          txt: '«Сяду напротив и впервые спрошу: а чего ты сама сейчас хочешь?»',
          reply: 'Точно. Даже если выберет чипсы с шоколадкой — один раз ничего страшного не случится. Зато она впервые в жизни поймёт, что её собственные желания вообще имеют значение.'
        }
      ]
    },
    {
      title: 'Звонит воспитательница: «Ваша девочка укусила мальчика».',
      ctx: 'Ты приходишь в садик. Воспитательница ждёт извинений. Девочка смотрит на тебя. Твой первый шаг?',
      choices: [
        {
          txt: '«Извинюсь перед воспитательницей и сразу спрошу у девочки: зачем ты так сделала?»',
          reply: 'Ты только что нарушила обещание из первого шага. Не надо устраивать допрос при посторонних. Сначала защити её и закрой разговор с садиком, а разбираться будете потом дома вдвоём.'
        },
        {
          txt: '«Сначала встану на сторону девочки и закрою разговор, а выяснять детали будем дома».',
          reply: 'В яблочко. Это и есть навык границ: сначала защищаешь себя, потом калибруешь, перегнула или нет. Поначалу получается чуть резко — это нормально, границы качаются как мышца в зале.'
        }
      ]
    }
  ];

  let di = 0;
  const dTitle = document.getElementById('dTitle');
  const dCtx = document.getElementById('dCtx');
  const dChoices = document.getElementById('dChoices');
  const dReply = document.getElementById('dReply');
  const dReplyTxt = document.getElementById('dReplyTxt');
  const dNext = document.getElementById('dNext');
  const dRail = document.querySelectorAll('#doorRail .door-step');

  function renderDoor() {
    const s = DOOR[di];
    dTitle.textContent = s.title;
    dCtx.textContent = s.ctx;
    dChoices.innerHTML = '';
    dReply.classList.remove('is-on');
    dRail.forEach((el, i) => {
      el.classList.toggle('is-on', i === di);
      el.classList.toggle('is-done', i < di);
    });
    s.choices.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'door-choice';
      b.innerHTML = `<span>${ch.txt}</span><span>→</span>`;
      b.addEventListener('click', () => {
        dChoices.querySelectorAll('.door-choice').forEach((x) => { x.disabled = true; });
        b.classList.add('is-picked');
        dReplyTxt.textContent = ch.reply;
        dNext.innerHTML = di < DOOR.length - 1 ? 'Следующий шаг <span>→</span>' : 'Пройти заново <span>↺</span>';
        dReply.classList.add('is-on');
      });
      dChoices.appendChild(b);
    });
  }

  dNext.addEventListener('click', () => {
    di = di < DOOR.length - 1 ? di + 1 : 0;
    renderDoor();
  });
  renderDoor();

  /* ---------- 6. DRAFT FORM ---------- */
  const preForm = document.getElementById('preForm');
  const formDone = document.getElementById('formDone');
  const formDoneTitle = document.getElementById('formDoneTitle');

  preForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('fName').value.trim();
    formDoneTitle.textContent = name ? `${name}, контакт сохранён.` : 'Контакт сохранён.';
    preForm.style.display = 'none';
    formDone.classList.add('is-on');
  });
})();
