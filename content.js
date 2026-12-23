/* ---------------------------------------------------------------
   ALLE TEKSTEN
   Je kunt overal regels toevoegen of aanpassen. Elke regel heeft een
   eigen id (kleine letters en cijfers). Wijzig een bestaand id liever
   niet: bewaarde en gedeelde theorieen verwijzen ernaar.

   In de teksten worden vervangen:
     {s}  onderwerp        {S}  onderwerp met hoofdletter
     {o}  lijdend voorwerp {k}  de korte vorm daarvan
     {is} is/are           {does} doesn't/don't
     {was} was/were
   --------------------------------------------------------------- */

const SUBJECTS = [            // plural: true bij meervoud
  { id: "aliens",   text: "aliens", plural: true },
  { id: "pigeons",  text: "the International Pigeon Council" },
  { id: "gnomes",   text: "the Garden Gnome Alliance" },
  { id: "umbrella", text: "Big Umbrella" },
  { id: "wizards",  text: "the Society of Retired Wizards" },
  { id: "cat",      text: "your neighbour's cat" },
  { id: "scissors", text: "the left-handed scissors lobby" },
  { id: "dolphins", text: "undercover dolphins", plural: true }
];

const VERBS = [               // one = enkelvoud, many = meervoud
  { id: "control", one: "secretly controls {o}",               many: "secretly control {o}" },
  { id: "hide",    one: "is hiding the truth about {o}",       many: "are hiding the truth about {o}" },
  { id: "invent",  one: "invented {o}",                        many: "invented {o}" },
  { id: "copy",    one: "is replacing {o} with a cheap copy",  many: "are replacing {o} with a cheap copy" },
  { id: "laser",   one: "is building a giant laser to move {o}", many: "are building a giant laser to move {o}" },
  { id: "mole",    one: "is working with mole people to steal {o}", many: "are working with mole people to steal {o}" }
];

const OBJECTS = [
  { id: "coffee",   text: "the world's supply of coffee",     short: "coffee" },
  { id: "weather",  text: "the weather",                      short: "the weather" },
  { id: "algo",     text: "every social media algorithm",     short: "your timeline" },
  { id: "bermuda",  text: "the Bermuda Triangle",             short: "the Bermuda Triangle" },
  { id: "flat",     text: "the edge of the flat Earth",       short: "the flat Earth" },
  { id: "artifact", text: "the ancient alien artifacts",      short: "alien artifacts" },
  { id: "tuesday",  text: "Tuesday afternoons",               short: "Tuesdays" },
  { id: "socks",    text: "all missing left socks",           short: "missing socks" }
];

const PURPOSES = [
  { id: "world",    text: "in order to achieve world domination" },
  { id: "dreams",   text: "to harvest human dreams" },
  { id: "hats",     text: "in order to sell more tiny hats" },
  { id: "dolphin",  text: "to impress a dolphin" },
  { id: "bet",      text: "as part of a bet with a rival secret society" },
  { id: "dino",     text: "to prepare for the return of the dinosaurs" },
  { id: "beyond",   text: "for reasons beyond our comprehension" }
];

/* Koppen: hele zinnen, met de truc erachter voor de onthulling. */
const HEADLINES = [
  { id: "secret", text: "What {s} {does} want you to know about {k}",
    trick: "It promises a secret. That makes you curious before you have seen a single fact." },
  { id: "proves", text: "Photo proves it: {s} {is} behind {k}",
    trick: "It says “proves” before you have looked. Now you search the photo for proof instead of asking if there is any." },
  { id: "delete", text: "{S} and {k}: the picture they tried to delete",
    trick: "Who are “they”? If something was “almost deleted”, it feels more true. It isn't." },
  { id: "stunned", text: "Experts stunned as {s} {is} linked to {k}",
    trick: "Which experts? Linked how? Without names, this sentence can't be checked." },
  { id: "question", text: "{Is} {s} behind {k}? This photo says yes",
    trick: "A photo can't say yes. The headline does the talking and gives the photo the credit." }
];

/* Bijschrift in de foto. */
const CAPTIONS = [
  { id: "marked", text: "Original photo ©. The marked area shows that {s} {was} there and lied about it.",
    trick: "A photo can show a place. It can't show a lie. The caption adds that part." },
  { id: "unedited", text: "100% unedited. Look closely: this is the work of {s}.",
    trick: "“Unedited” only sounds honest. Even a real photo proves nothing if the story next to it is invented." },
  { id: "chance", text: "This can't be a coincidence. {S} {was} here.",
    trick: "It can be a coincidence. This sentence simply forbids you to think so." },
  { id: "official", text: "Exhibit A. Confirmed as conclusive evidence against {s}.",
    trick: "Official words, but no court, no name and no date. Confirmed by whom?" },
  { id: "seen", text: "Once you see it, you can't unsee it: {s}, caught in the act.",
    trick: "It tells you what to see. After that, your brain happily finds it." }
];

/* Bronvermelding onder de foto. */
const SOURCES = [
  { id: "undeniable", text: "The undeniable photographic evidence.",
    trick: "Calling something undeniable is not evidence. It is a way to stop your questions." },
  { id: "leaked", text: "Leaked top-secret footage.",
    trick: "“Leaked” explains why nobody can check it. Convenient." },
  { id: "eyewitness", text: "Based on several eyewitness accounts.",
    trick: "Which witnesses? How many? You can't ask them anything." },
  { id: "grainy", text: "Grainy satellite imagery confirms it.",
    trick: "The worse the image, the more you fill in yourself. Grainy is a weakness, not a confirmation." },
  { id: "blurry", text: "This blurry photo changes everything.",
    trick: "A blurry photo changes nothing. The big words hide how little you can see." }
];

/* Aanwijsvormen. De tekening zelf staat in app.js, functie drawMark. */
const MARKS = [
  { id: "circle", name: "The red circle",
    trick: "A circle says “this matters”. You can draw one around anything. Someone chose this spot, and the photo didn't." },
  { id: "arrows", name: "The arrows",
    trick: "Your eyes follow arrows automatically. They tell you where to look and never why." },
  { id: "zoom", name: "The magnifier",
    trick: "Enlarging adds no information. You get bigger, blurrier pixels, and more room for imagination." },
  { id: "match", name: "The match score",
    trick: "The percentage is a random number. A computer-style box and a decimal make it look measured." },
  { id: "spotlight", name: "The spotlight",
    trick: "The rest of the photo was darkened. What you can't see is often exactly the context you need." },
  { id: "measure", name: "The measurements",
    trick: "These numbers measure nothing. Lines and decimals borrow the look of science." },
  { id: "heat", name: "The heat map",
    trick: "The colours were painted on. No heat was measured, because this is an ordinary picture." }
];
