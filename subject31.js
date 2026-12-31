// Reviewed subject practice only. Append after subject23 so saved row indices do not move.
(() => {
  'use strict';
  const records = [
  {
    "id": "ort30-biology-001",
    "subject": "biology",
    "topic": "dominance",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Буурчактын гүлүнүн түсүн бир гендин эки аллели аныктайт. Доминанттуулук толук. ● — кызгылт көк, ○ — ак.\nСхемадан кандай тыянак чыгарууга болот?",
      "options": [
        "Ак түс үстөмдүк кылат.",
        "Ак түс рецессивдүү.",
        "Эки түс тең гетерозиготада көрүнөт.",
        "Үстөмдүк кылган түстү аныктоо мүмкүн эмес."
      ],
      "explanation": "1 жана 2-өсүмдүктөрдүн гүлдөрү кызгылт көк, ал эми алардан алынган 4-өсүмдүктүн гүлү ак. Демек, экөөндө тең ак түстүн аллели бар, бирок анын таасири байкалбайт."
    },
    "ru": {
      "question": "Цвет венчика гороха определяет один ген с двумя аллелями. Доминирование полное. ● — фиолетовый, ○ — белый.\nКакой вывод следует из схемы?",
      "options": [
        "Белая окраска доминирует.",
        "Белая окраска рецессивна.",
        "Обе окраски проявляются у гетерозиготы.",
        "Определить доминирующую окраску нельзя."
      ],
      "explanation": "У фиолетовых растений 1 и 2 есть белый потомок 4. При полном доминировании скрытый у обоих родителей аллель белой окраски может быть только рецессивным."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M60 18H156 M108 18V43 M63 72V43H153V72H231 M192 72V98H147V126 M192 98H237V126\"/><circle cx=\"60\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"38\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><circle cx=\"156\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"178\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><circle cx=\"63\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"41\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text><circle cx=\"153\" cy=\"72\" r=\"10\" fill=\"white\"/><text x=\"131\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text><circle cx=\"231\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"253\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">5</text><circle cx=\"147\" cy=\"126\" r=\"10\" fill=\"white\"/><text x=\"125\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">6</text><circle cx=\"237\" cy=\"126\" r=\"10\" fill=\"black\"/><text x=\"215\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">7</text></g></svg>",
    "familyId": "ort30-pea-pedigree",
    "lesson": "Менделдик белгилердин тукум куушу"
  },
  {
    "id": "ort30-biology-002",
    "subject": "biology",
    "topic": "uncertain-genotype",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Буурчактын гүлүнүн түсүн бир гендин эки аллели аныктайт. Доминанттуулук толук. ● — кызгылт көк, ○ — ак.\nКайсы өсүмдүктүн генотибин так аныктоо мүмкүн эмес?",
      "options": [
        "1",
        "5",
        "3",
        "7"
      ],
      "explanation": "Ак гүлдүү 4 жана 6-өсүмдүктөрдүн генотиби — aa. Алардын кызгылт көк гүлдүү ата-энелеринин (1, 2, 5) генотиби — Aa. 7-өсүмдүк 4-өсүмдүктөн a аллелин алган, демек, ал да Aa. Ал эми 3-өсүмдүк AA же Aa болушу мүмкүн."
    },
    "ru": {
      "question": "Цвет венчика гороха определяет один ген с двумя аллелями. Доминирование полное. ● — фиолетовый, ○ — белый.\nУ какого растения нельзя однозначно установить генотип?",
      "options": [
        "1",
        "5",
        "3",
        "7"
      ],
      "explanation": "Растения 4 и 6 белые (aa), поэтому их фиолетовые родители 1, 2 и 5 гетерозиготны. Фиолетовый потомок 7 получил a от растения 4 и тоже имеет генотип Aa. А у растения 3 возможны и AA, и Aa."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M60 18H156 M108 18V43 M63 72V43H153V72H231 M192 72V98H147V126 M192 98H237V126\"/><circle cx=\"60\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"38\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><circle cx=\"156\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"178\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><circle cx=\"63\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"41\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text><circle cx=\"153\" cy=\"72\" r=\"10\" fill=\"white\"/><text x=\"131\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text><circle cx=\"231\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"253\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">5</text><circle cx=\"147\" cy=\"126\" r=\"10\" fill=\"white\"/><text x=\"125\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">6</text><circle cx=\"237\" cy=\"126\" r=\"10\" fill=\"black\"/><text x=\"215\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">7</text></g></svg>",
    "familyId": "ort30-pea-pedigree",
    "lesson": "Менделдик белгилердин тукум куушу"
  },
  {
    "id": "ort30-biology-003",
    "subject": "biology",
    "topic": "obligate-heterozygotes",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Буурчактын гүлүнүн түсүн бир гендин эки аллели аныктайт. Доминанттуулук толук. ● — кызгылт көк, ○ — ак.\nКайсы катарда гетерозигота экени анык болгон өсүмдүктөр гана толук көрсөтүлгөн?",
      "options": [
        "1, 2, 5, 7",
        "1, 2, 3, 5",
        "3, 4, 6, 7",
        "1, 2, 4, 5"
      ],
      "explanation": "1, 2 жана 5-өсүмдүктөрдүн гүлдөрү кызгылт көк, бирок ар биринин ак гүлдүү тукуму бар. 7-өсүмдүктүн гүлү кызгылт көк, ал эми 4-өсүмдүктүкү ак. Демек, 1, 2, 5 жана 7-өсүмдүктөрдүн ар биринде эки башка аллель бар."
    },
    "ru": {
      "question": "Цвет венчика гороха определяет один ген с двумя аллелями. Доминирование полное. ● — фиолетовый, ○ — белый.\nКакой ряд содержит все и только те растения, которые заведомо гетерозиготны?",
      "options": [
        "1, 2, 5, 7",
        "1, 2, 3, 5",
        "3, 4, 6, 7",
        "1, 2, 4, 5"
      ],
      "explanation": "У растений 1, 2 и 5 проявился доминантный признак, но есть белые потомки. Фиолетовое растение 7 получило рецессивный аллель от растения 4. У каждого из этих четырёх растений два разных аллеля одного гена."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M60 18H156 M108 18V43 M63 72V43H153V72H231 M192 72V98H147V126 M192 98H237V126\"/><circle cx=\"60\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"38\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><circle cx=\"156\" cy=\"18\" r=\"10\" fill=\"black\"/><text x=\"178\" y=\"23\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><circle cx=\"63\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"41\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text><circle cx=\"153\" cy=\"72\" r=\"10\" fill=\"white\"/><text x=\"131\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text><circle cx=\"231\" cy=\"72\" r=\"10\" fill=\"black\"/><text x=\"253\" y=\"77\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">5</text><circle cx=\"147\" cy=\"126\" r=\"10\" fill=\"white\"/><text x=\"125\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">6</text><circle cx=\"237\" cy=\"126\" r=\"10\" fill=\"black\"/><text x=\"215\" y=\"131\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">7</text></g></svg>",
    "familyId": "ort30-pea-pedigree",
    "lesson": "Менделдик белгилердин тукум куушу"
  },
  {
    "id": "ort30-biology-004",
    "subject": "biology",
    "topic": "cellular-secretion",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Уйку безинин клеткаларында кайсы органоид тамак сиңирүүчү ферменттерди секреттик көбүкчөлөргө таңгактайт?",
      "options": [
        "Рибосома",
        "Лизосома",
        "Митохондрия",
        "Гольджи комплекси"
      ],
      "explanation": "Рибосомаларда белоктор синтезделет. Гольджи комплексинде алар иргелип, клеткадан сыртка ташуу үчүн көбүкчөлөргө таңгакталат."
    },
    "ru": {
      "question": "В клетках поджелудочной железы пищеварительные ферменты упаковываются в секреторные пузырьки. Какая структура выполняет эту функцию?",
      "options": [
        "Рибосома",
        "Лизосома",
        "Митохондрия",
        "Комплекс Гольджи"
      ],
      "explanation": "Рибосомы синтезируют белки. В комплексе Гольджи белки сортируются и упаковываются в пузырьки для выведения из клетки."
    },
    "lesson": "Клетка"
  },
  {
    "id": "ort30-biology-005",
    "subject": "biology",
    "topic": "autonomous-cell",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Сүрөттөгү клеткалардын кайсынысы өз алдынча организм катары азыктанып, бөлүнүү жолу менен көбөйөт?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "3 — кирпикчелери бар инфузория. Ал азыгын өзү кармап, бөлүнүп көбөйөт. Эритроцит, нейрон жана сперматозоид адамдын организминде атайын кызмат аткарат."
    },
    "ru": {
      "question": "Какая из изображённых клеток живёт как самостоятельный организм, захватывает пищу и размножается делением?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "Под номером 3 изображена инфузория с ресничками. Она самостоятельно захватывает пищу и делится. Эритроцит, нейрон и сперматозоид выполняют специализированные функции в организме человека."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(35 65)\"><ellipse rx=\"23\" ry=\"17\"/><ellipse rx=\"14\" ry=\"8\"/></g><g transform=\"translate(105 46)\"><path d=\"M-5 -7Q-10 -20 -18 -22M-12 -18L-12 -30M1 -6L2 -24L10 -30M2 -22L-3 -31M7 -2L21 -11V-20M19 -10L28 -9M-6 5L-24 14M-20 12L-29 9M7 5L23 15M18 12L25 7 M0 9V57L-9 69M0 57L10 68M0 59V70\"/><circle cx=\"0\" cy=\"0\" r=\"11\" fill=\"white\"/><circle cx=\"0\" cy=\"0\" r=\"4\" fill=\"white\"/><path d=\"M-2 15H2V30H-2ZM-2 35H2V50H-2Z\"/></g><g transform=\"translate(186 64)\"><ellipse rx=\"22\" ry=\"39\"/><path d=\"M16 -17Q-3 11 16 10Q10 5 16 -17Z\"/><ellipse cx=\"-6\" cy=\"0\" rx=\"6\" ry=\"11\"/><circle cx=\"1\" cy=\"-6\" r=\"2\"/><circle cx=\"1\" cy=\"23\" r=\"4\"/><circle cx=\"0\" cy=\"-25\" r=\"5\"/><path d=\"M22.00 0.00l5.00 0.00M21.67 6.77l4.98 0.49M20.67 13.34l4.90 1.01M19.05 19.50l4.75 1.55M16.85 25.07l4.52 2.14M14.14 29.88l4.15 2.79M11.00 33.77l3.58 3.49M7.52 36.65l2.71 4.20M3.82 38.41l1.49 4.77M0.00 39.00l0.00 5.00M-3.82 38.41l-1.49 4.77M-7.52 36.65l-2.71 4.20M-11.00 33.77l-3.58 3.49M-14.14 29.88l-4.15 2.79M-16.85 25.07l-4.52 2.14M-19.05 19.50l-4.75 1.55M-20.67 13.34l-4.90 1.01M-21.67 6.77l-4.98 0.49M-22.00 0.00l-5.00 0.00M-21.67 -6.77l-4.98 -0.49M-20.67 -13.34l-4.90 -1.01M-19.05 -19.50l-4.75 -1.55M-16.85 -25.07l-4.52 -2.14M-14.14 -29.88l-4.15 -2.79M-11.00 -33.77l-3.58 -3.49M-7.52 -36.65l-2.71 -4.20M-3.82 -38.41l-1.49 -4.77M-0.00 -39.00l-0.00 -5.00M3.82 -38.41l1.49 -4.77M7.52 -36.65l2.71 -4.20M11.00 -33.77l3.58 -3.49M14.14 -29.88l4.15 -2.79M16.85 -25.07l4.52 -2.14M19.05 -19.50l4.75 -1.55M20.67 -13.34l4.90 -1.01M21.67 -6.77l4.98 -0.49\"/></g><g transform=\"translate(261 28)\"><ellipse rx=\"9\" ry=\"14\"/><path d=\"M-9 -2Q0 -8 9 -2 M-2 14V30H2V14M0 30C27 53 -24 68 0 89\"/></g><text x=\"35\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><text x=\"111\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><text x=\"187\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text><text x=\"263\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text></g></svg>",
    "lesson": "Клетка"
  },
  {
    "id": "ort30-biology-006",
    "subject": "biology",
    "topic": "population-trend",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Аралда коёндордун табигый душмандары жоголду. Кийин жайыт такырланып, бир топко чейин тоют жетишсиз болду. Чөп кайра өскөндө коёндордун саны да калыбына келе баштады. Кайсы график бул өзгөрүүлөргө туура келет? N — коёндордун саны, t — убакыт.",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "Жырткычтар жоголгондо коёндор көбөйөт. Тоют тартыш болгондо саны азаят, чөп кайра өскөндө көбөйө баштайт. Ушул үч баскыч 4-графикте гана бар."
    },
    "ru": {
      "question": "На острове исчезли хищники, охотившиеся на кроликов. Позднее пастбища истощились, и корма долго не хватало. Когда трава отросла, численность кроликов начала восстанавливаться. Какой график этому соответствует? N — численность, t — время.",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "После исчезновения хищников численность растёт. Из-за нехватки корма наступает спад, а с восстановлением пастбищ рост возобновляется. Все три этапа есть только на графике 4."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(27 10)\"><path d=\"M0 0V50H112M-3 4L0 0L3 4M108 47L112 50L108 53\"/><path d=\"M0 34Q44 11 75 11H107\"/><text x=\"-12\" y=\"31\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><text x=\"14\" y=\"10\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">N</text><text x=\"102\" y=\"64\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"13\" font-family=\"Arial,sans-serif\">t</text></g><g transform=\"translate(178 10)\"><path d=\"M0 0V50H112M-3 4L0 0L3 4M108 47L112 50L108 53\"/><path d=\"M0 34C46 34 53 46 107 46\"/><text x=\"-12\" y=\"31\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><text x=\"14\" y=\"10\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">N</text><text x=\"102\" y=\"64\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"13\" font-family=\"Arial,sans-serif\">t</text></g><g transform=\"translate(27 82)\"><path d=\"M0 0V50H112M-3 4L0 0L3 4M108 47L112 50L108 53\"/><path d=\"M0 34C32 50 57 10 107 8\"/><text x=\"-12\" y=\"31\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text><text x=\"14\" y=\"10\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">N</text><text x=\"102\" y=\"64\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"13\" font-family=\"Arial,sans-serif\">t</text></g><g transform=\"translate(178 82)\"><path d=\"M0 0V50H112M-3 4L0 0L3 4M108 47L112 50L108 53\"/><path d=\"M0 34C29 31 35 -11 72 33Q90 48 107 38\"/><text x=\"-12\" y=\"31\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text><text x=\"14\" y=\"10\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">N</text><text x=\"102\" y=\"64\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"13\" font-family=\"Arial,sans-serif\">t</text></g></g></svg>",
    "lesson": "Экология"
  },
  {
    "id": "ort30-biology-007",
    "subject": "biology",
    "topic": "nuclear-inheritance",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Бир клеткалуу балырлардын эки түрү калпакчасынын формасы менен айырмаланат. Тегеректин ичиндеги сан ядро, төмөнкү сан цитоплазма кайсы түрдөн алынганын көрсөтөт. Схема кайсы суроону изилдөөгө мүмкүндүк берет?",
      "options": [
        "Жарык балырдын өсүү ылдамдыгына кандай таасир этет?",
        "Калпакчанын формасынын тукум куушунда ядро кандай роль ойнойт?",
        "Суунун туздуулугу калпакчанын түсүнө таасир этеби?",
        "Балырдын бөлүнүшү канча убакытка созулат?"
      ],
      "explanation": "Цитоплазманын булагы ар башка болсо да, ядросу I түрдөн алынган балырлардын калпакчасы жалпак, ал эми ядросу II түрдөн алынгандардыкы тиштүү. Демек, бул белгини аныктаган тукум куучулук маалыматтын ядро менен байланышын изилдөөгө болот."
    },
    "ru": {
      "question": "Два вида одноклеточных водорослей различаются формой шляпки. Цифра в кружке обозначает вид, от которого происходит ядро, а цифра внизу — вид, от которого происходит цитоплазма. Какой вопрос позволяет исследовать схема?",
      "options": [
        "Как свет влияет на скорость роста водоросли?",
        "Какова роль ядра в наследовании формы шляпки?",
        "Влияет ли солёность воды на цвет шляпки?",
        "Сколько времени занимает деление водоросли?"
      ],
      "explanation": "При разном происхождении цитоплазмы у клеток с ядром вида I шляпка плоская, с ядром вида II — зубчатая. Можно исследовать связь ядра с наследственной информацией, определяющей этот признак."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(38 0)\"><path d=\"M-29 23Q0 10 29 23Q0 35 -29 23Z M-3 29V72Q-20 77 -19 94Q-19 103 -26 111L-13 107L-7 113L0 107L7 113L13 107L26 111Q19 103 19 94Q20 77 3 72V29\"/><circle cx=\"0\" cy=\"91\" r=\"12\"/><g fill=\"black\" stroke=\"none\" font-family=\"Arial,sans-serif\" font-size=\"15\" text-anchor=\"middle\"><text x=\"0\" y=\"96\">I</text><text x=\"0\" y=\"136\">I</text></g></g><g transform=\"translate(113 0)\"><path d=\"M-29 10L-22 20L-14 9L-7 20L0 8L7 20L14 9L22 20L29 10Q27 36 0 36Q-27 36 -29 10Z M-3 36V72Q-20 77 -19 94Q-19 103 -26 111L-13 107L-7 113L0 107L7 113L13 107L26 111Q19 103 19 94Q20 77 3 72V36\"/><circle cx=\"0\" cy=\"91\" r=\"12\"/><g fill=\"black\" stroke=\"none\" font-family=\"Arial,sans-serif\" font-size=\"15\" text-anchor=\"middle\"><text x=\"0\" y=\"96\">II</text><text x=\"0\" y=\"136\">II</text></g></g><g transform=\"translate(188 0)\"><path d=\"M-29 23Q0 10 29 23Q0 35 -29 23Z M-3 29V72Q-20 77 -19 94Q-19 103 -26 111L-13 107L-7 113L0 107L7 113L13 107L26 111Q19 103 19 94Q20 77 3 72V29\"/><circle cx=\"0\" cy=\"91\" r=\"12\"/><g fill=\"black\" stroke=\"none\" font-family=\"Arial,sans-serif\" font-size=\"15\" text-anchor=\"middle\"><text x=\"0\" y=\"96\">I</text><text x=\"0\" y=\"136\">II</text></g></g><g transform=\"translate(263 0)\"><path d=\"M-29 10L-22 20L-14 9L-7 20L0 8L7 20L14 9L22 20L29 10Q27 36 0 36Q-27 36 -29 10Z M-3 36V72Q-20 77 -19 94Q-19 103 -26 111L-13 107L-7 113L0 107L7 113L13 107L26 111Q19 103 19 94Q20 77 3 72V36\"/><circle cx=\"0\" cy=\"91\" r=\"12\"/><g fill=\"black\" stroke=\"none\" font-family=\"Arial,sans-serif\" font-size=\"15\" text-anchor=\"middle\"><text x=\"0\" y=\"96\">II</text><text x=\"0\" y=\"136\">I</text></g></g></g></svg>",
    "lesson": "Генетика"
  },
  {
    "id": "ort30-chemistry-001",
    "subject": "chemistry",
    "topic": "valence-orbitals",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Сүрөттөгү атом жупташпаган электрондорунун эсебинен суутек атомдору менен канча коваленттик байланыш түзөт?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "Электрондук түзүлүшү 1s²2s²2p⁴. 2p-деңгээлчесинде бир жуп жана эки жупташпаган электрон бар. Ар бир жупташпаган электрон бирден байланыш түзөт."
    },
    "ru": {
      "question": "Сколько ковалентных связей с атомами водорода образует показанный атом за счёт неспаренных электронов?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "В конфигурации 1s²2s²2p⁴ на подуровне 2p одна орбиталь заполнена парой, а на двух остальных по одному электрону. Получаются две связи с водородом."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(38 102)\"><path d=\"M0 0H34V34H0Z M10 27V7M6 13L10 7L14 13M24 7V27 M20 21L24 27L28 21\"/></g><g transform=\"translate(90 64)\"><path d=\"M0 0H34V34H0Z M10 27V7M6 13L10 7L14 13M24 7V27 M20 21L24 27L28 21\"/></g><g transform=\"translate(143 26)\"><path d=\"M0 0H34V34H0Z M10 27V7M6 13L10 7L14 13M24 7V27 M20 21L24 27L28 21\"/></g><g transform=\"translate(177 26)\"><path d=\"M0 0H34V34H0Z M10 27V7M6 13L10 7L14 13\"/></g><g transform=\"translate(211 26)\"><path d=\"M0 0H34V34H0Z M10 27V7M6 13L10 7L14 13\"/></g><text x=\"55\" y=\"95\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1s</text><text x=\"107\" y=\"57\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2s</text><text x=\"194\" y=\"19\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2p</text></g></svg>",
    "lesson": "Атом"
  },
  {
    "id": "ort30-chemistry-002",
    "subject": "chemistry",
    "topic": "equal-gas-volumes",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Бирдей көлөмдөгү эки колбадагы газдардын басымы жана температурасы бирдей. Экинчи колбадагы газдын массасы биринчисиндеги газдыкынан 29 эсе чоң. Экинчи газдын формуласы кандай? Aᵣ(H) = 1, Aᵣ(C) = 12.",
      "options": [
        "C₄H₄",
        "C₄H₆",
        "C₄H₈",
        "C₄H₁₀"
      ],
      "explanation": "Авогадро мыйзамы боюнча эки колбадагы заттын саны бирдей. Экинчи газдын молярдык массасы 29 · 2 = 58 г/моль. Көмүртектин төрт атомуна 48 бирдик туура келет. Демек, x = 58 − 48 = 10."
    },
    "ru": {
      "question": "В двух колбах равного объёма газы имеют одинаковые давление и температуру. Масса газа во второй колбе в 29 раз больше, чем в первой. Какова формула второго газа? Aᵣ(H) = 1, Aᵣ(C) = 12.",
      "options": [
        "C₄H₄",
        "C₄H₆",
        "C₄H₈",
        "C₄H₁₀"
      ],
      "explanation": "По закону Авогадро количества вещества одинаковы. Молярная масса второго газа равна 29 · 2 = 58 г/моль. Из равенства 48 + x = 58 получаем x = 10."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(75 10)\"><path d=\"M-8 10V47 A32 32 0 1 0 8 47 V10M-10 10H10V2H-10Z\"/><text x=\"0\" y=\"84\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"18\" font-family=\"Arial,sans-serif\">H₂</text><text x=\"0\" y=\"130\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text></g><g transform=\"translate(220 10)\"><path d=\"M-8 10V47 A32 32 0 1 0 8 47 V10M-10 10H10V2H-10Z\"/><text x=\"0\" y=\"84\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"18\" font-family=\"Arial,sans-serif\">C₄Hₓ</text><text x=\"0\" y=\"130\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text></g></g></svg>",
    "lesson": "Стехиометрия"
  },
  {
    "id": "ort30-chemistry-003",
    "subject": "chemistry",
    "topic": "structural-chemistry",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Аминокислота — белок. Кайсы жупта ушундай эле байланыш бар?",
      "options": [
        "Этен — этан",
        "Этанол — этаналь",
        "Изопрен — табигый каучук",
        "Метан — этан"
      ],
      "explanation": "Белок аминокислоталардын калдыктарынан турган полимер. Табигый каучуктун чынжырында да изопрендин түзүлүшүнө туура келген звенолор кайталанат. Эки жупта тең мономер биринчи берилген."
    },
    "ru": {
      "question": "Аминокислота — белок. В какой паре такая же связь?",
      "options": [
        "Этен — этан",
        "Этанол — этаналь",
        "Изопрен — натуральный каучук",
        "Метан — этан"
      ],
      "explanation": "Белок — полимер из остатков аминокислот. Натуральный каучук построен из повторяющихся звеньев изопрена. В обеих парах сначала назван мономер, затем полимер."
    },
    "lesson": "Углеводороддор жана гомологдук катарлар"
  },
  {
    "id": "ort30-chemistry-004",
    "subject": "chemistry",
    "topic": "hydrate-stoichiometry",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Na₂CO₃·xH₂O кристаллогидратында натрий менен кычкылтек атомдорунун сандык катышы 2 : 13. x = ?",
      "options": [
        "10",
        "13",
        "7",
        "5"
      ],
      "explanation": "Формулада эки натрий атомуна 3 + x кычкылтек атому туура келет. 3 + x = 13, демек, x = 10."
    },
    "ru": {
      "question": "В кристаллогидрате Na₂CO₃·xH₂O числа атомов натрия и кислорода относятся как 2 : 13. x = ?",
      "options": [
        "10",
        "13",
        "7",
        "5"
      ],
      "explanation": "На два атома натрия приходятся три атома кислорода карбонат-иона и x атомов кислорода воды. Значит, 3 + x = 13 и x = 10."
    },
    "lesson": "Формулалар"
  },
  {
    "id": "ort30-physics-001",
    "subject": "physics",
    "topic": "combined-resistance",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Каршылыгы R болгон бир тектүү зымды тең үчкө бөлүштү. Эки бөлүгүн жарыш туташтырып, аларга үчүнчүсүн удаалаш улашты. Жалпы каршылык канча?",
      "options": [
        "R/9",
        "R/6",
        "R/2",
        "2R/3"
      ],
      "explanation": "Узундук үч эсе кыскаргандыктан, ар бир бөлүктүн каршылыгы R/3. Жарыш туташкан экөөнүн каршылыгы R/6. Жалпы каршылык R/6 + R/3 = R/2."
    },
    "ru": {
      "question": "Однородную проволоку сопротивлением R разрезали на три равные части. Две части соединили параллельно, а третью включили последовательно с этой парой. Чему равно общее сопротивление?",
      "options": [
        "R/9",
        "R/6",
        "R/2",
        "2R/3"
      ],
      "explanation": "При неизменном сечении сопротивление каждого отрезка равно R/3. У двух одинаковых параллельных отрезков оно вдвое меньше, R/6. Последовательное соединение даёт R/6 + R/3 = R/2."
    },
    "lesson": "Резисторлордун туташуусу"
  },
  {
    "id": "ort30-physics-002",
    "subject": "physics",
    "topic": "isotope-charge",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Кайсы схемада ядросунда бир нейтрону бар, заряды −1ге барабар суутек иону көрсөтүлгөн?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "Суутектин ядросунда бир протон болот. Ага бир нейтрон кошулса, ядродо эки бөлүкчө болот. Заряд −1 болушу үчүн эки электрон керек. Бул 4-сүрөткө туура келет."
    },
    "ru": {
      "question": "Какая схема изображает ион водорода с одним нейтроном и зарядом −1?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "В ядре водорода один протон. Вместе с нейтроном в ядре две частицы. Для суммарного заряда −1 нужны два электрона, как на схеме 4."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 344 108\"><rect width=\"344\" height=\"108\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g transform=\"translate(43 44)\"><circle r=\"29\" stroke-dasharray=\"2 3\"/><circle cx=\"0\" cy=\"0\" r=\"8\" fill=\"white\"/><text x=\"0\" y=\"5\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\">+</text><circle cx=\"-29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"-29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><circle cx=\"29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><text x=\"0\" y=\"52\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text></g><g transform=\"translate(129 44)\"><circle r=\"29\" stroke-dasharray=\"2 3\"/><circle cx=\"-8\" cy=\"0\" r=\"8\" fill=\"white\"/><text x=\"-8\" y=\"5\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\">+</text><circle cx=\"8\" cy=\"0\" r=\"8\" fill=\"white\"/><text x=\"8\" y=\"5\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\"></text><circle cx=\"-29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"-29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><text x=\"0\" y=\"52\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text></g><g transform=\"translate(215 44)\"><circle r=\"29\" stroke-dasharray=\"2 3\"/><circle cx=\"-8\" cy=\"-8\" r=\"8\" fill=\"white\"/><text x=\"-8\" y=\"-3\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\">+</text><circle cx=\"8\" cy=\"8\" r=\"8\" fill=\"white\"/><text x=\"8\" y=\"13\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\">+</text><circle cx=\"8\" cy=\"-8\" r=\"8\" fill=\"white\"/><text x=\"8\" y=\"-3\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\"></text><circle cx=\"-8\" cy=\"8\" r=\"8\" fill=\"white\"/><text x=\"-8\" y=\"13\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\"></text><circle cx=\"-29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"-29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><circle cx=\"29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><text x=\"0\" y=\"52\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">3</text></g><g transform=\"translate(301 44)\"><circle r=\"29\" stroke-dasharray=\"2 3\"/><circle cx=\"-8\" cy=\"0\" r=\"8\" fill=\"white\"/><text x=\"-8\" y=\"5\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\">+</text><circle cx=\"8\" cy=\"0\" r=\"8\" fill=\"white\"/><text x=\"8\" y=\"5\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"14\" font-family=\"Arial,sans-serif\"></text><circle cx=\"-29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"-29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><circle cx=\"29\" cy=\"0\" r=\"7\" fill=\"white\"/><text x=\"29\" y=\"4\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"12\" font-family=\"Arial,sans-serif\">−</text><text x=\"0\" y=\"52\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">4</text></g></g></svg>",
    "lesson": "Электр"
  },
  {
    "id": "ort30-physics-003",
    "subject": "physics",
    "topic": "pulley-displacement",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Идеалдуу блоктордо салмагы P болгон жүктөрдү бирдей бийиктикке бир калыпта көтөрүштү. Аркандын бош учтары s₁ жана s₂ аралыктарын басып өттү. Кайсы катыш туура?",
      "options": [
        "F₂ = F₁, s₂ = 2s₁",
        "F₂ = F₁/2, s₂ = 2s₁",
        "F₂ = 2F₁, s₂ = s₁/2",
        "F₂ = F₁/2, s₂ = s₁"
      ],
      "explanation": "Жүктүн көтөрүлгөн бийиктиги h болсун. Кыймылсыз блокто F₁ = P, s₁ = h. Кыймылдуу блокту аркандын эки бутагы кармайт, демек, 2F₂ = P. Блок h бийиктикке көтөрүлгөндө аркандын бош учун 2h аралыкка жылдыруу керек."
    },
    "ru": {
      "question": "С помощью идеальных блоков грузы весом P равномерно подняли на одну и ту же высоту. Свободные концы верёвок прошли пути s₁ и s₂. Какие соотношения верны?",
      "options": [
        "F₂ = F₁, s₂ = 2s₁",
        "F₂ = F₁/2, s₂ = 2s₁",
        "F₂ = 2F₁, s₂ = s₁/2",
        "F₂ = F₁/2, s₂ = s₁"
      ],
      "explanation": "Пусть груз подняли на высоту h. У неподвижного блока F₁ = P и s₁ = h. Подвижный блок держат две ветви верёвки, значит, 2F₂ = P. Чтобы поднять блок на h, нужно переместить свободный конец на 2h."
    },
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 148\"><rect width=\"300\" height=\"148\" fill=\"white\"/><g fill=\"none\" stroke=\"black\" stroke-width=\"1.45\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M16 8H274 M72 8V38 M52 95V38A20 20 0 0 1 92 38V100M86 92L92 100L98 92 M40 95H64V116H40Z M193 8V63A20 20 0 0 0 233 63V20 M227 28L233 20L239 28 M213 63V95 M201 95H225V116H201Z\"/><circle cx=\"72\" cy=\"38\" r=\"18\" fill=\"none\"/><circle cx=\"72\" cy=\"38\" r=\"2\" fill=\"black\"/><circle cx=\"213\" cy=\"63\" r=\"18\" fill=\"none\"/><circle cx=\"213\" cy=\"63\" r=\"2\" fill=\"black\"/><text x=\"112\" y=\"88\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">F₁</text><text x=\"252\" y=\"32\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">F₂</text><text x=\"52\" y=\"111\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">P</text><text x=\"213\" y=\"111\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">P</text><text x=\"72\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">1</text><text x=\"213\" y=\"140\" text-anchor=\"middle\" stroke=\"none\" fill=\"black\" font-size=\"15\" font-family=\"Arial,sans-serif\">2</text><path d=\"M19 8l6 -6 M29 8l6 -6 M39 8l6 -6 M49 8l6 -6 M59 8l6 -6 M69 8l6 -6 M79 8l6 -6 M89 8l6 -6 M99 8l6 -6 M109 8l6 -6 M119 8l6 -6 M129 8l6 -6 M139 8l6 -6 M149 8l6 -6 M159 8l6 -6 M169 8l6 -6 M179 8l6 -6 M189 8l6 -6 M199 8l6 -6 M209 8l6 -6 M219 8l6 -6 M229 8l6 -6 M239 8l6 -6 M249 8l6 -6 M259 8l6 -6 M269 8l6 -6\"/></g></svg>",
    "lesson": "Механика"
  },
  {
    "id": "ort30-history-001",
    "subject": "history",
    "topic": "constitutional-comparison",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Кыргыз ССРинин 1937-жылкы Конституциясы менен Кыргыз Республикасынын 1993-жылкы Конституциясынын кандай жалпылыгы бар?",
      "options": [
        "Экөө тең президенттин ыйгарым укуктарын аныктаган.",
        "Экөө тең республиканын СССРдин курамына кирерин бекиткен.",
        "Экөө тең мамлекеттик бийлик органдарынын түзүлүшүн аныктаган.",
        "Экөө тең көп партиялуулукту бекиткен."
      ],
      "explanation": "1937-жылы республика СССРдин курамында болчу, анда президенттик кызмат жок эле. 1993-жылы эгемендүү өлкөнүн Конституциясы кабыл алынган. Эки документте тең мамлекеттик бийликтин түзүлүшү көрсөтүлгөн."
    },
    "ru": {
      "question": "Что общего у Конституции Киргизской ССР 1937 года и Конституции Кыргызской Республики 1993 года?",
      "options": [
        "Обе определяли полномочия президента.",
        "Обе закрепляли вхождение республики в СССР.",
        "Обе устанавливали систему органов государственной власти.",
        "Обе закрепляли многопартийность."
      ],
      "explanation": "В 1937 году республика входила в СССР, поста президента в ней не было. В 1993 году приняли Конституцию независимого государства. Оба документа определяли устройство власти."
    },
    "lesson": "XX кылымдагы кыргыз мамлекеттүүлүгү"
  },
  {
    "id": "ort30-history-002",
    "subject": "history",
    "topic": "silk-road-towns",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Орто кылымдарда Чүй өрөөнүндөгү Суяб менен Баласагунда сооданын өнүгүшүнө кайсы жагдай түздөн-түз өбөлгө түзгөн?",
      "options": [
        "Алар аркылуу Улуу Жибек жолунун бир бутагы өткөн.",
        "Чүй дарыясы аркылуу Арал деңизине кемелер каттаган.",
        "Алар Фергана өрөөнүнөн чыгуучу жалгыз жолду көзөмөлдөгөн.",
        "Кытай менен соода жүргүзүү укугу ушул эки шаарга гана берилген."
      ],
      "explanation": "Кербендер Чүй өрөөнү аркылуу өтүп, шаарларда товар алмашкан. Чүй дарыясы Аралга куйбайт, ал эми аталган шаарлар Ферганада жайгашкан эмес."
    },
    "ru": {
      "question": "Что непосредственно способствовало развитию торговли в средневековых городах Чуйской долины Суяб и Баласагун?",
      "options": [
        "Через них проходила ветвь Великого шёлкового пути.",
        "По Чу ходили суда до Аральского моря.",
        "Они контролировали единственный выход из Ферганской долины.",
        "Только этим двум городам разрешалось торговать с Китаем."
      ],
      "explanation": "Караваны шли через Чуйскую долину и обменивали товары в местных городах. Чу не впадает в Аральское море. Оба города находились вне Ферганской долины."
    },
    "lesson": "Кербен жолдору, шаарлар жана тарыхый далил"
  },
  {
    "id": "ort30-history-003",
    "subject": "history",
    "topic": "researchers-and-sources",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Биринчи окумуштуу 1856–1857-жылдары Теңир-Тоону изилдеген. Экинчиси 1856-жылы «Манас» эпосунун «Көкөтөйдүн ашы» бөлүгүн жазып алган. Алар кайсы катарда ушул иретте берилген?",
      "options": [
        "В. Радлов жана Н. Пржевальский",
        "Ч. Валиханов жана В. Радлов",
        "Н. Пржевальский жана П. Семёнов-Тян-Шанский",
        "П. Семёнов-Тян-Шанский жана Ч. Валиханов"
      ],
      "explanation": "Көрсөтүлгөн жылдары Теңир-Тоону Пётр Семёнов изилдеген. «Көкөтөйдүн ашын» Чокан Валиханов Ысык-Көлгө барганда жазып алган. Василий Радлов эпостун үзүндүлөрүн кийинчерээк жыйнаган."
    },
    "ru": {
      "question": "В какой паре первый учёный совершил экспедиции на Тянь-Шань в 1856–1857 годах, а второй в 1856 году записал эпизод «Поминки по Кокетею» из эпоса «Манас»?",
      "options": [
        "В. Радлов и Н. Пржевальский",
        "Ч. Валиханов и В. Радлов",
        "Н. Пржевальский и П. Семёнов-Тян-Шанский",
        "П. Семёнов-Тян-Шанский и Ч. Валиханов"
      ],
      "explanation": "В указанные годы Тянь-Шань исследовал Пётр Семёнов. Эпизод о поминках записал Чокан Валиханов во время поездки на Иссык-Куль. Василий Радлов собирал фрагменты эпоса позднее."
    },
    "lesson": "Тарыхый булактар"
  },
  {
    "id": "ort30-english-001",
    "subject": "english",
    "topic": "adverb-formation",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Бош орунга ылайыктуу сөздү тандаңыз.\nThe two witnesses described the same event quite _____.",
      "options": [
        "different",
        "differently",
        "difference",
        "differ"
      ],
      "explanation": "Сөз окуянын кандайча баяндалганын билдирет. Андыктан тактооч керек. Англис тилинде different сын атоочуна -ly мүчөсү жалганып, differently («ар башкача») деген тактооч жасалат."
    },
    "ru": {
      "question": "Выберите слово для пропуска.\nThe two witnesses described the same event quite _____.",
      "options": [
        "different",
        "differently",
        "difference",
        "differ"
      ],
      "explanation": "Нужно наречие, поясняющее, как свидетели описали событие. От прилагательного different с помощью -ly образуется differently («по-разному»)."
    },
    "lesson": "Word formation and part of speech"
  },
  {
    "id": "ort30-english-002",
    "subject": "english",
    "topic": "participial-clause",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Бош орунга ылайыктуу сөздү тандаңыз.\n_____ the last bus disappear around the corner, Mira decided to walk home.",
      "options": [
        "Seen",
        "Saw",
        "Seeing",
        "Sees"
      ],
      "explanation": "Автобусту көргөн да, үйүнө жөө кетүүнү чечкен да — Мира. Сүйлөмдүн негизги баяндоочу — decided. Баштапкы түрмөктөгү аракетти да Мира өзү аткаргандыктан, seeing формасы туура келет."
    },
    "ru": {
      "question": "Выберите слово для пропуска.\n_____ the last bus disappear around the corner, Mira decided to walk home.",
      "options": [
        "Seen",
        "Saw",
        "Seeing",
        "Sees"
      ],
      "explanation": "Автобус увидела сама Мира. В главной части уже есть сказуемое decided. В начальном обороте нужно действительное причастие seeing, поскольку обе части относятся к одному действующему лицу."
    },
    "lesson": "Grammar"
  },
  {
    "id": "ort30-kyrgyz-001",
    "subject": "kyrgyz",
    "topic": "conjunction-or-postposition",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Кайсы сүйлөмдө «менен» байламта болуп турат?",
      "options": [
        "Себетте алма менен алмурут бар.",
        "Катты чабарман менен жибердим.",
        "Көлгө классыбыз менен бардык.",
        "Кагазды кайчы менен кестим."
      ],
      "explanation": "«Алма менен алмурут» дегенде эки бир өңчөй ээ байланышып турат. Бул жерде «менен» сөзүн «жана» менен алмаштырууга болот. Калган сүйлөмдөрдө «менен» жандооч катары колдонулган."
    },
    "ru": {
      "question": "В каком предложении слово «менен» служит союзом?",
      "options": [
        "Себетте алма менен алмурут бар.",
        "Катты чабарман менен жибердим.",
        "Көлгө классыбыз менен бардык.",
        "Кагазды кайчы менен кестим."
      ],
      "explanation": "В сочетании «алма менен алмурут» слово «менен» соединяет однородные подлежащие. Его можно заменить на «жана». В остальных предложениях «менен» — послелог."
    },
    "lesson": "Морфология"
  },
  {
    "id": "ort30-kyrgyz-002",
    "subject": "kyrgyz",
    "topic": "syntactic-dependence",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Биз китепканадан жаңы сөздүк алдык.\n«Китепканадан» жана «алдык» сөздөрү кандай жол менен байланышкан?",
      "options": [
        "Таандык байланыш",
        "Ыкташуу",
        "Башкаруу",
        "Ээрчишүү"
      ],
      "explanation": "Алдык (кайдан?) — китепканадан. Зат атооч этишке чыгыш жөндөмөнүн -дан мүчөсү аркылуу байланышкан. Мындай байланыш башкаруу деп аталат."
    },
    "ru": {
      "question": "Биз китепканадан жаңы сөздүк алдык.\nКакой вид связи между словами «китепканадан» и «алдык»?",
      "options": [
        "Притяжательная связь",
        "Примыкание",
        "Управление",
        "Согласование"
      ],
      "explanation": "Алдык (откуда?) — китепканадан. Зависимое существительное стоит в исходном падеже с окончанием -дан. Связь с глаголом через падежную форму представляет собой управление."
    },
    "lesson": "Синтаксис"
  },
  {
    "id": "ort30-kyrgyz-literature-001",
    "subject": "kyrgyz-literature",
    "topic": "rhyme-pattern",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "Таң агарып атканда,\nШүүдүрүмгө толду сай.\nКүн уяга батканда,\nТоодон чыкты толгон ай.\nЫр саптары кандай тартипте уйкашкан?",
      "options": [
        "ААББ",
        "АББА",
        "ААБА",
        "АБАБ"
      ],
      "explanation": "«Атканда» менен «батканда» биринчи жана үчүнчү саптарда, «сай» менен «ай» экинчи жана төртүнчү саптарда уйкашат. Демек, уйкаштын тартиби — АБАБ."
    },
    "ru": {
      "question": "Таң агарып атканда,\nШүүдүрүмгө толду сай.\nКүн уяга батканда,\nТоодон чыкты толгон ай.\nПо какой схеме рифмуются строки?",
      "options": [
        "ААББ",
        "АББА",
        "ААБА",
        "АБАБ"
      ],
      "explanation": "Первая строка рифмуется с третьей («атканда — батканда»), а вторая с четвёртой («сай — ай»). Получается схема АБАБ."
    },
    "lesson": "Адабият"
  },
  {
    "id": "ort30-kyrgyz-literature-002",
    "subject": "kyrgyz-literature",
    "topic": "poetic-devices",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "_____ — жансыз нерсеге адамга мүнөздүү сапат же аракет ыйгаруу.\n«Шамал тереземден сыр шыбырады».",
      "options": [
        "Ашыра сүрөттөө",
        "Жандандыруу",
        "Салыштыруу",
        "Карама-каршы коюу"
      ],
      "explanation": "Сыр шыбыроо адамга мүнөздүү. Акын бул аракетти шамалга ыйгарып, жандандыруу ыкмасын колдонгон."
    },
    "ru": {
      "question": "_____ — наделение неодушевлённого предмета человеческими качествами или действиями.\n«Шамал тереземден сыр шыбырады» («Ветер прошептал мне в окно тайну»).",
      "options": [
        "Гипербола",
        "Олицетворение",
        "Сравнение",
        "Антитеза"
      ],
      "explanation": "Шептать тайну может человек. Автор приписал это действие ветру, применив олицетворение."
    },
    "lesson": "Көркөм сөз каражаттары"
  },
  {
    "id": "ort30-russian-001",
    "subject": "russian",
    "topic": "clause-punctuation",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 2,
    "ky": {
      "question": "Когда рассеялся туман, мы заметили на склоне домик.\nҮтүр эмне үчүн коюлган?",
      "options": [
        "Бир өңчөй баяндоочторду бөлөт.",
        "Чакчыл түрмөктү бөлүп көрсөтөт.",
        "Мезгил багыныңкы сүйлөмдү баш сүйлөмдөн ажыратат.",
        "Тең байланыштагы татаал сүйлөмдүн бөлүктөрүн ажыратат."
      ],
      "explanation": "Сүйлөмдө «туман рассеялся» жана «мы заметили» деген эки грамматикалык негиз бар. Биринчи бөлүк «когда?» деген суроого жооп берип, экинчисине багынат."
    },
    "ru": {
      "question": "Когда рассеялся туман, мы заметили на склоне домик.\nЧем объясняется постановка запятой?",
      "options": [
        "Разделяет однородные сказуемые.",
        "Выделяет деепричастный оборот.",
        "Отделяет придаточное времени от главной части.",
        "Разделяет части сложносочинённого предложения."
      ],
      "explanation": "В предложении две грамматические основы — «туман рассеялся» и «мы заметили». Первая часть отвечает на вопрос «когда заметили?» и присоединяется подчинительным союзом «когда»."
    },
    "lesson": "Пунктуация"
  },
  {
    "id": "ort30-russian-002",
    "subject": "russian",
    "topic": "substantivization",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Врач выслушал больного и записал его жалобы.\nБул сүйлөмдө «больного» кайсы сөз түркүмүнө кирет?",
      "options": [
        "Зат атооч",
        "Сын атооч",
        "Атоочтук",
        "Ат атооч"
      ],
      "explanation": "«Выслушал кого?» — «больного». Сөз белгини эмес, адамдын өзүн атап турат. Мында сын атооч зат атоочко өткөн."
    },
    "ru": {
      "question": "Врач выслушал больного и записал его жалобы.\nКакой частью речи является слово «больного» в этом предложении?",
      "options": [
        "Имя существительное",
        "Имя прилагательное",
        "Причастие",
        "Местоимение"
      ],
      "explanation": "«Выслушал кого?» — «больного». Слово называет самого пациента. Это существительное, образованное переходом из прилагательного."
    },
    "lesson": "Морфология"
  },
  {
    "id": "ort30-russian-003",
    "subject": "russian",
    "topic": "consonant-voicing",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "Кайсы катардагы бардык сөздөрдө үнсүздөр жазылышына ылайык айтылат?",
      "options": [
        "тропка, лестница, плёнка",
        "искатель, тропинка, карта",
        "шахта, лодка, лодочник",
        "просьба, норка, дуб"
      ],
      "explanation": "«Искатель», «тропинка», «карта» сөздөрүндө үнсүздөр түшүп калбайт, уяңдашпайт жана каткалаңдашпайт. «Лестница» сөзүндө т айтылбайт, «лодка» сөзүндө д ордуна [т], «просьба» сөзүндө с ордуна [з’] угулат."
    },
    "ru": {
      "question": "В каком ряду во всех словах произношение согласных соответствует их написанию?",
      "options": [
        "тропка, лестница, плёнка",
        "искатель, тропинка, карта",
        "шахта, лодка, лодочник",
        "просьба, норка, дуб"
      ],
      "explanation": "В словах «искатель», «тропинка», «карта» нет непроизносимых согласных, оглушения или озвончения. В слове «лестница» не произносится т, в слове «лодка» д оглушается до [т], а в слове «просьба» с обозначает звонкий [з’]."
    },
    "lesson": "Орус тилинин фонетикасы"
  },
  {
    "id": "ort30-russian-004",
    "subject": "russian",
    "topic": "text-cohesion",
    "level": 3,
    "status": "ACTIVE",
    "answerIndex": 1,
    "ky": {
      "question": "(1) На северной стороне перевала снег ещё лежал сплошной полосой. (2) Этот контраст особенно хорошо был виден с вершины. (3) Мы спустились в долину к вечеру. (4)\n«На южной же стороне уже цвели крокусы».\nТырмакчадагы сүйлөм кайсы сандын ордуна коюлат?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "«Же» бөлүкчөсү түштүк бетти түндүк бетке карама-каршы коёт. «Этот контраст» деген сөздөр эки көрүнүш тең сүрөттөлгөндөн кийин гана түшүнүктүү болот. Демек, сүйлөмдүн орду — 2."
    },
    "ru": {
      "question": "(1) На северной стороне перевала снег ещё лежал сплошной полосой. (2) Этот контраст особенно хорошо был виден с вершины. (3) Мы спустились в долину к вечеру. (4)\n«На южной же стороне уже цвели крокусы».\nНа место какой цифры следует вставить предложение в кавычках?",
      "options": [
        "1",
        "2",
        "3",
        "4"
      ],
      "explanation": "Частица «же» противопоставляет южную сторону уже названной северной. Слова «этот контраст» отсылают к обеим картинам. Их нужно сопоставить до этих слов, на месте цифры 2."
    },
    "lesson": "Синтаксис"
  },
  {
    "id": "ort30-russian-literature-001",
    "subject": "russian-literature",
    "topic": "poetic-metre",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 3,
    "ky": {
      "question": "По склонам бесшумно спускается вечер,\nНад речкой зажглись фонари.\nБул саптар кайсы ыр өлчөмүндө жазылган?",
      "options": [
        "Ямб",
        "Дактиль",
        "Хорей",
        "Амфибрахий"
      ],
      "explanation": "Экинчи сапта басым 2-, 5-, 8-муундарга түшөт («ре́ч», «гли́сь», «ри́»). Үч муундуу ар бир топтун ортосундагы муунга басым түшкөн өлчөм амфибрахий деп аталат. Акыркы топ толук эмес."
    },
    "ru": {
      "question": "По склонам бесшумно спускается вечер,\nНад речкой зажглись фонари.\nКаким размером написаны строки?",
      "options": [
        "Ямб",
        "Дактиль",
        "Хорей",
        "Амфибрахий"
      ],
      "explanation": "Во второй строке ударны слоги 2, 5 и 8 («ре́ч», «гли́сь», «ри́»). В трёхсложной стопе ударение падает на средний слог, последняя стопа усечена. Это амфибрахий."
    },
    "lesson": "Литература"
  },
  {
    "id": "ort30-russian-literature-002",
    "subject": "russian-literature",
    "topic": "genre-or-part",
    "level": 2,
    "status": "ACTIVE",
    "answerIndex": 0,
    "ky": {
      "question": "Төмөнкү терминдердин кайсынысы чыгарманын жанрын билдирет?",
      "options": [
        "Баллада",
        "Пролог",
        "Кульминация",
        "Эпиграф"
      ],
      "explanation": "Баллада — окуяга негизделген лиро-эпикалык жанр. Пролог менен эпиграф чыгарманын түзүлүшүнө тиешелүү, кульминация болсо окуянын эң чыңалган учуру."
    },
    "ru": {
      "question": "Какой термин обозначает жанр литературного произведения?",
      "options": [
        "Баллада",
        "Пролог",
        "Кульминация",
        "Эпиграф"
      ],
      "explanation": "Баллада — лиро-эпический жанр с выраженным сюжетом. Пролог и эпиграф относятся к построению произведения, а кульминация — момент наивысшего напряжения действия."
    },
    "lesson": "Литературные роды и жанры"
  }
];
  if(typeof module==='object'&&module.exports){module.exports=records;return}
  const figures=new Map(), families=new Map();
  function append(questions){
  for(const q of questions){
    if(q.status!=='ACTIVE')continue;
    const subject=q.subject.replace(/-literature$/,'');
    const level=['easy','medium','hard','advanced'][q.level-1];
    const row=({question,options,explanation})=>[q.lesson,question,options,q.answerIndex,explanation,level,q.id];
    window.ORT15_SUBJECTS[subject].rows.push(row(q.ky));
    window.AG23_RU_ROWS.set(q.id,row(q.ru));
    if(q.svg)figures.set(q.id,q.svg);
    if(q.familyId)families.set(q.id,q.familyId);
  }

  }
  append(records);

  // Three questions depend on the same pedigree. A solution to one can
  // disclose another. Choose the least recently shown member before slicing.
  function distinct(entries){
    const used=new Set();
    return entries.filter(({question})=>{
      const key=families.get(question[6]);
      if(!key)return true;
      if(used.has(key))return false;
      used.add(key);
      return true;
    });
  }
  function illustrate(host,question){
    const svg=figures.get(question[6]);
    if(!svg)return;
    // Static, reviewed resources only. Never load SVG strings from answers.
    const img=document.createElement('img');
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    img.alt=window.AGARTUU_I18N.language==='ru'?'Рисунок к заданию':'Тапшырманын сүрөтү';
    img.style.cssText='display:block;width:100%;max-width:420px;height:auto;margin:12px auto';
    host.append(img);
  }
  window.AG31_SUBJECTS={distinct,illustrate,append};
})();
