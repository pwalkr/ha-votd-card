import type { CardConfig, VerseSource } from './source';

// https://developers.youversion.com; every call needs an app key from platform.youversion.com.
const API = 'https://api.youversion.com/v1';
// Berean Standard Bible: public domain, so it needs no publisher license on the app.
const DEFAULT_BIBLE = 3034;
// both: the image beside the verse; image: the image alone, which has the verse on it; text: the verse alone.
const DISPLAYS = ['both', 'image', 'text'];

export const dayOfYear = (d: Date) =>
  Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86_400_000);

export const youversion: VerseSource = {
  validate(config) {
    if (typeof config.app_key !== 'string' || !config.app_key) {
      throw new Error('youversion: app_key is required (a YouVersion Platform app key)');
    }
    if (config.display !== undefined && !DISPLAYS.includes(String(config.display))) {
      throw new Error(`youversion: unknown display "${config.display}"; available: ${DISPLAYS.join(', ')}`);
    }
  },

  async fetch(config: CardConfig, date, signal) {
    const bible = encodeURIComponent(String(config.bible_id ?? DEFAULT_BIBLE));
    const language = encodeURIComponent(String(config.language ?? 'en'));
    // Responses carry Cache-Control, so the browser's HTTP cache saves repeat calls;
    // the API's terms allow no other storage of Bible text.
    const get = async (what: string, path: string) => {
      const r = await fetch(API + path, { headers: { 'X-YVP-App-Key': String(config.app_key) }, signal });
      if (!r.ok) throw new Error(`youversion: ${what} answered ${r.status}`);
      return r.json();
    };

    // language_ranges[] is what makes the day carry its image_id.
    const votd = await get('verse of the day', `/verse-of-the-days/${dayOfYear(date)}?language_ranges%5B%5D=${language}`);
    const [passage, info, image] = await Promise.all([
      get('passage', `/bibles/${bible}/passages/${encodeURIComponent(votd.passage_id)}`),
      get(`bible ${bible}`, `/bibles/${bible}`),
      votd.image_id && config.display !== 'text' ? get('image', `/images/${votd.image_id}`) : undefined,
    ]);
    return {
      text: passage.content,
      reference: passage.reference,
      version: info.abbreviation,
      copyright: info.copyright || info.promotional_content,
      image: image && { url: `${image.image_url}?size=card`, attribution: image.attribution },
      // A day with no image falls back to the verse.
      imageOnly: !!image && config.display === 'image',
    };
  },
};
