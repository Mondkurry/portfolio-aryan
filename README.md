# portfolio-aryan
Just a collection of my projects on my portfolio, this is the public version of my repo. 

## Workshop edition

The current workshop source is in [site/](site). Open [site/index.html](site/index.html) in a browser, or run `python3 -m http.server 8080 --bind 127.0.0.1 --directory site` from the repository root and visit http://127.0.0.1:8080/.

The site runs directly from HTML, CSS and JavaScript. The map and decorative illustrations use the local Three.js runtime. No package installation or build is required.

- `site/campus/map.js` contains the zone controls, logo references and destinations.
- `site/campus/workshop.js`, `site/campus/zones.js` and the scene files render the map and place its labels.
- `site/portfolio/` contains the articles, shared styles and selected media. The Aragon 2020 page is `site/840.html`, and the APRL page is `site/campus/aprl.html`.
- `site/Studies/` contains the small illustration models and their stills. Preserve path capitalization on Linux hosts.
- `templates/` remains the original collection of project templates.

Deploy only the contents of `site/`. The site is self-contained apart from the external links to documents, videos, company sites and social profiles. The development archive, research files and review materials are separate.

Photos, illustrations and third-party brand marks belong to their respective owners. The repository's code license does not grant rights to those assets.
