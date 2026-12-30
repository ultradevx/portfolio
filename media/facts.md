# Walk the Curled World: facts

State of the project: 30 December 2026. Everything here was read in the project's code, settings, notes and git history.
Where nothing was written down, it says "not sure".

## 1. Engine and time

- Engine: Godot 4.7.2, written in GDScript. Renderer: Forward+. Physics: Jolt.
- First commit of the game: 5 December 2026. It was a prototype for the browser (three.js).
- The Godot version began on the same day, in the evening. Its first step was a ring you can walk on.
- For some days both versions grew side by side. The browser version is now frozen, and all work goes into Godot.
- About 2,700 commits belong to the game (3,372 with merges), from 5 to 30 December 2026.
- The repository started from a public template with tools for making games (first commit February 2026, by another author).
  That template is not part of the game and is not counted here.
- Work on the idea before the first commit: not sure.

## 2. How the ring works

**Is it a real ring?**
- Yes. The ground is built as a ring. No shader bends a flat world.
- The map is planned with flat coordinates: metres along the ring and metres across it.
- When the world is built, every point is turned into its real place on the inside of the ring.
- The ground you see and the ground you touch both have this shape. So the land over your head is the real other side.
- The loose snow is an extra layer. The graphics card raises and lowers it, but it lies on the real ring.

**Gravity**
- Gravity pulls away from the middle line of the ring, toward the ground, everywhere with 9.8 m/s².
- Loose things fall by 360 thin gravity zones, each 1 m thick, placed round the ring.
- The game also calculates a spinning ring: one turn in 35.9 seconds.
- So you get lighter the higher you are, and a thing thrown straight up lands a little to the side.

**Walking**
- The player's "up" always points to the middle of the ring. It turns with every step.
- Walking on the ground does not feel the spin. Jumping, falling and gliding do.

**Driving**
- Each car is a physics body. Each wheel is a ray with its own spring, damper and tyre grip.
- This was made for the game. In a test with 20 trucks it took 2.1 ms a frame, and Godot's own vehicle took 13.7 ms.

**Size**
- Radius: about 319 m. Straight up to the other side: about 640 m.
- Length round: about 2,007 m.
- Width: 240 m between the two rims.

**One lap** (calculated, not measured: 2,007 m divided by the speed in the game's settings, on flat, dry ground, without a stop)

| How | Speed | Time |
|---|---|---|
| Walking | 2.7 m/s (9.7 km/h) | about 12 min 25 s |
| Running | 5.2 m/s (18.7 km/h) | about 6 min 25 s |
| Jeep, normal top speed | 29.2 m/s (105 km/h) | about 1 min 10 s |
| Jeep, with the boost held | 38 m/s (137 km/h) | about 55 s |
| Jeep at a calm 50 km/h | 13.9 m/s | about 2 min 25 s |

- The road is a little longer than the circle, because it swings from side to side: about 2,075 m, about 3 % more.
  This is also calculated, from the formula that lays the first road. Hills are not counted.
- A full lap on the road is not possible today. Snow closes the pass at the far end of the first village,
  and in the sea village the old road is replaced by a new one that ends at the harbour.

## 3. The deep snow

- Snow lies about 0.4 m deep on open ground in the first village. The wind makes drifts at walls and cars.
- The snow is a map of depths, not a picture. The whole field has one value every 0.5 m.
  Where you work in it, it has one value about every 5.5 cm.
- **Digging:** the shovel cuts the snow exactly where its edge goes. You choose where to throw it.
  The thrown snow lands there and makes a heap. Steep heaps slide down.
- **Pushing:** a second tool scrapes low snow. The snow rolls up into a ball that gets bigger and heavier.
  At about 430 kg you cannot move it any more.
- **Tracks:** feet and wheels press the snow down. You leave a trail, and cars leave ruts.
- **Walking:** in deep snow you walk at 38 % of your normal speed. A drift of more than about 0.7 m stops you until you dig.
- **Driving:** tyres have less grip in snow. A bicycle cannot be ridden in snow deeper than 0.25 m.
- **The car:** snow and ice lie on the car too. You brush and scrape it by hand. Only what you touch comes off.
- **Does it fill up again?** Yes. While it snows, new snow falls on everything under the open sky.
  Dug paths and tracks fill 1.5 times faster than open snow rises. In the heaviest snow that is up to 4 cm of new snow in one game hour.
- **Does it stay after saving?** Yes. Dug snow, heaps, trails and the snow on the car are saved.
  Very fine marks of old tracks can get simpler, because the game keeps only a limited number of them.

## 4. Time of day, weather and seasons

- **Day:** one whole day takes 24 real minutes. Sun, moon, sky, lamps and windows change with the hour.
- **Weather:** clear, cloudy, rain, storm, fog and snow. One weather lasts about 5 real minutes. It changes into the next one in about 25 seconds.
- **Seasons:** spring, summer, autumn and winter, 7 game days each. The season decides which weather is likely. Snow falls only in winter.
- **Clouds** are real 3D clouds that follow the inside of the ring.
- **The first village is special:** it stays in a snowstorm at night. The clock stands still there for now.
  Outside of it, the land has its own hour and weather.
- **What it changes for the player:**
  - People follow the hour: work, tea, market, home. Shops have opening hours.
  - After 20:00 you can sleep in your bed until the morning.
  - Snow slows you, takes grip from the tyres and covers paths and cars.
  - Rain and snow cover the windscreen. You need the wipers, and at night the lights.
  - Wolves come only in winter, at night or in deep snow, and not near a village.
  - Trees, grass and the colours of the land change with the season.
- There is no hunger, no cold and no health. These were in an early version and were taken out on 16 December 2026.

## 5. What you can do today, and what is missing

**You can**
- walk, run, jump, crouch, slide, step aside and glide
- dig snow, push snow, and clean the car with a brush and a scraper
- drive a jeep, an open truck, a snowplough and other cars, and ride a bicycle or slide downhill in a wash tub
- use wipers, lights, horn and radio, and wind the car's window down by hand
- go into houses, make a fire, chop wood, sleep and save
- talk to people, do small tasks, buy and sell
- swim and dive for sunken things in the sea village
- swing on vines in the jungle village
- use a map with a way to your goal
- watch the last seconds again from any camera
- play with keyboard and mouse or with a PlayStation controller

**Still missing**
- The game is not finished. Only the beginning of the story is there.
- A part of the first village and the pass behind it are still closed.
- The sea village has no people, no animals and no sounds of its own yet. Swimming has no sounds yet.
- Climbing over walls is built, but switched off for now. Climbing trees is built, but not placed in the jungle village yet.
- There are no recorded voices.
- Not all people have detailed faces yet.
- More villages are planned.
- Release date: not sure.

## 6. The hardest problem so far

**The long start, and the short stops while playing.**

The world is about 2 km round, and the game builds it when it starts.

- *The start.* On 12 December the game took 89 seconds to the title. A new game then stood still for 42 seconds.
  The finished plan of the world is now kept in a file, and ground, snow and collision are made on other threads.
  After that it took 20.3 seconds to the title and 0.7 seconds from the title to walking.
- *The stop after a new graphics driver.* The first start after a driver update stood still for about 40 seconds.
  The game drew one test piece of every material and then threw the pieces away.
  Then the engine waited until the driver had finished all their versions. Now the pieces are kept.
- *Stops while driving.* The engine copied its whole shader cache, a file of 1 GB, each time something new was drawn.
  This made nine stops of about 0.35 seconds in 45 seconds of driving. The engine's own cache is now off, because the driver has one too.

The start times were measured once each, on a PC with an RTX 5070 and a Ryzen 7 7800X3D.

**Two other candidates**
- Physics on a ring: Godot expects "down" to be one direction. Five ways were tested, and only the gravity zones let all things come to rest.
- Snow you can really dig: it must be fine enough for a shovel, fast enough to play, and small enough to save.

## 7. What is my own work, and what comes from others

**How it was made**
- The game is made with the help of AI. Most commits name Claude (Anthropic) as co-author: code, Blender scripts and notes.

**Own models, made with Blender scripts** (the scripts were written with Claude; no downloaded models)
- the jeep, the open truck, the snowplough and the other vehicles
- the houses, the villa and its modern furniture, doors, the hearth
- trees and jungle plants (the bark of the trees and some leaves are from Poly Haven, see below)
- shovel, snow brush, axe and other tools, boat, jetty, machines of the power station

**Own, made with other tools**
- The main character: made in MetaHuman Creator (Epic Games, Unreal Engine 5.8.4). Used under the Unreal Engine licence.
- Villagers, animals, old furniture, many small things, the backpack and the character's boots: generated with Tripo Studio
  on a paid plan, then made lighter, repaired and put on skeletons with own scripts.
- The board of the snow pusher: Tripo Studio, with own changes.
- The farmer's head and the people's hands: own shape and skin on the base mesh of MakeHuman (CC0).
- Opening music: generated on the own PC with ACE-Step 1.5 (MIT licence). No other recording was used for it.
- Short music pieces and some sounds (rain, crickets, some machines): made by own code.
- Fonts: "Choman Dest" for the Kurdish signs and the capital letters of the menus, both drawn with own code.
- Flames, carpets and blankets of the villa, falling snow flakes and some patterns: made by own code.
- The ULTRADEVX logo.

**Movements from others**
- Quaternius, Universal Animation Library 1 and 2, CC0.
- Carnegie Mellon University Motion Capture Database, mocap.cs.cmu.edu. Free to use in games. The data may not be sold by itself.
  Credit: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Some movements were made by own scripts.

**Textures from others**
- Poly Haven, CC0. Authors: Amal Kumar, Charlotte Baglioni, colormass, Dario Barresi, Dimitrios Savva, Greg Zaal, Guillaume Monsergent,
  Jenelle van Heerden, Rico Cilliers, Rob Tuytel. The loose rocks are also Poly Haven models.
- ambientCG (Lennart Demes), CC0: grass, snow and cut wood.
- The Metropolitan Museum of Art, Open Access, CC0: photos of four old carpets, for the carpet in the mosque.
- Wikimedia Commons, t3xt, CC0: a photo of burned wood.

**Sounds from others**
- Sonniss GDC Game Audio Bundles, licence 2.0. Free in games, no credit needed, but the sounds may not be passed on as sounds. Makers:
  3maze, Airborne Sound, Alexander Ahura, Alexander Fokshtein, BlueZone, Borys Peter, Coll Anderson, Discover Oregon, Double Trouble Audio,
  Eiravaein Sound / Eiravaein Works, FLYSOUND, George Karagioules, Gibson and Ansell, Hammer & Spark Audio Production, InspectorJ, Ivo Vicic, Mattia Cellotto,
  PMSFX, Pole Position Production, Red Libraries, SoundBits, SoundHolder, Soundopolis, Soundrangers, Studio 23, The Sound Keeper,
  Tone Manufacture, UberDuo, West Wolf.
- CC0, from freesound.org, Wikimedia Commons and BigSoundBank: AardsReal, BenDrain, bowlingballout, crowcountingman, douglasbruce, Edo.pt2,
  Elements-Library, Felix Blume, handygaber, Hano_van_Dalen, Joseph Sardin and Axeline T., kyles, LiezelDippenaar, matt_beer, NachtmahrTV, Pfannkuchn,
  richwise, RutgerMuller, Ryding, Sadiquecat, swordofkings128, taman21, Woodylein, zembacraftworks.
- Public domain, from Wikimedia Commons: alys, earthcalling, ezwa, Heismark, Hü., Mysid, stephan.

**Music from others** (on the car radio)
- "Jazzin' Babies Blues", Ethel Waters and Joe Smith's Jazz Masters, 1922. Written by Richard M. Jones. Public domain, as noted in the project.
- "Unknown Blues", Fletcher Henderson, 1921. Public domain, as noted in the project.

**Font from others**
- Overpass, The Overpass Project Authors, SIL Open Font License 1.1.
- Open Sans, the font built into Godot, SIL Open Font License 1.1.

**Engine**
- Godot Engine. The browser prototype uses three.js (MIT).

**Not sure**
- The pictures for the menus and the map have no source file of their own. The notes only say that the item pictures are made from the game's own models.

## 8. Captions

All pictures and clips are real gameplay at the highest graphics setting, without the game's display. Nothing is edited or generated.
For some of them the hour, the weather or the season was set by hand, with the same clock and weather the game uses.
In today's game the first village stays in a snowstorm at night. Its day pictures and its other seasons show what the game can already draw there.

**Clips** (1920 x 1080, 60 pictures a second, no sound)

- `hero.mp4`: At night, in falling snow, the player walks up the path to the villa.
- `ring.mp4`: The camera turns up from a village road, and the ground goes on, up into the sky, with the next places on it.
- `drive.mp4`: The jeep drives through deep snow and leaves its tracks.
- `dig.mp4`: Every push of the shovel takes real snow away, and the heap grows where it is thrown.
- `day-night.mp4`: One whole day in twelve seconds: morning, noon, evening, and a night with lit windows.
- `weather.mp4`: Sun, clouds, rain, storm and sun again, seen from one place.

**Photos** (3840 x 2160)

- `ring-1.jpg`: A forest village, and above it the old city on its hill, farther along the ring.
- `ring-2.jpg`: The road climbs through one village after another until it is over your head.
- `ring-3.jpg`: Fields and a farm road; the same road goes on up the other side of the sky.
- `season-spring.jpg`: The orchard in the first village in spring.
- `season-summer.jpg`: The same place in summer.
- `season-autumn.jpg`: The same place in autumn.
- `season-winter.jpg`: The same place in winter, under real, deep snow.
- `villa-night.jpg`: The villa in the snowstorm at night.
- `villa-day.jpg`: The villa from the same place on a clear winter morning.
- `snow-before.jpg`: The snow in front of the villa before digging.
- `snow-after.jpg`: The same place after digging: a path cut with the shovel.
- `jeep.jpg`: The jeep in deep snow, with its own tracks beside it.
- `inside.jpg`: The living room of the villa with the open fire.
- `best-1.jpg`: The way home in the storm.
- `best-2.jpg`: A village in the evening; the windows light up one after the other.
- `best-3.jpg`: The first village in winter, with the old city hanging over the mountains.
- `best-4.jpg`: Driving at night, seen from the driver's seat.
- `best-5.jpg`: The jeep from above, and the tracks it cuts into the snow.
