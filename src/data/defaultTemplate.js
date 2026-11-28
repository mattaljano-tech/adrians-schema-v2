// =============================================================================
// GRUNDMALLEN
// -----------------------------------------------------------------------------
// Detta är "grunden" som varje nytt barn startar med. När en förälder lägger
// till ett barn kopieras mallen till barnets egna inställningar i Firestore.
// Efter det ändras bara barnets kopia – mallen här rörs aldrig av appen.
//
// Höj TEMPLATE_VERSION när du gör större ändringar i mallen. Då kan appen
// senare erbjuda föräldern att hämta in nyheter utan att skriva över det
// de redan har anpassat.
// =============================================================================

export const TEMPLATE_VERSION = 1;

// Sektioner som föräldern kan återställa var för sig ("Återställ till grund").
export const TEMPLATE_SECTIONS = [
  'profile',
  'routines',
  'favorites',
  'quests',
  'shop',
  'learn',
  'music',
  'notifications',
];

export const defaultTemplate = {
  // --- Profil & allmänt ---------------------------------------------------
  profile: {
    childName: '',          // fylls i när barnet skapas
    avatar: '🙂',
    birthYear: null,        // används för att föreslå startnivåer
    parentDisplayName: 'Mamma/Pappa', // visas som avsändare av dagens meddelande
    bedtime: '20:00',
    currency: 'kr',
    theme: 'dark',
  },

  // --- Färdiga dagsrutiner som kan läggas in med en knapp -------------------
  // Tider i "HH:MM", längd och förberedelse i minuter.
  // days: 1 = måndag ... 7 = söndag
  routines: [
    {
      id: 'skoldag',
      title: 'Skoldag',
      days: [1, 2, 3, 4, 5],
      items: [
        { title: 'Frukost', icon: '🥣', time: '07:00', duration: 30, prepTime: 0 },
        { title: 'Skola', icon: '🎒', time: '08:00', duration: 450, prepTime: 15 },
        { title: 'Middag', icon: '🍝', time: '18:00', duration: 30, prepTime: 5 },
        { title: 'Lära sig klockan', icon: '🕐', time: '19:00', duration: 15, prepTime: 0 },
        { title: 'Läsa', icon: '📖', time: '19:15', duration: 30, prepTime: 0 },
      ],
    },
    {
      id: 'helg',
      title: 'Helgdag',
      days: [6, 7],
      items: [
        { title: 'Frukost', icon: '🥞', time: '09:00', duration: 45, prepTime: 0 },
        { title: 'Lunch', icon: '🥪', time: '12:30', duration: 30, prepTime: 5 },
        { title: 'Middag', icon: '🍝', time: '18:00', duration: 45, prepTime: 5 },
        { title: 'Läsa', icon: '📖', time: '19:30', duration: 30, prepTime: 0 },
      ],
    },
  ],

  // --- Snabbval när föräldern lägger till en aktivitet ----------------------
  favorites: [
    { title: 'Duscha', duration: 15, prepTime: 0, icon: '🚿' },
    { title: 'Skola', duration: 360, prepTime: 15, icon: '🎒' },
    { title: 'Middag', duration: 45, prepTime: 5, icon: '🍝' },
    { title: 'Träning', duration: 60, prepTime: 15, icon: '⚽' },
  ],

  // --- Uppdrag (Tjäna-fliken) ------------------------------------------------
  // type 'simple'    = en sak, en belöning
  // type 'checklist' = flera delmoment med var sin belöning
  // repeat: 'daily' | 'weekly' | 'once'
  quests: [
    { id: 'q-disk', title: 'Hjälpa till med disken', icon: '🍽️', type: 'simple', reward: 15, repeat: 'daily', enabled: true },
    { id: 'q-duka', title: 'Duka bordet', icon: '🥣', type: 'simple', reward: 10, repeat: 'daily', enabled: true },
    { id: 'q-sopor', title: 'Ta ut sopor & återvinning', icon: '🗑️', type: 'simple', reward: 10, repeat: 'daily', enabled: true },
    {
      id: 'q-rum', title: 'Städa ditt rum', icon: '🧹', type: 'checklist', repeat: 'daily', enabled: true,
      tasks: [
        { id: 'c1', text: 'Plocka upp kläder', reward: 5 },
        { id: 'c2', text: 'Bädda sängen', reward: 5 },
      ],
    },
    {
      id: 'q-skola', title: 'Skol-fix', icon: '🎒', type: 'checklist', repeat: 'daily', enabled: true,
      tasks: [
        { id: 'h1', text: 'Gör läxa / träna hjärnan 15 min', reward: 10 },
        { id: 'h2', text: 'Packa skolväskan', reward: 5 },
      ],
    },
    {
      id: 'q-lara', title: 'Hjärngympa & lärande', icon: '🧠', type: 'checklist', repeat: 'daily', enabled: true,
      tasks: [
        { id: 'l1', text: 'Träna på klockan', reward: 5 },
        { id: 'l2', text: 'Träna på veckodagarna', reward: 5 },
        { id: 'l3', text: 'Träna på månaderna', reward: 5 },
        { id: 'l4', text: 'Lärande dokumentär (10 min)', reward: 15 },
      ],
    },
    {
      id: 'q-fysisk', title: 'Egen fysisk utmaning', icon: '🏃', type: 'checklist', repeat: 'daily', enabled: true,
      tasks: [
        { id: 'p1', text: 'Armhävningar (3x5)', reward: 10 },
        { id: 'p2', text: 'Benböj (20 st)', reward: 10 },
        { id: 'p3', text: 'Plankan (30 sekunder)', reward: 10 },
      ],
    },
    { id: 'q-musik', title: 'Lyssna på lugn musik (10 min)', icon: '🎧', type: 'simple', reward: 10, repeat: 'daily', enabled: true },
  ],

  // --- Butiken -------------------------------------------------------------
  shop: {
    bigGoal: { id: 'goal', title: 'Stort sparmål', cost: 1500, icon: '🎁', enabled: true },
    items: [
      { id: 's-skarm', title: '1 timme skärmtid', cost: 100, icon: '🎮', color: 'from-indigo-400 to-purple-600', enabled: true },
      { id: 's-film', title: 'Filmmys', cost: 150, icon: '🍿', color: 'from-rose-400 to-red-500', enabled: true },
      { id: 's-snacks', title: 'Välj helgsnacks', cost: 120, icon: '🍪', color: 'from-amber-400 to-orange-500', enabled: true },
      { id: 's-middag', title: 'Välj middag', cost: 200, icon: '🌮', color: 'from-emerald-400 to-teal-500', enabled: true },
      { id: 's-sen', title: '30 min senare läggdags', cost: 120, icon: '🌙', color: 'from-slate-400 to-slate-600', enabled: true },
    ],
  },

  // --- Lär-fliken ----------------------------------------------------------
  // startLevel = vilken nivå barnet börjar på (föräldern kan ändra).
  // maxLevel   = högsta nivå modulen har (styrs av spelet, ändras inte här).
  learn: {
    modules: {
      clock:   { enabled: true, startLevel: 1, maxLevel: 10, title: 'Klockan',     icon: '🕐' },
      months:  { enabled: true, startLevel: 1, maxLevel: 10, title: 'Månader',     icon: '📅' },
      words:   { enabled: true, startLevel: 1, maxLevel: 10, title: 'Ord',         icon: '🔤' },
      grammar: { enabled: true, startLevel: 1, maxLevel: 10, title: 'Grammatik',   icon: '✍️' },
    },
    rewardPerSession: 5,
    speakAnswers: true, // grammatikspelet: barnet säger orden högt
  },

  // --- Avslappningsmusik ---------------------------------------------------
  music: [
    { id: 'm-rymd', title: 'Rymden', url: 'Avslappning i rymden.mp3', reward: 5, enabled: true },
    { id: 'm-skog', title: 'Skogen', url: 'Lugna skogen.mp3', reward: 5, enabled: true },
  ],

  // --- Notiser --------------------------------------------------------------
  notifications: {
    enabled: true,
    remindBeforeMinutes: 5,  // påminnelse innan en aktivitet börjar
    notifyAtStart: true,
    bedtimeReminder: true,
    notifyParentOnPurchase: true,
  },
};

// Föreslagen startnivå utifrån ålder. Bara ett förslag – föräldern bestämmer.
export function suggestedStartLevel(birthYear, now = new Date()) {
  if (!birthYear) return 1;
  const age = now.getFullYear() - birthYear;
  if (age <= 6) return 1;
  if (age <= 8) return 2;
  if (age <= 10) return 4;
  return 6;
}

// Ger en djup kopia av mallen (eller en sektion av den), så att ingen
// råkar ändra själva mallen i minnet.
export function cloneTemplate(section) {
  const source = section ? defaultTemplate[section] : defaultTemplate;
  return structuredClone(source);
}
