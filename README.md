# Organ Guesser.io

Guess the organ. Save the other guy.

A static daily game built with Webpack, TypeScript, HTML, and Tailwind CSS.
The game data lives in `src/organs.json`. Its order also links each organ to
the matching canvas artwork and the daily puzzle rotation.

## Run locally

```fish
nix develop path:.
npm ci
npm run serve
```

Open [localhost:8080](http://localhost:8080). The daily puzzle changes at
midnight UTC. The browser saves daily progress locally. The logo returns to the start screen.
Open `practice/` for a new practice round. The player icon opens `profile/`,
where daily and completed practice results are tracked separately in this browser.

`npm run build` writes the static site to `dist/`. `nix build path:.` builds
the same site and links it at `result/`.

## Release on GitHub Pages

In the GitHub repository, open **Settings > Pages** and select **GitHub
Actions** as the source. In the **github-pages** environment, allow deployment
from your release tags. Push a version tag to build and deploy the site and
publish a GitHub release. You can also run **Release** from the Actions tab
to deploy without publishing a release. [GitHub Pages workflow docs](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

The site uses relative asset and page links. When you have a custom domain,
verify it with GitHub, set it in **Settings > Pages**, and configure DNS
with your provider. [GitHub custom domain docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
