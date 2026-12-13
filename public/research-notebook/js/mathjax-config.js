// MathJax must be configured before its script loads. The menu is off so no extra files are fetched.
window.MathJax = {
  tex: { inlineMath: [["$", "$"], ["\\(", "\\)"]], displayMath: [["$$", "$$"], ["\\[", "\\]"]] },
  svg: { fontCache: "global" },
  options: { enableMenu: false },
  startup: { typeset: false }
};
