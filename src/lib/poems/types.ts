export type Theme = "work" | "water" | "love";

export interface Poem {
  slug: string;
  title: string;
  specimen: number;
  theme: Theme;
  habitat: string;
  source: string;
  inscription?: string;
  body: string;
}
