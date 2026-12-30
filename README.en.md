# Yunyin Temple · 云隐寺

[简体中文](README.md) · [Contributing](CONTRIBUTING.md) · [First tasks](docs/START_HERE.md) · [Releases](docs/MAINTAINERS.md)

![The entrance bridge and main hall](docs/bridge.jpg)

Cross the bridge, ring the bell, visit the lotus pond and enter the hall. Choose incense, lamps or flowers, make a wish in silence or in writing, and bow at your own pace.

This fictional temple uses Chinese architectural references. Its guided experience illustrates one approach. We welcome reviews from different Buddhist traditions. Please identify the tradition, region and sources when proposing ritual content.

**Free access is always available.** Checkout runs as a simulation. The site cannot accept money or book a ceremony at a physical temple. Wishes live in page memory until reset or reload. The application stores only your display language in local storage. Use invented text in tests and remove personal information from issue reports.

## Quick start

Extract the project and open a terminal in the directory containing `package.json`. Use [Node.js](https://nodejs.org/) 22 or later. No package installation or build step is needed.

```sh
npm start
```

Open [English preview](http://127.0.0.1:8080/?lang=en) on the same machine. Choose **Begin ritual**, then **Try for free**. Drag to look around, pinch or scroll to zoom, and walk with the joystick or WASD. The location buttons jump directly to each view. Stop the preview with Ctrl+C. Use a static web host for access from other devices.

The app uses WebGL 2 when available. [Panorama mode](http://127.0.0.1:8080/?view=panorama&lang=en) supports the same ritual steps from fixed viewpoints.

![Lamps, bouquets and incense in the hall](docs/hall.jpg)

## Contribute

- Add a translation or a wish preset using the [localization guide](docs/LOCALIZATION.md).
- Adjust the default language, simulated checkout, selected offerings and bow count in [settings](web/settings.json).
- Edit the temple geometry in [world.js](web/world.js), update gestures and effects in [journey.js](web/journey.js) or improve synthesized ambient sound in [sound.js](web/sound.js).
- Check the [panorama export guide](docs/RENDERING.md) after changing the scene.
- Follow the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

## Build a visitor package

```sh
npm test
npm run package
```

Serve the contents of `web/` or extract the ZIP from `release/` into a static host. Keep relative paths and license files intact. No account, database or external service is required by the app.

The original code, generated artwork and example copy are [MIT licensed](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for Three.js and the bundled font.
