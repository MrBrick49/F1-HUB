# F1 HUB

F1 HUB is a static Formula 1 website with live standings, a race calendar, and a race center.

The deployable website is inside:

```text
static-site/
```

## Upload To A Web Server

Upload the complete contents of `static-site` to your web server:

```text
index.html
style.css
script.js
images/
```

The image links are relative, so the folder structure must stay the same:

```text
static-site/
  index.html
  style.css
  script.js
  images/
    f1-hero.jpg
    f1-garage.jpg
```

No build step is required. The site does not need React, Vite, Node.js, or `node_modules` on the server.

## Local Preview

From the project folder, you can preview the static site with:

```bash
cd static-site
python -m http.server 4181
```

Then open:

```text
http://127.0.0.1:4181/
```

## Browser Translation

The page is written in English and uses:

```html
<html lang="en" translate="yes">
```

This allows browsers such as Chrome or Edge to offer automatic translation to German.

## Data Sources

The site loads Formula 1 data directly in the browser from:

- Jolpica Ergast API
- OpenF1

If an API is unavailable, the page falls back to built-in placeholder data so the layout still works.

## Project Notes

The original React/Vite project files are still in the repository, but the simple webserver version is `static-site`.
