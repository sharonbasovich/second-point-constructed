# Second Point

Open [the live reasoning lab](https://sharonbasovich.github.io/second-point-constructed/) or open `index.html` locally.

The page opens on a 3D scene: pull the slider to move time, drag the towers to turn them, and switch between Machines, Trays and Savings jars. The lesson is below it. If a browser can't show 3D, the same towers are drawn flat.

| Setup | A | B | Match | Later |
| --- | --- | --- | --- | --- |
| Machines | starts with 4, adds 2 a minute | starts at 0, adds 4 a minute | 8 and 8 at 2 minutes | 12 and 16 at 4 minutes |
| Trays | starts with 5, adds 4 a tray | starts at 0, adds 5 a tray | 25 and 25 at 5 trays | 45 and 50 at 10 trays |
| Savings jars | adds $2 a day | doubles every day | $2 and $2 on day 1, $4 and $4 on day 2 | $20 and $1,024 on day 10 |

## 30-second reasoning check

Start from the lesson, below the 3D scene.

1. At minute 2, both machines show 8. Before choosing another minute, say whether minute 3 must match and why. You do not need to predict the exact numbers.
2. Select 3: A shows 10, B shows 12. A single matching result could not distinguish these two rules.
3. In the separate tray example, both show 25 at five trays; at ten trays A shows 45 and B shows 50. Choose B and explain why doubling trays doubles only B. The tray totals are visible before you choose.

This checks whether someone can explain these examples once. It does not measure learning gain or identify arbitrary rules.

## Change it

`index.html` is built from `src/`. Edit the files there, then:

```
npm install
npm run build
```

`src/lesson.js` holds the lesson's logic. `src/stage.js` draws the 3D scene, `src/flat.js` draws the flat version and `src/app.js` runs the controls.

To check the built page in Chromium:

```
npm install --no-save playwright
npx playwright install chromium
npm test
```

The page is one file and loads nothing from other sites. It includes [three.js](https://threejs.org) (MIT) and the [Archivo](https://github.com/Omnibus-Type/Archivo) font (SIL Open Font License); both licenses are at the end of `index.html`.
