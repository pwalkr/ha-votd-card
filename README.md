# Home Assistant Verse of the Day Card

A dashboard card showing a verse of the day.
The verse shrinks to fit the card, and the card refreshes itself when the day changes.

Feeds are pluggable; YouVersion is the first.

## Install

Until it is in the HACS default store, add this repository in HACS as a custom repository of type **Dashboard**, then install it.
To install by hand, copy `ha-votd-card.js` from a release to `/config/www/` and add `/local/ha-votd-card.js` as a JavaScript module under Settings → Dashboards → Resources.

## Configuration

```yaml
type: custom:votd-card
source: youversion
app_key: <your YouVersion Platform app key>
bible_id: 3034
grid_options:
  columns: full
  rows: 4
```

| Option | Default | Description |
| --- | --- | --- |
| `source` | `youversion` | The feed to read the verse from. |

The copyright notice and image credit are always shown, as the feeds' licenses require.

### `youversion`

| Option | Default | Description |
| --- | --- | --- |
| `app_key` | required | An app key from the [YouVersion Platform](https://platform.youversion.com). |
| `bible_id` | `3034` | The translation; 3034 is the public-domain Berean Standard Bible. Others need their publisher's license accepted for your app on the Platform. |
| `language` | `en` | The language of the image of the day. |
| `display` | `both` | `both`: the image beside the verse. `image`: the image alone, which carries the verse on it. `text`: the verse alone. A day with no image shows the verse. |

The card calls the API from the browser, so anyone who can open the dashboard can read the app key in its config.
Use a key made for this card alone, so it can be revoked without affecting anything else.

## Adding a feed

A feed is a `VerseSource` (`src/sources/source.ts`): `validate` checks the card config, and `fetch` returns the `Verse` for a date.
Add it to `sources` in `src/sources/index.ts` under the name `source:` selects it by.

## Development

```sh
npm install
npm run check   # type-check
npm run build   # dist/ha-votd-card.js
HA_SSH=hassio@homeassistant.local npm run deploy   # copy to /homeassistant/www/dev/
```

Add `/local/dev/ha-votd-card.js?v=1` as a dashboard resource once, and bump `?v=` after each deploy.
Set `HA_SUDO=sudo` when the SSH user cannot write `/homeassistant/www`.
