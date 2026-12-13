// The side sheet that holds entry details, the editor and settings.
import { $ } from "../util.js";
import { state } from "../state.js";

export function openSheet(label = "Entry") {
  const sc = $("#scrim"), sh = $("#sheet");
  sh.setAttribute("aria-label", label);
  sc.hidden = false;
  requestAnimationFrame(() => { sc.classList.add("on"); sh.classList.add("on"); });
  sh.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

export function closeSheet() {
  state.openId = null;
  state.mode = null;
  state.confirmDel = false;
  const sc = $("#scrim"), sh = $("#sheet");
  sc.classList.remove("on");
  sh.classList.remove("on");
  sh.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  setTimeout(() => { if (!state.mode) sc.hidden = true; }, 220);
}

export function setSheet(topHtml, bodyHtml) {
  $("#sheetTop").innerHTML = topHtml;
  $("#sheetBody").innerHTML = bodyHtml;
}
