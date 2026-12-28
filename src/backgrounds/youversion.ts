import type { BackgroundSource } from '../sources/source';
import { dayOfYear } from '../sources/youversion';

// The text-free art behind bible.com's verse of the day, one per day of the year.
// Not part of the Platform API, so it needs no app key; served through YouVersion's image proxy.
const PROXY = 'https://imageproxy.youversionapi.com/1080x1920/';
const ART = 'https://votd-background-images-prod.storage.googleapis.com/';

export const youversion: BackgroundSource = {
  url: (_config, date) => `${PROXY}${ART}${dayOfYear(date)}.jpg`,
};
