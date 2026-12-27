# Scanly

Extract Turkish and English text from images in your browser, then edit, copy or download it.

![Scanly with an image of a notice on the left and its extracted text on the right](docs/studio.png)

## Features

- Add several JPG, PNG or WebP images at once, or take a photo on a phone.
- Recognize Turkish, English or both on your own device.
- Improve contrast, noise and sharpness before recognition.
- Edit the result, then copy it or download it as a text or Word file.
- Turkish and English interface, light and dark mode.

Images are processed on your device and are gone when you reload the page. A replacement character (�) marks text that could not be read with confidence. Compare handwriting and low-resolution scans with the original.

## Tech stack

| Category   | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Framework  | [Next.js 16](https://nextjs.org) and React 19                     |
| Language   | [TypeScript](https://www.typescriptlang.org)                      |
| Styling    | [Tailwind CSS 4](https://tailwindcss.com)                         |
| OCR        | [Tesseract.js](https://tesseract.projectnaptha.com)               |
| Cloud OCR  | [Google Cloud Vision](https://cloud.google.com/vision) (optional) |
| Word files | [fflate](https://github.com/101arrowz/fflate)                     |
| Tests      | Node.js test runner and [Playwright](https://playwright.dev)      |

## Getting started

Requires Node.js 24 or newer.

```sh
npm ci
npm run dev  # http://localhost:3000
```

For production, run `npm run build` and then `npm start`. The camera and the clipboard need HTTPS on a phone.

## Cloud recognition (optional)

Google Cloud Vision is an alternative for handwriting. It is off until you add a key:

1. Enable the Cloud Vision API in a Google Cloud project with billing. Restrict the key to that API and set a quota.
2. Copy `.env.example` to `.env.local` and set `GOOGLE_CLOUD_VISION_API_KEY`.
3. Restart the server.

Google can charge for each image, so open the app only to people you trust. The app asks before it sends an image and does not store it. The server accepts 20 cloud requests per minute.

Images can be up to 10 MB, or 7 MB for the cloud, and 40 megapixels.

## Tests

```sh
npx --no-install playwright install --with-deps chromium  # once
npm run check  # unit tests, lint, type check, build and browser tests
npm test       # unit tests only
```

Set `CHROMIUM_PATH` to use a Chromium that is already installed.

## License

[MIT](LICENSE)
