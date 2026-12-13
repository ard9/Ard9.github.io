// Entry types, statuses and the type-specific fields shown in the editor and detail view.

export const TYPES = {
  paper: { label: "Paper", plural: "Papers", hint: "Something you read" },
  method: { label: "Method", plural: "Methods", hint: "A technique you learned" },
  dataset: { label: "Dataset", plural: "Datasets", hint: "Data you can use" }
};

export const STATUSES = { queued: "Queued", inprogress: "In progress", done: "Done", revisit: "Revisit" };

const MODALITIES = ["Text", "Image", "Audio", "Video", "Tabular", "Time series", "Graph", "Multimodal", "Other"];

// [key, label, kind, options]. kind: text | number | url | md | code | select | features
export const FIELDS = {
  paper: [
    ["authors", "Authors", "text", { full: true, hint: "Comma-separated, e.g. Ashish Vaswani, Noam Shazeer" }],
    ["year", "Year", "number"],
    ["venue", "Venue", "text", { hint: "Conference or journal, e.g. NeurIPS" }],
    ["arxiv", "arXiv ID", "text", { hint: "e.g. 1706.03762" }],
    ["doi", "DOI", "text"],
    ["code", "Code link", "url", { full: true }],
    ["problem", "Problem", "md", { full: true }],
    ["approach", "Approach", "md", { full: true }],
    ["results", "Results & metrics", "md", { full: true }],
    ["limitations", "Limitations", "md", { full: true }]
  ],
  method: [
    ["problem", "Problem it solves", "md", { full: true }],
    ["steps", "Steps / algorithm", "md", { full: true, hint: "Numbered list, pseudocode or LaTeX ($...$)" }],
    ["whenToUse", "When to use", "md"],
    ["whenNot", "When not to use", "md"],
    ["pros", "Strengths", "md"],
    ["cons", "Weaknesses", "md"],
    ["complexity", "Complexity", "text", { hint: "e.g. O(n² · d)" }],
    ["requirements", "Requirements", "text", { hint: "Data, hardware, libraries" }],
    ["code", "Code snippet", "code", { full: true, hint: "Wrap in ```python … ``` for highlighting" }]
  ],
  dataset: [
    ["task", "Task / use", "text", { full: true, hint: "e.g. Machine translation, image classification" }],
    ["modality", "Modality", "select", { options: MODALITIES }],
    ["format", "Format", "text", { hint: "e.g. CSV, Parquet, JSONL" }],
    ["samples", "Samples", "text", { hint: "e.g. 4.5M sentence pairs" }],
    ["sizeOnDisk", "Size on disk", "text", { hint: "e.g. 1.2 GB" }],
    ["license", "License", "text"],
    ["source", "Source / maintainer", "text"],
    ["splitTrain", "Train split", "text", { hint: "Count or %" }],
    ["splitVal", "Validation split", "text"],
    ["splitTest", "Test split", "text"],
    ["features", "Features", "features", { full: true }],
    ["labels", "Labels / classes", "md", { full: true }],
    ["collection", "How it was collected", "md", { full: true }],
    ["preprocessing", "Preprocessing", "md", { full: true }],
    ["issues", "Known issues & bias", "md", { full: true }],
    ["baselines", "Baselines", "md", { full: true }]
  ]
};
