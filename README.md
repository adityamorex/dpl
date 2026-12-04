# Dhulai Premier League (DPL)

**Aaj batting nahi, fakt dhulai.**

A mobile-first browser game. Two cricketers get 60 seconds to score as many runs as possible off PRAZZ, who is the ball. Play against the computer, or create a room and send your friend the link.

## Play

- **Play vs computer**: pick your cricketer and the CPU's, an arena and a difficulty (Gully, Ranji, World Cup Final).
- **Play with friend**: one player taps *Create room* and shares the link on WhatsApp; the other opens it on their own phone. Both pick a cricketer, the host picks the arena and starts.
- **Net practice**: solo 60-second round for a high score.

Controls: on phones, left thumb moves, right thumb has **Light**, **Heavy** and **Special** (fills with hits). On a keyboard: `A`/`D` move, `J` light, `K` heavy, `L` or `Space` special, `Esc` pause.

On phones the game always plays sideways. If your phone's rotation lock is on, hold it sideways anyway: the game turns itself. Slide your left thumb between the arrows to change direction without lifting it. The screen stays awake during play.

### Meme sounds

Sixes, knockouts, specials, begging, arena events, the last 10 seconds and the final result each get a meme caption and a sound sting. Turn them off with *Meme sounds* in the menu.

To use real clips, put an `.mp3` in `public/assets/sfx/` named after the moment (`start`, `six`, `combo`, `wicket`, `special`, `beg`, `whiff`, `event`, `last10`, `win`, `lose`, `tie`), then redeploy. That clip plays instead of the built-in one. The list is in `public/assets/sfx/README.txt`. Files there are public on the live site and in the repo, so only add clips you're allowed to share.

### Scoring

| Event | Runs |
| --- | --- |
| Light hit | 1 |
| Heavy hit | 2 (4 on an airborne PRAZZ) |
| Third hit in the air | 6 |
| Vada pav / chappal hit | 4 |
| Knockout (empty his health bar) | +10 |

Combos multiply runs (up to x2). Hitting him while he begs, during lights-out, or in the last 10 seconds doubles runs.

### Cricketers

| Cricketer | Style | Special |
| --- | --- | --- |
| Gambhir | Pressure brawler | Never-Ending Argument: 10-slap flurry |
| Kohli | Rushdown | Aggression Overload: 6 s of speed and double runs |
| Dhoni | Calm finisher | Helicopter Shot: lifts him up spinning, slams him down |
| Rohit | Lazy power hitter, stronger after 10 hits | Pull Shot Launch |
| Bumrah | Ranged: heavy is a yorker throw | Impossible Yorkers: three toe-crushers |
| Hardik | Showman | No-Look Six: off the top of the screen |
| Bravo | Rhythm dancer | Champion Dance: PRAZZ dances while being hit on the beat |

### Arenas

| Arena | Event |
| --- | --- |
| Mumbai, Samudra Stadium | Floodlight failure: dark, runs x2 |
| Mumbai, Platform No. 3 | Fast local sweeps PRAZZ away: six to the last hitter |
| Pune, Peth Wada | A Puneri paati falls on him |
| Nashik, Godakath Ghat | Dhol-tasha shockwave launches him |

## DPL 3D (beta, vertical slice)

A 3D side-on brawler at `/3d/`: Gambhir vs Prazz at a floodlit Mumbai stadium.
Three.js + Rapier physics, built with Vite from `game3d/` into `public/3d/`.

- **Moves:** punch chain (J), bat with hold-to-charge (K), the Lecture grab (L), Gauti Gussa special (Space, needs a full meter). Move with A/D, jump with W. On phones: stick plus buttons.
- **Prazz:** physics ragdoll with get-up blending. He flees, begs, taunts and occasionally fights back (badly). He can be juggled, knocked into his own stumps, or launched for six.
- **Presentation:** hit-stop, camera shake, slow-mo, cinematic special, KO replay.
- **Animations:** Quaternius Universal Animation Library (CC0), see `game3d/public/models/UAL-License.txt`.
- **Sound:** synthesised. Drop CC0 files into `game3d/public/sfx/<name>.mp3` (punch, bat, thud, whoosh, six, ko, whistle, boing, special, crowd) to override.

```
cd game3d && npm install
npm run dev      # http://localhost:5173
npm run build    # writes ../public/3d, then deploy as below
```

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:8080`. Phones on the same Wi-Fi can use the second address the server prints, so friend rooms work across two phones.

## Deploy free on Cloudflare

The game is static files in `public/`; friend rooms use a Cloudflare Worker with a Durable Object (`worker.js`), both on the free plan.

```bash
npx wrangler login
```

```bash
npm run cf:deploy
```

Wrangler prints a `*.workers.dev` URL. Share that link. `npm run cf:dev` runs the Cloudflare version locally.

## Project layout

```text
public/            the game (index.html, style.css, game.js, assets/heads)
server.js          local static server + room relay (Node, ws)
worker.js          Cloudflare Worker: static assets + room relay (Durable Object)
wrangler.toml      Cloudflare config
```

Rooms: the host's phone runs the match and streams state about 30 times a second; the guest's phone sends its button presses. The relay only forwards messages between the two players in a 4-letter room.

## Credits

Cricketer photos are from Wikimedia Commons under their free licences (links in the game's *Photo credits*). This is a parody game made for friends. It is not affiliated with any cricketer, team or board, and all moves and lines are fictional.
