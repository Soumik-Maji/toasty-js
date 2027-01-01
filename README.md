# toasty-js

Small, dependency-free toast notifications, written as an ES module.

## Features

- Four types: `info`, `success`, `warn`, `error`
- Six screen positions
- Timer bar showing time left
- Hover to pause, click to close
- Styles isolated in Shadow DOM, so page CSS does not clash
- Each toast is also logged to the console with a timestamp

## Installation

Download `toasty-js.tar.gz` from the latest release and extract it into your project:

```bash
tar -xzf toasty-js.tar.gz
```

## Usage

```html
<script type="module">
  import { Toasty } from './toasty-js/index.js';

  const toast = new Toasty(Toasty.POSITIONS.bottomright, 5);

  toast.info('Heads up');
  toast.success('Saved');
  toast.warn('Low disk space');
  toast.error('Request failed');
</script>
```

## API

### `new Toasty(position, duration)`

| Parameter | Default | Description |
|---|---|---|
| `position` | `Toasty.POSITIONS.topright` | Where toasts appear |
| `duration` | `4` | Seconds before a toast closes |

An invalid `position` or `duration` throws a `RangeError`.

### Positions

`topleft`, `topmiddle`, `topright`, `bottomleft`, `bottommiddle`, `bottomright`, all under `Toasty.POSITIONS`.

### Methods

| Method | Description |
|---|---|
| `info(message)` | Blue toast |
| `success(message)` | Lime toast |
| `warn(message)` | Yellow toast |
| `error(message)` | Red toast |
| `destroy()` | Removes this instance and its toasts from the page |

Each toast method returns the toast element. Create a new instance after calling `destroy()`.

## Things to know

- Messages are shown as plain text. HTML is not rendered.
- Messages are printed to the console, so do not put passwords, tokens or personal data in them.
- A strict Content Security Policy that blocks inline styles will remove the styling.
- Requires a modern browser with support for private class fields.

## Development

ES modules do not load from `file://`, so serve the folder locally:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.test.html`.

## Releases

Merging a pull request into the `release` branch minifies `index.js`, publishes a new release and removes older ones.

## License

See [LICENSE](LICENSE).
