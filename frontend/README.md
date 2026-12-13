# Vishali P. — Developer Portfolio

A responsive, dark themed static portfolio built with HTML, CSS and vanilla JavaScript. No build step or package installation is required.

## Run locally

Open `index.html` in a browser, or open this folder in VS Code and use the Live Server extension.

## Personal assets

- Profile photo: `assets/profile.jpg` (shown in the hero and About section).
- Resume: `resume.pdf` (the supplied resume is installed; the hero button downloads it).
- Certificates: certificate images supplied for this portfolio are stored in `assets/certificates/`. The gallery shows previews and offers view and download links. Add later files there and create matching cards in `index.html`.
- Project screenshots: `assets/projects/skill-pilot.jpg` and `assets/projects/circular-ai.jpg` are captures of the live Skill Pilot and CircularAI websites. Other project cards retain decorative artwork rather than implying it is a product screenshot.
- Technology marks: bundled SVG logos live in `assets/tech/` and are served locally. Devicon's MIT license is included beside them; the ONNX mark is from Simple Icons (CC0).
- Motion: the hero uses a small custom WebGL shader and the wide-screen project showcase pins horizontally during scroll. Both fall back to the existing static layout on mobile or when reduced motion is enabled; no framework or build step is required.

## Contact form

The form validates its fields and opens the visitor's default email app with a message addressed to `vaishuvishali55@gmail.com`. It does not claim to send through a server. To enable direct website submissions, connect a Formspree or EmailJS account and replace the `mailto:` handler in `script.js` with its configured endpoint.

## Publish with GitHub and Vercel

The repository keeps this site in the `frontend/` directory. From the repository root, commit and push updates with `git add frontend`, `git commit -m "Update portfolio"`, and `git push`.

In Vercel, set **Root Directory** to `frontend`, use the **Other** framework preset, and leave the build command empty. This is a static site, so Vercel can serve `index.html` directly from that folder.

Before publishing, verify the internship dates and project details. The LeetCode profile URL was not supplied, so the page shows the reported 250+ solved count without inventing a profile link.
