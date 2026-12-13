// Edit mode panel: connect or disconnect a GitHub fine-grained token, and export the data.
import { esc } from "../util.js";
import { state } from "../state.js";
import { REPO, TOKEN_HELP_URL } from "../config.js";
import { isRemembered } from "../store.js";
import { setSheet } from "./sheet.js";

const top = `<strong style="font-family:var(--f-display);font-size:17px">Edit mode</strong><span class="sp"></span>
  <button class="btn sm ghost" type="button" data-act="close" aria-label="Close">✕</button>`;

function connectedBody() {
  return `
    <section class="set-sec"><h3>Connected</h3>
      <p>Changes you make are committed to <strong>${esc(REPO.owner)}/${esc(REPO.name)}</strong>.
         The public site updates about two minutes after each save.</p>
      <p>The token is stored ${isRemembered() ? "on this device until you disconnect" : "for this browser tab only"}.</p>
      <div class="set-row"><button class="btn" type="button" data-act="disconnect">Disconnect</button></div>
    </section>
    <section class="set-sec"><h3>Data</h3>
      <p>Download every entry as JSON, for a backup or to move the notebook elsewhere.</p>
      <div class="set-row"><button class="btn" type="button" data-act="export">Export JSON</button></div>
    </section>`;
}

function connectBody(message = "") {
  return `
    <section class="set-sec"><h3>Connect GitHub</h3>
      <p>Only the owner can edit. Editing uses a GitHub token that stays in this browser; it is never saved to the site or the repository.</p>
      <ol class="steps">
        <li>Open <a href="${TOKEN_HELP_URL}" target="_blank" rel="noopener noreferrer">GitHub → New fine-grained token</a>.</li>
        <li><strong>Repository access:</strong> Only select repositories → <span class="mono">${esc(REPO.name)}</span>.</li>
        <li><strong>Permissions:</strong> Repository permissions → <span class="mono">Contents</span> → Read and write. Nothing else.</li>
        <li><strong>Expiration:</strong> 90 days or less. Generate the token and paste it below.</li>
      </ol>
      <form id="connectForm" class="connect" novalidate>
        <div class="fld"><label for="gh_token">Token</label>
          <input id="gh_token" name="token" type="password" autocomplete="off" spellcheck="false" dir="ltr" placeholder="github_pat_…"></div>
        <label class="check"><input type="checkbox" name="remember"> Remember on this device</label>
        <span class="hint">Leave unchecked on shared computers: the token is then forgotten when you close the tab.</span>
        <div class="formerr" id="connectErr" role="alert">${esc(message)}</div>
        <div><button class="btn primary" type="submit" id="connectBtn">Connect</button></div>
      </form>
    </section>`;
}

export function renderSettings(message) {
  setSheet(top, state.canEdit ? connectedBody() : connectBody(message));
}
