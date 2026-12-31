(() => {
  'use strict';
  const universities = [
    { id: 'knu', short: 'КУУ', name: 'Жусуп Баласагын атындагы Кыргыз улуттук университети', city: 'Бишкек',
      fields: ['society', 'teaching', 'engineering'], site: 'https://www.knu.kg/' },
    { id: 'kstu', short: 'КМТУ', name: 'Исхак Раззаков атындагы Кыргыз мамлекеттик техникалык университети', city: 'Бишкек',
      fields: ['engineering'], site: 'https://kstu.kg/' },
    { id: 'oshsu', short: 'ОшМУ', name: 'Ош мамлекеттик университети', city: 'Ош',
      fields: ['health', 'teaching', 'society', 'engineering'], site: 'https://www.oshsu.kg/' },
    { id: 'ksma', short: 'КММА', name: 'Иса Ахунбаев атындагы Кыргыз мамлекеттик медициналык академиясы', city: 'Бишкек',
      fields: ['health'], site: 'https://www.ksma.kg/' },
    { id: 'krsu', short: 'КРСУ', name: 'Борис Ельцин атындагы Кыргыз-Орус Славян университети', city: 'Бишкек',
      fields: ['health', 'society', 'engineering'], site: 'https://www.krsu.kg/' },
    { id: 'manas', short: 'Манас', name: 'Кыргыз-Түрк «Манас» университети', city: 'Бишкек',
      fields: ['engineering', 'teaching', 'society', 'arts'], site: 'https://manas.edu.kg/' },
    { id: 'auca', short: 'АУЦА', name: 'Борбордук Азиядагы Америка университети', city: 'Бишкек',
      fields: ['society', 'engineering', 'teaching'], site: 'https://auca.kg/' },
    { id: 'uca', short: 'УЦА', name: 'Борбордук Азия университети · Нарын кампусу', city: 'Нарын',
      fields: ['engineering', 'society'], site: 'https://ucentralasia.org/' }
  ];
  if (typeof module === 'object' && module.exports) module.exports = universities;
  else window.AGARTUU_UNIVERSITIES = universities;
})();
