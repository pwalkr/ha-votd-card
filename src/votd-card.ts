import { LitElement, css, html, nothing } from 'lit';
import { backgrounds } from './backgrounds';
import { DEFAULT_SOURCE, sources } from './sources';
import type { BackgroundSource, CardConfig, Verse, VerseSource } from './sources/source';

const TICK = 60_000;
const RETRY_MIN = 60_000;
const RETRY_MAX = 3_600_000;
const FONT_MAX = 36;
const FONT_MIN = 12;

const localDay = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

class VotdCard extends LitElement {
  static properties = {
    _verse: { state: true },
    _error: { state: true },
    _bgReady: { state: true },
  };

  private _config?: CardConfig;
  private _source?: VerseSource;
  private _background?: BackgroundSource;
  private _verse?: Verse;
  private _bg?: string;
  // Light text goes on only once the image has loaded, so a failed image leaves the card readable.
  private _bgReady = false;
  private _error?: string;
  private _day = '';
  private _retryAt = 0;
  private _retryDelay = RETRY_MIN;
  private _timer?: number;
  private _abort?: AbortController;
  private _resize = new ResizeObserver(() => this._fit());

  static getStubConfig() {
    return { source: DEFAULT_SOURCE, app_key: '' };
  }

  setConfig(config: CardConfig) {
    const name = config.source ?? DEFAULT_SOURCE;
    const source = sources[name];
    if (!source) {
      throw new Error(`Unknown source "${name}"; available: ${Object.keys(sources).join(', ')}`);
    }
    source.validate(config);
    const background = config.background === undefined ? undefined : backgrounds[String(config.background)];
    if (config.background !== undefined && !background) {
      throw new Error(`Unknown background "${config.background}"; available: ${Object.keys(backgrounds).join(', ')}`);
    }
    this._config = config;
    this._source = source;
    this._background = background;
    this._day = '';
    this._retryAt = 0;
    this._retryDelay = RETRY_MIN;
    if (this.isConnected) this._refresh();
  }

  getCardSize() {
    return 4;
  }

  getGridOptions() {
    return { columns: 'full', rows: 4, min_rows: 3, min_columns: 6 };
  }

  connectedCallback() {
    super.connectedCallback();
    // Checks only whether the day has changed or a retry is due; fetches are rare.
    this._timer = window.setInterval(() => this._refresh(), TICK);
    this._refresh();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearInterval(this._timer);
    this._abort?.abort();
    this._resize.disconnect();
  }

  private async _refresh() {
    const now = new Date();
    const day = localDay(now);
    if (!this._config || !this._source || day === this._day || Date.now() < this._retryAt) return;
    this._abort?.abort();
    const abort = (this._abort = new AbortController());
    try {
      this._verse = await this._source.fetch(this._config, now, abort.signal);
      const bg = this._background?.url(this._config, now);
      if (bg !== this._bg) {
        this._bg = bg;
        this._bgReady = false;
      }
      this._day = day;
      this._error = undefined;
      this._retryAt = 0;
      this._retryDelay = RETRY_MIN;
    } catch (e) {
      if (abort.signal.aborted) return;
      // A rate-limited response carries no CORS headers, so it surfaces as a bare
      // network error: back off on every failure, keeping any verse already shown.
      this._error = e instanceof Error ? e.message : String(e);
      this._retryAt = Date.now() + this._retryDelay;
      this._retryDelay = Math.min(this._retryDelay * 2, RETRY_MAX);
    }
  }

  protected updated() {
    const col = this.renderRoot.querySelector('.col');
    this._resize.disconnect();
    if (col) this._resize.observe(col);
    this._fit();
  }

  /** Shrinks the verse until it fits beside the credit line, which is never cut short. */
  private _fit() {
    const col = this.renderRoot.querySelector<HTMLElement>('.col');
    const text = this.renderRoot.querySelector<HTMLElement>('.text');
    if (!col || !text) return;
    let size = FONT_MAX;
    text.style.fontSize = `${size}px`;
    while (size > FONT_MIN && col.scrollHeight > col.clientHeight) {
      size -= 1;
      text.style.fontSize = `${size}px`;
    }
  }

  render() {
    const v = this._verse;
    if (!v) {
      return html`<ha-card><div class="msg">${this._error ? `Verse unavailable: ${this._error}` : ''}</div></ha-card>`;
    }
    const image = v.image;
    const showText = !(image && v.imageOnly);
    const credit = [
      ...(showText ? [v.version, v.copyright?.replace(/\s*\n\s*/g, ' ')] : []),
      image?.attribution,
    ]
      .filter(Boolean)
      .join(' · ');
    return html`
      <ha-card class=${[image && showText ? 'with-image' : '', this._bgReady ? 'with-bg' : ''].join(' ')}>
        ${this._bg
          ? html`<img
              class="bg"
              src=${this._bg}
              alt=""
              @load=${() => (this._bgReady = true)}
              @error=${() => (this._bgReady = false)}
            />`
          : nothing}
        ${image ? html`<div class="art"><img src=${image.url} alt=${v.reference} /></div>` : nothing}
        ${showText
          ? html`<div class="col">
              <div class="text">${v.text}</div>
              <div class="ref">${v.reference}</div>
            </div>`
          : nothing}
        <div class="credit">${credit}</div>
      </ha-card>
    `;
  }

  static styles = css`
    :host {
      display: block;
      height: 100%;
    }
    ha-card {
      box-sizing: border-box;
      height: 100%;
      min-height: 200px;
      padding: 16px;
      display: grid;
      grid-template-columns: 1fr;
      grid-template-rows: minmax(0, 1fr) auto;
      gap: 6px 24px;
      overflow: hidden;
      position: relative;
    }
    ha-card > :not(.bg) {
      position: relative;
    }
    img.bg {
      border-radius: 0;
      opacity: 0;
    }
    /* A scrim over the art keeps the verse readable on light and busy images. */
    .with-bg img.bg {
      opacity: 1;
      filter: brightness(0.55);
    }
    .with-bg .text,
    .with-bg .ref,
    .with-bg .credit {
      color: #fff;
      text-shadow: 0 1px 4px rgb(0 0 0 / 0.6);
    }
    ha-card.with-image {
      grid-template-columns: auto 1fr;
    }
    .art {
      aspect-ratio: 1;
      position: relative;
      justify-self: center;
    }
    .with-image .art {
      grid-row: 1 / 3;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: var(--ha-card-border-radius, 12px);
    }
    .col {
      min-height: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .text {
      font-family: var(--votd-font-family, serif);
      line-height: 1.35;
      color: var(--primary-text-color);
    }
    .ref {
      margin-top: 0.4em;
      text-align: right;
      font-family: var(--votd-font-family, serif);
      font-size: 1.1em;
      color: var(--secondary-text-color);
    }
    .credit {
      font-size: 10px;
      line-height: 1.3;
      text-align: right;
      color: var(--secondary-text-color);
      opacity: 0.7;
    }
    .msg {
      color: var(--secondary-text-color);
    }
  `;
}

if (!customElements.get('votd-card')) customElements.define('votd-card', VotdCard);

declare global {
  interface Window {
    customCards?: Array<Record<string, unknown>>;
  }
}
window.customCards ??= [];
window.customCards.push({
  type: 'votd-card',
  name: 'Verse of the Day',
  description: "Today's verse, with the feed's image beside it.",
  documentationURL: 'https://github.com/pwalkr/ha-votd-card',
});
