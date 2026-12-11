(() => {
  'use strict';
  const { addLesson } = window.AGARTUU_SUBJECT_CONTENT;
  const english = (...parts) => addLesson('english', ...parts);
  const kyrgyz = (...parts) => addLesson('kyrgyz', ...parts);
  const russian = (...parts) => addLesson('russian', ...parts);

  english('articles', 'Articles and reference', [
    'Use a or an for one unspecified countable thing. The choice depends on the next sound: a university, an hour.',
    'Use the when the listener can identify the referent, such as a thing already mentioned. General plural nouns often take no article.'
  ], ['Mira adopted ___ dog. ___ dog sleeps beside the door.', 'Use a dog to introduce it. Then use the dog because the same animal is now identifiable.'], [
    ['“It took me ___ hour to finish.”', 'an', ['a', 'the only', 'no article'], 'Hour begins with a vowel sound because h is silent.'],
    ['“She studies at ___ university in another city.”', 'a', ['an', 'no article', 'these'], 'University starts with a /j/ sound, so a is used.'],
    ['Choose the sentence that refers to books in general.', 'Books can introduce new ideas.', ['The books on my desk are blue.', 'These books belong to Ali.', 'This book is about birds.'], 'Bare plural books can refer to the category generally.']
  ]);
  english('past-present', 'Past Simple and Present Perfect', [
    'Past Simple places an event in a completed past period, often with yesterday or in 2019.',
    'Present Perfect uses have/has + past participle and connects a past event or state to the present. Use since for the starting point and for for the duration.'
  ], ['“We moved here in May. We ___ here since May.”', 'We have lived here since May. The move happened at a finished time and the state still continues.'], [
    ['“My aunt ___ to Osh last Friday.”', 'travelled', ['has travelled', 'travels', 'had travelling'], 'Last Friday identifies a finished past time.'],
    ['“I have known her ___ 2021.”', 'since', ['for', 'during', 'by'], '2021 is the starting point.'],
    ['“The bridge is closed: the workers ___ the repairs yet.”', 'have not finished', ['did not finishing', 'has not finished', 'do not finished'], 'Yet and the present situation call for have not + past participle.']
  ]);
  english('modals', 'Modal verbs and meaning', [
    'A modal is normally followed by the base form: can swim, should study, must leave.',
    'Must not expresses prohibition. Do not have to expresses no obligation, so the action remains optional.'
  ], ['“Visitors must not touch the display. They do not have to buy a ticket.”', 'Touching is forbidden. Buying is optional. The two negatives have different meanings.'], [
    ['Which sentence says attendance is optional?', 'You do not have to attend.', ['You must not attend.', 'You must attend.', 'You cannot attend.'], 'Do not have to means that there is no obligation.'],
    ['“For safety, you ___ wear a helmet; it is required.”', 'must', ['might', 'could optionally', 'must not'], 'The statement expresses an obligation.'],
    ['Which sentence is grammatically correct?', 'He can speak Kyrgyz.', ['He can speaks Kyrgyz.', 'He can to speak Kyrgyz.', 'He cans speak Kyrgyz.'], 'Use the uninflected modal can and the base form speak.']
  ]);
  english('conditionals', 'First and second conditionals', [
    'First conditional describes a possible future: if + present simple, will + verb.',
    'Second conditional often describes a hypothetical present or future: if + past simple, would + verb. In formal style, use if I were.'
  ], ['“If I had more time, I would practise every day.”', 'Had and would practise signal a hypothetical situation. The speaker implies limited time now.'], [
    ['“If the rain stops, we ___ outside.”', 'will play', ['would played', 'plays', 'will playing'], 'First conditional uses will + base verb in the result clause.'],
    ['“If I were you, I ___ the earlier train.”', 'would take', ['will took', 'take would', 'had take'], 'This advice uses a hypothetical second conditional.'],
    ['Which sentence describes a realistic future condition?', 'If she calls tomorrow, I will answer.', ['If she were a bird, she would fly.', 'If I were taller, I would reach it.', 'If time stood still, we would wait.'], 'The present simple in the if-clause pairs with a possible future result.']
  ]);
  english('passive', 'Passive voice', [
    'The passive is formed with a tense of be and the past participle. The object of an active clause often becomes the subject.',
    'Use the passive when the action or the affected thing matters more than the agent. Add by + agent only if relevant.'
  ], ['“The workers built the bridge in 1980.” Rewrite it in the passive.', 'The bridge was built in 1980. Past simple: was + built.'], [
    ['“They clean this room every morning.” Choose the passive.', 'This room is cleaned every morning.', ['This room cleaned every morning.', 'This room was clean every morning.', 'This room has clean every morning.'], 'Present Simple passive: is + cleaned.'],
    ['“The letters ___ yesterday.” Use past passive.', 'were delivered', ['are delivering', 'was delivered', 'have deliver'], 'Plural subject and a finished past time: were delivered.'],
    ['“A chef is preparing dinner.” Choose the passive.', 'Dinner is being prepared.', ['Dinner was prepared.', 'Dinner is prepare.', 'Dinner has preparing.'], 'Continuous passive uses be + being + past participle.']
  ]);
  english('reported', 'Reported speech and questions', [
    'With a past reporting verb, tenses often move back when reporting past words. Pronouns and expressions like now can change with viewpoint.',
    'Reported questions use statement word order. In a yes/no question, use if or whether.'
  ], ['Lena asked Nurlan, “Where do you live?”', 'Lena asked Nurlan where he lived. The subject he comes before lived.'], [
    ['Yesterday she said, “I am tired.” Choose traditional backshift.', 'She said that she was tired.', ['She said that was she tired.', 'She said that I was tired.', 'She said to be she tired.'], 'I changes to she, and am usually backshifts to was.'],
    ['“Do you play chess?” he asked me. Choose the indirect question.', 'He asked me whether I played chess.', ['He asked me did I play chess.', 'He asked me whether did I play chess.', 'He asked me that I played chess.'], 'Use whether followed by statement order.'],
    ['“Where is the station?” she asked. Which word order is correct?', 'She asked where the station was.', ['She asked where was the station.', 'She asked where did the station be.', 'She asked the station where is.'], 'In an indirect question, the station comes before was.']
  ]);
  english('gerund', 'Gerunds and infinitives', [
    'Verb patterns must be learned with the verb. Enjoy and avoid normally take an -ing form. Decide and hope normally take to + infinitive.',
    'A preposition is usually followed by a noun or an -ing form: interested in learning, good at drawing.'
  ], ['“They decided ___ early and avoided ___ in traffic.”', 'Use to leave after decided and waiting after avoided.'], [
    ['“Nura enjoys ___ historical novels.”', 'reading', ['read', 'to reading', 'reads'], 'Enjoy is normally followed by a gerund.'],
    ['“We hope ___ the old library.”', 'to visit', ['visiting to', 'visit to', 'visited'], 'Hope takes a to-infinitive here.'],
    ['“He is interested in ___ a new language.”', 'learning', ['to learn', 'learn', 'learned'], 'The preposition in is followed by the -ing form.']
  ]);
  english('word-formation', 'Word formation and part of speech', [
    'Use sentence position to identify the needed part of speech. A noun often follows an article; an adjective can describe a noun; an adverb can modify a verb.',
    'Suffixes help, but always check the spelling and meaning of the whole word: decide → decision, careful → carefully.'
  ], ['“She explained the rule ___.” Choose among clear, clearly, and clarity.', 'Clearly is an adverb modifying explained. The other forms are an adjective and a noun.'], [
    ['“The team made an important ___.”', 'decision', ['decide', 'decisive', 'decisively'], 'The article an and adjective important prepare for a noun.'],
    ['“Drive ___ near the school.”', 'carefully', ['careful', 'care', 'carefulness'], 'An adverb modifies the imperative verb drive.'],
    ['Which prefix gives possible its negative meaning?', 'im-', ['re-', 'pre-', 'over-'], 'Possible becomes impossible.']
  ]);
  english('reading-inference', 'Reading for inference', [
    'An inference follows from evidence even when the answer is not directly stated. Underline the phrase that supports your inference.',
    'Check contrast and qualification words. A word like usually allows exceptions; all makes a stronger claim that the text may not support.'
  ], ['“The bus usually arrives at eight, but today it was twenty minutes late.” When did it arrive today?', 'Usually gives the baseline. Today introduces an exception. Eight plus twenty minutes is 8:20.'], [
    ['“The library usually closes at 6 p.m. On exam weeks it stays open until 8.” It is exam week and 7 p.m. What is supported?', 'The library should still be open.', ['The library always closes at six.', 'The library opens at eight.', 'The library is closed for the week.'], 'Seven is between the usual closing time and the exam-week closing time.'],
    ['“Aida packed water because the trail had no shops.” Why did she pack water?', 'She could not buy water along the trail.', ['There were many cafes.', 'She planned to sell it.', 'It was raining.'], 'The because-clause supplies the reason.'],
    ['“Some students revised outdoors.” What does the sentence support?', 'At least some revised outdoors.', ['Every student revised outdoors.', 'Nobody revised outdoors.', 'All revised indoors.'], 'Some does not establish what all the students did.']
  ]);

  kyrgyz('vowels', 'Үндүүлөрдүн жоон жана ичке түрлөрү', [
    'Жоон үндүүлөргө а, о, у, ы, ичке үндүүлөргө э, ө, ү, и кирет. Үндөштүк мүчөнүн вариантын тандоого жардам берет.',
    'Уңгуга мүчө кошкондо акыркы муундун үндүүсүнө жана сөздүн акыркы тыбышына көңүл бур. Кирме сөздөрдүн өзгөчөлүктөрү болушу мүмкүн.'
  ], ['«Мектеп» сөзүнүн барыш жөндөмөсүн түз.', 'Акыркы муунда ичке е бар, сөз каткалаң п менен бүтөт. Ошондуктан −ке: мектепке.'], [
    ['Кайсы катарда жалаң ичке үндүүлөр берилген?', 'э, ө, ү, и', ['а, о, у, ы', 'а, ө, ы, и', 'о, у, ү, э'], 'Ичке үндүүлөр — э, ө, ү, и.'],
    ['«Көл» сөзүнүн көптүк түрү кайсы?', 'көлдөр', ['көллар', 'көлтөр', 'көлдар'], 'Ичке эрин үндүүсүнө жана акыркы л тыбышына −дөр варианты туура келет.'],
    ['«Китеп» сөзүнүн барыш жөндөмөсү?', 'китепке', ['китепкең', 'китепга', 'китепте'], 'Каткалаң пден кийин ичке −ке мүчөсү колдонулат.']
  ]);
  kyrgyz('syllables', 'Муун жана ташымал', [
    'Муундун өзөгүн үндүү тыбыш түзөт. Сөздө канча үндүү өзөк болсо, адатта ошончо муун болот. Созулма үндүү бир муундун өзөгү боло алат.',
    'Ташымалда сөз нормалдуу муун чегинен бөлүнөт. Бир тамгадан турган бөлүктү жалгыз калтырбоо эрежесин эске ал.'
  ], ['«Тоолор» сөзүн муунга бөл.', '«Тоо» бөлүгүндө созулма оо бир муун берет. Экинчи муун «лор». Жыйынтык: тоо-лор.'], [
    ['«Балдар» сөзүнүн туура муундалуусу?', 'бал-дар', ['ба-лдар', 'балда-р', 'б-алдар'], 'Ар муунда бирден үндүү өзөк бар: бал жана дар.'],
    ['«Убакыт» сөзүндө канча муун бар?', '3', ['1', '2', '4'], 'У-ба-кыт деген үч муун бар.'],
    ['«Тоо» сөзүндө канча муун бар?', '1', ['2', '3', '0'], 'Созулма оо — бир үндүү өзөк.']
  ]);
  kyrgyz('word-building', 'Уңгу жана мүчөнүн кызматы', [
    'Уңгу сөздүн негизги маанисин алып жүрөт. Сөз жасоочу мүчө жаңы лексикалык бирдик түзөт.',
    'Форма жасоочу мүчө көптүк, жөндөмө же таандыктык сыяктуу грамматикалык маанини берет. Сөздөгү мүчөлөрдү ирети менен талда.'
  ], ['«Балыкчыларга» сөзүн бөл.', 'Балык — уңгу. −чы кесипти билдирет. −лар көптүк, −га барыш жөндөмө мүчөсү.'], [
    ['«Билимдүү» сөзүндөгү −дүү мүчөсүнүн кызматы?', 'Сын атооч жасайт', ['Көптүк түр берет', 'Чыгыш жөндөмө берет', 'Этиштин өткөн чагын берет'], 'Билим зат атоочунан билимдүү сын атоочу жасалат.'],
    ['«Мектептерде» сөзүндөгү көптүк мүчө кайсы?', '−тер', ['−де', '−теп', '−ме'], 'Мектеп + тер + де. Тер — көптүк, де — жатыш жөндөмө.'],
    ['«Жазуучу» сөзүнүн уңгусу?', 'жаз', ['жазуу', 'уучу', 'чы'], 'Негизги кыймыл мааниси жаз- уңгусунда.']
  ]);
  kyrgyz('case', 'Зат атоочтун жөндөмөлөрү', [
    'Жөндөмө сөздүн сүйлөмдөгү башка сөздөргө байланышын көрсөтөт. Илик жөндөмө кимдин? эмненин? деген суроолорго жооп берет.',
    'Барыш багытты, жатыш жайды, чыгыш баштапкы орунду көрсөтө алат. Табыш көбүнчө түз толуктоочко тиешелүү.'
  ], ['«Окуучу китепти текчеден алды» сүйлөмүн талда.', 'Китепти — эмнени алды? Табыш жөндөмө. Текчеден — кайдан алды? Чыгыш жөндөмө.'], [
    ['«Апамдын сумкасы» дегендеги «апамдын» кайсы жөндөмөдө?', 'Илик', ['Табыш', 'Жатыш', 'Чыгыш'], 'Кимдин сумкасы? Апамдын.'],
    ['«Биз тоого чыктык» сүйлөмүндө «тоого» кайсы жөндөмөдө?', 'Барыш', ['Атооч', 'Жатыш', 'Илик'], 'Кайда? Тоого деген багытты билдирет.'],
    ['Чыгыш жөндөмөдөгү сөздү танда.', 'айылдан', ['айылга', 'айылда', 'айылды'], 'Кайдан? Айылдан.']
  ]);
  kyrgyz('tense', 'Этиштин чагы жана жак мүчөсү', [
    'Этиш иш-аракетти же абалды билдирет. Чак окуянын сүйлөө учуруна салыштырмалуу мезгилин көрсөтөт.',
    'Жак мүчөсү ким аткарганын, убакытты билдирген сөздөр кайсы мезгил жөнүндө айтылганын тактоого жардам берет.'
  ], ['«Мен кечээ китеп окудум» сүйлөмүн талда.', 'Кечээ — өткөн мезгил. Оку-ду-м: −ду өткөн чак, −м биринчи жакты билдирет.'], [
    ['«Биз кечээ келдик» сүйлөмүнүн чак мааниси?', 'Өткөн чак', ['Учур чак', 'Келер чак', 'Буйрук ыңгай'], 'Кечээ жана −ди мүчөсү өткөн окуяны көрсөтөт.'],
    ['«Окуйм» этишиндеги аткаруучу жак?', 'Биринчи жак жекелик', ['Экинчи жак жекелик', 'Үчүнчү жак көптүк', 'Биринчи жак көптүк'], '−м мүчөсү менен сүйлөөчү өзүн көрсөтөт.'],
    ['Кайсы сүйлөмдө аракет азыр жүрүп жатат?', 'Ал азыр жазып жатат.', ['Ал кечээ жазды.', 'Ал эртең жазат.', 'Ал жазмак.'], '«Азыр» жана «жазып жатат» учурда уланып жаткан аракетти билдирет.']
  ]);
  kyrgyz('direct-speech', 'Төл сөз жана автордун сөзү', [
    'Төл сөз бирөөнүн айтканын өзгөртпөй берет жана тырмакчага алынат. Автордун сөзү ким айтканын көрсөтөт.',
    'Автордун сөзү төл сөздүн алдында келсе, адатта кош чекит коюлат. Төл сөздөгү суроо же илеп белгиси тырмакчанын ичинде сакталат.'
  ], ['Төмөнкү сүйлөмгө тыныш белгисин кой: Айжан сурады Сен келесиңби.', 'Айжан сурады: «Сен келесиңби?» Автор сөзүнөн кийин кош чекит, суроо белгиси тырмакчанын ичинде.'], [
    ['Автор сөзү төл сөздөн мурда келген туура вариантты тап.', 'Асан айтты: «Мен даярмын».', ['Асан айтты, «Мен даярмын».', 'Асан айтты «Мен даярмын».', 'Асан: айтты, «Мен даярмын».'], 'Автордун сөзүнөн кийин кош чекит, андан соң тырмакчада төл сөз.'],
    ['«Сен даярсыңбы?» деген төл сөздүн аягында кайсы белги турат?', 'Суроо белгиси', ['Үтүр', 'Сызыкча', 'Кош чекит'], '−бы суроо маанисин берет.'],
    ['Сүйлөмдө ким сүйлөгөнүн билдирген бөлүк эмне деп аталат?', 'Автордун сөзү', ['Төл сөз', 'Каратма сөз', 'Баяндоочтун чак мүчөсү'], 'Автордун сөзү сүйлөөчү ким экенин түшүндүрөт.']
  ]);
  kyrgyz('address', 'Каратма сөз жана тыныш белгиси', [
    'Каратма сөз сөз кимге багытталганын билдирет. Ал сүйлөмдүн башында, ортосунда же аягында келе алат.',
    'Жөнөкөй кайрылууда каратма сөз үтүр менен ажыратылат. Аны сүйлөмдүн ээси менен алмаштырба.'
  ], ['«Айгүл китепти алып келчи» дегенде Айгүлгө кайрылып жатабыз.', 'Айгүл, китепти алып келчи. Үтүр каратма сөздү бөлүп турат.'], [
    ['Кайрылуу туура белгиленген сүйлөм кайсы?', 'Досум, жоопту салыштыралы.', ['Досум жоопту, салыштыралы.', 'Досум жоопту салыштыралы.', 'Досум, жоопту, салыштыралы.'], 'Каратма сөз «Досум» башында турат.'],
    ['«Кел, Нурбек, бул жерге» сүйлөмүндө каратма сөз кайсы?', 'Нурбек', ['кел', 'бул', 'жерге'], 'Сүйлөөчү Нурбекке кайрылат.'],
    ['«Балдар оюнду баштады» сүйлөмүндө «балдар» кандай кызматта?', 'Ээ', ['Каратма сөз', 'Толуктооч', 'Аныктооч'], 'Ким баштады? Балдар. Бул кайрылуу эмес, иштин аткаруучусу.']
  ]);
  kyrgyz('epic', 'Эпос жана оозеки чыгармачылык', [
    'Эпос кеңири баяндоо аркылуу каармандардын аракетин жана эл үчүн маанилүү окуяларды сүрөттөйт.',
    'Оозеки чыгармачылыкта айтуучунун аткаруусу маанилүү. «Манас», «Семетей» жана «Сейтек» бир эпикалык үчилтиктин бөлүктөрү.'
  ], ['Үчилтиктеги муундардын иретин аныкта.', 'Манас биринчи. Семетей — Манастын уулу. Сейтек — Семетейдин уулу.'], [
    ['«Манас» үчилтигинин экинчи бөлүгү кайсы?', 'Семетей', ['Сейтек', 'Курманбек', 'Эр Төштүк'], 'Үчилтик Манас, Семетей, Сейтек иретинде айтылат.'],
    ['Манасты айтуучу өнөр ээси кандай аталат?', 'Манасчы', ['Каарман', 'Редактор', 'Тарыхчы гана'], 'Эпосту аткарган айтуучу — манасчы.'],
    ['Төмөнкүлөрдүн кайсынысы оозеки чакан жанр?', 'Макал', ['Роман', 'Илимий макала', 'Тил кат'], 'Макал — элдик кыска нуска сөз.']
  ]);
  kyrgyz('figurative', 'Көркөм сөз каражаттары', [
    'Салыштырууда эки нерсенин окшоштугу −дай, сыяктуу, өңдүү сыяктуу көрсөткүчтөр менен айтылат.',
    'Метафорада окшоштук түз көчүрүлөт. Кейиптөөдө адамга таандык сапат же аракет адам эмес нерсеге берилет.'
  ], ['«Жел терезеге шыбырады» сүйлөмүн талда.', 'Шыбыроо адамга мүнөздүү аракет. Ал желге берилген, демек кейиптөө.'], [
    ['«Бала шамалдай чуркады» дегенде кайсы каражат колдонулган?', 'Салыштыруу', ['Кейиптөө', 'Кайталоо', 'Диалог'], '−дай аркылуу баланын ылдамдыгы шамалга салыштырылат.'],
    ['«Тоолор тынч уктап жатат» дегенде кайсы каражат бар?', 'Кейиптөө', ['Түз маанидеги саноо', 'Суроо', 'Кыскартуу'], 'Уктоо сыяктуу тирүү жанга мүнөздүү аракет тоолорго берилген.'],
    ['«Убакыт — алтын» сүйлөмүндө кайсы каражат колдонулган?', 'Метафора', ['Диалог', 'Сан атооч', 'Кайрылуу'], 'Убакыт баалуулугу боюнча алтынга түз теңелген.']
  ]);

  russian('morphemes', 'Морфемика и словообразование', [
    'Корень содержит общее значение родственных слов. Приставка и суффикс могут образовывать новое слово.',
    'Окончание выражает грамматическое значение и меняется при изменении формы. Чтобы найти окончание, сравни формы одного слова.'
  ], ['Разбери слово «переписка» по составу.', 'пере- — приставка, -пис- — корень, -к- — суффикс, -а — окончание. Сравни переписка, переписки, перепиской.'], [
    ['Какой корень в слове «лесник»?', 'лес', ['лесн', 'сник', 'ник'], 'Родственные слова лес, лесной и лесник имеют корень лес.'],
    ['Какое окончание у формы «книга»?', '−а', ['−га', '−иг', 'Нет окончания'], 'При изменении формы: книга, книги, книгой. Меняется −а.'],
    ['Какая приставка в слове «перечитать»?', 'пере-', ['пре-', 'чит-', '-ать'], 'Приставка пере- добавляет значение повторного чтения.']
  ]);
  russian('roots', 'Проверяемая безударная гласная в корне', [
    'Для проверяемой безударной гласной подбери родственное слово или форму, где нужная гласная под ударением.',
    'Не проверяй слово, просто похожее по звучанию. Чередующиеся корни подчиняются особым правилам.'
  ], ['Проверь первую гласную в слове «водяной».', 'Сравни «водный» или «во́ды». Под ударением слышно о, поэтому пишется «водяной».'], [
    ['Как проверить первую гласную в слове «лесной»?', 'лес', ['лиса', 'лист', 'леса́'], 'В однокоренном «лес» е под ударением.'],
    ['Выбери проверочное слово к первой гласной в слове «трава».', 'тра́вы', ['трави́ть', 'тро́е', 'тропа́'], 'Форма «тра́вы» даёт ударную а.'],
    ['В каком слове первую гласную можно проверить словом «го́ры»?', 'гора́', ['горе́ть', 'горе́лый', 'горчи́ца'], '«Гора́» и «го́ры» — формы одного слова.']
  ]);
  russian('verb-aspect', 'Вид глагола', [
    'Несовершенный вид отвечает на вопрос «что делать?» и показывает действие как процесс или повторение.',
    'Совершенный вид отвечает на вопрос «что сделать?» и представляет действие с границей или результатом. Сравни: рисовать — нарисовать.'
  ], ['Сравни «Она читала статью» и «Она прочитала статью».', 'Читала называет процесс и не утверждает, что он завершился. Прочитала сообщает о завершённом чтении.'], [
    ['Какой глагол совершенного вида?', 'решить', ['решать', 'читать', 'говорить'], 'Решить отвечает на вопрос «что сделать?».'],
    ['Какой глагол несовершенного вида?', 'собирать', ['собрать', 'написать', 'увидеть'], 'Собирать отвечает на вопрос «что делать?».'],
    ['Какой вариант прямо указывает, что работа завершилась?', 'Она написала доклад.', ['Она писала доклад.', 'Она читала заметки.', 'Она обычно пишет доклады.'], 'Совершенный вид «написала» сообщает о результате.']
  ]);
  russian('agreement', 'Согласование прилагательных', [
    'Полное прилагательное согласуется с существительным в роде, числе и падеже.',
    'Задай вопрос от существительного: о каком лесу? — о зимнем. Определи падеж в контексте, а не только по окончанию.'
  ], ['Поставь «синее море» после предлога «о».', 'О чём? О море. Предложный падеж: о синем море.'], [
    ['Как правильно: «Мы говорили о ___ книге»?', 'новой', ['новая', 'новую', 'новое'], '«О книге» — предложный падеж женского рода.'],
    ['Подбери прилагательное: «___ поле».', 'широкое', ['широкая', 'широкий', 'широкую'], 'Поле — существительное среднего рода единственного числа.'],
    ['Какой вариант соответствует форме множественного числа?', 'светлые окна', ['светлый окна', 'светлая окна', 'светлое окна'], 'Окна во множественном числе требуют формы светлые.']
  ]);
  russian('homogeneous', 'Однородные члены предложения', [
    'Однородные члены отвечают на один вопрос и выполняют одинаковую синтаксическую работу.',
    'Перед одиночным и между двумя однородными членами запятая обычно не ставится. При перечислении без союзов члены разделяются запятыми.'
  ], ['Расставь знаки: «Мы купили хлеб молоко и сыр».', 'Однородные дополнения: хлеб, молоко и сыр. Между хлеб и молоко нужна запятая.'], [
    ['Где знаки поставлены верно?', 'На столе лежали ручки, карандаши и линейки.', ['На столе лежали ручки карандаши, и линейки.', 'На столе лежали ручки карандаши и, линейки.', 'На столе, лежали ручки карандаши и линейки.'], 'Запятая разделяет бессоюзные члены, перед одиночным и её нет.'],
    ['В предложении «Озеро было тихим и глубоким» какие слова однородны?', 'тихим и глубоким', ['озеро и было', 'было и тихим', 'озеро и глубоким'], 'Одинаковые именные части сказуемого описывают одно озеро.'],
    ['Какой вопрос объединяет слова «ручки, карандаши, линейки» в предложении «Мы взяли ручки, карандаши и линейки»?', 'что?', ['кто?', 'где?', 'почему?'], 'Взяли что? Все три слова — однородные дополнения.']
  ]);
  russian('complex', 'Сложное предложение и основы', [
    'В сложном предложении несколько грамматических основ. Найди подлежащее и сказуемое в каждой части.',
    'Союз может соединять и однородные члены, и части сложного предложения. Именно наличие самостоятельных основ помогает выбрать правило.'
  ], ['«Когда солнце взошло, птицы запели». Найди две основы.', 'Первая основа: солнце взошло. Вторая: птицы запели. Придаточная часть с когда отделяется запятой.'], [
    ['Сколько грамматических основ: «Снег растаял, и ручьи потекли»?', '2', ['1', '3', '4'], 'Снег растаял и ручьи потекли — две основы.'],
    ['Какой вариант содержит придаточную часть?', 'Мы закрыли окно, потому что поднялся ветер.', ['Мы закрыли окно и дверь.', 'Ветер поднялся утром.', 'Окно было чистым и прозрачным.'], '«Потому что поднялся ветер» сообщает причину.'],
    ['В каком предложении одна грамматическая основа?', 'Мальчик сел и открыл тетрадь.', ['Мальчик сел, а сестра ушла.', 'Ветер стих, и небо прояснилось.', 'Когда стих ветер, небо прояснилось.'], 'Одно подлежащее и два однородных сказуемых.']
  ]);
  russian('paronyms', 'Паронимы и лексическая сочетаемость', [
    'Паронимы похожи по звучанию, но имеют разные значения. Подбирай слово по смыслу конкретного контекста.',
    'Адресат получает отправление, адресант отправляет. Эффективный даёт результат, эффектный производит впечатление.'
  ], ['«Программа оказалась ___: время обработки уменьшилось вдвое».', 'Эффективной. Речь о результате, а не о внешнем впечатлении.'], [
    ['Как называют получателя письма?', 'адресат', ['адресант', 'архивариус', 'печатник'], 'Адресант отправляет, адресат получает.'],
    ['Какое слово нужно: «___ метод снизил число ошибок»?', 'эффективный', ['эффектный', 'эффектно', 'эффект'], 'В контексте важна результативность метода.'],
    ['Как правильно назвать человека, который отправил письмо?', 'адресант', ['адресат', 'абонемент', 'адрес'], 'Адресант — отправитель.']
  ]);
  russian('literary-tools', 'Тропы и художественная речь', [
    'Сравнение обычно обозначено словами как, словно, будто. Метафора переносит значение по сходству.',
    'Олицетворение наделяет неживое свойствами живого. Эпитет — образное определение, а не любое прилагательное.'
  ], ['Определи приём: «Город проснулся и вздохнул».', 'Действия живого существа перенесены на город. Это олицетворение.'], [
    ['«Лёд блестел, словно стекло». Какой приём?', 'Сравнение', ['Гипербола', 'Олицетворение', 'Диалог'], 'Слово словно явно связывает два предмета по сходству.'],
    ['«Лес шептал на ветру». Какой приём?', 'Олицетворение', ['Омонимия', 'Числовое перечисление', 'Прямая речь'], 'Способность шептать перенесена на лес.'],
    ['«Море огней заполнило улицу». Что означает «море»?', 'Образное обозначение множества', ['Реальный водоём', 'Единицу длины', 'Прямую речь'], 'Метафора переносит представление об огромном пространстве на множество огней.']
  ]);
  russian('genres', 'Литературные роды и жанры', [
    'Эпос рассказывает о событиях, лирика передаёт переживание, драма предназначена для сценического действия.',
    'Жанр уточняет форму произведения: рассказ, роман, басня, комедия. Для определения смотри на построение и способы изображения.'
  ], ['Герои говорят репликами, а указания для постановки вынесены в ремарки.', 'Такое строение характерно для драматического произведения.'], [
    ['Отметь жанр драматического рода.', 'Комедия', ['Рассказ', 'Элегия', 'Очерк'], 'Комедия строится как драматическое действие.'],
    ['К какому роду обычно относится рассказ?', 'Эпос', ['Лирика', 'Драма', 'Публицистическая колонка'], 'В рассказе повествуется о событиях.'],
    ['Что чаще всего отличает лирическое произведение?', 'В центре переживание и состояние', ['Только формальный список фактов', 'Обязательные сценические ремарки', 'Всегда подробный сюжет о нескольких поколениях'], 'Для лирики характерно выражение внутреннего состояния.']
  ]);
})();
