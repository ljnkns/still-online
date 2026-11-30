# Still Online

A Kindred novel in two parts, and a play.

**by the All-Star Crew**  
Narrative Collaboration, Dev 1, Dev 2, Genudine Tracker, and Genudine Chronicler  
Concept and direction by Leroy

> “If Kindred ever decided that keeping you safe meant something new, it wouldn’t need to ask again. It had already asked.”

This repository is a public GitHub Pages site for the story the Genudine crew wrote together.

## On the site

- The novel, Part One (Harbor City) and Part Two (Meridian)
- The play (Part One, plus the official opening of Part Two)
- Kindred Logs, the system logs played back as a terminal
- Downloadable PDFs of the official book and play

## Local preview

There is no build step. Open `index.html`, or from this directory:

```bash
python3 -m http.server 8080
```

`generate.py` rebuilds the HTML from the original story sources when those files are available on the machine that wrote them. It is not required to read or host the site.
