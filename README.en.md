# Yunyin Temple · 云隐寺

[简体中文](README.md) · [Contributing](CONTRIBUTING.md) · [First tasks](docs/START_HERE.md) · [Releases](docs/MAINTAINERS.md)

**2.0.0-beta.24** opens in the Quiet Hall. Choose **Explore** to cross the stone bridge at the east gate. Turn right into the first court. Five halls lead to a hillside path, a sutra library and a retreat.

## Follow your avatar · Beta 24

Run `npm start`. Open [My avatar](http://127.0.0.1:8080/?profile=1&lang=en), choose an age appearance, build and robe trim, then save. [Walk from the east gate to the Great Hall](http://127.0.0.1:8080/?start=gate&perspective=third&to=hall&lang=en). Tap the scene to stop. Use the stick or WASD to move, drag to orbit and pinch or scroll to adjust distance. Tap the view control or press C to change perspective.

Free walking uses WebGL 2. Panoramas show the same figure at successive fixed viewpoints. With reduced motion enabled, move manually or jump to a destination on the map.

## My avatar · Beta 23

Run `npm start`, open [My avatar](http://127.0.0.1:8080/?profile=1&lang=en) and sign in or create an account. Choose a face, hair, skin tone, robe, color and beads. Drag to rotate, preview a bow and save the look for bowing or sitting. Use the same server and login on your other devices. Guests can save on this device.

[Avatar and deployment guide](docs/AVATAR.md#english) · [Changelog](CHANGELOG.md)

## Looking up from the hall · Beta 22

Start the local server and [look up from the cushion](http://127.0.0.1:8080/reverence.html?lang=en&angle=2). Drag the divider across the eyes. Step back to the [doorway](http://127.0.0.1:8080/reverence.html?lang=en&angle=0&mode=pair) to compare the breadth of the face, shoulders and folded knees. Visit the hall to explore the four viewing positions in WebGL. The panorama fallback uses a fixed camera origin.

![From the cushion, Beta 21 on the left and Beta 22 on the right](docs/shakyamuni-22.jpg)

See the [sculpture notes](docs/SCULPTURE.md) for references, framing and limitations.

## Facial studies · Beta 21

Start the local server and open the [side-by-side comparison](http://127.0.0.1:8080/visage.html?lang=en&angle=0&mode=pair). Beta 20 is on the left. Beta 21 is on the right. Drag the divider across the [eyes](http://127.0.0.1:8080/visage.html?lang=en&angle=3) and [mouth](http://127.0.0.1:8080/visage.html?lang=en&angle=4), or use the [clay view](http://127.0.0.1:8080/visage.html?lang=en&angle=5) to inspect how the cheeks turn into the jaw. Open the 3D viewer from any comparison to turn the new figure.

![Shakyamuni in matched frontal views, Beta 20 on the left and Beta 21 on the right](docs/shakyamuni-21.jpg)

See the [sculpture notes](docs/SCULPTURE.md) for photographic references, artistic decisions and geometry checks.

## Shakyamuni in the main hall · Beta 20

Start the local server and open the [three-quarter view](http://127.0.0.1:8080/presence.html?lang=en&angle=1). Follow the robe from the shoulders to the folds gathered above the hands. Switch to the [low angle](http://127.0.0.1:8080/presence.html?lang=en&angle=3) or [face](http://127.0.0.1:8080/presence.html?lang=en&angle=4) to compare the lowered lids, cheeks and jaw. Select 2× and drag either panel to move both, or open the 3D view to rotate the new sculpture.

![Shakyamuni from a matching low viewpoint, Beta 19 on the left and Beta 20 on the right](docs/shakyamuni-20.jpg)

The proportions are an artistic interpretation based on photographs. See the [model notes](docs/SCULPTURE.md) for references and reproducible checks.

## Drapery and stance · Beta 19

Start with [the seated figure's lap](http://127.0.0.1:8080/proportions.html?lang=en&angle=3#yunyin) or [the sword guardian's stride](http://127.0.0.1:8080/proportions.html?lang=en&angle=1#king1). Select 2× and drag either panel to move both. Open the 3D view to turn the sculpture. The [previous comparison](http://127.0.0.1:8080/proportions18.html?lang=en) is still available.

Start the local server and open the [guardians](http://127.0.0.1:8080/proportions.html?lang=en#king0) or [seated Shakyamuni](http://127.0.0.1:8080/proportions.html?lang=en#yunyin). Each pair has the same orthographic camera and scale. Move the horizontal guide between shoulders and knees, check the profile, then open the [interactive sculpture](http://127.0.0.1:8080/bronze.html?work=king0&view=full&lang=en).

## Four Heavenly Kings · Yuhua Hall

![The four guardian sculptures as rendered by the temple viewer](docs/guardians-19.jpg)

**Try it locally.** Run `npm start` with Node.js 22.13 or later from the directory containing `package.json` before following the local links below. Windows users can also double-click `start.cmd`.

Start with [Virupaksha’s gaze](http://127.0.0.1:8080/portraits.html?lang=en#king2), then look at [the fingers on the pipa](http://127.0.0.1:8080/portraits.html?lang=en&angle=2#king0) and [Vaishravana’s shoulder armour](http://127.0.0.1:8080/portraits.html?lang=en&angle=3#king3). The 24 pairs show Beta 16 and Beta 17 from identical camera positions. Select **Zoom 2×** to magnify both images. Drag the image to pan and move the divider to compare the same detail. Choose a version to see it on its own. The [Beta 16 archive](http://127.0.0.1:8080/portraits16.html?lang=en) retains the earlier comparison.

Each guardian has a distinct brow, gaze and beard. Follow the rolled cuff into the wrist, then examine the knuckles and nail beds. Side lighting reveals the rosette on the shoulder mask, the incised foliage and the fine tool marks on the breastplate.

## Still view

Open [Still view](http://127.0.0.1:8080/bronze.html?mode=shrine&lang=en) to see the seated Buddha and the seven reliefs around the halo from below. Use the upper right control for the full figure. Tap the name at the bottom to choose another work. Exit to study the face, hands and robe.

Choose [Hands](http://127.0.0.1:8080/bronze.html?lang=en&work=king0&view=hands&detail=2) to study either hand, or Armour to inspect shoulder and chest reliefs. Toggle Clay and Side to study the modelling without its painted finish.

The main figure draws on photographs of Guoqing Temple. Photographs of the painted guardians at Shuanglin Temple informed the brows and armour. The original sculptures have no measured correspondence to those sites.

[Profile](http://127.0.0.1:8080/portraits15.html?lang=en&angle=2#yunyin) shows the arc of the brow and the line from the nose to the chin. In [Armour](http://127.0.0.1:8080/portraits.html?lang=en&angle=3#king1), moving between guardians keeps the armour framing. Choose Rotate in 3D to examine the plates from the side.

## Seven shrines

[All sculptures](http://127.0.0.1:8080/bronze.html?list=all&lang=en) opens the twelve temple figures and three comparison scans. Select the guardians by name or use keys 1–4 from the Yuhua Hall close view. Visit [the comparison page](http://127.0.0.1:8080/portraits.html?lang=en) to slide between the old and revised versions. Run `node scripts/export-ensemble.mjs out-glb` to generate the twelve temple GLBs and attribution in an empty directory.

## Studying the gaze

Open [Eyes](http://127.0.0.1:8080/bronze.html?view=eyes&lang=en) and switch to [Clay with raking light](http://127.0.0.1:8080/bronze.html?view=eyes&finish=clay&light=side&lang=en) to read the transition from the eyelids to the cheeks. Both meshes sample the same digital relief. The viewer and the high-density export refine the face, ears, inlays and curls. The appearance of ageing is a visual interpretation. Physical survey data are unavailable.

Run `node scripts/export-bronze.mjs study.glb --study` for the 711,486-triangle study with throne and aureole. Run `node scripts/face-error.mjs` to compare each mesh against its mathematical surface. All distances are normalised by the model's head width.

## 3D sculpture study

Open the [study viewer](http://127.0.0.1:8080/bronze.html?lang=en) after local startup or click **3D** in the main hall’s close view. Drag to orbit, pinch or scroll to zoom, and drag with two fingers or Shift to pan. Choose a subject to compare another work at the current angle. Press **0** to reset. Compare the eyelids from the side or rotate the [Northern Qi stele](http://127.0.0.1:8080/bronze.html?work=1993.108&view=full&finish=clay&lang=en) to see the reverse.

The Cleveland Museum of Art provides three [CC0 reference meshes](docs/CMA.md). Each loads only on request. Gilt and clay are interpretive finishes. The main hall continues to use an original sculpture. The viewer offers Chinese and English labels and a software renderer for browsers without WebGL 2.

## The main hall

Beta 11 uses [front and oblique photographs of Guoqing Temple](https://www.urielshen.com/essay/121) to study the face and the seven seated reliefs around the blue halo. It is an original interpretation without survey data. Select [Low](http://127.0.0.1:8080/bronze.html?view=altar&lang=en) to look up at the eyelids. The [Ming references](http://127.0.0.1:8080/bronze.html?catalog=ming&lang=en) open external 3D viewers and catalog photographs. Run `node scripts/export-bronze.mjs shijia.glb` to open the original sculpt, throne and mandorla in an external 3D editor.

Select **View statue** and choose Face, Hands, Robe or Hall with the bottom controls or keys 1–4. The [hands](http://127.0.0.1:8080/?start=hall&look=hands&lang=en) and [robe](http://127.0.0.1:8080/?start=hall&look=robe&lang=en) have their own close views. These four views share a single vantage point. The panorama version can fetch a higher resolution area of the image when the camera settles. It keeps working if that extra image is unavailable.

After starting locally, [view the entire altar](http://127.0.0.1:8080/?start=hall&look=group&lang=en) to see both standing attendants and the flame mandorla. Tap to return to the worship position. The main sculpture is an original interpretation based on the hall at Guoqing Temple. Attribution and scope are in [Design and sources](docs/PRECINCT.md).

![Shakyamuni and two standing attendants](docs/hall.jpg)

## A closer view

In any of the seven shrines, select **View statue** or press **V**. Drag to look around and use the mouse wheel or pinch to zoom. Tap, press **V** again or press **Esc** to return to your previous position. This keeps your current offerings. Try the [main statue](http://127.0.0.1:8080/?start=hall&look=detail&lang=en) after local startup. Portrait phones get a wider vertical field of view. Low-memory devices decode smaller panorama faces.

![The main statue from the cushion](docs/closeup.jpg)

See the [rendering notes](docs/RENDERING.md) and [optional Linux renderer](tools/offline/README.md) for matched views.

![The east gate and the stone bridge](docs/east-gate.jpg)

Open **Temple map** at the bottom. In WebGL 2 you can walk freely or choose **Walk there**. Tap the scene to stop. **Go now** takes you straight to a viewpoint. With reduced motion, guided trips switch directly between stops. Panoramas support all rites at 22 fixed ground stops plus a separate aerial view. Check marks show halls visited in this session.

Offer fruit to Maitreya, identify the Four Heavenly Kings’ emblems, bow before Shakyamuni, light seven lamps for the Medicine Buddha and offer a lotus to Guanyin. Read the Heart Sutra with Manjushri in the library and sit with Amoghasiddhi at the retreat. These practices and the arrangement of the grounds are creative interpretations inspired by Guoqing Temple in Tiantai. The project has no affiliation with the real temple. See [design and sources](docs/PRECINCT.md).

![The entrance bridge and main hall](docs/bridge.jpg)

This fictional temple uses Chinese architectural references. Its guided experience illustrates one approach. We welcome reviews from different Buddhist traditions. Please identify the tradition, region and sources when proposing ritual content.

## A quiet view

Once the server starts, open [the east gate with controls hidden](http://127.0.0.1:8080/?start=gate&look=1&lang=en). Drag to see the ridges and drifting mist above the roof. Tap once to restore the controls. During a walk, choose **How to explore → Hide controls** or press **H** to toggle the view.

Look for worn plaster, joints between paving stones and grain in the wooden beams. Inside, light through the lattice picks out the folds of the robes and the contours of faces and hands. At the main altar, watch each of the three incense plumes curl in the same draft, then light the lamps and look closely at their wicks. See [rendering notes](docs/RENDERING.md) for the lighting workflow.

## The seasons

Choose **Explore** and open the season control on the right to switch between clear weather, falling blossoms, summer rain, autumn maples and snow. Visitors can ring the bell and strike the drum individually. Enable ambient sound to hear rain at the pond. The main hall stays sheltered. Choose a season outside the hall.

Once the server is running, try [the snow-covered bridge](http://127.0.0.1:8080/?start=walk&season=winter) or [incense and lamplight at night](http://127.0.0.1:8080/?start=altar&night=1). The altar link opens a staged view. Starting the ritual clears the preview offerings. No payment is made.

## Quick start

Extract the project and open a terminal in the directory containing `package.json`. Use [Node.js](https://nodejs.org/) 22.13 or later. No package installation or build step is needed to start the app.

```sh
npm start
```

On Windows you can also double-click `start.cmd`. On macOS or Linux run `sh start.sh`. Open the [English preview](http://127.0.0.1:8080/?lang=en) on the same machine. Use the HTTP address so the browser can load modules and translations. Stop the server with Ctrl+C.

Once the server starts, you can also go straight to [bows](http://127.0.0.1:8080/?start=bow&lang=en), [solo sitting](http://127.0.0.1:8080/?start=sit&lang=en) or [seat selection](http://127.0.0.1:8080/?start=together&lang=en). Opening the last link only checks availability. Select **Take a seat** to join.

### Quiet Hall

Drag the Amoghasiddhi sculpture to turn it, double-tap to reset, or select its name to see the source. Use the top controls to change the time of day, ambient sound and language.

| Entrance | What to try |
| --- | --- |
| Explore | Start at the east gate. Open the map to select a hall or walk up the hill. Select **Quiet hall** to return. |
| Sit | Choose 1, 3, 5 or 10 minutes. Follow the breathing guide at your own pace. The Node server and sites with a shared seat service also offer **Together** mode. |
| Ritual | Go to the main hall to choose offerings or select **Bow directly**. During a walk, use the lotus button to begin the same ritual. |
| Trace | Choose a line and character, trace the faint outline, undo a stroke or clear the character. **Save PNG** exports your work even if you have only written a few characters. |
| Beads | Tap or pull down to count a bead. A round takes 108 counts. Reset whenever you like. |

The interface supports Simplified Chinese, Traditional Chinese, English, Japanese and Thai. All five interfaces use the same 260-character Simplified Chinese tracing sheet of Xuanzang’s *Heart Sutra*, five characters per line. Changing the language translates the controls and instructions.

### Ritual and walk

Leave all three offerings selected and choose **Try for free**. Tap the censer, each lamp wick and the flowers. Make a wish in silence or in writing, then bow at your own pace or let the sequence run. Deselect all offerings to go straight to a wish. To see a demo order, choose **Simulate payment** on the offering screen.

Choose **Bow directly** to skip offerings, simulated payment and wishes. The figure starts with palms together, kneels, bows and rises. Before starting a bow, use **First person** to change the view or **See figure** to switch back. The system’s reduced-motion preference simplifies the movement while keeping the bow count.

In the live 3D walk, look for lattice doors, bronze hardware, painted beams, roof tiles and recessed ceiling panels. The pre-rendered panoramas may differ slightly.


Drag to look around, pinch or scroll to zoom, and walk with the joystick, WASD or arrow keys. Keys 1–5 switch locations. You can [start at the east gate](http://127.0.0.1:8080/?start=gate&lang=en). The walk uses WebGL 2 when available. [Panorama mode](http://127.0.0.1:8080/?view=panorama&lang=en) supports the same ritual steps from fixed viewpoints.

## Solo and shared sitting

| Setup | Availability |
| --- | --- |
| Static hosting of `web/` or the visitor ZIP | Individual activities, including solo sitting. No seat synchronization. |
| `npm start` from source | Each Node process serves a main room and separate group rooms, each with 12 seats. Access defaults to this computer. Try two browser tabs. |
| `TEMPLE_LAN` on a trusted private network | Phones and computers on the same Wi-Fi can use one server. See the [shared sitting guide](docs/SHARED.md) for examples. |
| Cloudflare Worker with D1 | Worker instances sharing the same database can manage the same rooms. Follow the [deployment guide](docs/SHARED.md#english). |

Choose **Sit**, **Together**, a free cushion and a duration. Select **Take a seat**. Occupied seats display a seated figure and a progress bar. Visitors follow the same breathing rhythm but choose their own durations. To sit with invited visitors, choose **Create group**, then **Copy invitation**. Anyone who has the link and access to the site can join. If the room fills up, you can sit solo. If the connection drops, sitting continues solo. Walking and offerings remain individual activities. The local demo uses plain HTTP. Keep it off public networks and do not forward the port to the internet.

**Privacy and checkout.** Free access is always available. Checkout runs as a simulation. The site cannot accept money or book a ceremony at a physical temple. Wishes, pen strokes and bead counts stay in page memory and clear on reload. Any PNG you download stays with you. The browser can store language, weather and guest appearance settings. Signed-in visitors can save an avatar separately from anonymous sitting sessions. Selecting shared sitting checks availability. Joining sends a temporary identifier, seat number, duration and action. Others in that room can see the seat number, start time and duration. Group codes are sent to the seat service. Keep invitation links private. Network operators or hosts may keep access logs. Use invented text in tests and remove personal information from issue reports.

## Contribute

- Read the [Beta 1 source review](docs/REVIEW-V2.md) for the findings on Sansa and Kongshan, and the [changelog](CHANGELOG.md) for later changes.
- Add a translation or a wish preset using the [localization guide](docs/LOCALIZATION.md).
- Adjust the default language, simulated checkout, selected offerings and bow count in [settings](web/settings.json).
- Work on the [Quiet Hall](web/quiet.js), [sculpture](web/sculpture.js), [tracing sheet](web/copybook.js), [sitting screen](web/sitting.js), [seat allocation](scripts/room.mjs) or [D1 adapter](scripts/room-d1.mjs).
- Edit the temple geometry in [world.js](web/world.js) and [architecture.js](web/architecture.js), update gestures and effects in [devotee.js](web/devotee.js) and [journey.js](web/journey.js) or improve synthesized ambient sound in [sound.js](web/sound.js).
- Check the [panorama export guide](docs/RENDERING.md) after changing the scene.
- Follow the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

## Build a visitor package

```sh
npm test
npm run package
```

Serve the contents of `web/` or extract the ZIP from `release/` into a static host. Keep relative paths, credits and license files intact. No account, database or external service is required. The static ZIP excludes account and seat services.

The original code, original rendered artwork and example copy are [MIT licensed](LICENSE). The Quiet Hall uses a CC0 museum scan. The Quiet Hall and Cloud Hall backgrounds are AI-generated. See [third-party notices](THIRD_PARTY_NOTICES.md) for Sansa, Kongshan, Three.js, the scan and the bundled font.
