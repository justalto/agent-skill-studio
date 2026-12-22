# Architecture Overview

AgentSkill Studio is a **100% client-side, local-first** React + TypeScript application. There is no required backend, no mandatory API key, and no telemetry pipeline.

```mermaid
flowchart TB
  subgraph Browser["User Browser (Local-First Runtime)"]
    UI["React 19 + Tailwind CSS UI (10 Views)"]
    Store["App State + Undo/Redo + Hash Router"]
    IDB[("IndexedDB (idb)")]

    subgraph Core["Pure TypeScript Core Engines (src/core/)"]
      Parser["skillParser.ts (js-yaml JSON_SCHEMA)"]
      Validator["validator.ts (agentskills.io spec)"]
      Scanner["securityScanner.ts (static regex heuristics)"]
      Tokens["tokenAnalyzer.ts (blended estimator)"]
      Quality["qualityScore.ts (7-dimension rubric)"]
      Importer["importer.ts (SKILL.md / ZIP / Folder)"]
      Exporter["exporter.ts (SKILL.md / ZIP / Reports)"]
    end

    Preview["MarkdownPreview (marked + DOMPurify)"]
  end

  UI --> Store
  Store <--> IDB
  Store --> Core
  Store --> Preview
  Importer --> Store
  Store --> Exporter
```

## Key Security Boundaries

1. **YAML Safe Parsing:** `js-yaml` runs with `JSON_SCHEMA` so no custom tags or executable constructors can run.
2. **Sanitized Preview:** Live Markdown previews pass through `DOMPurify` with `script`, `style`, `iframe`, `object`, `embed`, `form`, and inline event handlers stripped.
3. **ZIP Slip Protection:** `importer.ts` rejects entries containing leading `/` or `..` path traversal segments.
4. **Static-Only Security Scanning:** The scanner evaluates text lines strictly with regular expressions and masks detected secret literals in UI previews.
5. **Local Persistence:** Skills, activity history, and preferences persist in IndexedDB. No API keys are stored in `localStorage`.
