/* 핏계산소 계산 로직 (의존성 0, 모든 계산은 브라우저 안에서만). */
(function () {
  'use strict';

  var ACTIVITY = {
    sedentary: { k: 1.2, label: '거의 운동 안 함' },
    light: { k: 1.375, label: '가벼운 활동 (주 1~3회)' },
    moderate: { k: 1.55, label: '보통 활동 (주 3~5회)' },
    active: { k: 1.725, label: '활발한 활동 (주 6~7회)' },
    very: { k: 1.9, label: '매우 활발 (고강도 매일·육체노동)' }
  };

  var GOALS = {
    lose2: { pct: -0.20, label: '감량 (-20%)' },
    lose1: { pct: -0.10, label: '감량 (-10%)' },
    keep: { pct: 0, label: '체중 유지' },
    gain1: { pct: 0.10, label: '증량 (+10%)' },
    gain2: { pct: 0.20, label: '증량 (+20%)' }
  };

  var PROTEIN = {
    general: { lo: 0.8, hi: 1.0, label: '일반 건강 유지' },
    gym: { lo: 1.6, hi: 2.2, label: '근력 운동·벌크업' },
    diet: { lo: 1.6, hi: 2.4, label: '다이어트·체지방 감량' },
    senior: { lo: 1.0, hi: 1.2, label: '65세 이상 시니어' }
  };

  /* MET 평균 추정치 (Compendium of Physical Activities 유형 값 기준, 보통 강도) */
  var METS = {
    walk_slow: { met: 3.0, label: '천천히 걷기 (시속 4km)' },
    walk_fast: { met: 4.3, label: '빠르게 걷기 (시속 5.5~6km)' },
    jog: { met: 7.0, label: '조깅 (시속 8km)' },
    run: { met: 9.8, label: '달리기 (시속 10km)' },
    bike: { met: 6.8, label: '자전거 (보통 속도)' },
    hike: { met: 6.0, label: '등산·트레킹' },
    swim: { met: 5.8, label: '수영 (자유형 보통)' },
    weights: { met: 4.0, label: '웨이트 트레이닝 (중간 강도)' },
    jump: { met: 11.0, label: '줄넘기 (중간 속도)' },
    yoga: { met: 2.5, label: '요가·스트레칭' },
    badminton: { met: 5.5, label: '배드민턴' },
    soccer: { met: 7.0, label: '축구 (동호회 수준)' },
    dance: { met: 5.0, label: '댄스·줌바' },
    clean: { met: 3.3, label: '청소·집안일' }
  };

  var MIN_KCAL = { male: 1500, female: 1200 };

  function $(id) { return document.getElementById(id); }
  function num(v) {
    if (v === null || v === undefined) return NaN;
    var n = parseFloat(String(v).replace(/,/g, '').trim());
    return isFinite(n) ? n : NaN;
  }
  function fmt(n, d) {
    if (!isFinite(n)) return '-';
    return Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function setText(id, text) { var el = $(id); if (el) el.textContent = text; }
  function showAlert(id, message) {
    var el = $(id);
    if (!el) return;
    if (message) { el.textContent = message; el.hidden = false; }
    else { el.textContent = ''; el.hidden = true; }
  }

  /* 기초대사량: Mifflin-St Jeor */
  function calcBMR(sex, weightKg, heightCm, age) {
    var base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return sex === 'male' ? base + 5 : base - 161;
  }

  function calcTDEE(bmr, activityKey) {
    var a = ACTIVITY[activityKey] || ACTIVITY.sedentary;
    return bmr * a.k;
  }

  function calcTarget(tdee, goalKey, sex) {
    var g = GOALS[goalKey] || GOALS.keep;
    var raw = tdee * (1 + g.pct);
    var floor = MIN_KCAL[sex] || 1200;
    var applied = raw < floor;
    return { kcal: applied ? floor : raw, floored: applied, pct: g.pct };
  }

  function resolveProteinKey(proteinKey, goalKey) {
    if (proteinKey && proteinKey !== 'auto') return proteinKey;
    if (goalKey === 'lose1' || goalKey === 'lose2') return 'diet';
    if (goalKey === 'gain1' || goalKey === 'gain2') return 'gym';
    return 'general';
  }

  /* 탄단지: 단백질은 범위 중간값(g/kg), 지방은 목표 칼로리의 25%, 탄수는 나머지 */
  function calcMacros(targetKcal, weightKg, proteinKey, goalKey) {
    var key = resolveProteinKey(proteinKey, goalKey);
    var pr = PROTEIN[key] || PROTEIN.general;
    var proteinMid = (pr.lo + pr.hi) / 2;
    var proteinG = weightKg * proteinMid;
    var fatG = (targetKcal * 0.25) / 9;
    var remaining = targetKcal - proteinG * 4 - fatG * 9;
    var carbG = remaining > 0 ? remaining / 4 : 0;
    return {
      key: key, lo: weightKg * pr.lo, hi: weightKg * pr.hi,
      proteinG: proteinG, fatG: fatG, carbG: carbG, label: pr.label
    };
  }

  function renderMain() {
    if (!$('m-bmr')) return;
    var sex = $('m-sex').value;
    var age = num($('m-age').value);
    var height = num($('m-height').value);
    var weight = num($('m-weight').value);
    var activity = $('m-activity').value;
    var goal = $('m-goal').value;
    var proteinKey = $('m-protein') ? $('m-protein').value : 'auto';

    if (!(age >= 14 && age <= 100) || !(height >= 120 && height <= 230) || !(weight >= 30 && weight <= 250)) {
      showAlert('m-alert', '나이(14~100), 키(120~230cm), 체중(30~250kg)을 정확히 입력해 주세요.');
      ['m-bmr', 'm-tdee', 'm-target', 'm-protein-g', 'm-carb', 'm-fat', 'm-water', 'm-weekly'].forEach(function (id) { setText(id, '-'); });
      return;
    }
    showAlert('m-alert', '');

    var bmr = calcBMR(sex, weight, height, age);
    var tdee = calcTDEE(bmr, activity);
    var t = calcTarget(tdee, goal, sex);
    var m = calcMacros(t.kcal, weight, proteinKey, goal);
    var waterMl = Math.round((weight * 33) / 100) * 100;
    var weeklyKg = (t.pct * tdee * 7) / 7700;

    setText('m-bmr', fmt(bmr) + ' kcal');
    setText('m-tdee', fmt(tdee) + ' kcal');
    setText('m-target', fmt(t.kcal) + ' kcal');
    setText('m-protein-g', fmt(m.lo) + '~' + fmt(m.hi) + ' g');
    setText('m-carb', fmt(m.carbG) + ' g');
    setText('m-fat', fmt(m.fatG) + ' g');
    setText('m-water', fmt(waterMl) + ' mL');
    if (Math.abs(weeklyKg) < 0.005) setText('m-weekly', '체중 유지');
    else if (weeklyKg < 0) setText('m-weekly', '주 약 ' + fmt(Math.abs(weeklyKg), 2) + ' kg 감량');
    else setText('m-weekly', '주 약 ' + fmt(weeklyKg, 2) + ' kg 증량');

    var note = '단백질 기준: ' + m.label + ' (' + fmt(m.lo) + '~' + fmt(m.hi) + 'g/일 범위의 중간값을 탄단지에 반영)';
    if (t.floored) note += ' · 목표 칼로리가 최소 권장치(' + fmt(MIN_KCAL[sex]) + ' kcal)보다 낮아 최소값으로 보정했습니다.';
    setText('m-note', note);
  }

  var FOODS = [
    { id: 'p-eq-chicken', name: '닭가슴살', per100: 23 },
    { id: 'p-eq-egg', name: '삶은 계란 1개(50g)', per100: 12 },
    { id: 'p-eq-tofu', name: '두부', per100: 8 },
    { id: 'p-eq-yogurt', name: '그릭요거트', per100: 9 },
    { id: 'p-eq-milk', name: '우유 200mL', per100: 3.3 },
    { id: 'p-eq-protein', name: '프로틴 1스쿱(30g)', per100: 80 }
  ];

  function renderProtein() {
    if (!$('p-low')) return;
    var weight = num($('p-weight').value);
    var key = $('p-goal').value;
    if (!(weight >= 30 && weight <= 250)) {
      showAlert('p-alert', '체중을 30~250kg 사이로 입력해 주세요.');
      ['p-low', 'p-high', 'p-meal3', 'p-meal4'].forEach(function (id) { setText(id, '-'); });
      return;
    }
    showAlert('p-alert', '');
    var pr = PROTEIN[key] || PROTEIN.general;
    var lo = weight * pr.lo;
    var hi = weight * pr.hi;
    var mid = (lo + hi) / 2;
    setText('p-low', fmt(lo) + ' g');
    setText('p-high', fmt(hi) + ' g');
    setText('p-meal3', '한 끼 약 ' + fmt(mid / 3) + ' g (3끼)');
    setText('p-meal4', '한 끼 약 ' + fmt(mid / 4) + ' g (4끼)');
    FOODS.forEach(function (f) {
      var grams = (lo / f.per100) * 100;
      var text;
      if (f.id === 'p-eq-milk') text = '약 ' + fmt(grams / 200, 1) + '잔 (200mL씩)';
      else if (f.id === 'p-eq-egg') text = '약 ' + fmt(grams / 50, 1) + '개';
      else if (f.id === 'p-eq-protein') text = '약 ' + fmt(grams, 0) + ' g (스쿱 기준)';
      else text = '약 ' + fmt(grams) + ' g';
      setText(f.id, text);
    });
  }

  function bmiCategory(b) {
    if (b < 18.5) return { label: '저체중', cls: 'low' };
    if (b < 23) return { label: '정상 체중', cls: 'normal' };
    if (b < 25) return { label: '비만 전 단계', cls: 'over' };
    if (b < 30) return { label: '1단계 비만', cls: 'obese1' };
    if (b < 35) return { label: '2단계 비만', cls: 'obese2' };
    return { label: '3단계 비만', cls: 'obese3' };
  }

  function renderBMI() {
    if (!$('b-bmi')) return;
    var height = num($('b-height').value);
    var weight = num($('b-weight').value);
    if (!(height >= 120 && height <= 230) || !(weight >= 30 && weight <= 250)) {
      showAlert('b-alert', '키(120~230cm)와 체중(30~250kg)을 정확히 입력해 주세요.');
      ['b-bmi', 'b-cat', 'b-range'].forEach(function (id) { setText(id, '-'); });
      return;
    }
    showAlert('b-alert', '');
    var m = height / 100;
    var bmi = weight / (m * m);
    var cat = bmiCategory(bmi);
    var lo = 18.5 * m * m;
    var hi = 22.9 * m * m;
    setText('b-bmi', fmt(bmi, 1));
    setText('b-cat', cat.label);
    setText('b-range', fmt(lo, 1) + ' ~ ' + fmt(hi, 1) + ' kg');
  }

  function burnKcal(met, weightKg, minutes) {
    return (met * 3.5 * weightKg) / 200 * minutes;
  }

  function renderBurn() {
    if (!$('c-kcal')) return;
    var weight = num($('c-weight').value);
    var key = $('c-met').value;
    var min = num($('c-min').value);
    if (!(weight >= 30 && weight <= 250) || !(min > 0 && min <= 600)) {
      showAlert('c-alert', '체중(30~250kg)과 운동 시간(1~600분)을 정확히 입력해 주세요.');
      ['c-kcal', 'c-rice', 'c-fat', 'c-month'].forEach(function (id) { setText(id, '-'); });
      return;
    }
    showAlert('c-alert', '');
    var info = METS[key] || METS.walk_fast;
    var kcal = burnKcal(info.met, weight, min);
    setText('c-kcal', fmt(kcal) + ' kcal');
    setText('c-rice', '약 ' + fmt(kcal / 300, 1) + '공기');
    setText('c-fat', '약 ' + fmt((kcal / 7700) * 1000, 0) + ' g');
    setText('c-month', fmt(kcal * 30) + ' kcal');
  }

  function renderAll() {
    renderMain();
    renderProtein();
    renderBMI();
    renderBurn();
  }

  document.addEventListener('input', renderAll);
  document.addEventListener('change', renderAll);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderAll);
  else renderAll();

  window.FitCalc = {
    ACTIVITY: ACTIVITY, GOALS: GOALS, PROTEIN: PROTEIN, METS: METS,
    calcBMR: calcBMR, calcTDEE: calcTDEE, calcTarget: calcTarget,
    calcMacros: calcMacros, burnKcal: burnKcal, bmiCategory: bmiCategory
  };
})();
