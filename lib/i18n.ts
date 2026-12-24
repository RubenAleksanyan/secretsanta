export type Lang = "en" | "hy";

export const ui = {
  title: { en: "David's winter hunt", hy: "Դավթի ձմեռային որոնումը" },
  introEyebrow: { en: "Secret winter quest", hy: "Գաղտնի ձմեռային որոնում" },
  finalBoss: { en: "Final boss", hy: "Վերջին փորձություն" },
  questComplete: { en: "Quest complete", hy: "Որոնումն ավարտված է" },
  intro: {
    en: "David, this hunt was made for you. You play chess, you live in math, you write C# on the back end, and you play almost every game well. Five stops. A little snow. The clock starts when you begin.",
    hy: "Դավիթ, այս որոնումը քեզ համար է։ Դու շախմատ ես խաղում, ապրում ես մաթեմատիկայի մեջ, C#-ով ետնամաս ես գրում, և գրեթե ամեն խաղ լավ ես խաղում։ Հինգ կանգառ։ Մի քիչ ձյուն։ Ժամաչափը սկսվում է, երբ սեղմես սկսել։",
  },
  begin: { en: "Begin", hy: "Սկսել" },
  quest: { en: "Quest log", hy: "Քայլացանկ" },
  locked: { en: "Locked", hy: "Կողպված" },
  available: { en: "Available", hy: "Հասանելի" },
  cleared: { en: "Cleared", hy: "Անցած" },
  stop: { en: "Stop", hy: "Կանգառ" },
  ofFive: { en: "of 5", hy: "5-ից" },
  time: { en: "Time", hy: "Ժամանակ" },
  hints: { en: "Hints", hy: "Հուշումներ" },
  mute: { en: "Mute", hy: "Անձայն" },
  unmute: { en: "Sound", hy: "Ձայն" },
  check: { en: "Check", hy: "Ստուգել" },
  stillDark: { en: "Still dark?", hy: "Դեռ մո՞ւթ է" },
  hiddenHere: { en: "The card is hidden here.", hy: "Քարտը թաքնված է այստեղ։" },
  codeHelp: {
    en: "Find the card, scan its QR code, then enter the four characters you see.",
    hy: "Գտիր քարտը, սկանավորիր QR կոդը և մուտքագրիր էկրանին հայտնված չորս նիշերը։",
  },
  codeLabel: { en: "Card code", hy: "Քարտի կոդը" },
  unlock: { en: "Unlock", hy: "Բացել" },
  moveLabel: { en: "Or type the move", hy: "Կամ գրիր քայլը" },
  firstLine: { en: "First line of output", hy: "Արտածման առաջին տողը" },
  secondLine: { en: "Second line of output", hy: "Արտածման երկրորդ տողը" },
  decodeHelp: {
    en: "Move backward in the alphabet. Go back 1 letter for the first character, 2 for the second, and so on. Before A comes Z.",
    hy: "Այբուբենով հետ գնա։ Առաջին տառից մեկ քայլ հետ գնա, երկրորդից՝ երկու քայլ և այդպես շարունակ։ A-ից առաջ Z-ն է։",
  },
  answerLabel: { en: "Answer", hy: "Պատասխան" },
  finaleTitle: { en: "Final lock", hy: "Վերջին կողպեքը" },
  finaleHelp: {
    en: "Arrange the five letters from the cards. The site does not list them, and the card order is not the word order.",
    hy: "Դասավորիր քարտերից հավաքած հինգ տառերը։ Կայքը դրանք չի թվարկում, և քարտերի հերթականությունը բառի հերթականությունը չէ։",
  },
  endingTitle: { en: "The clock stops", hy: "Ժամաչափը կանգնեց" },
  score: { en: "Your result", hy: "Քո արդյունքը" },
  hintsUsed: { en: "Hints used", hy: "Օգտագործած հուշումներ" },
  wrong: {
    en: "The snowballs disagree. Try again.",
    hy: "Ձնագնդիկները համաձայն չեն։ Նորից փորձիր։",
  },
  empty: {
    en: "Write an answer first.",
    hy: "Նախ գրիր պատասխանը։",
  },
  idle: {
    en: "That does nothing right now.",
    hy: "Հիմա սա ոչինչ չի անում։",
  },
  loading: { en: "The snow is settling…", hy: "Ձյունը նստում է…" },
  offline: {
    en: "The hunt could not reach the server.",
    hy: "Որոնումը սերվերին չհասավ։",
  },
  hintTitle: { en: "Hint", hy: "Հուշում" },
  langEn: { en: "EN", hy: "EN" },
  langHy: { en: "ՀԱՅ", hy: "ՀԱՅ" },
} as const;

export function formatMs(ms: number) {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}
