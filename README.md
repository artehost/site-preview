# Website previews

Each website lives in its own top-level folder and must include an `index.html`. GitHub Actions publishes the repository root to GitHub Pages whenever files change on `main`, preserving each folder path.

After deployment, preview this site at:

https://artehost.github.io/site-preview/infraevents-website/

To add another website, add a folder such as `another-site/` with its own `index.html`; it will be available at `https://artehost.github.io/site-preview/another-site/`. Merge changes into `main` and check the **Actions** tab for the **Deploy website to GitHub Pages** workflow.
