/* =============================================================
   poly coffeehouse · Take an Order Without Guessing
   All learner-facing text (Hebrew). Logic lives in app.js.
   Every activity has its own customer and its own order:
     stage 02 example · medium hot cappuccino, soy, extra shot, croissant
     ask vs. assume   · small latte with soy
     Dana (counter)   · large iced latte, oat, no sugar, warmed blueberry muffin, to go
     Omer (build)     · medium iced latte, extra shot, almond milk, for here
     Maya (allergy)   · medium hot chai latte, chocolate cookie, to go, peanut allergy
     customer (read-back) · small hot americano, soy milk on the side, warmed cheese sandwich, to go
     Noam (final)     · large hot flat white, one shot, oat, chocolate cookie, to go, sesame
   ============================================================= */
'use strict';

/* Keep "3/8" style numbers left-to-right inside Hebrew text. */
const ltr = (text) => `⁦${text}⁩`;
const frac = (a, b) => ltr(`${a}/${b}`);

/* Module stages, in order. Ids match the <section> ids in index.html. */
const STAGES = [
  { id: 'welcome',  label: 'פתיחה' },
  { id: 'ticket',   label: 'מה יש בהזמנה' },
  { id: 'counter',  label: 'דנה בדלפק' },
  { id: 'build',    label: 'מכינים לעומר' },
  { id: 'allergy',  label: 'אלרגיות' },
  { id: 'readback', label: 'הקראה חוזרת' },
  { id: 'final',    label: 'המשמרת' },
  { id: 'done',     label: 'סיום' }
];

/* Characters, drawn by app.js. */
const PEOPLE = {
  dana:  { hair: 'bun',   hairColor: '#5b2a12', shirt: '#1e4fd8', skin: '#f2c9a0', top: 'cardigan' },
  omer:  { hair: 'short', hairColor: '#1d1d1d', shirt: '#d7261e', skin: '#d9a477', top: 'hoodie' },
  maya:  { hair: 'curly', hairColor: '#3a1708', shirt: '#ffd23f', skin: '#a8653a', top: 'tee', earrings: true },
  guest: { hair: 'cap',   hairColor: '#1e4fd8', shirt: '#9fd3e6', skin: '#e8b98c', top: 'tee' },
  noam:  { hair: 'wavy',  hairColor: '#7e4524', shirt: '#fff1b8', skin: '#f2c9a0', top: 'shirt', glasses: true },
  you:   { hair: 'short', hairColor: '#3a1708', shirt: '#f4f4f4', skin: '#e8b98c', top: 'apron' },
  shira: { hair: 'wavy',  hairColor: '#c4642a', shirt: '#9fd3e6', skin: '#f2c9a0', top: 'tee', earrings: true },
  /* The shift supervisor: the learner's guide through the whole module. */
  boss:  { hair: 'pony',  hairColor: '#1d1d1d', shirt: '#1d1d1d', skin: '#d9a477', top: 'apron', apronColor: '#ffd23f', headset: true, badge: true }
};

/* Rotem, the shift supervisor, guides the learner with one short line per chapter. */
const BOSS_NAME = 'רותם';
const GUIDE = {
  welcome: 'בוקר טוב! אני רותם, האחמ"שית. היום אני איתכם במשמרת הראשונה.',
  ticket: 'קודם כול, בואו נראה מה צריך לדעת על כל הזמנה.',
  counter: 'זו דנה, לקוחה קבועה. היא תמיד ממהרת, אז שימו לב לכל פרט.',
  build: 'עכשיו מכינים. אם עומר לא אמר משהו, שואלים אותו לפני שמוזגים.',
  allergy: 'לקוחות לא תמיד מספרים על אלרגיה. לשאול זה התפקיד שלכם.',
  readback: 'חזרה על ההזמנה לוקחת עשר שניות וחוסכת הכנה מחדש. תקשיבו.',
  final: 'עכשיו אתם מול לקוח חדש. אני כאן אם צריך.'
};

/* =============================================================
   Stage 02 · What's in the order: pinned scroll story, one detail at a time.
   The receipt here is a neutral example order (not Dana's).
   ============================================================= */
const FIELDS = [
  { key: 'item',    label: 'פריט',        ask: '"איזה מהם?"',                  why: '"מאפין" יכול להיות כל אחד משלושה מאפינים.',        sample: 'קפוצ׳ינו' },
  { key: 'size',    label: 'גודל',        ask: '"איזה גודל?"',                 why: 'גודל אחר זה כוס אחרת, מתכון אחר ומחיר אחר.',         sample: 'בינוני' },
  { key: 'temp',    label: 'חם או קר',    ask: '"חם או קר?"',                  why: 'זה משנה את כל ההכנה של המשקה.',                       sample: 'חם' },
  { key: 'milk',    label: 'חלב',         ask: '"איזה חלב?"',                  why: 'סוג החלב הוא בחירה של הלקוח, לא ברירת מחדל.',        sample: 'סויה' },
  { key: 'mods',    label: 'שינויים',     ask: '"להוסיף או לשנות משהו?"',      why: 'שוט נוסף, סירופ, בלי סוכר. שינוי קטן, משקה אחר.',     sample: 'שוט נוסף' },
  { key: 'food',    label: 'מאפה',        ask: '"לחמם?"',                      why: 'כשיש כמה אפשרויות, שואלים ולא בוחרים לבד.',          sample: 'קרואסון, לא מחומם' },
  { key: 'service', label: 'כאן או לקחת', ask: '"לשבת או לקחת?"',              why: 'זה קובע את הכוס, הצלחת והאריזה.',                    sample: 'לשבת כאן' },
  { key: 'allergy', label: 'אלרגיה',      ask: '"יש אלרגיה שחשוב שנדע עליה?"', why: 'שואלים תמיד, גם כשהלקוח לא מזכיר.',                  sample: 'אין (נשאל)' }
];

/* Ask vs. assume: one short order, two ways to handle it. */
const ASSUME_SCENE = {
  order: 'הפוך, בבקשה.',
  guess: { think: 'בטח רגיל וגדול…', reply: 'רגע, ביקשתי עם סויה…', mood: 'sad', stamp: '✕ מכינים מחדש' },
  ask: { say: 'איזה חלב, ואיזה גודל?', reply: 'סויה, קטן. תודה!', mood: 'happy', stamp: '✓ נכון כבר בפעם הראשונה' }
};

/* Deck: question or guess? One card at a time. */
const SORT_ITEMS = [
  { text: '"חם או קר?"', answer: 'ask',
    right: 'שאלה קצרה שמציעה אפשרויות.',
    wrong: 'זו שאלה אמיתית: הלקוח בוחר, לא אתם.' },
  { text: '"בינוני זה בסדר, נכון?"', answer: 'assume',
    right: 'זה נשמע כמו שאלה, אבל הגודל כבר נבחר.',
    wrong: 'שימו לב: הגודל כבר נבחר בשביל הלקוח.' },
  { text: 'מקישים חלב רגיל, כי רוב האנשים לוקחים רגיל.', answer: 'assume',
    right: '"רוב האנשים" זה לא הלקוח שעומד מולכם.',
    wrong: 'אף אחד לא שאל. גם בחירה פופולרית היא ניחוש.' },
  { text: '"איזה מאפין, אוכמניות או בננה?"', answer: 'ask',
    right: 'כשמציעים אפשרויות, "מאפין" הופך לפריט מוגדר.',
    wrong: 'זו שאלה טובה: היא הופכת בקשה כללית לפריט אחד.' },
  { text: 'הלקוח לא אמר כלום על אלרגיה, אז אין לו.', answer: 'assume',
    right: 'שתיקה היא לא תשובה.',
    wrong: 'זה שהלקוח לא הזכיר אלרגיה לא אומר שאין לו.' }
];

/* =============================================================
   Stage 03 · Dana at the counter. One decision at a time.
   ============================================================= */
const COUNTER = {
  queueStart: 6,
  queueRush: 8,
  receipt: { no: '0412', time: '08:10', customer: 'דנה' },
  start: { item: 'לאטה' },
  steps: [
    {
      id: 'counter-open',
      type: 'reply',
      before: [{ who: 'dana', text: 'היי! אפשר לאטה?' }],
      prompt: 'מה עונים לדנה?',
      options: [
        { text: '"בטח!" ומקישים לאטה בינוני חם.', correct: false, reaction: 'רגע, בעצם רציתי קר.',
          feedback: 'זה ניחוש. הגודל והטמפרטורה עוד לא ידועים.' },
        { text: '"בשמחה! חם או קר, ואיזה גודל?"', correct: true,
          feedback: 'שני פרטים חסרים, שאלה אחת קצרה.' },
        { text: '"מעולה. עוד משהו?"', correct: false, reaction: 'לא חשוב לך איך אני רוצה אותו?',
          feedback: 'קודם סוגרים את המשקה, ורק אחר כך מוסיפים דברים.' }
      ],
      after: [
        { who: 'you', text: 'בשמחה! חם או קר, ואיזה גודל?' },
        { who: 'dana', text: 'קר, גדול. עם חלב שיבולת שועל, אם יש.' }
      ],
      receipt: { size: 'גדול', temp: 'קר', milk: 'שיבולת שועל' }
    },
    {
      id: 'counter-details',
      type: 'reply',
      prompt: 'המשקה כמעט סגור. מה עוד שואלים את דנה?',
      options: [
        { text: '"עם סוכר כמו תמיד, נכון?"', correct: false, reaction: 'לא, דווקא בלי סוכר.',
          feedback: 'זה ניחוש שנשמע כמו שאלה. שואלים שאלה פתוחה.' },
        { text: '"זהו, אני מעביר להכנה."', correct: false, reaction: 'רגע, לא שאלת אם אני לוקחת.',
          feedback: 'עוד חסרים שינויים, וכאן או לקחת.' },
        { text: '"להוסיף או לשנות משהו? ולשבת או לקחת?"', correct: true,
          feedback: 'שני הפרטים שחסרים, בשאלה אחת קצרה.' }
      ],
      after: [
        { who: 'you', text: 'להוסיף או לשנות משהו? ולשבת או לקחת?' },
        { who: 'dana', text: 'בלי סוכר. לקחת. ואחד מהמאפינים האלה.' }
      ],
      receipt: { mods: 'בלי סוכר', service: 'לקחת', food: { text: 'מאפין… איזה?', open: true } }
    },
    {
      id: 'counter-muffin',
      type: 'reply',
      scene: 'pastry',
      before: [{ who: 'dana', text: 'אחד מאלה, בוויטרינה. הם נראים טוב!' }],
      prompt: 'מה עונים לדנה?',
      options: [
        { text: 'לוקחים אוכמניות, זה הכי נמכר.', correct: false, reaction: 'רגע, עוד לא אמרתי איזה…',
          feedback: 'גם אם זה הכי נמכר, זה עדיין ניחוש.' },
        { text: '"אוכמניות או בננה? ולחמם?"', correct: true,
          feedback: 'שתי שאלות קצרות, וגם המאפה וגם ההכנה סגורים.' },
        { text: '"לחמם לך?"', correct: false, reaction: 'בטח, אבל איזה מאפין?',
          feedback: 'קודם מבררים איזה מאפה, ואחר כך איך להכין אותו.' }
      ],
      after: [{ who: 'you', text: 'אוכמניות או בננה? ולחמם?' }, { who: 'dana', text: 'אוכמניות. מחומם, בבקשה!' }],
      receipt: { food: 'מאפין אוכמניות, מחומם' }
    },
    {
      id: 'counter-rush',
      type: 'keys',
      before: [{ who: 'boss', text: 'שימו לב, כבר 8 אנשים בתור והבר מחכה להזמנות.' }],
      rush: true,
      prompt: 'ההזמנה נראית מוכנה. מה עכשיו?',
      options: [
        { text: 'שולחים להכנה', icon: 'send', correct: false, effect: 'flash-allergy',
          feedback: 'שורת האלרגיה עדיין פתוחה, ועוד לא חזרתם על ההזמנה עם דנה.' },
        { text: 'שואלים על אלרגיות וחוזרים על ההזמנה', icon: 'check', correct: true,
          feedback: 'בדיוק בעומס דברים מתפספסים. שתי בדיקות קצרות חוסכות טעות.' },
        { text: 'קוראים ללקוח הבא', icon: 'next', correct: false, reaction: 'זהו? לא חזרת על כלום.',
          feedback: 'אם ממהרים להעביר, הבעיה פשוט עוברת לבר.' }
      ],
      after: [{ who: 'dana', text: 'יופי. ככה אני אוהבת להתחיל את הבוקר.' }]
    }
  ]
};

/* =============================================================
   Stage 04 · Making Omer's order: prep counter, step by step.
   ============================================================= */
const BUILD = {
  receipt: { no: '0419', time: '08:14', customer: 'עומר' },
  line: 'היי! לאטה קר, בינוני, עם שוט נוסף. אני יושב כאן.',
  start: { item: 'לאטה' },
  thanks: 'תודה, נראה מעולה!',
  /* Each step: the supervisor's instruction (coach), and what Omer says when it goes wrong (oops). */
  steps: [
    { id: 'cup', coach: 'קחו מהמדף כוס בגודל שעומר ביקש, וגררו אותה אל המכונה.',
      options: [{ id: 'small', label: 'קטן' }, { id: 'medium', label: 'בינוני' }, { id: 'large', label: 'גדול' }],
      answer: 'medium', oops: 'רגע, ביקשתי בינוני.', receipt: { size: 'בינוני' } },
    { id: 'ice', coach: 'הוא ביקש קר. גררו שלוש קוביות קרח לכוס.', need: 3, receipt: { temp: 'קר' } },
    { id: 'shot', coach: 'לחצו פעמיים על הכפתור האדום: שוט רגיל ועוד שוט נוסף.', need: 2, receipt: { mods: 'שוט נוסף' } },
    { id: 'milk', coach: 'רגע לפני החלב: האם עומר אמר איזה חלב?',
      options: [{ id: 'regular', label: 'רגיל' }, { id: 'oat', label: 'שיבולת שועל' }, { id: 'almond', label: 'שקדים' }],
      answer: 'almond', ask: 'איזה חלב?', reply: 'שקדים, בבקשה.',
      guess: 'רגע, לא אמרתי איזה חלב.', guessCoach: 'עצרו! הוא לא אמר איזה חלב. קודם שואלים.',
      afterAsk: 'שמעתם אותו. עכשיו מזגו את החלב הנכון.',
      oops: 'ביקשתי שקדים.', receipt: { milk: 'שקדים' } },
    { id: 'serve', coach: 'כמעט מוכן. איך מגישים לעומר?',
      options: [{ id: 'tray', label: 'על מגש' }, { id: 'lid', label: 'מכסה וקש' }],
      answer: 'tray', oops: 'אני יושב כאן, לא צריך מכסה.', receipt: { service: 'לשבת כאן' } }
  ],
  done: 'יפה מאוד. בדיוק מה שהוא ביקש, בלי ניחושים.'
};

/* =============================================================
   Stage 05 · Allergies: Maya. Ask, label, tell.
   ============================================================= */
const ALLERGY = {
  receipt: { no: '0426', time: '08:20', customer: 'מאיה' },
  order: { item: 'צ׳אי לאטה', size: 'בינוני', temp: 'חם', food: 'עוגיית שוקולד', service: 'לקחת' },
  principles: [
    { title: 'שואלים כל לקוח', text: 'לקוחות לא תמיד מספרים. הם ממהרים, או מחכים שתשאלו.' },
    { title: 'לא מניחים', text: 'לא תמיד רואים מה יש במנה, ומה נגע במה.' },
    { title: 'מעבירים בצורה ברורה', text: 'כותבים על הכרטיס, ואומרים בקול לצוות ההכנה.' }
  ],
  note: 'תמיד פועלים לפי נוהל האלרגיות של הסניף.',
  ask: {
    id: 'allergy-ask',
    line: 'צ׳אי לאטה בינוני ועוגיית שוקולד, לקחת.',
    prompt: 'ההזמנה כמעט מלאה. מה שואלים?',
    options: [
      { text: '"אין לך אלרגיות, נכון?"', correct: false, reaction: 'אה… לא, נראה לי.',
        feedback: 'שאלה כזאת מזמינה "לא" מהיר.' },
      { text: '"לפני שזה עובר להכנה, יש אלרגיה שחשוב שנדע עליה?"', correct: true,
        feedback: 'שאלה פתוחה ופשוטה, שקל לענות עליה בכנות.' },
      { text: 'לא שואלים. אין בוטנים בצ׳אי.', correct: false, boss: 'רגע, לא נתתם למאיה הזדמנות לספר.',
        feedback: 'אי אפשר לדעת רק לפי המראה. שואלים, לא מניחים.' }
    ],
    you: 'לפני שזה עובר להכנה, יש אלרגיה שחשוב שנדע עליה?',
    reply: 'כן! יש לי אלרגיה לבוטנים, וחזקה.'
  },
  write: {
    prompt: 'הדביקו את התווית במקום שצוות ההכנה רואה קודם.',
    hint: 'גררו תווית לקבלה, או הקישו עליה ואז על המקום.',
    cards: [
      { id: 'clear', text: '⚠ אלרגיה: בוטנים', style: 'clear' },
      { id: 'vague', text: 'בוטנים?', style: 'scrawl' },
      { id: 'soft',  text: 'הלקוחה רגישה', style: 'soft' }
    ],
    zones: [
      { id: 'allergy', label: 'פס אלרגיה', hint: 'בראש הקבלה' },
      { id: 'notes',   label: 'הערות', hint: 'בתחתית הקבלה' }
    ],
    answer: { card: 'clear', zone: 'allergy' },
    feedback: {
      'clear:notes': 'הניסוח נכון, אבל בתחתית קל לפספס.',
      vague: '"בוטנים?" אפשר להבין גם כ"להוסיף בוטנים". צריך לכתוב במפורש.',
      soft: 'לא כתוב מה האלרגיה, אז אי אפשר לפעול לפי זה.',
      success: 'ברור, מפורש, ובמקום הראשון שבודקים.'
    }
  },
  tell: {
    id: 'allergy-tell',
    prompt: 'זה כתוב על הקבלה. מה עכשיו?',
    options: [
      { text: 'אומרים לצוות ההכנה כשמעבירים את ההזמנה', icon: 'bell', correct: true,
        feedback: 'כתוב וגם נאמר: מי שמכין גם רואה וגם שומע.' },
      { text: 'מבקשים ממאיה להזכיר כשהיא אוספת', icon: 'next', correct: false, reaction: 'אני? חשבתי שאתם תגידו להם.',
        feedback: 'צוות ההכנה צריך לדעת לפני שמכינים.' },
      { text: 'זה כתוב, זה מספיק', icon: 'receipt', correct: false,
        feedback: 'כתוב זה חצי מהעבודה. בעומס אומרים גם בקול.' }
    ],
    handoff: 'שימו לב, בהזמנה 0426 יש אלרגיה לבוטנים.',
    prepReply: 'קיבלנו. בוטנים ב-0426.',
    thanks: 'תודה רבה!'
  }
};

/* Voice cast for the recorded audio (Google AI Studio, Gemini 3.8 Flash TTS;
   recorded in the AI Studio speech playground, files in /audio).
   Female characters get female voices, male characters male voices.
   tools/make-voices.mjs reads this to generate the files in /audio. */
const VOICES = {
  you:   { gender: 'male',   voice: 'Elio', direction: 'Read this in natural, fluent Israeli Hebrew. You are a young male barista, about 25, friendly and easygoing, speaking casually to a customer at a modern café counter. Conversational pace, warm, not childish:' },
  shira: { gender: 'female', voice: 'Cleo', direction: 'Read this in natural, fluent Israeli Hebrew. You are a young woman, about 25, ordering coffee on her way to work. Friendly, relaxed and casual, conversational pace, not childish:' }
};

/* =============================================================
   Stage 06 · Read-back.
   1) An audio scene: the learner presses Play and hears a barista
      read an order back to Shira, who corrects a mistake in time.
   2) A practice challenge: put a read-back in the right order,
      then play it.
   ============================================================= */
const READBACK = {
  audio: {
    title: 'האזינו: חזרה על ההזמנה של שירה',
    customer: 'shira',
    lines: [
      { who: 'shira', file: 'audio/rb-1.wav', text: 'היי! הפוך בינוני עם חלב סויה, וקרואסון שקדים לא מחומם. לקחת.' },
      { who: 'you', file: 'audio/rb-2.wav', text: 'יש אלרגיה שחשוב שנדע עליה?' },
      { who: 'shira', file: 'audio/rb-3.wav', text: 'לא, אין.' },
      { who: 'you', file: 'audio/rb-4.wav', text: 'אז רק לוודא: הפוך גדול עם חלב סויה, וקרואסון שקדים לא מחומם. לקחת, ובלי אלרגיות. נכון?' },
      { who: 'shira', file: 'audio/rb-5.wav', text: 'כמעט. בינוני, לא גדול.' },
      { who: 'you', file: 'audio/rb-6.wav', text: 'סליחה, תיקנתי. הפוך בינוני עם חלב סויה, וקרואסון שקדים לא מחומם. לקחת, ובלי אלרגיות. נכון?' },
      { who: 'shira', file: 'audio/rb-7.wav', text: 'נכון, תודה!' }
    ],
    lesson: 'שמעתם? הטעות בגודל נתפסה כבר בדלפק, לפני שהכינו משהו.'
  },
  tips: [
    { k: '01', title: 'תמיד באותו סדר', text: 'משקה, גודל, חם או קר, שינויים, אוכל, כאן או לקחת, אלרגיה.' },
    { k: '02', title: 'לא מדלגים על אלרגיה', text: 'גם כשאין, אומרים: "בלי אלרגיות".' },
    { k: '03', title: 'מסיימים ב"נכון?"', text: 'ככה הלקוח יכול לתקן אתכם בזמן.' }
  ],
  receipt: { no: '0433', time: '08:31', customer: 'הלקוח' },
  order: [
    { key: 'item',    label: 'משקה',        value: 'אמריקנו' },
    { key: 'size',    label: 'גודל',        value: 'קטן' },
    { key: 'temp',    label: 'טמפ׳',        value: 'חם' },
    { key: 'mods',    label: 'תוספת',       value: 'חלב סויה בצד' },
    { key: 'food',    label: 'אוכל',        value: 'כריך גבינה, מחומם' },
    { key: 'service', label: 'כאן או לקחת', value: 'לקחת' },
    { key: 'allergy', label: 'אלרגיה',      value: 'אין (נשאל)' }
  ],
  /* Build-the-read-back challenge: drag the parts into the right order. */
  sequence: {
    coach: 'עכשיו תורכם. סדרו את החזרה על ההזמנה של הלקוח, מההתחלה ועד "נכון?".',
    steps: ['גררו כל חלק למקום שלו', 'אפשר גם להקיש על חלק ואז על מקום', 'לחצו על "בדיקה"'],
    parts: [
      { id: 'item',    text: 'אז זה אמריקנו' },
      { id: 'size',    text: 'קטן' },
      { id: 'temp',    text: 'חם' },
      { id: 'mods',    text: 'עם חלב סויה בצד' },
      { id: 'food',    text: 'וכריך גבינה מחומם' },
      { id: 'service', text: 'לקחת' },
      { id: 'allergy', text: 'ובלי אלרגיות' },
      { id: 'q',       text: 'נכון?' }
    ],
    shuffled: ['service', 'q', 'size', 'food', 'item', 'allergy', 'temp', 'mods'],
    right: 'מושלם. זה הסדר שחוזרים עליו בכל הזמנה.',
    wrong: (n) => `${n === 1 ? 'חלק אחד לא במקום' : `${n} חלקים לא במקום`}. הסדר הוא: משקה, גודל, חם או קר, שינויים, אוכל, כאן או לקחת, אלרגיה, ובסוף "נכון?".`,
    incomplete: 'עוד לא סידרתם את כל החלקים.',
    reply: 'נכון, תודה!',
    /* Once the order is right, the employee reads it back aloud (same young male voice as in the conversation). */
    voice: { who: 'you', file: 'audio/rb-mine.wav', text: 'אז זה אמריקנו, קטן, חם, עם חלב סויה בצד, וכריך גבינה מחומם, לקחת, ובלי אלרגיות. נכון?' }
  },
  done: 'הלקוח אישר. עכשיו שולחים להכנה.'
};
/* =============================================================
   Stage 07 · The shift: a new customer (Noam), a new order.
   Four scored decisions + a closing read-back.
   ============================================================= */
const SHIFT = {
  receipt: { no: '0447', time: '08:42', customer: 'נועם' },
  start: { item: 'פלאט וייט' },
  intro: 'לקוח חדש, הזמנה חדשה. ארבע החלטות, ניסיון אחד לכל אחת.',
  steps: [
    {
      id: 'q1', type: 'single', skill: 'שאלת הבהרה', points: 25,
      line: 'בוקר טוב! אפשר פלאט וייט, אבל קצת פחות חזק?',
      prompt: 'איך מבררים מה זה "פחות חזק"?',
      options: [
        { text: 'מכינים עם חצי שוט. זה בטח מה שהוא רוצה.', correct: false, why: 'זה ניחוש. אולי הוא בעצם רוצה יותר חלב.' },
        { text: '"בטח! עם שוט אחד במקום שניים, או עם יותר חלב?"', correct: true, why: 'מציעים שתי אפשרויות, והבקשה נסגרת בשאלה אחת.' },
        { text: '"אין בעיה!" ומכינים רגיל.', correct: false, why: 'הבקשה הולכת לאיבוד.' },
        { text: '"אולי קפה קר במקום?"', correct: false, why: 'הוא לא שאל על טמפרטורה.' }
      ],
      completed: 'נועם רוצה פלאט וייט, קצת פחות חזק.',
      stillOpen: 'מה בדיוק זה "פחות חזק": פחות קפה או יותר חלב.',
      lesson: 'בקשה לא ברורה נסגרת כשמציעים אפשרויות.',
      reply: 'שוט אחד, תודה. ואני לוקח לדרך, ממהר. תעשו מה שרגיל.',
      receipt: { mods: 'שוט אחד', service: 'לקחת' }
    },
    {
      id: 'q2', type: 'single', skill: 'הזמנה לא שלמה', points: 20, hintPoints: 15,
      prompt: 'נועם ממהר ואמר "תעשו מה שרגיל", אבל עוד לא אמר גודל, חלב, וחם או קר. איך ממשיכים?',
      hint: 'גם כשהלקוח ממהר, צוות ההכנה צריך תשובה לכל שורה ריקה בקבלה. מי יכול לתת אותה?',
      options: [
        { text: 'מפרשים "רגיל" כבינוני וחם עם חלב רגיל, ומעבירים להכנה.', correct: false, why: '"רגיל" שלכם הוא לא בהכרח "רגיל" שלו. זה עדיין ניחוש.' },
        { text: '"שתי שניות: איזה גודל, חם או קר, ואיזה חלב?" ורק אז מעבירים להכנה.', correct: true, why: 'שאלה אחת מהירה סוגרת את שלושת הפרטים, ונועם לא מחכה יותר.' },
        { text: 'מעבירים להכנה כדי לא לעכב אותו, ומבקשים מהבריסטה לברר איתו כשהוא אוסף.', correct: false, why: 'עד האיסוף המשקה כבר מוכן. הבירור שייך לדלפק.' },
        { text: 'שואלים רק על החלב. גודל וטמפרטורה אפשר לתקן בהגשה.', correct: false, why: 'משקה בגודל או בטמפרטורה לא נכונים מכינים מחדש.' }
      ],
      completed: 'נועם רוצה פלאט וייט עם שוט אחד, לקחת, והוא ממהר.',
      stillOpen: 'גודל, חם או קר, וחלב.',
      lesson: 'לקוח ממהר צריך שאלה קצרה, לא ניחוש. הזמנה עוברת להכנה רק כשכל שורה בקבלה מלאה.',
      reply: 'גדול, חם, עם חלב שיבולת שועל. ויש לי אלרגיה לשומשום. אה, ועוגיית שוקולד, בלי לחמם.',
      receipt: { size: 'גדול', temp: 'חם', milk: 'שיבולת שועל', food: 'עוגיית שוקולד, לא מחוממת', allergy: { text: 'שומשום?', open: true } }
    },
    {
      id: 'q3', type: 'single', skill: 'העברת אלרגיה', points: 25, critical: true,
      prompt: 'באמצע ההזמנה נועם אמר שיש לו אלרגיה לשומשום. איזו הודעה מעבירים לצוות ההכנה, לפני שממשיכים עם ההזמנה?',
      options: [
        { text: '"0447: פלאט וייט גדול, שיבולת שועל, שוט אחד, ועוגיית שוקולד."', correct: false, why: 'ההזמנה מדויקת, אבל האלרגיה לא עברה. צוות ההכנה יכין בלי לדעת עליה.' },
        { text: '"0447, אלרגיה לשומשום. פלאט וייט גדול, שיבולת שועל, שוט אחד, ועוגיית שוקולד."', correct: true, why: 'האלרגיה נאמרת במפורש וראשונה, לפני שמתחילים להכין.' },
        { text: '"0447: פלאט וייט גדול, שיבולת שועל, ועוגייה בלי שומשום."', correct: false, why: '"בלי שומשום" נשמע כמו העדפה. צריך לומר במפורש שזו אלרגיה.' },
        { text: '"0447: פלאט וייט גדול ועוגייה. על האלרגיה נדבר כשנגיע לעוגייה."', correct: false, why: 'האלרגיה צריכה להגיע לפני שממשיכים, לא באמצע ההכנה.' }
      ],
      completed: 'נועם אמר שיש לו אלרגיה לשומשום.',
      stillOpen: 'שצוות ההכנה יידע עליה, במילה "אלרגיה", לפני שמכינים.',
      lesson: 'אלרגיה מגינה על הלקוח רק אם היא מגיעה לצוות ההכנה בצורה ברורה.',
      receipt: { allergy: { text: 'שומשום', alert: true } }
    },
    {
      id: 'q4', type: 'multi', style: 'ticket', skill: 'בדיקת הכרטיס', points: 30,
      prompt: 'עמית הדפיס את הכרטיס של נועם להכנה. הקישו על כל שורה שגויה או לא ברורה.',
      ticketTitle: 'כרטיס להכנה · נועם',
      options: [
        { label: 'משקה', value: 'פלאט וייט', text: 'משקה: פלאט וייט', correct: false, note: 'השורה הזאת נכונה' },
        { label: 'גודל', value: 'בינוני', text: 'גודל: בינוני (נועם ביקש גדול)', correct: true },
        { label: 'טמפ׳', value: 'חם', text: 'טמפ׳: חם', correct: false, note: 'השורה הזאת נכונה' },
        { label: 'חלב', value: 'רגיל', text: 'חלב: רגיל (נועם ביקש שיבולת שועל)', correct: true },
        { label: 'שינויים', value: 'שוט אחד', text: 'שינויים: שוט אחד', correct: false, note: 'השורה הזאת נכונה' },
        { label: 'אוכל', value: 'עוגיית שוקולד, לא מחוממת', text: 'אוכל: עוגיית שוקולד, לא מחוממת', correct: false, note: 'השורה הזאת נכונה' },
        { label: 'כאן או לקחת', value: 'לקחת', text: 'כאן או לקחת: לקחת', correct: false, note: 'השורה הזאת נכונה' },
        { label: 'הערות', value: 'שומשום?', text: 'הערות: "שומשום?" (צריך: "⚠ אלרגיה: שומשום")', correct: true }
      ],
      completed: 'המשקה, הטמפרטורה, השינויים, האוכל וכאן או לקחת תואמים למה שנועם ביקש.',
      lesson: 'לפני ששולחים, בודקים את הכרטיס מול מה שהלקוח ביקש. אלרגיה כותבים במפורש.'
    }
  ],
  confirm: {
    you: 'אז זה פלאט וייט גדול וחם, עם שוט אחד וחלב שיבולת שועל, ועוגיית שוקולד לא מחוממת. לקחת, ויש אלרגיה לשומשום. נכון?',
    reply: 'נכון, תודה!',
    button: 'שולחים להכנה וסוגרים את המשמרת'
  }
};

/* Completion messages by final score (percentage). */
const PASS_SCORE = 75;
const ALLERGY_FAIL_TEXT = 'עוד לא עברתם. ההודעה לצוות ההכנה על האלרגיה של נועם לא הייתה מדויקת, וזה משהו שחייבים לדייק בו. עברו שוב על פרק האלרגיות.';
const VERDICTS = [
  { min: 75, text: 'עברתם. אתם מוכנים לדלפק: שואלים במקום לנחש, מסמנים אלרגיות וחוזרים על ההזמנה.' },
  { min: 50, text: 'כמעט שם, אבל עוד לא עברתם (צריך 75). בדקו בכרטיס מה פספסתם, ועברו שוב על הפרקים האלה.' },
  { min: 0,  text: 'עוד לא עברתם (צריך 75). כדאי לעבור על הלומדה שוב, ולשים לב במיוחד למשוב.' }
];

/* Receipt line labels (in print order). */
const RECEIPT_ROWS = [
  { key: 'item',    label: 'משקה' },
  { key: 'size',    label: 'גודל' },
  { key: 'temp',    label: 'טמפ׳' },
  { key: 'milk',    label: 'חלב' },
  { key: 'mods',    label: 'שינויים' },
  { key: 'food',    label: 'אוכל' },
  { key: 'service', label: 'כאן או לקחת' },
  { key: 'allergy', label: 'אלרגיה' }
];

/* =============================================================
   Interface text used by app.js.
   ============================================================= */
const UI = {
  frac,
  ltr,
  arrow: '←',
  stop: 'פרק',
  question: 'שאלה',
  stepWord: 'שלב',
  progressText: (pct, label) => `${pct}% הושלמו. עכשיו: ${label}`,
  readyHint: 'מעולה, אפשר להמשיך.',
  menuShow: 'פתיחת רשימת הפרקים',
  menuHide: 'סגירת רשימת הפרקים',
  who: { dana: 'דנה', omer: 'עומר', maya: 'מאיה', guest: 'הלקוח', noam: 'נועם', shira: 'שירה', you: 'אתם', note: 'בינתיים', prep: 'צוות ההכנה', boss: 'רותם, האחמ"שית' },
  waiting: (n) => `${n} בתור`,
  feedbackTitles: { correct: '✓ נכון', wrong: '✕ לא בדיוק', partial: '◐ חלקית', empty: '! קודם בוחרים' },
  nice: '✓',
  tryAgain: 'נסו שוב.',

  /* Hero cup */
  heroLabel: 'כוס קפה עם ציור לאטה על צלוחית, במבט מלמעלה.',
  signClosed: 'סגור',
  signOpen: 'פתוח',
  signAria: 'שלט סגור. גררו אותו הצידה או הקישו עליו כדי להפוך אותו לפתוח. במקלדת: Enter, רווח או חץ ימינה או שמאלה.',
  signAriaOpen: 'השלט פתוח. המשמרת נפתחת.',

  /* Receipt */
  shopName: 'POLY',
  shopSub: 'בית קפה · דלפק 2',
  order: 'הזמנה',
  customerLabel: 'לקוח/ה',
  open: 'פתוח',
  allergyBand: (text) => `⚠ אלרגיה: ${text}`,
  statusReady: 'הכול מלא',
  statusOpen: (n) => `${n === 1 ? 'פרט אחד פתוח' : `${n} פרטים פתוחים`} · לא לשלוח`,
  statusSent: 'נשלח להכנה',
  prepTold: 'נמסר לצוות ההכנה',

  /* Ticket stage */
  storyCount: (i, n) => `פרט ${frac(i, n)}`,
  sceneOrder: 'הלקוח מזמין:',
  sceneTry: 'בחרו איך לטפל בהזמנה, ואז נסו גם את הדרך השנייה.',
  deckCoach: 'קראו כל משפט והחליטו: זו שאלה אמיתית, או ניחוש?',
  deckProgress: (n, total) => `מוינו ${frac(n, total)}`,
  deckAsk: 'שאלה',
  deckAssume: 'ניחוש',
  deckDone: 'מיינתם את כל הכרטיסים.',

  /* Counter */
  check: 'בדיקה',
  rowsEmpty: 'הקישו לפחות על שורה אחת.',

  /* Build */
  buildStep: (i, n) => `שלב ${frac(i, n)}`,
  ask: (q) => `לשאול: "${q}"`,
  dropCup: 'גררו לכאן',
  pressShot: 'ללחוץ',
  doneTitle: 'מוכן להגשה!',
  ice: 'קרח',
  cupAria: (label) => `כוס ${label}`,
  iceAria: (n) => `קוביית קרח ${n}`,
  stationAria: 'עמדת ההכנה',

  /* Allergy */
  dropHere: 'הדביקו כאן',
  empty: 'ריק',
  labels: 'תוויות',
  tryNote: 'נסו תווית אחרת או מקום אחר.',

  /* Read-back: audio + sequence */
  play: 'השמיעו את השיחה',
  replay: 'השמיעו שוב',
  stopAudio: 'עצירה',
  resumeAudio: 'להמשיך',
  continue: 'המשך',
  slot: (n) => `מקום ${n}`,
  seqTray: 'החלקים של החזרה',
  seqSlots: 'המקומות של החזרה, לפי הסדר',
  seqCheck: 'בדיקה',
  /* Read-back */
  rbStep: (i, n) => `הקראה ${frac(i, n)}`,
  rbNext: 'להקראה הבאה',
  rbFinish: 'שולחים להכנה',
  rbNotSaid: '✕ לא נאמר',
  rbHeard: '✓ נאמר',
  rbWho: 'הבריסטה ללקוח',

  /* Shift */
  checkAnswer: 'אישור',
  nextDecision: 'להחלטה הבאה',
  toConfirm: 'להקראה האחרונה',
  lastReadback: 'הקראה אחרונה',
  typeMulti: 'אפשר לסמן יותר מתשובה אחת.',
  typeTicket: 'הקישו על השורות. הקשה נוספת מבטלת סימון.',
  emptyMulti: 'סמנו לפחות תשובה אחת.',
  emptySingle: 'בחרו תשובה.',
  decisionMeta: (n, total, skill) => `החלטה ${frac(n, total)} · ${skill}`,
  badgeCorrect: 'נכון',
  badgeWrong: 'לא נכון',
  badgeMissed: 'פספסתם',
  badgeBest: 'התשובה הנכונה',
  settled: 'מה ידוע',
  whyItMatters: 'למה זה חשוב',
  yourAnswer: 'מה בחרתם:',
  betterAnswer: 'עדיף',
  stillNeeds: 'מה עוד לא ידוע',
  alreadyComplete: 'מה ידוע',
  youGot: 'זיהיתם',
  stillMissing: 'פספסתם',
  shouldntBe: 'סימנתם בטעות',
  summaryExact: (n) => `זיהיתם את כל ${n}, בלי טעויות.`,
  summaryPartial: (hits, total, extras) => `זיהיתם ${hits} מתוך ${total}${extras ? `, וסימנתם בטעות ${extras}` : ''}.`,
  nameEmpty: 'כתבו את השם שלכם.',
  nameInvalid: 'השם צריך להכיל בין 2 ל-30 אותיות.',
  qShort: (n) => `החלטה ${n}`,
  verdictLabels: { correct: '✓ נכון', partial: '◐ חלקית', wrong: '✕ לא נכון' },
  calmOn: 'עצירת אנימציות ותנועה',
  calmOff: 'הפעלת אנימציות מחדש',
  calmOnShort: 'עצירת אנימציות',
  calmOffShort: 'הפעלת אנימציות',
  calmOnTiny: 'עצירת תנועה',
  calmOffTiny: 'הפעלת תנועה',
  storyCueScroll: 'גללו למטה לפרט הבא',
  storyCueSwipe: 'גללו שמאלה',
  hintButton: 'רמז',
  hintTitle: 'רמז',
  hintCost: (full, withHint) => `פתיחת הרמז מורידה את השאלה מ-${full} ל-${withHint} נקודות.`,
  hintUsedNote: (got, full) => `נעזרתם ברמז, ולכן קיבלתם ${got} מתוך ${full} נקודות.`,
  pointsOf: (got, full) => `${got}/${full}`,
  hintTag: 'רמז',
  scoreLine: (pct) => `${pct} / 100`
};
