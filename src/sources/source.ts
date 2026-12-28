export interface Verse {
  text: string;
  reference: string;
  /** Translation label shown in the credit line, e.g. "NASB1995". */
  version?: string;
  /** Notice the feed's license requires beside the text; always shown with it. */
  copyright?: string;
  image?: { url: string; attribution?: string };
  /** The image carries the verse itself, so the card shows it alone. */
  imageOnly?: boolean;
}

/** The card's own YAML config; each source reads its own keys from it. */
export type CardConfig = Record<string, unknown> & {
  type: string;
  source?: string;
};

export interface VerseSource {
  /** Throws an error naming the bad or missing key, which HA shows in place of the card. */
  validate(config: CardConfig): void;
  /** The verse for the given local date. */
  fetch(config: CardConfig, date: Date, signal: AbortSignal): Promise<Verse>;
}

/** An image shown behind the verse, chosen by the card's `background:` key. */
export interface BackgroundSource {
  /** The image URL for the given local date. */
  url(config: CardConfig, date: Date): string;
}
