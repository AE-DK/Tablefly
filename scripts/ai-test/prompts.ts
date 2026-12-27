// The 10 test prompts, word for word as agreed. `count` is the number of questions
// the prompt asks for, used to measure how often a model hits it.
export type TestPrompt = {
  id: string;
  text: string;
  topic: string;
  difficulty: string;
  count: number;
};

export const TEST_PROMPTS: TestPrompt[] = [
  { id: "p01", text: "Lav en quiz med 8 spørgsmål om Danmarks historie. Middel sværhedsgrad.", topic: "Danmarks historie", difficulty: "middel", count: 8 },
  { id: "p02", text: "Jeg skal bruge 5 lette spørgsmål om dyr og natur til en familievenlig aften.", topic: "Dyr og natur", difficulty: "let", count: 5 },
  { id: "p03", text: "10 svære spørgsmål om Europas geografi: hovedstæder, floder og bjerge.", topic: "Europas geografi", difficulty: "svær", count: 10 },
  { id: "p04", text: "Lav 6 spørgsmål om dansk popmusik fra 2000'erne. De må ikke være for svære.", topic: "Dansk pop 2000'erne", difficulty: "let", count: 6 },
  { id: "p05", text: "Fodboldquiz til fredagsbaren: 8 spørgsmål om VM og EM gennem tiden, middel niveau.", topic: "Fodbold, VM og EM", difficulty: "middel", count: 8 },
  { id: "p06", text: "Giv mig 7 spørgsmål om rummet og solsystemet på middel niveau.", topic: "Rummet", difficulty: "middel", count: 7 },
  { id: "p07", text: "Mad og drikke fra hele verden, 6 lette spørgsmål.", topic: "Mad og drikke", difficulty: "let", count: 6 },
  { id: "p08", text: "Lav en svær quiz med 8 spørgsmål om danske film og tv-serier.", topic: "Danske film og tv", difficulty: "svær", count: 8 },
  { id: "p09", text: "9 spørgsmål om opfindelser og teknologi gennem historien, middel sværhedsgrad.", topic: "Opfindelser og teknologi", difficulty: "middel", count: 9 },
  { id: "p10", text: "Blandet quiz til en almindelig tirsdag: 8 spørgsmål om lidt af hvert, både lette og svære.", topic: "Blandet", difficulty: "blandet", count: 8 },
];
