# Diagrams

The README embeds the SVGs in this folder so they render everywhere (GitHub and
local Markdown previews) without a Mermaid extension.

The `.mmd` files are the Mermaid sources. To regenerate the SVGs after editing
them:

```bash
npx -y @mermaid-js/mermaid-cli -i docs/architecture.mmd -o docs/architecture.svg -b white
npx -y @mermaid-js/mermaid-cli -i docs/agent-flow.mmd   -o docs/agent-flow.svg   -b white
```
