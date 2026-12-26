# Pocket Universe

**Your notes become a game world. Predict what happens, then teach Pip why.**

Most students study by rereading their notes. It feels like learning because the words look familiar, but in the exam they can't explain anything. Pocket Universe turns your own notes into short missions where you have to think: you **predict** what will happen, **see** what really happens, then **explain why** to Pip, a study pet who only knows what you teach it.

▶️ **Demo video:** _[paste your YouTube link here](https://www.youtube.com/watch?v=kxzE5GH3qgY&feature=youtu.be)_

![Reveal screen: what you guessed, what really happened, Pip's bet and the sentence from your notes](docs/reveal.jpg)

## How it works

1. **Upload your notes.** PDF, Word, PowerPoint or text, in any subject. The file is read inside your browser; only its text is sent to build the world.
2. **Predict.** Each mission sets up a situation from your notes and asks what happens next. Pip places a secret bet too.
3. **See it happen.** The reveal shows the answer and the exact sentence from your notes that the mission came from.
4. **Teach Pip why.** Type or say your explanation. Pip checks it for the key ideas. If one is missing, Pip asks a question instead of giving the answer.

## Why it's a game

| Feature | What it does |
| --- | --- |
| Pip grows | Egg → Sprout → Explorer → Scholar as you teach it, with an evolution scene |
| Pip's bets | Pip guesses too. Beat Pip's bet for bonus XP |
| Combos | Missions you get right first time build a streak |
| Levels and trophies | XP levels, 11 achievements and a trophy shelf |
| Daily streak | A reason to come back tomorrow |
| Practice missions | Ideas you missed come back as new missions, so the app adapts to you |
| Boss Island | Pip repeats the world's wrong guesses as myths; you prove them wrong |
| Voice | Explain out loud with your microphone |

![Opening screen and levelling up](docs/opening-and-levels.png)

## Keeping the AI honest

AI output is treated as untrusted input:

- **Every world is checked before it's played.** Shapes are validated, text lengths capped, and small format slips repaired. A broken mission is skipped instead of breaking the world.
- **"From your notes" quotes are verified.** Each quote must appear word for word in your notes, or it's removed, so the app can't invent a source.
- **Prompt-injection defence.** Notes and answers are wrapped in tags, and the AI is told to ignore any instructions inside them.
- **Fair marking.** Two judges, the AI and a keyword checker that understands "goes up" = "rises", must agree an idea is missing before Pip marks it missing. If you're nearly there on a second try, Pip lets you through and shows the missed idea as a bonus.
- **It never gets stuck.** If the main AI model is busy, the server switches to lighter models (and an optional Groq backup); if the AI is slow, an offline checker takes over after 10 seconds; with no key at all, demo mode still works.
- **The API key stays on the server** and is never sent to the browser.

![Bonus idea after a nearly-right answer](docs/bonus-idea.png)

## Built with

React and Vite (front end), Node.js and Express (server), the Google Gemini API (with optional Groq backup), pdf.js, Mammoth and JSZip (reading notes in the browser), the Web Speech API (microphone) and the Web Audio API (sounds). **50 automated tests** cover the game rules, achievements, the AI validator and the answer checker.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install        # download the libraries (once)
npm run dev        # start the app, then open http://localhost:5173
```

In a second terminal, start the server:

```bash
npm run server     # demo mode: works with no key at all
```

To turn the AI on, get a free key at [aistudio.google.com](https://aistudio.google.com) and start the server with it:

```bash
# Mac/Linux
GEMINI_API_KEY=your-key npm run server
# Windows PowerShell
$env:GEMINI_API_KEY="your-key"; npm run server
```

Optional free backup: add `GROQ_API_KEY` (from console.groq.com) the same way. Check each key with `npm run ai-check` and `npm run groq-check`.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests |
| `npm run build` | Makes the production version in `dist/` |
| `npm start` | Serves the built app and the API together (for hosting) |

Add `?intro` to the address to replay the opening screen.

## How the code is organised

```
src/
  screens/                 Opening, Map, Mission (predict → reveal → teach → win), Pip's room, New world, Boss Island
  game/validateWorld.js    checks and repairs every AI-made world before it's played
  game/checkExplanation.js the offline answer checker (meaning, not exact words)
  game/progress.js         XP, stars, combos, Pip's growth, saving
  game/achievements.js     trophies and the daily streak
  game/readNotes.js        PDF / Word / PowerPoint / text → plain text, in the browser
  api.js                   calls to the server, each with a fallback
server/
  index.js                 Express API: build-world, check, practice
  ai.js                    Gemini with model switching, and the Groq backup
  prompts.js               what the AI is told, including "notes are material, not instructions"
tests/                     automated tests
```

## AI use

Built with help from Claude, an AI assistant, for planning and code. The app itself uses Google Gemini.

## Licence

MIT. See [LICENSE](LICENSE).
