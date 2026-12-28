// תוכן הלימוד: כל מילה היא [אנגלית, תמונה, עברית]
export const LETTERS = [
  ['A','apple','🍎'],['B','ball','⚽'],['C','cat','🐱'],['D','dog','🐶'],['E','egg','🥚'],['F','fish','🐟'],
  ['G','goat','🐐'],['H','hat','🎩'],['I','igloo','🛖'],['J','juice','🧃'],['K','key','🔑'],['L','lion','🦁'],
  ['M','moon','🌙'],['N','nose','👃'],['O','octopus','🐙'],['P','pizza','🍕'],['Q','queen','👸'],['R','rain','🌧️'],
  ['S','sun','☀️'],['T','tree','🌳'],['U','umbrella','☂️'],['V','violin','🎻'],['W','whale','🐳'],['X','fox','🦊'],
  ['Y','yo-yo','🪀'],['Z','zebra','🦓'],
].map(([letter, word, pic]) => ({ id: letter, letter, word, pic }));

const words = rows => rows.map(([en, pic, he]) => ({ id: en, en, pic, he }));
const WORD_LEVELS = [
  { game: 'listen', title: 'מקשיבים ומוצאים', from: 0, to: 7 },
  { game: 'build', title: 'בונים מילה', from: 0, to: 7 },
  { game: 'memory', title: 'זיכרון', from: 7, to: 14 },
  { game: 'missing', title: 'האות שברחה', from: 7, to: 14 },
  { game: 'dictation', title: 'הכתבה', from: 0, to: 14 },
  { game: 'boss', title: 'המבחן של המפלצת', from: 0, to: 14 },
];

export const WORLDS = [
  { id: 'letters', name: 'חוף האותיות', host: 'octopus', hostName: 'אוקטי', kind: 'letters', items: LETTERS,
    hello: 'האותיות נשטפו לחוף. בוא נאסוף אותן!',
    levels: [
      { game: 'pop', title: 'בלונים A עד I', from: 0, to: 9 },
      { game: 'memory', title: 'גדולה וקטנה', from: 0, to: 9 },
      { game: 'pop', title: 'בלונים J עד R', from: 9, to: 18 },
      { game: 'trace', title: 'כותבים באצבע', from: 0, to: 26 },
      { game: 'pop', title: 'בלונים S עד Z', from: 18, to: 26 },
      { game: 'boss', title: 'המבחן של המפלצת', from: 0, to: 26 },
    ] },
  { id: 'animals', name: 'יער החיות', host: 'fox', hostName: 'פוקסי', kind: 'words', levels: WORD_LEVELS,
    hello: 'ששש... החיות מתחבאות. תקשיב טוב!',
    items: words([['cat','🐱','חתול'],['dog','🐶','כלב'],['pig','🐷','חזיר'],['cow','🐮','פרה'],['fox','🦊','שועל'],['bee','🐝','דבורה'],['hen','🐔','תרנגולת'],
      ['fish','🐟','דג'],['frog','🐸','צפרדע'],['duck','🦆','ברווז'],['bear','🐻','דוב'],['lion','🦁','אריה'],['bird','🐦','ציפור'],['wolf','🐺','זאב']]) },
  { id: 'space', name: 'תחנת החלל', host: 'robot', hostName: 'ביפ', kind: 'words', levels: WORD_LEVELS,
    hello: 'ביפ בופ! צבעים ומספרים מרחפים בכל מקום.',
    items: words([['red','🔴','אדום'],['blue','🔵','כחול'],['one','1️⃣','אחת'],['two','2️⃣','שתיים'],['six','6️⃣','שש'],['ten','🔟','עשר'],['sun','☀️','שמש'],
      ['moon','🌙','ירח'],['star','⭐','כוכב'],['green','🟢','ירוק'],['black','⚫','שחור'],['four','4️⃣','ארבע'],['five','5️⃣','חמש'],['nine','9️⃣','תשע']]) },
  { id: 'food', name: 'המסעדה של פנדי', host: 'panda', hostName: 'פנדי', kind: 'words', levels: WORD_LEVELS,
    hello: 'יש לי הזמנות באנגלית. תעזור לי לבשל?',
    items: words([['egg','🥚','ביצה'],['pie','🥧','פאי'],['jam','🍓','ריבה'],['tea','🍵','תה'],['nut','🥜','אגוז'],['ice','🧊','קרח'],['cup','🥤','כוס'],
      ['cake','🍰','עוגה'],['milk','🥛','חלב'],['rice','🍚','אורז'],['corn','🌽','תירס'],['apple','🍎','תפוח'],['bread','🍞','לחם'],['pizza','🍕','פיצה']]) },
  { id: 'castle', name: 'הטירה', host: 'girl', hostName: 'האבירה מאיה', kind: 'words', levels: WORD_LEVELS,
    hello: 'ברוך הבא לטירה! כולם פה מדברים אנגלית.',
    items: words([['boy','👦','ילד'],['man','👨','איש'],['mom','👩','אימא'],['baby','👶','תינוק'],['king','🤴','מלך'],['eye','👁️','עין'],['leg','🦵','רגל'],
      ['girl','👧','ילדה'],['queen','👸','מלכה'],['hand','✋','יד'],['nose','👃','אף'],['ear','👂','אוזן'],['foot','🦶','כף רגל'],['hero','🦸','גיבור']]) },
  { id: 'ice', name: 'ארץ הקרח', host: 'penguin', hostName: 'פלאפי', kind: 'words', levels: WORD_LEVELS,
    hello: 'קר פה! נחפש חפצים מתחת לשלג.',
    items: words([['hat','🎩','כובע'],['bus','🚌','אוטובוס'],['car','🚗','מכונית'],['bed','🛏️','מיטה'],['key','🔑','מפתח'],['bag','🎒','תיק'],['box','📦','קופסה'],
      ['book','📖','ספר'],['ball','⚽','כדור'],['door','🚪','דלת'],['ship','🚢','ספינה'],['tree','🌳','עץ'],['house','🏠','בית'],['train','🚂','רכבת']]) },
  { id: 'city', name: 'עיר המשפטים', host: 'boy', hostName: 'טום', kind: 'sentences',
    hello: 'פה מדברים במשפטים שלמים. רק לאלופים!',
    levels: [
      { game: 'listen', title: 'מקשיבים למשפט', from: 0, to: 6 },
      { game: 'order', title: 'מסדרים משפט', from: 0, to: 6 },
      { game: 'listen', title: 'מקשיבים לעוד', from: 6, to: 12 },
      { game: 'gap', title: 'המילה שברחה', from: 6, to: 12 },
      { game: 'order', title: 'אלוף המשפטים', from: 0, to: 12 },
      { game: 'boss', title: 'המבחן של המפלצת', from: 0, to: 12 },
    ],
    items: words([['I see a cat','🐱','אני רואה חתול'],['The dog is big','🐶','הכלב גדול'],['I like pizza','🍕','אני אוהב פיצה'],['The sun is hot','☀️','השמש חמה'],
      ['It is a red car','🚗','זאת מכונית אדומה'],['The fish can swim','🐟','הדג יודע לשחות'],['I have a ball','⚽','יש לי כדור'],['The bird can fly','🐦','הציפור יודעת לעוף'],
      ['The baby is small','👶','התינוק קטן'],['I go to bed','🛏️','אני הולך למיטה'],['My hat is black','🎩','הכובע שלי שחור'],['We play in the rain','🌧️','אנחנו משחקים בגשם']]) },
];

export const HATS = [
  { id: 'cap', name: 'כובע מצחייה', price: 40 },
  { id: 'party', name: 'כובע מסיבה', price: 80 },
  { id: 'phones', name: 'אוזניות', price: 120 },
  { id: 'wizard', name: 'כובע קוסם', price: 180 },
  { id: 'crown', name: 'כתר זהב', price: 260 },
];
export const AVATARS = [['fox','שועל'],['robot','רובוט'],['boy','ילד'],['girl','ילדה'],['panda','פנדה'],['penguin','פינגווין']];
