import {BRAND_CONFIG} from '../lib/brand.config.ts';
import type {Language} from '../shared/types.ts';

export interface Messages {
  brandName: string;
  brandShort: string;
  nav: {
    home: string;
    bot: string;
    knowledge: string;
    vacancies: string;
    cases: string;
    profile: string;
    admin: string;
    login: string;
    logout: string;
    accessibilitySettings: string;
  };
  home: {
    h1: string;
    description: string;
    quoteText: string;
    quoteAuthor: string;
    startBtn: string;
    authBtn: string;
    profileBtn: string;
    topCompanyHeading: string;
    topCompanySub: string;
    reviewsLabel: string;
    lawyersCountLabel: string;
    viewDirectoryBtn: string;
    minorDirectoryNote: string;
    scalesCaption: string;
    pillarsTitle: string;
    pillars: Array<{title: string; body: string}>;
  };
  bot: {
    emblemCaption: string;
    disclaimer: string;
    historyBtn: string;
    newChatBtn: string;
    modeLearn: string;
    modeDefend: string;
    modeLawyerSearch: string;
    minorBanner: string;
    inputPlaceholder: string;
    sendBtn: string;
    stopBtn: string;
    retryBtn: string;
    sendingStatus: string;
    typingStatus: string;
    copyBtn: string;
    copiedBtn: string;
    sourcesTitle: string;
    welcomeTitle: string;
    welcomeSubtitle: string;
    assistantUnavailable: string;
    blockClarification: string;
    blockLaws: string;
    blockSolution: string;
    offTopicTitle: string;
    documentDraftTitle: string;
    saveToCaseBtn: string;
    exportPdfBtn: string;
    exportDocxBtn: string;
    savedNotice: string;
    lawyerChoiceQuestion: string;
    stateLawyerBtn: string;
    privateLawyerBtn: string;
    stateLawyerInfo: string;
    recommendedTitle: string;
    noHistory: string;
    renameTitle: string;
    deleteChat: string;
    guestNotice: string;
  };
  auth: {
    tabLogin: string;
    tabRegister: string;
    chooseTypeTitle: string;
    citizenCardTitle: string;
    citizenCardDesc: string;
    lawyerCardTitle: string;
    lawyerCardDesc: string;
    loginTitle: string;
    identifierLabel: string;
    passwordLabel: string;
    submitLogin: string;
    backToChoice: string;
    firstName: string;
    lastName: string;
    middleName: string;
    birthDate: string;
    phone: string;
    email: string;
    password: string;
    consentLabel: string;
    submitRegister: string;
    lawyerSubTypeLabel: string;
    privateLawyer: string;
    companyEmployee: string;
    lawCompany: string;
    experienceYears: string;
    city: string;
    specialization: string;
    licenseNumber: string;
    bio: string;
    companyName: string;
    companyBin: string;
    companyLawyersCount: string;
    documentsUploadLabel: string;
    documentsUploadHint: string;
    verifyTitle: string;
    smsCodeLabel: string;
    emailTokenLabel: string;
    verifyPhoneBtn: string;
    verifyEmailBtn: string;
    resendBtn: string;
    verifiedBadge: string;
    continueToProfile: string;
  };
  profile: {
    title: string;
    tabOverview: string;
    tabVacancies: string;
    tabCases: string;
    tabPractice: string;
    tabSubscription: string;
    ageLabel: string;
    yearsOld: string;
    birthYearLabel: string;
    phoneLabel: string;
    emailLabel: string;
    verifiedLabel: string;
    unverifiedLabel: string;
    minorModeBadge: string;
    minorModeDesc: string;
    deleteAccountBtn: string;
    deleteAccountConfirm: string;
    confirmDeleteYes: string;
    cancelBtn: string;
    searchPlaceholder: string;
    filterMinRating: string;
    allRatings: string;
    sortLabel: string;
    sortRating: string;
    sortExperience: string;
    sortReviews: string;
    sortRecommended: string;
    verifiedLawyer: string;
    experienceLabel: string;
    licenseLabel: string;
    writeReviewTitle: string;
    reviewTextPlaceholder: string;
    reviewCategoryLabel: string;
    submitReviewBtn: string;
    myCasesTitle: string;
    myCasesEmpty: string;
    editDocBtn: string;
    saveDocBtn: string;
    lawyerPracticeTitle: string;
    lawyerPracticeNotice: string;
    addCaseTitle: string;
    caseResultWon: string;
    caseResultLost: string;
    caseResultSettled: string;
    addCaseBtn: string;
    publishVacancyTitle: string;
    vacancyNeedsSub: string;
    vacancyNeedsApproval: string;
    subscriptionTitle: string;
    subscriptionActiveUntil: string;
    monthlyLabel: string;
    yearlyLabel: string;
    yearlyDiscount: string;
    payBtn: string;
    paymentSuccess: string;
    newOnPlatform: string;
    reviewsOnPlatform: string;
    casesCompleted: string;
    successRateLabel: string;
    insufficientData: string;
    showPhoneBtn: string;
    hidePhoneBtn: string;
    loginToRevealPhone: string;
    demoDataBadge: string;
    demoShortTag: string;
  };
  admin: {
    title: string;
    setupTitle: string;
    setupDesc: string;
    loginTitle: string;
    passcodeLabel: string;
    setupBtn: string;
    loginBtn: string;
    pendingTab: string;
    allTab: string;
    approveBtn: string;
    rejectBtn: string;
    reasonPlaceholder: string;
    viewDocBtn: string;
    noApplications: string;
  };
  pwa: {
    installBtn: string;
    offlineBadge: string;
    onlineRestored: string;
  };
}

export const MESSAGES: Record<Language, Messages> = {
  ru: {
    brandName: BRAND_CONFIG.name,
    brandShort: BRAND_CONFIG.nameRu,
    nav: {
      home: 'Главная',
      bot: 'ИИ-бот',
      knowledge: 'Знания',
      vacancies: 'Вакансии',
      cases: 'Моё дело',
      profile: 'Профиль',
      admin: 'Модерация',
      login: 'Войти',
      logout: 'Выйти',
      accessibilitySettings: 'Настройки доступности',
    },
    home: {
      h1: `Добро пожаловать в «${BRAND_CONFIG.nameRu}»`,
      description: 'Мы научим вас вашим правам, начиная с Конституции Республики Казахстан.',
      quoteText: '«Конституция — правовой паспорт народа»',
      quoteAuthor: 'Президент РК Касым-Жомарт Токаев',
      startBtn: 'Узнать своё право',
      authBtn: 'Войти',
      profileBtn: 'Личный кабинет',
      topCompanyHeading: 'Лучшая юридическая компания',
      topCompanySub: 'Лидер рейтинга по отзывам верифицированных клиентов',
      reviewsLabel: 'отзывов',
      lawyersCountLabel: 'юристов в штате',
      viewDirectoryBtn: 'Открыть каталог юристов',
      minorDirectoryNote: 'Подбор коммерческих юристов доступен гражданам с 18 лет.',
      scalesCaption: 'Знайте своё право',
      pillarsTitle: 'Как это работает',
      pillars: [
        {
          title: 'Изучите право',
          body: 'Задайте вопрос по законам РК и получите понятный ответ со статьями.',
        },
        {
          title: 'Подготовьте документ',
          body: 'Сформируйте готовое заявление или претензию в PDF и DOCX.',
        },
        {
          title: 'Обратитесь к юристу',
          body: 'Выберите проверенного специалиста или государственную помощь.',
        },
      ],
    },
    bot: {
      emblemCaption: 'Давайте разберёмся',
      disclaimer:
        'Ответы носят справочный характер и не заменяют консультацию юриста. Не вводите ИИН и другие персональные данные.',
      historyBtn: 'История чатов',
      newChatBtn: 'Новый чат',
      modeLearn: 'Узнать своё право',
      modeDefend: 'Защищать своё право',
      modeLawyerSearch: 'Поиск норм РК (Юрист)',
      minorBanner:
        'Активен режим защиты несовершеннолетнего (до 18 лет): бот объясняет ваши права понятным языком и помогает составить обращение к родителям или законным представителям.',
      inputPlaceholder: 'Задайте вопрос по законам РК или начните диалог...',
      sendBtn: 'Отправить',
      stopBtn: 'Остановить',
      retryBtn: 'Повторить',
      sendingStatus: 'печатает...',
      typingStatus: 'печатает...',
      copyBtn: 'Копировать',
      copiedBtn: 'Скопировано',
      sourcesTitle: 'Источники',
      welcomeTitle: 'Здравствуйте! Я ИИ-помощник ҚАЛҚАН по законам Республики Казахстан.',
      welcomeSubtitle: 'Опишите ситуацию или задайте вопрос своими словами — помогу разобраться и подскажу следующие шаги.',
      assistantUnavailable: 'Сервис ответа временно недоступен, попробуйте через минуту',
      blockClarification: '1. Уточнение и объяснение',
      blockLaws: '2. Применимые законы РК',
      blockSolution: '3. Как этим пользоваться / решение',
      offTopicTitle: 'Запрос вне правовой тематики',
      documentDraftTitle: 'Проект документа',
      saveToCaseBtn: 'Сохранить в «Моё дело»',
      exportPdfBtn: 'Скачать PDF',
      exportDocxBtn: 'Скачать DOCX',
      savedNotice: 'Сохранено в разделе «Моё дело».',
      lawyerChoiceQuestion:
        'С каким юристом вы хотите работать: государственным (бесплатная юридическая помощь) или частным?',
      stateLawyerBtn: 'Государственный (БГЮП)',
      privateLawyerBtn: 'Частный юрист / компания',
      stateLawyerInfo:
        'Вы имеете право на гарантированную государством бесплатную юридическую помощь (Закон РК «Об адвокатской деятельности и юридической помощи»). Обратитесь в региональную коллегию адвокатов или портал eOtinish / eGov.kz (1414).',
      recommendedTitle: 'Рекомендованные проверенные юристы по вашему делу',
      noHistory: 'Сохранённых чатов пока нет.',
      renameTitle: 'Новое название',
      deleteChat: 'Удалить',
      guestNotice: 'Войдите в аккаунт, чтобы сохранять историю чатов и дела в разделе «Моё дело».',
    },
    auth: {
      tabLogin: 'Вход',
      tabRegister: 'Регистрация',
      chooseTypeTitle: 'Выберите тип регистрации',
      citizenCardTitle: 'Гражданин (пользователь)',
      citizenCardDesc: 'Изучение прав, ИИ-консультации, сохранение дел, создание заявлений и поиск юристов (18+).',
      lawyerCardTitle: 'Юрист / Юридическая компания',
      lawyerCardDesc: 'Публикация профиля и вакансий после верификации документов, поиск норм РК, ведение личной практики.',
      loginTitle: 'Вход в личный кабинет',
      identifierLabel: 'Email или телефон (+7...)',
      passwordLabel: 'Пароль',
      submitLogin: 'Войти',
      backToChoice: 'Назад к выбору типа',
      firstName: 'Имя',
      lastName: 'Фамилия',
      middleName: 'Отчество (при наличии)',
      birthDate: 'Дата рождения',
      phone: 'Телефон (+7XXXXXXXXXX)',
      email: 'Электронная почта',
      password: 'Пароль (от 8 символов и цифра)',
      consentLabel: 'Даю согласие на обработку персональных данных согласно Закону РК «О персональных данных и их защите».',
      submitRegister: 'Зарегистрироваться',
      lawyerSubTypeLabel: 'Формат практики',
      privateLawyer: 'Частный юрист / адвокат',
      companyEmployee: 'Сотрудник юридической компании',
      lawCompany: 'Юридическая компания',
      experienceYears: 'Стаж работы (лет)',
      city: 'Город',
      specialization: 'Специализации (через запятую)',
      licenseNumber: 'Номер лицензии / членства палаты',
      bio: 'О себе / описание компании',
      companyName: 'Название компании',
      companyBin: 'БИН (12 цифр)',
      companyLawyersCount: 'Количество юристов в штате',
      documentsUploadLabel: 'Документы для верификации (PDF, JPG, PNG до 5 МБ)',
      documentsUploadHint: 'Удостоверение личности, диплом о высшем юридическом образовании, лицензия / учредительные документы.',
      verifyTitle: 'Подтверждение телефона и email',
      smsCodeLabel: 'SMS-код (6 цифр)',
      emailTokenLabel: 'Код подтверждения email',
      verifyPhoneBtn: 'Подтвердить телефон',
      verifyEmailBtn: 'Подтвердить email',
      resendBtn: 'Отправить коды повторно',
      verifiedBadge: 'Подтверждено',
      continueToProfile: 'Перейти в профиль',
    },
    profile: {
      title: 'Личный кабинет',
      tabOverview: 'Данные профиля',
      tabVacancies: 'Вакансии',
      tabCases: 'Моё дело',
      tabPractice: 'Моя практика (приватно)',
      tabSubscription: 'Тарифы и подписка',
      ageLabel: 'Возраст',
      yearsOld: 'лет',
      birthYearLabel: 'Год рождения',
      phoneLabel: 'Телефон',
      emailLabel: 'Email',
      verifiedLabel: 'Верифицирован',
      unverifiedLabel: 'Ожидает подтверждения',
      minorModeBadge: 'Режим несовершеннолетнего (до 18 лет)',
      minorModeDesc:
        'Для защиты ваших прав каталог коммерческих юристов и составление процессуальных исков отключены. Вы можете изучать законы РК с ИИ-ботом и готовить обращения к родителям.',
      deleteAccountBtn: 'Удалить аккаунт и данные',
      deleteAccountConfirm: 'Вы уверены? Все ваши дела, чаты и персональные данные будут безвозвратно удалены.',
      confirmDeleteYes: 'Да, удалить навсегда',
      cancelBtn: 'Отмена',
      searchPlaceholder: 'Поиск по ФИО, специализации, городу...',
      filterMinRating: 'Минимальный рейтинг',
      allRatings: 'Любой рейтинг',
      sortLabel: 'Сортировка',
      sortRating: 'По рейтингу',
      sortExperience: 'По стажу',
      sortReviews: 'По отзывам',
      sortRecommended: 'Рекомендованные',
      verifiedLawyer: 'Верифицирован',
      experienceLabel: 'Стаж',
      licenseLabel: 'Лицензия',
      writeReviewTitle: 'Оставить отзыв',
      reviewTextPlaceholder: 'Опишите опыт работы с юристом...',
      reviewCategoryLabel: 'Категория спора',
      submitReviewBtn: 'Отправить отзыв',
      myCasesTitle: 'Моё дело — сохранённые консультации и документы',
      myCasesEmpty: 'У вас пока нет сохранённых дел. Начните диалог в режиме «Защищать своё право».',
      editDocBtn: 'Редактировать документ',
      saveDocBtn: 'Сохранить изменения',
      lawyerPracticeTitle: 'Приватный учёт дел юриста',
      lawyerPracticeNotice: 'Эти записи видите только вы. Обезличенная статистика выигранных дел повышает релевантность рекомендаций.',
      addCaseTitle: 'Добавить завершённое дело',
      caseResultWon: 'Выиграно',
      caseResultLost: 'Проиграно',
      caseResultSettled: 'Мировое соглашение',
      addCaseBtn: 'Добавить дело',
      publishVacancyTitle: 'Мои услуги и вакансии',
      vacancyNeedsSub: 'Для публикации услуг оформите активную подписку во вкладке «Тарифы и подписка».',
      vacancyNeedsApproval: 'Публикация станет доступна после подтверждения ваших документов администратором.',
      subscriptionTitle: 'Подписка для юристов и юридических компаний',
      subscriptionActiveUntil: 'Активна до',
      monthlyLabel: 'Ежемесячно',
      yearlyLabel: 'Ежегодно',
      yearlyDiscount: 'Скидка 20%',
      payBtn: 'Оформить и оплатить (тенге)',
      paymentSuccess: 'Подписка успешно активирована!',
      newOnPlatform: 'Новый на платформе',
      reviewsOnPlatform: 'Отзывов на платформе',
      casesCompleted: 'Завершено дел',
      successRateLabel: 'Успешных',
      insufficientData: 'Мало данных',
      showPhoneBtn: 'Показать номер',
      hidePhoneBtn: 'Скрыть номер',
      loginToRevealPhone: 'Войдите (18+), чтобы показать номер',
      demoDataBadge: 'Демо-данные',
      demoShortTag: 'демо',
    },
    admin: {
      title: 'Панель модерации регистраций юристов',
      setupTitle: 'Первичная настройка пароля администратора',
      setupDesc: 'Пароль модератора ещё не задан. Создайте надёжный пароль для доступа к проверке документов юристов и компаний.',
      loginTitle: 'Вход администратора модерации',
      passcodeLabel: 'Пароль модератора',
      setupBtn: 'Установить пароль и войти',
      loginBtn: 'Войти в панель модерации',
      pendingTab: 'На проверке',
      allTab: 'Все заявки',
      approveBtn: 'Одобрить',
      rejectBtn: 'Отклонить',
      reasonPlaceholder: 'Причина отклонения (обязательно при отказе)...',
      viewDocBtn: 'Открыть документ',
      noApplications: 'Заявок по выбранному фильтру нет.',
    },
    pwa: {
      installBtn: 'Установить приложение',
      offlineBadge: 'Офлайн-режим: доступны сохранённые материалы',
      onlineRestored: 'Подключение восстановлено',
    },
  },
  kk: {
    brandName: BRAND_CONFIG.name,
    brandShort: BRAND_CONFIG.nameKk,
    nav: {
      home: 'Басты бет',
      bot: 'ЖИ-бот',
      knowledge: 'Білім базасы',
      vacancies: 'Вакансиялар',
      cases: 'Менің ісім',
      profile: 'Профиль',
      admin: 'Модерация',
      login: 'Кіру',
      logout: 'Шығу',
      accessibilitySettings: 'Қолжетімділік баптаулары',
    },
    home: {
      h1: `«${BRAND_CONFIG.nameKk}» жобасына қош келдіңіз`,
      description: 'Біз сізге құқықтарыңызды Қазақстан Республикасының Конституциясынан бастап үйретеміз.',
      quoteText: '«Ата Заң — халықтың заңды төлқұжаты»',
      quoteAuthor: 'ҚР Президенті Қасым-Жомарт Тоқаев',
      startBtn: 'Құқығымды білу',
      authBtn: 'Кіру',
      profileBtn: 'Жеке кабинет',
      topCompanyHeading: 'Үздік заң компаниясы',
      topCompanySub: 'Тексерілген клиенттердің пікірлері бойынша рейтинг көшбасшысы',
      reviewsLabel: 'пікір',
      lawyersCountLabel: 'штаттағы заңгер',
      viewDirectoryBtn: 'Заңгерлер каталогын ашу',
      minorDirectoryNote: 'Коммерциялық заңгерлерді таңдау 18 жастан бастап қолжетімді.',
      scalesCaption: 'Мән-жайды анықтайық',
      pillarsTitle: 'Платформа қалай жұмыс істейді',
      pillars: [
        {
          title: 'Құқығыңызды біліңіз',
          body: 'ҚР заңдары бойынша сұрақ қойып, баптармен түсінікті жауап алыңыз.',
        },
        {
          title: 'Құжат дайындаңыз',
          body: 'Дайын өтініш пен талап-хатты PDF және DOCX форматында жүктеңіз.',
        },
        {
          title: 'Заңгерге жүгініңіз',
          body: 'Тексерілген маманды немесе мемлекеттік тегін көмекті таңдаңыз.',
        },
      ],
    },
    bot: {
      emblemCaption: 'Мән-жайды анықтайық',
      disclaimer:
        'Жауаптар анықтамалық сипатқа ие және заңгер кеңесін алмастырмайды. ЖСН және басқа дербес деректерді енгізбеңіз.',
      historyBtn: 'Чаттар тарихы',
      newChatBtn: 'Жаңа чат',
      modeLearn: 'Өз құқығыңды білу',
      modeDefend: 'Өз құқығыңды қорғау',
      modeLawyerSearch: 'ҚР нормаларын іздеу (Заңгер)',
      minorBanner:
        'Кәмелетке толмағандарды қорғау режимі (18 жасқа дейін): бот құқықтарыңызды түсінікті тілде түсіндіреді және ата-анаға немесе заңды өкілдерге өтініш дайындауға көмектеседі.',
      inputPlaceholder: 'ҚР заңдары бойынша сұрақ қойыңыз немесе диалогты бастаңыз...',
      sendBtn: 'Жіберу',
      stopBtn: 'Тоқтату',
      retryBtn: 'Қайталау',
      sendingStatus: 'жазып жатыр...',
      typingStatus: 'жазып жатыр...',
      copyBtn: 'Көшіру',
      copiedBtn: 'Көшірілді',
      sourcesTitle: 'Дереккөздер',
      welcomeTitle: 'Сәлеметсіз бе! Мен Қазақстан Республикасының заңдары бойынша ҚАЛҚАН ЖИ-көмекшісімін.',
      welcomeSubtitle: 'Жағдайды өз сөзіңізбен баяндаңыз немесе сұрақ қойыңыз — мән-жайды анықтап, келесі қадамдарды көрсетемін.',
      assistantUnavailable: 'Жауап беру қызметі уақытша қолжетімсіз, бір минуттан кейін қайталап көріңіз',
      blockClarification: '1. Нақтылау және түсіндіру',
      blockLaws: '2. Қолданылатын ҚР заңдары',
      blockSolution: '3. Мұны қалай қолдану керек / шешім',
      offTopicTitle: 'Құқықтық тақырыптан тыс сұрау',
      documentDraftTitle: 'Құжат жобасы',
      saveToCaseBtn: '«Менің ісім» бөліміне сақтау',
      exportPdfBtn: 'PDF жүктеу',
      exportDocxBtn: 'DOCX жүктеу',
      savedNotice: '«Менің ісім» бөліміне сақталды.',
      lawyerChoiceQuestion:
        'Қандай заңгермен жұмыс істегіңіз келеді: мемлекеттік (тегін заң көмегі) немесе жекеменшік?',
      stateLawyerBtn: 'Мемлекеттік (ТМККК)',
      privateLawyerBtn: 'Жеке заңгер / компания',
      stateLawyerInfo:
        'Сіз мемлекет кепілдік берген тегін заң көмегін алуға құқылысыз («Адвокаттық қызмет және заң көмегі туралы» ҚР Заңы). Өңірлік адвокаттар алқасына немесе eOtinish / eGov.kz (1414) порталына жүгініңіз.',
      recommendedTitle: 'Ісіңіз бойынша ұсынылған тексерілген заңгерлер',
      noHistory: 'Сақталған чаттар әзірге жоқ.',
      renameTitle: 'Жаңа атау',
      deleteChat: 'Жою',
      guestNotice: 'Чат тарихын және істерді сақтау үшін аккаунтқа кіріңіз.',
    },
    auth: {
      tabLogin: 'Кіру',
      tabRegister: 'Тіркелу',
      chooseTypeTitle: 'Тіркелу түрін таңдаңыз',
      citizenCardTitle: 'Азамат (пайдаланушы)',
      citizenCardDesc: 'Құқықтарды үйрену, ЖИ-кеңес, істерді сақтау, өтініш жасау және заңгер таңдау (18+).',
      lawyerCardTitle: 'Заңгер / Заң компаниясы',
      lawyerCardDesc: 'Құжаттар тексерілгеннен кейін профиль мен қызметтерді жариялау, ҚР нормаларын іздеу, жеке тәжірибе.',
      loginTitle: 'Жеке кабинетке кіру',
      identifierLabel: 'Email немесе телефон (+7...)',
      passwordLabel: 'Құпиясөз',
      submitLogin: 'Кіру',
      backToChoice: 'Таңдауға оралу',
      firstName: 'Аты',
      lastName: 'Тегі',
      middleName: 'Әкесінің аты (бар болса)',
      birthDate: 'Туған күні',
      phone: 'Телефон (+7XXXXXXXXXX)',
      email: 'Электрондық пошта',
      password: 'Құпиясөз (кемінде 8 таңба және сан)',
      consentLabel: '«Дербес деректер және оларды қорғау туралы» ҚР Заңына сәйкес деректерді өңдеуге келісім беремін.',
      submitRegister: 'Тіркелу',
      lawyerSubTypeLabel: 'Қызмет түрі',
      privateLawyer: 'Жеке заңгер / адвокат',
      companyEmployee: 'Заң компаниясының қызметкері',
      lawCompany: 'Заң компаниясы',
      experienceYears: 'Еңбек өтілі (жыл)',
      city: 'Қала',
      specialization: 'Мамандану салалары (үтір арқылы)',
      licenseNumber: 'Лицензия / палата нөмірі',
      bio: 'Өзіңіз / компания туралы',
      companyName: 'Компания атауы',
      companyBin: 'БСН / БИН (12 цифр)',
      companyLawyersCount: 'Штаттағы заңгерлер саны',
      documentsUploadLabel: 'Тексеруге арналған құжаттар (PDF, JPG, PNG 5 МБ дейін)',
      documentsUploadHint: 'Жеке куәлік, жоғары заң білімі дипломы, лицензия немесе құрылтай құжаттары.',
      verifyTitle: 'Телефон мен email растау',
      smsCodeLabel: 'SMS-код (6 цифр)',
      emailTokenLabel: 'Email растау коды',
      verifyPhoneBtn: 'Телефонды растау',
      verifyEmailBtn: 'Email растау',
      resendBtn: 'Кодтарды қайта жіберу',
      verifiedBadge: 'Расталды',
      continueToProfile: 'Профильге өту',
    },
    profile: {
      title: 'Жеке кабинет',
      tabOverview: 'Профиль деректері',
      tabVacancies: 'Вакансиялар',
      tabCases: 'Менің ісім',
      tabPractice: 'Менің тәжірибем (жабық)',
      tabSubscription: 'Тарифтер және жазылым',
      ageLabel: 'Жасы',
      yearsOld: 'жас',
      birthYearLabel: 'Туған жылы',
      phoneLabel: 'Телефон',
      emailLabel: 'Email',
      verifiedLabel: 'Расталған',
      unverifiedLabel: 'Растауды күтуде',
      minorModeBadge: 'Кәмелетке толмаған режим (18 жасқа дейін)',
      minorModeDesc:
        'Құқықтарыңызды қорғау мақсатында коммерциялық заңгерлер каталогы мен сот талап-арыздарын жасау өшірілген. ЖИ-ботпен заңдарды үйреніп, ата-анаға өтініш дайындай аласыз.',
      deleteAccountBtn: 'Аккаунт пен деректерді жою',
      deleteAccountConfirm: 'Сенімдісіз бе? Барлық істеріңіз, чаттарыңыз және дербес деректеріңіз қайтарымсыз жойылады.',
      confirmDeleteYes: 'Иә, толық жою',
      cancelBtn: 'Болдырмау',
      searchPlaceholder: 'Аты-жөні, мамандану, қала бойынша іздеу...',
      filterMinRating: 'Ең төменгі рейтинг',
      allRatings: 'Кез келген рейтинг',
      sortLabel: 'Сұрыптау',
      sortRating: 'Рейтинг бойынша',
      sortExperience: 'Өтілі бойынша',
      sortReviews: 'Пікірлер бойынша',
      sortRecommended: 'Ұсынылғандар',
      verifiedLawyer: 'Тексерілген',
      experienceLabel: 'Өтілі',
      licenseLabel: 'Лицензия',
      writeReviewTitle: 'Пікір қалдыру',
      reviewTextPlaceholder: 'Заңгермен жұмыс тәжірибеңізді сипаттаңыз...',
      reviewCategoryLabel: 'Дау санаты',
      submitReviewBtn: 'Пікір жіберу',
      myCasesTitle: 'Менің ісім — сақталған кеңестер мен құжаттар',
      myCasesEmpty: 'Сақталған істер әлі жоқ. «Өз құқығыңды қорғау» режимінде диалог бастаңыз.',
      editDocBtn: 'Құжатты өңдеу',
      saveDocBtn: 'Өзгерістерді сақтау',
      lawyerPracticeTitle: 'Заңгер істерінің жабық есебі',
      lawyerPracticeNotice: 'Бұл жазбаларды тек өзіңіз көресіз. Ұтылмаған істердің иесіз статистикасы ұсыныс дәлдігін арттырады.',
      addCaseTitle: 'Аяқталған іс қосу',
      caseResultWon: 'Ұтылды (жеңіс)',
      caseResultLost: 'Жеңіліс',
      caseResultSettled: 'Татуласу келісімі',
      addCaseBtn: 'Істі қосу',
      publishVacancyTitle: 'Менің қызметтерім мен вакансияларым',
      vacancyNeedsSub: 'Қызметтерді жариялау үшін «Тарифтер және жазылым» бөлімінде белсенді жазылым рәсімдеңіз.',
      vacancyNeedsApproval: 'Құжаттарыңызды әкімші растағаннан кейін жариялау ашылады.',
      subscriptionTitle: 'Заңгерлер мен заң компанияларына арналған жазылым',
      subscriptionActiveUntil: 'Белсенді мерзімі:',
      monthlyLabel: 'Ай сайын',
      yearlyLabel: 'Жыл сайын',
      yearlyDiscount: '20% жеңілдік',
      payBtn: 'Рәсімдеу және төлеу (теңге)',
      paymentSuccess: 'Жазылым сәтті белсендірілді!',
      newOnPlatform: 'Платформада жаңа',
      reviewsOnPlatform: 'Платформадағы пікірлер',
      casesCompleted: 'Аяқталған істер',
      successRateLabel: 'Сәтті істер',
      insufficientData: 'Деректер аз',
      showPhoneBtn: 'Нөмірді көрсету',
      hidePhoneBtn: 'Нөмірді жасыру',
      loginToRevealPhone: 'Нөмірді көру үшін кіріңіз (18+)',
      demoDataBadge: 'Демо-деректер',
      demoShortTag: 'демо',
    },
    admin: {
      title: 'Заңгерлер тіркелуін модерациялау панелі',
      setupTitle: 'Әкімші құпиясөзін бастапқы баптау',
      setupDesc: 'Модератор құпиясөзі әлі орнатылмаған. Құжаттарды тексеру панеліне кіру үшін сенімді құпиясөз жасаңыз.',
      loginTitle: 'Модерация әкімшісіне кіру',
      passcodeLabel: 'Модератор құпиясөзі',
      setupBtn: 'Құпиясөз орнату және кіру',
      loginBtn: 'Модерация панеліне кіру',
      pendingTab: 'Тексеруде',
      allTab: 'Барлық өтінімдер',
      approveBtn: 'Мақұлдау',
      rejectBtn: 'Бас тарту',
      reasonPlaceholder: 'Бас тарту себебі (міндетті)...',
      viewDocBtn: 'Құжатты ашу',
      noApplications: 'Таңдалған сүзгі бойынша өтінім жоқ.',
    },
    pwa: {
      installBtn: 'Қосымшаны орнату',
      offlineBadge: 'Офлайн режим: сақталған материалдар қолжетімді',
      onlineRestored: 'Байланыс қалпына келтірілді',
    },
  },
};
