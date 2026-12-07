# Study Deck

A minimalist flashcard app with separate notes, flashcard, and quiz views. It runs in a browser and does not require an account, server, package install, or database.

Importing a script opens the flashcard view. Use the top navigation to switch between **Bring in notes**, **Flashcards**, and **Quiz**. Flashcards and quiz are separate views. The app uses a dark theme.

## Start

Open `index.html` in a current browser. Your study sets are stored in that browser on this device using local storage.

## Paste card formats

Use one card per line. Separate front and back with a tab (recommended), `|`, or `::`:

```text
What is a feature (X)?    An input given to a model.
What is a target (y)?    The outcome the model predicts.
```

You can also use question/answer pairs:

```text
Q: What does recall measure?
A: The fraction of actual positives that the model detects.

Q: What is data leakage?
A: When unavailable information influences training or evaluation.
```

The app accepts pasted text, including tab-separated cards copied from a flashcard site. Use **Try an example** to see a working format.

## Study controls

- Select a card to flip it; press Space to flip.
- Use left/right arrows to move between cards.
- Press `1` for Review again and `2` for Know it.
- Select **Review again** to focus on cards marked for another pass.
- Select **Quiz** for a centered, readable quiz page. Multiple-choice answers are checked immediately and a quiet, different tone plays for correct and incorrect answers. Use left/right arrows to move between answered questions. Sets without distinct answers use typed answers; press Enter or select **Submit answer**. Responses update review status, and the final screen shows your score.
- Use the export button to download the active set as a `.tsv` file.

No third-party service or network connection is needed for the app's features. The optional font download only affects typography; system fonts are used if unavailable.
