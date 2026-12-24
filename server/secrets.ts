import "server-only";
import type { Copy } from "@/lib/types";

/** Server-only hunt secrets. Never import this from a client component. */

export const FEN = "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1";

export const CSHARP = `using System;
class Hunt {
    static void Main() {
        Console.WriteLine(1 + 2 + "3");
        Console.WriteLine("1" + 2 + 3);
    }
}`;

export const CIPHER = "LPLKMZ";

export const LIGHTS_START = [1, 1, 0, 1, 0, 1, 0, 1, 1];

export const FINALE_PASSWORD = "GIFTS";

export const CODES = ["K7NP", "Q2VX", "M4HT", "B9WL", "R3CD"] as const;

export const PLACES: Record<number, Copy> = {
  1: { hy: "Խոհանոցի սառնարանի վրա։", en: "On the fridge." },
  2: {
    hy: "Տպիչի հատվածում՝ թղթի տակ։",
    en: "Under a sheet of paper at the printer area.",
  },
  3: { hy: "Արինեի մոնիտորի տակ։", en: "Under Arine's monitor." },
  4: { hy: "Հանդիպումների սենյակում։", en: "In the meeting room." },
  5: { hy: "Սառնարանի ներսում։", en: "Inside the fridge." },
};

export const ENDING: Copy = {
  hy: "Նայիր քո սեփական մոնիտորի տակ։ Վերջին գրությունը քեզ է սպասում։",
  en: "Look under your own monitor. The last note is waiting there.",
};

export const FINAL_NOTE: Copy = {
  hy: "Դավիթ, քո քաղցրավենիքը պահեստում է։",
  en: "David, your sweets are in the storage room.",
};

export const PROMPTS: Record<number, Copy> = {
  1: {
    en: "White to move. Mate in one. Select a piece, then a square.",
    hy: "Սպիտակների քայլն է։ Մատ մեկ քայլով։ Ընտրիր քար, ապա վանդակ։",
  },
  2: {
    en: "Two primes add up to 48 and multiply to 527. What is the larger prime?",
    hy: "Երկու պարզ թիվ գումարով 48 են, արտադրյալով՝ 527։ Ո՞րն է մեծ պարզ թիվը։",
  },
  3: {
    en: "What does each Console.WriteLine print?",
    hy: "Ի՞նչ է արտածում յուրաքանչյուր Console.WriteLine հրամանը։",
  },
  4: {
    en: "Turn every light off. Pressing a cell toggles that cell and its orthogonal neighbors, not the diagonals.",
    hy: "Անջատիր բոլոր լույսերը։ Վանդակ սեղմելիս փոխվում են այդ վանդակը և նրա ուղիղ հարևանները (ոչ անկյունագծով)։",
  },
  5: {
    en: "Decode the word using the English alphabet.",
    hy: "Վերծանիր բառը՝ օգտագործելով անգլերեն այբուբենը։",
  },
};

const STATIC_HINTS: Record<string, Copy[]> = {
  "1": [
    { en: "The open file matters.", hy: "Բաց սյունակը կարևոր է։" },
    { en: "The back rank.", hy: "Վերջին հորիզոնականը։" },
  ],
  "2": [
    {
      en: "They are the roots of t^2 - 48t + 527 = 0.",
      hy: "Դրանք t^2 - 48t + 527 = 0 հավասարման արմատներն են։",
    },
    {
      en: "The primes are 17 and the one you want.",
      hy: "Պարզ թվերն են 17-ը և այն, որ փնտրում ես։",
    },
  ],
  "3": [
    {
      en: "+ runs left to right, and once a string appears the rest is text.",
      hy: "+ -ը գնում է ձախից աջ, և հենց տող է հայտնվում, մնացածը տեքստ է։",
    },
    {
      en: "The first line is 33 and the second starts with 1.",
      hy: "Առաջին տողը 33 է, երկրորդը սկսվում է 1-ով։",
    },
  ],
  "4": [
    {
      en: "Chasing lights from the top row works. What you press on the next row is decided by the light above.",
      hy: "Վերևի շարքից լույսերը հետապնդելը աշխատում է։ Հաջորդ շարքի սեղմումը որոշում է վերևի լույսը։",
    },
  ],
  "5": [
    {
      en: "Undo the shift. The first letter moved by only 1.",
      hy: "Հետ տուր շարժը։ Առաջին տառը շարժվել է միայն 1-ով։",
    },
    {
      en: "It is a six-letter chess piece.",
      hy: "Սա վեց տառով շախմատի քար է։",
    },
  ],
  finale: [
    {
      en: "It is one English word for what hunters bring back.",
      hy: "Սա անգլերեն մեկ բառ է՝ այն, ինչ որսորդները տուն են բերում։",
    },
    { en: "It starts with G.", hy: "Սկսվում է G տառով։" },
  ],
};

export function staticHint(key: string, tier: number): Copy | null {
  const list = STATIC_HINTS[key];
  if (!list || tier < 1 || tier > list.length) return null;
  return list[tier - 1];
}

export const CARD_LINES: { hy: string; en: string; letter: string; code: string }[] = [
  {
    hy: "Ձյունը հալվում է, երբ գտնում ես ճիշտ տեղը։",
    en: "The snow melts when you find the right spot.",
    letter: "T",
    code: "K7NP",
  },
  {
    hy: "Թուղթը թաքցնում է ավելին, քան թանաքը։",
    en: "Paper hides more than ink.",
    letter: "I",
    code: "Q2VX",
  },
  {
    hy: "Էկրանի տակ էլ աշխարհ կա։",
    en: "There is a world under the screen too.",
    letter: "F",
    code: "M4HT",
  },
  {
    hy: "Լռությունը երբեմն խոսում է։",
    en: "Silence speaks louder here.",
    letter: "S",
    code: "B9WL",
  },
  {
    hy: "Սառը տեղում տաք տառ է սպասում։",
    en: "A warm letter waits in a cold place.",
    letter: "G",
    code: "R3CD",
  },
];

export const START_CARD: Copy = {
  hy: "Սկսիր որոնումն այստեղ։",
  en: "Start the hunt here.",
};
