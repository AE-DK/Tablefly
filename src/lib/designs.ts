// The 10 designs a venue can choose between. One design is one set of design
// variables (the --ds-* variables in globals.css), so the pages never change.
// Only colors, corner radius and shadow differ. Fonts, glow, thick borders and
// gradients from the first sketches are left out on purpose, to keep it simple.

type Tokens = {
  page: string;
  card: string;
  "card-border": string;
  ink: string;
  muted: string;
  accent: string;
  "on-accent": string;
  field: string;
  "field-border": string;
  danger: string;
  "radius-card": string;
  "radius-control": string;
  "shadow-card": string;
};

export const designs = [
  {
    id: "clean",
    name: "Ren og neutral",
    description: "Lys, rolig og overskuelig. Passer til alle steder.",
    tokens: {
      page: "#f3f5f8",
      card: "#ffffff",
      "card-border": "#e3e7ee",
      ink: "#162033",
      muted: "#5f6b7e",
      accent: "#2f5bea",
      "on-accent": "#ffffff",
      field: "#f3f5f8",
      "field-border": "#c9d1de",
      danger: "#c62828",
      "radius-card": "12px",
      "radius-control": "8px",
      "shadow-card": "0 1px 2px rgba(16, 24, 40, 0.06)",
    },
  },
  {
    id: "pub",
    name: "Varm pub-stemning",
    description:
      "Mørk baggrund og rav som accent. Let at læse i et mørkt lokale.",
    tokens: {
      page: "#150f0b",
      card: "#241a13",
      "card-border": "#3a2b20",
      ink: "#f6ede3",
      muted: "#b9a794",
      accent: "#f5a524",
      "on-accent": "#1b1209",
      field: "#33261c",
      "field-border": "#4a382a",
      danger: "#ff6b6b",
      "radius-card": "18px",
      "radius-control": "12px",
      "shadow-card": "0 8px 24px rgba(0, 0, 0, 0.35)",
    },
  },
  {
    id: "playful",
    name: "Legende og farverig",
    description:
      "Gul baggrund, sorte kanter og en hård skygge. Fuld af energi.",
    // The default design. Must match the defaults in :root in globals.css
    tokens: {
      page: "#ffe9a8",
      card: "#ffffff",
      "card-border": "#1a1a1a",
      ink: "#1a1a1a",
      muted: "#5a5a5a",
      accent: "#ff5a5f",
      "on-accent": "#ffffff",
      field: "#fff7dc",
      "field-border": "#1a1a1a",
      danger: "#c62828",
      "radius-card": "22px",
      "radius-control": "14px",
      "shadow-card": "6px 6px 0 #1a1a1a",
    },
  },
  {
    id: "arcade",
    name: "Retro arkade",
    description: "Mørkeblå baggrund og neonpink. Spilhal-stemning.",
    tokens: {
      page: "#0b0f2a",
      card: "#121842",
      "card-border": "#2b3380",
      ink: "#e9ecff",
      muted: "#8f97d6",
      accent: "#ff2e97",
      "on-accent": "#0b0f2a",
      field: "#0b0f2a",
      "field-border": "#3a44a8",
      danger: "#ff6b6b",
      "radius-card": "6px",
      "radius-control": "4px",
      "shadow-card": "0 0 24px rgba(255, 46, 151, 0.18)",
    },
  },
  {
    id: "chalkboard",
    name: "Kridttavle",
    description: "Mørkegrøn tavle med kridthvid tekst og gul accent.",
    tokens: {
      page: "#1f3a2e",
      card: "#26473a",
      "card-border": "#8fb3a0",
      ink: "#f4f1e6",
      muted: "#b9cfc2",
      accent: "#ffe27a",
      "on-accent": "#1f3a2e",
      field: "#1f3a2e",
      "field-border": "#8fb3a0",
      danger: "#ff8a80",
      "radius-card": "10px",
      "radius-control": "8px",
      "shadow-card": "none",
    },
  },
  {
    id: "editorial",
    name: "Redaktionel sort/hvid",
    description: "Hvid og sort med skarpe hjørner og én rød accent.",
    tokens: {
      page: "#faf9f6",
      card: "#ffffff",
      "card-border": "#111111",
      ink: "#111111",
      muted: "#666666",
      accent: "#d62828",
      "on-accent": "#ffffff",
      field: "#ffffff",
      "field-border": "#111111",
      danger: "#c62828",
      "radius-card": "0px",
      "radius-control": "0px",
      "shadow-card": "none",
    },
  },
  {
    id: "nordic",
    name: "Nordisk pastel",
    description: "Varm off-white, salviegrøn accent og bløde, runde former.",
    tokens: {
      page: "#f4efe7",
      card: "#fbf8f3",
      "card-border": "#e7dfd2",
      ink: "#3a342b",
      muted: "#8a7f6e",
      accent: "#6b8f71",
      "on-accent": "#ffffff",
      field: "#f1ebe0",
      "field-border": "#e0d6c5",
      danger: "#c62828",
      "radius-card": "26px",
      "radius-control": "16px",
      "shadow-card": "0 10px 30px rgba(120, 100, 70, 0.12)",
    },
  },
  {
    id: "glass",
    name: "Glas og lilla",
    description:
      "Mørk lilla baggrund med gennemsigtige kort og mintgrøn accent.",
    tokens: {
      page: "#2a1a5e",
      card: "rgba(255, 255, 255, 0.1)",
      "card-border": "rgba(255, 255, 255, 0.22)",
      ink: "#f5f3ff",
      muted: "#c3bde6",
      accent: "#7ef0d0",
      "on-accent": "#14143a",
      field: "rgba(255, 255, 255, 0.12)",
      "field-border": "rgba(255, 255, 255, 0.25)",
      danger: "#ff8a80",
      "radius-card": "20px",
      "radius-control": "12px",
      "shadow-card": "0 12px 40px rgba(0, 0, 0, 0.25)",
    },
  },
  {
    id: "tavern",
    name: "Gammeldags værtshusskilt",
    description: "Cremefarvet papir og dyb bordeaux. Som et gammelt skilt.",
    tokens: {
      page: "#efe3c8",
      card: "#f8f0dc",
      "card-border": "#6b1d2a",
      ink: "#2b1b14",
      muted: "#7a5a49",
      accent: "#6b1d2a",
      "on-accent": "#f8f0dc",
      field: "#fff9ea",
      "field-border": "#6b1d2a",
      danger: "#b3261e",
      "radius-card": "6px",
      "radius-control": "4px",
      "shadow-card": "none",
    },
  },
  {
    id: "scoreboard",
    name: "Sport og resultattavle",
    description: "Næsten sort med limegrøn accent. Som en resultattavle.",
    tokens: {
      page: "#0a0a0a",
      card: "#161616",
      "card-border": "#2a2a2a",
      ink: "#f2f2f2",
      muted: "#9a9a9a",
      accent: "#c6ff00",
      "on-accent": "#0a0a0a",
      field: "#0a0a0a",
      "field-border": "#333333",
      danger: "#ff6b6b",
      "radius-card": "8px",
      "radius-control": "6px",
      "shadow-card": "none",
    },
  },
] as const satisfies readonly {
  id: string;
  name: string;
  description: string;
  tokens: Tokens;
}[];

export type DesignId = (typeof designs)[number]["id"];

export const DEFAULT_DESIGN: DesignId = "playful";

// The server uses this to reject a design that does not exist
export function isDesignId(value: unknown): value is DesignId {
  return designs.some((d) => d.id === value);
}

export function getDesign(id: DesignId) {
  return designs.find((d) => d.id === id) ?? designs[0];
}

// { "--ds-page": "#fff", ... }, ready to use as an inline style on one element
export function designVariables(id: DesignId): Record<string, string> {
  return Object.fromEntries(
    Object.entries(getDesign(id).tokens).map(([name, value]) => [
      `--ds-${name}`,
      value,
    ]),
  );
}

// The same variables as CSS text for the whole page
export function designCss(id: DesignId) {
  const lines = Object.entries(designVariables(id)).map(
    ([name, value]) => `${name}: ${value};`,
  );
  return `:root { ${lines.join(" ")} }`;
}

// What a venue has saved (null = never chosen) becomes a design we can use
export function resolveDesign(saved: string | null): DesignId {
  return isDesignId(saved) ? saved : DEFAULT_DESIGN;
}
