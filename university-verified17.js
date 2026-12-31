(() => {
  'use strict';

  const reviewedAt = '2026-12-11';
  const f = (value, source, year = 2026, extra = {}) => ({ value, source, year, reviewedAt, ...extra });
  const registryPage = 'https://edu.gov.kg/organizations/114/pages/229/';
  const registry = 'https://edu.gov.kg/media/uploads/2025/07/21/2025.xlsx';
  const ucaAdmission = 'https://ucentralasia.org/undergraduate-admissions';
  const ucaProgram = 'https://ucentralasia.org/schools/school-of-arts-and-sciences/undergraduate-programme';
  const oshUnits = 'https://www.oshsu.kg/en/page/26';
  const oshPrice = 'https://www.oshsu.kg/storage/uploads/files/217822770581_Preyskurant_2026-2027-god_novyy_oruscha_kyrgyzcha_PDF_Buyrugu.pdf';
  const kstuUnits = 'https://kstu.kg/bokovoe-menju/instituty';
  const aucaProgram = 'https://auca.kg/en/ap/';
  const text = (ky, ru) => [ky, ru];
  const details = {
    knu: {
      site:'https://www.knu.kg/ky/',
      admissions: {
        faculties:f(text('Факультеттердин расмий тизмеси','Официальный список факультетов'),'https://www.knu.kg/ky/faculties'),
        overview:f(text('Кыргыз улуттук университети · Бишкек','Кыргызский национальный университет · Бишкек'),'https://www.knu.kg/ky/archives/795'),
        requirements:f(text('Кабыл алуу боюнча жарыялар жана документтер','Объявления и документы для абитуриентов'),'https://www.knu.kg/ky/ru/archives/27192')
      },
      units:[
        {name:'Бажы иши жана логистика факультети',source:'https://www.knu.kg/ky/archives/45661'},
        {name:'География, экология жана туризм факультети',source:'https://www.knu.kg/ky/archives/46211'},
        {name:'Кыргыз филологиясы факультети',source:'https://www.knu.kg/ky/archives/46198'}
      ]
    },
    kstu: {
      admissions:{
        institutes:f(text('Институттардын расмий тизмеси','Официальный список институтов'),kstuUnits),
        requirements:f(text('Кабыл алуу эрежелери жана кабыл алуу планы','Правила приёма и план набора'),'https://kstu.kg/abiturientu/pravila-priema-1'),
        contacts:f('admission@kstu.kg','https://kstu.kg/abiturientu')
      },
      units:[
        'Институт транспорта и робототехники','Институт информационных технологий','Институт архитектуры и дизайна',
        'Институт электроники и телекоммуникаций','Технологический институт','Энергетический институт',
        'Кыргызско-Германский технический институт','Институт путей и сообщения',
        'Кыргызский инженерно-строительный институт им. Н. Исанова',
        'Кыргызский горно-металлургический институт им. У. Асаналиева'
      ].map(name=>({name,source:kstuUnits}))
    },
    oshsu:{
      admissions:{
        institutes:f(text('Институттар, факультеттер жана бөлүмдөр','Институты, факультеты и подразделения'),oshUnits),
        requirements:f(text('Чет өлкөлүк жарандарды кабыл алуу эрежелери','Правила приёма иностранных граждан'),'https://www.oshsu.kg/en/page/54'),
        contacts:f('+996 3222 7-08-18 · priem@oshsu.kg',oshUnits),
        housing:f(text('Студенттик жатаканалар боюнча расмий бөлүм','Официальный раздел о студенческих общежитиях'),'https://www.oshsu.kg/en/page/306'),
        tuition:f(text('2026–2027-жылдагы расмий тарифтер','Официальные тарифы на 2026–2027 учебный год'),oshPrice)
      },
      units:[
        'Институт математики, физики, техники и информационных технологий','Институт экономики, бизнеса и менеджмента',
        'Институт филологии и межкультурной коммуникации','Институт истории и права',
        'Институт педагогики, искусств и журналистики','Институт нанотехнологий и искусственного интеллекта',
        'Факультет русской филологии','Факультет иностранных языков'
      ].map(name=>({name,source:oshUnits})),
      programs:[
        {name:'Көркөм билим берүү · Художественное образование',code:'550600',admissions:{
          tuition:f(58500,oshPrice,2026,{unit:'KGS', qualifier:text('КР жарандары · 1-курс · күндүзгү бөлүм','Граждане КР · 1-й курс · очно')})
        }},
        {name:'Эстрадалык музыкалык искусство · Музыкальное искусство эстрады',code:'570012',admissions:{
          tuition:f(58500,oshPrice,2026,{unit:'KGS',qualifier:text('КР жарандары · 1-курс · күндүзгү бөлүм','Граждане КР · 1-й курс · очно')})
        }}
      ]
    },
    manas:{
      admissions:{
        requirements:f(text('Кабыл алуу эрежелеринде ОРТ, Манас–ÖSYM сынагы жана атайын жөндөм сынагы бар багыттар көрсөтүлгөн.',
          'Правила предусматривают ОРТ, экзамен Манас–ÖSYM и отдельный экзамен на направлениях, где проверяют специальные способности.'),'https://manas.edu.kg/tr/students/admission'),
        contacts:f('+996 (312) 54 19 41–47','https://manas.edu.kg/tr/students/admission')
      }
    },
    auca:{
      admissions:{
        overview:f(text('Бакалавр программаларынын расмий каталогу','Официальный каталог бакалавриата'),aucaProgram),
        requirements:f(text('Абитуриенттер үчүн расмий баракча','Официальная страница для абитуриентов'),'https://auca.kg/en/admissions/'),
        contacts:f('+996 (312) 915 000 · AUCA','https://auca.kg/en/contacts/')
      },
      programs:[
        'Anthropology and International Development','Applied Mathematics and Informatics','Business Administration',
        'Economics','Environmental Sustainability and Climate Science','International and Business Law',
        'International and Comparative Politics','Journalism and Mass Communication','Liberal Arts and Sciences',
        'Psychology','Sociology','Software Engineering','Television, Cinema and Media Arts'
      ].map(name=>({name,admissions:{overview:f(text('Бакалавр программасы','Программа бакалавриата'),aucaProgram)}}))
    },
    uca:{
      admissions:{
        requirements:f(text('Арыз 2027-жылдын 15-февралы, 18:00 (UTC+6) чейин. Кирүү сынагы 6–7-март 2027.',
          'Заявки до 15 февраля 2027 года, 18:00 (UTC+6). Вступительный экзамен 6–7 марта 2027 года.'),ucaAdmission,2027),
        tests:f(text('Математика жана англис тили. IELTS, TOEFL же Cambridge жарактуу жыйынтыгы англис тилиндеги бөлүктү алмаштыра алат.',
          'Математика и английский. Подходящие результаты IELTS, TOEFL или Cambridge заменяют компонент по английскому.'),ucaAdmission,2027),
        tuition:f(8000,ucaAdmission,2027,{unit:'USD',qualifier:text('Жылдык жалпы чыгым · окуу, материалдар, жатакана жана тамак',
          'Полные годовые расходы · обучение, материалы, проживание и питание')}),
        grants:f(text('Каржылык жардам 6 500 АКШ долларына чейин. Сумма жекече аныкталат.',
          'Финансовая помощь до 6 500 долларов США. Сумма определяется индивидуально.'),ucaAdmission,2027),
        housing:f(text('Нарын кампусунда студенттер кампуста жашайт.','Студенты проживают в кампусе Нарына.'),ucaAdmission,2027),
        contacts:f('admissions@ucentralasia.org',ucaAdmission,2027)
      },
      programs:['BA Communications and Media','BSc Computer Science'].map(name=>({ name, admissions:{
        duration:f(text('4 жыл · Нарын кампусу','4 года · кампус Нарына'),ucaProgram),
        overview:f(text('Окутуу англис тилинде','Обучение на английском'),ucaProgram)
      }}))
    }
  };

  const rows = window.AGARTUU_UNIVERSITIES.map(row=>({ ...row, ...details[row.id] }));
  const lookup = new Map(rows.map(row=>[row.id,row]));
  for (const item of window.AGARTUU_UNIVERSITY_REGISTRY_2025) {
    let row=lookup.get(item.id);
    if (!row) {
      const tidy=item.name.replace(/^[«"“]|["»”]\s*мекемеси\s*$/giu,'').trim();
      const initial=tidy.split(/\s+/).slice(0,3).map(word=>word.replace(/^[^\p{L}]+/u,'')[0]||'').join('').toUpperCase();
      row={id:item.id,name:tidy,city:item.city,short:initial||'ЖОЖ',fields:[],admissions:{}};
      rows.push(row);
    }
    row.admissions={ ...row.admissions, registry:f(text('Аккредитациялоо реестриндеги жазуу','Запись в реестре аккредитации'),registry,2025) };
    row.registry=registryPage;
    row.registryPrograms=item.programs.map(program=>({ ...program, source:registry, year:2025, reviewedAt }));
  }
  window.AGARTUU_UNIVERSITIES=rows;
  window.AGARTUU_UNIVERSITY_REGISTER=registryPage;
})();
