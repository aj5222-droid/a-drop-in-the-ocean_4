# A Drop in the Ocean: The Game

A short, animated browser game based on Microsoft's Project Natick, the underwater data center. You run the pod for 24 months. Each month brings a random event and you pick how to respond.

## Play it

No install and no build step. Open `index.html` in a browser. Tap the big buttons or press 1 or 2. Sound is on by default; use the speaker button to mute.

### Put it online with GitHub Pages

1. Create a new repository on GitHub and upload every file in this folder.
2. Go to **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then save.
4. After a minute, the game is live at `https://<your-username>.github.io/<repository-name>/`.

## How it works

You have three numbers:

| Stat | What it means |
| --- | --- |
| Servers | Starts at 864. If one dies, it stays dead, because the pod is sealed. |
| Budget | Starts at $46. Fixing problems costs money, and running costs eat $1 every month. |
| Boss trust | Starts at 50%. It drops a little every month, and your choices move it up or down. |

If your budget goes below zero, or your boss's trust hits zero, the project ends early. If you make it through 24 months, you get a score out of 100 and a rank.

Whatever happens, the last screen tells you the real story: Natick's servers failed at one eighth the rate of servers on land, and Microsoft still confirmed in 2024 that it is not building underwater data centers.

## What is real and what is made up

**Real (from Microsoft and the press)**
- 864 servers in a sealed pod, 117 feet down off Orkney, Scotland, from June 2018 to July 2020
- No repairs possible while the pod is underwater
- The pod grew barnacles, algae and sea anemones
- Natick's servers helped with COVID-19 research during the pandemic
- Failure rate one eighth of the land control group
- Microsoft confirmed in 2024 that it is not building subsea data centers

**Made up for fun**
- All the dollar amounts, trust percentages, event chances and scores
- Most of the events, including Kevin the crab
- The local fishers and school events. The ocean-effects events (heat, sea life, whale noise) are inspired by real debates about underwater data centers; see `SOURCES.md`

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page and the animated underwater scene |
| `style.css` | The cartoon look and animations |
| `game.js` | The game: events, choices, scoring, sound |
| `SOURCES.md` | Where the real facts come from |
