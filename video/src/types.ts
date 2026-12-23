/** One ad = one JSON file in ads/. Words use capitals; the slab font has A-Z, 0-9 and & . , ! ? - only. */
type Base = { picture: string };
export type Scene =
  | (Base & { type: "product"; title: string[]; plate: string; price?: { amount: string; unit: string }; note?: string; seal?: [string, string]; smoke?: boolean })
  | (Base & { type: "cuts"; plate: string })
  | (Base & { type: "list"; title: string; rows: [string, string][]; note?: string })
  | (Base & { type: "end"; heading: string; note?: string; qr?: string })
  /** An edited picture that already has its words: shown as it is, with no titles on top. */
  | (Base & { type: "finished"; hold?: "end" });

export type Ad = {
  id: string;
  name: string;
  purpose: string;
  when: string;
  /** Dated ads must stop running after this day. */
  runs: "dated" | "always";
  ends?: string;
  scenes: Scene[];
  /** Photos that still have to be taken, by picture name. */
  photosNeeded?: Record<string, string>;
};
