(() => {
  'use strict';

  const { t } = window.AGARTUU_I18N;
  const labels = {
    shortTestsPerDay: ['Күнүнө кыска тесттер', 'Коротких тестов в день'],
    topicTestsPerDay: ['Күнүнө тематикалык тесттер', 'Тематических тестов в день'],
    practiceQuestionsPerDay: ['Күнүнө машыгуу суроолору', 'Заданий для практики в день'],
    activeGroups: ['Активдүү топтор', 'Активных групп'],
    activeStudentsPerGroup: ['Бир топтогу окуучулар', 'Учеников в группе'],
    tournamentsPerMonth: ['Айына QR таймаштары', 'QR-турниров в месяц'],
    participantsPerTournament: ['Бир таймаштагы катышуучулар', 'Участников в турнире'],
    questionsPerTest: ['Бир тесттеги суроолор', 'Вопросов в тесте'],
    authorTestsPerMonth: ['Айына автордук тесттер', 'Авторских тестов в месяц'],
    assignmentsPerWeek: ['Аптасына үй тапшырмалары', 'Домашних заданий в неделю'],
    theory: ['Теория', 'Теория'],
    freeVideos: ['Ачык видеосабактар', 'Открытые видеоуроки'],
    basicProgress: ['Окуудагы жетишкендиктер', 'Прогресс обучения'],
    olympiadPractice: ['Олимпиадалык машыгуу', 'Олимпиадная практика'],
    aiTutor: ['AI-репетитор', 'AI-репетитор'],
    allVideos: ['Толук видео жыйнагы', 'Полная коллекция видео'],
    fullMock: ['Толук сынамык ОРТ', 'Полный пробный ОРТ'],
    questionBank: ['Тапшырмалар банкы', 'Банк заданий'],
    schoolSubjects: ['Мектеп предметтери', 'Школьные предметы'],
    detailedAnalytics: ['Кеңири талдоо', 'Подробная аналитика'],
    studyPlan: ['Окуу планы', 'План обучения'],
    adaptivePractice: ['Деңгээлге жараша машыгуу', 'Адаптивная практика'],
    flashcards: ['Эске тутуу карточкалары', 'Карточки для запоминания'],
    offlineStudy: ['Интернетсиз окуу', 'Занятия офлайн'],
    basicJournal: ['Негизги журнал', 'Базовый журнал'],
    objectiveGrading: ['Жоопторду автоматтык текшерүү', 'Автоматическая проверка ответов'],
    aiTeacher: ['Мугалимдин AI-жардамчысы', 'AI-помощник учителя'],
    advancedJournal: ['Кеңейтилген журнал', 'Расширенный журнал'],
    testBuilder: ['Тест түзүү', 'Конструктор тестов'],
    documentImport: ['Документтерди импорттоо', 'Импорт документов'],
    teachingMaterials: ['Окуу материалдары', 'Учебные материалы'],
    whiteboard: ['Интерактивдүү такта', 'Интерактивная доска'],
    teamGames: ['Командалык оюндар', 'Командные игры'],
    resultExport: ['Жыйынтыктарды экспорттоо', 'Экспорт результатов'],
    certificates: ['Сертификаттар', 'Сертификаты'],
    parentReports: ['Ата-энелерге отчёттор', 'Отчёты для родителей'],
    assignedWork: ['Мугалим берген тапшырмалар', 'Задания учителя'],
    teacherTournaments: ['Мугалим өткөргөн таймаштар', 'Турниры учителя'],
    earnedCertificates: ['Алынган сертификаттар', 'Полученные сертификаты'],
    studentDiary: ['Окуучунун күндөлүгү', 'Дневник ученика']
  };
  const achievementNames = {
    'student-progress':['Жеке өсүш','Личный прогресс'],
    'student-bronze':['BRONZE','BRONZE'], 'student-silver':['SILVER','SILVER'],
    'student-gold':['GOLD','GOLD'], 'student-diamond':['DIAMOND','DIAMOND'], 'student-elite':['ELITE','ELITE'],
    'teacher-first':['Биринчи QR таймаш','Первый QR-турнир'],
    'teacher-small':['Чакан топ','Малый класс'],
    'teacher-ten':['Он активдүү окуучу','Десять активных учеников'],
    'teacher-twenty':['Жыйырма активдүү окуучу','Двадцать активных учеников'],
    'teacher-thirty':['Отуз активдүү окуучу','Тридцать активных учеников'],
    'teacher-steady':['Туруктуу сабактар','Регулярные занятия'],
    'teacher-month':['Айлык окутуу активдүүлүгү','Месяц учебной активности']
  };
  const metrics = {
    days:['Активдүү күндөр','Активные дни'], exams:['Ар башка сынактар','Разные пробники'],
    score:['Натыйжа, %','Результат, %'], gain:['Өсүш, пайыздык пункт','Рост, процентных пунктов'],
    tournaments:['Аяктаган QR таймаштар','Завершённые QR-турниры'],
    students:['Активдүү окуучулар','Активные ученики']
  };
  window.AGARTUU_PLANS = {
    saving: (offer, offers) => {
      const first = offers.reduce((shortest,row)=>row.days<shortest.days ? row : shortest);
      const comparison = Math.round(first.price*offer.days/first.days);
      return {comparison, amount:Math.max(0,comparison-offer.price),
        percent:Math.max(0,Math.floor(100*(comparison-offer.price)/comparison)), days:first.days};
    },
    achievement: id => t(...achievementNames[id]),
    metric: key => t(...metrics[key]),
    label: key => labels[key] ? t(...labels[key]) : key,
    days: value => t(value + ' күн', new Intl.NumberFormat('ru', {style:'unit', unit:'day', unitDisplay:'long'}).format(value)),
    money: value => new Intl.NumberFormat(window.AGARTUU_I18N.language === 'ru' ? 'ru' : 'ky',
      {style:'currency', currency:'KGS', maximumFractionDigits:0}).format(value)
  };
})();
