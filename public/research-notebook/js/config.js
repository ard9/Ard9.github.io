// Where the notebook's data lives in the GitHub repository.
// The site is built from `public/`, so files under public/research-notebook/ are served at /research-notebook/.
export const REPO = Object.freeze({
  owner: "ard9",
  name: "Ard9.github.io",
  branch: "main",
  dir: "public/research-notebook"
});

export const DATA_FILE = "data/items.json";          // relative to the site folder
export const MEDIA_DIR = "media";                    // uploaded images, relative to the site folder
export const MAX_IMAGE_MB = 5;

/** Raw file URL on GitHub, used for images uploaded before the site has rebuilt. */
export const rawUrl = (relPath) =>
  `https://raw.githubusercontent.com/${REPO.owner}/${REPO.name}/${REPO.branch}/${REPO.dir}/${relPath}`;

export const TOKEN_HELP_URL = "https://github.com/settings/personal-access-tokens/new";
