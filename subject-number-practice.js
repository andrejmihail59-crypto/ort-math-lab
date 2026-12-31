(() => {
  'use strict';
  const { addQuestion } = window.AGARTUU_SUBJECT_CONTENT;
  const format = value => String(Number(value.toFixed(8))).replace('-', '−').replace('.', ',');
  function family(subject, topic, key, build) {
    for (let i = 0; i < 24; i++) {
      const [question, answer, wrong, rule, level] = build(i);
      addQuestion(subject, topic, subject + '-number-' + key + '-' + (i + 1), [
        question, format(answer), wrong.map(format), rule + ' Жооп: ' + format(answer) + '.', level
      ]);
    }
  }

  family('math', 'Катыш жана пропорция', 'ratio', i => {
    const parts = i + 3, a = 2 + i % 4, b = a + 3;
    return [`${parts * (a + b)} санын ${a}:${b} катышында бөл. Чоң бөлүгүн тап.`,
      parts * b, [parts * a, parts * b + 3, parts + b], `Бир үлүш ${parts}. Чоң бөлүк ${parts} × ${b}.`];
  });
  family('math', 'Теңдемелер системасы', 'system', i => {
    const x = 8 + i, y = 3 + i % 5;
    return [`x+y=${x + y}, 2x−y=${2 * x - y}. Системада x канча?`,
      x, [y, x + 2, x - 1], 'Эки теңдемени кош. 3x = оң жактардын суммасы.'];
  });
  family('math', 'Функциялардын композициясы', 'composition', i => {
    const t = 3 + i, a = 2 + i % 4, b = 1 + i % 5;
    return [`f(x)=${a}x, g(x)=x²−${b}. f(g(${t})) канча?`,
      a * (t * t - b), [a * t * t - b, (a * t) ** 2 - b, a * (t * t + b)],
      `Ички g мааниси ${t}²−${b}; аны ${a}га көбөйт.`];
  });
  family('math', 'Орточо сан, медиана жана мода', 'mean', i => {
    const x = 9 + i, gap = 2 + i % 4;
    return [`${x - gap}, ${x + gap}, ${x - 1}, ${x + 5} маанилеринин арифметикалык орточосу?`,
      x + 1, [x, x + 2, x + 5], 'Төрт маанинин суммасын төрткө бөл.'];
  });
  family('math', 'Түз сызыктын теңдемеси', 'slope', i => {
    const k = 2 + i % 5, x = 2 + i, delta = 2 + i % 3, y = 3 + i;
    return [`(${x}; ${y}) жана (${x + delta}; ${y + k * delta}) чекиттери аркылуу өткөн сызыктын жантаюусу канча?`,
      k, [k * delta, k + 1, -k], `Δy/Δx=(${k * delta})/${delta}.`];
  });
  family('math', 'Окшош үч бурчтуктар', 'similarity', i => {
    const m = 6 + i, k = 2 + i % 4;
    return [`Окшош эки үч бурчтуктун жактары 1:${k} катышында. Кичинесинин аянты ${m} см². Чоңунун аянты (см²)?`,
      m * k * k, [m * k, m * (k + 1), m * k * k + k], `Аянттардын катышы ${k}². ${m} × ${k}².`];
  });
  family('math', 'Геометриялык прогрессия', 'geometric', i => {
    const a = 6 + i, q = 2 + i % 4, n = 3 + i % 3;
    return [`Геометриялык прогрессияда b₁=${a}, q=${q}. ${n}-мүчө канча?`,
      a * q ** (n - 1), [a * q ** n, a + q * (n - 1), a * q ** (n - 2)], `bₙ=b₁qⁿ⁻¹: ${a} × ${q}^${n - 1}.`];
  });
  family('math', 'Көп мүчөнү ажыратуу', 'remainder', i => {
    const a = 2 + i % 5, x = 4 + i, b = 3 + i % 4;
    return [`P(x)=x²−${a}x+${b}. P(x) көп мүчөсүн (x−${x})ке бөлгөндөгү калдык канча?`,
      x * x - a * x + b, [x * x + a * x + b, x * x - a * x, b], `Калдык теоремасы боюнча P(${x}) = ${x}²−${a}×${x}+${b}.`, 'hard'];
  });

  family('physics', 'Тең ылдамданган кыймыл', 'accelerated', i => {
    const v = 4 + i, a = 2 + 2 * (i % 4), t = 3 + i % 5;
    return [`Дененин v₀=${v} м/с, a=${a} м/с², t=${t} с. Оң багытта орун которуу (м)?`,
      v * t + a * t * t / 2, [v * t, v * t + a * t * t, v * t + a * t * t / 2 + t],
      `s = v₀t + at²/2 = ${v}×${t} + ${a}×${t}²/2.`];
  });
  family('physics', 'Басым жана суюктуктун басымы', 'pressure', i => {
    const n = 5 + i, s = 2 + i % 4, f = n * s * 100;
    return [`${f} Н күч ${s} м² бетке тик аракет кылат. Басым (Па)?`,
      f / s, [f, f * s, f / s + 100], `p=F/S=${f}/${s}.`];
  });
  family('physics', 'Архимед күчү', 'buoyancy', i => {
    const volume = 5 + i;
    return [`Сууга баткан бөлүктүн көлөмү ${volume} л. ρ=1000 кг/м³, g=10 м/с². Архимед күчү (Н)?`,
      volume * 10, [volume, volume * 100, volume * 10 - 10],
      `Көлөмдү 1000ге бөлүп м³ ал. Fₐ = 1000×10×(${volume}/1000).`];
  });
  family('physics', 'Резисторлордун туташуусу', 'parallel', i => {
    const r = 5 + i, a = 2 * r, b = 3 * r;
    return [`${a} Ом жана ${b} Ом резисторлор жарыш туташты. Жалпы каршылык (Ом)?`,
      6 * r / 5, [a + b, r, 2 * r], `R=R₁R₂/(R₁+R₂)=(${a}×${b})/(${a}+${b}).`];
  });
  family('physics', 'Заттын абалы жана фазалык өтүү', 'melting', i => {
    const mass = 3 + i;
    return [`Эрүү температурасындагы ${mass} кг музду эритүү керек. λ=334 кДж/кг. Q (кДж)?`,
      334 * mass, [334, 334 * (mass + 1), 334 * mass * 1000], `Эрүү үчүн Q=λm=334×${mass}. Бирдик кДж.`];
  });
  family('physics', 'Гук мыйзамы жана серпилгичтик', 'spring', i => {
    const cm = 3 + i, k = 100 * (2 + i % 4);
    return [`Серпилгичтик чегинде k=${k} Н/м пружина ${cm} см узарды. Күч (Н)?`,
      k * cm / 100, [k * cm, cm, k * cm / 100 + 5], `Δx=${cm}/100 м. F=kΔx.`];
  });
  family('physics', 'Рычаг жана күч моменти', 'moment', i => {
    const weight = 11 + i, arm = 2 + i % 4;
    return [`${weight} Н күчтүн огуна чейинки тик ийини ${arm} м. Моменти (Н·м)?`,
      weight * arm, [weight + arm, weight * arm + 1, 2 * weight * arm], `M=Fd=${weight}×${arm}.`];
  });
  family('physics', 'Термелүү мезгили жана жыштык', 'frequency', i => {
    const freq = 3 + i, time = 4 + i % 6;
    return [`Маятник ${time} секундда ${freq * time} термелүү аткарды. Жыштыгы (Гц)?`,
      freq, [time * freq, freq + 2, freq * 2], `f=N/t=${freq * time}/${time}.`];
  });

  family('chemistry', 'Изотоптор жана массалык сан', 'neutrons', i => {
    const z = 11 + i, n = z + 2 + i % 7, a = z + n;
    return [`Ядронун массалык саны ${a}, атомдук саны ${z}. Нейтрондордун саны?`,
      n, [z, a, a + z], `Нейтрон саны A−Z=${a}−${z}.`, 'easy'];
  });
  family('chemistry', 'Иондор жана заряд балансы', 'ions', i => {
    const z = 8 + i, charge = 1 + i % 3;
    return [`Атомдук номери ${z} болгон бөлүкчө ${charge}+ заряддуу. Иондо канча электрон бар?`,
      z - charge, [z + charge, z, z - charge - 1], `Оң заряд электронын жоготконун билдирет: ${z}−${charge}.`];
  });
  family('chemistry', 'Эритмени суюлтуу', 'dilution', i => {
    const before = 25 + i * 5, factor = 2 + i % 4, initial = factor * (2 + i % 3) / 10;
    return [`${before} мл, C₁=${format(initial)} моль/л эритмени ${factor * before} млге чейин суюлтту. C₂ (моль/л)?`,
      (2 + i % 3) / 10, [initial, initial * factor, (2 + i % 3) / 100],
      `C₂=C₁V₁/V₂. Көлөм ${factor} эсе өссө, C ${factor} эсе азаят.`];
  });
  family('chemistry', 'Углеводороддор жана гомологдук катарлар', 'hydrogen', i => {
    const n = 6 + i, bonds = [2, 0, -2][i % 3], name = ['алкан', 'алкен', 'алкин'][i % 3];
    const answer = 2 * n + bonds;
    return [`Ачык чынжырлуу кадимки ${name} молекуласында ${n} көмүртек атому бар. Суутек атомдору канча? Алкен же алкин болсо, тиешелүү бир гана көптүк байланыш бар.`,
      answer, [answer - 2, answer + 2, answer + 4],
      `Бул класс үчүн CₙH${bonds === 2 ? '₂ₙ₊₂' : bonds === 0 ? '₂ₙ' : '₂ₙ₋₂'} формуласын колдон.`];
  });
  family('chemistry', 'Моль жана масса', 'mass-mixture', i => {
    const co = 3 + i, oxygen = 2 + i % 4;
    return [`Аралашмада ${co} моль CO₂ жана ${oxygen} моль O₂ бар. M(CO₂)=44 г/моль, M(O₂)=32 г/моль. Жалпы масса (г)?`,
      co * 44 + oxygen * 32, [co * 44, oxygen * 32, co * 32 + oxygen * 44],
      `Ар биринин массасы nM. ${co}×44 + ${oxygen}×32.`];
  });
  family('chemistry', 'Эритмелер', 'mixture-percent', i => {
    const a = 8 + i, b = a + 6;
    return [`100 г ${a}% жана 100 г ${b}% бир эле туздун эритмелерин аралаштырды. Акыркы массалык үлүш (%)?`,
      a + 3, [a, b, a + b], `Туздун массасы ${a}+${b} г, эритме 200 г. w=(${a}+${b})/200×100%.`];
  });
})();
