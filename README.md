# Digital Closet

Personal wardrobe catalog for iPhone, installable from Safari as a home-screen app. It works offline and keeps all data on the phone.

- Photograph items. They're shrunk on the phone, and their colors are extracted on-device (no uploads)
- Tags: color name, light/mid/dark value, warm/cool temperature, palette fit (undertone setting), type, pattern, formality, occasions
- Pairing scores from color-theory rules (value contrast, neutral base, analogous/complementary hues, one statement piece, formality match)
- Backup and restore as a .zip through the iOS share sheet

UI: Cockpit design system, Dot mood, one-color glass.

## Install on iPhone
Open the GitHub Pages URL in **Safari**, then tap **Share → Add to Home Screen**.

## Develop
```
npm install
npm run dev
```
Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`.
