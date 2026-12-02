# Scanly

Extract and edit Turkish and English text from images in your browser. Drop multiple JPG, PNG or WebP files, or capture a photo on mobile. Copy a result or download it as UTF-8 text or a Word document. The interface is available in Turkish and English, with a dark and a light theme; both choices are remembered in the browser.

## Run locally

Install Node.js 24, which includes npm. If you use mise, run `mise install` from the project directory to install the Node.js version in `mise.toml`. If mise prompts you to trust the file, review it and run `mise trust`.

Then run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For production, run `npm run build` followed by `npm start`. Use HTTPS for mobile camera and clipboard access.

## Recognition and privacy

The default engine uses locally served Tesseract LSTM models. Choose Turkish, English or both. Optional preprocessing adjusts contrast, reduces noise and sharpens text. A replacement character (�) marks uncertain recognition. Review handwriting and low-resolution scans against the original. Session images and results are cleared on reload.

For optional handwriting recognition with Google Cloud Vision, enable the Cloud Vision API in a billing-enabled Google Cloud project. Copy `.env.example` to `.env.local`, set `GOOGLE_CLOUD_VISION_API_KEY` and restart the server. Restrict the key to the Vision API and configure a provider quota. Limit access to trusted users when enabling paid OCR. The application accepts 20 cloud requests per minute per server process. Images are sent only after confirmation and are not written to disk by the application. Local files are limited to 10 MiB and cloud files to 7 MiB, with a 40 megapixel limit.

## Check

```sh
npx --no-install playwright install --with-deps chromium
npm run check
```

The check runs unit tests, lint, type checking, a production build and Chromium browser tests. Set CHROMIUM_PATH to use an existing Chromium installation.

## License

MIT. See [LICENSE](LICENSE).
