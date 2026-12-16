# C4 and PlantUML diagram guidance

Use diagrams as maps into the product. Select the level that answers the reader's question and verify elements and relationships against implementation or explicitly identified planned design.

| View                      | What it explains                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| System context            | The system's purpose, users, and relationships with external systems. Keep the focus on scope and business interactions.                                                                                 |
| Container                 | Runnable applications and data stores, their responsibilities, principal technologies, and communication. A C4 container need not be a Docker container.                                                 |
| Component                 | Significant responsibilities and interfaces within one container, plus its implemented interactions with outside services and stores. Add this view when it explains structure beyond the container map. |
| Interaction or deployment | A consequential runtime sequence or the mapping of software onto infrastructure when the structural views leave it hard to reconstruct.                                                                  |

Use PlantUML. Store diagram sources as `.puml` files under `docs/software-guidebook/diagrams/`. Render them in the chapter with a `plantuml` fence containing the mdBook include. Keep the existing collapsed source view immediately below, with the same include in a `text` fence.

The architecture chapter uses this pattern for its container diagram.

````markdown
```plantuml
{{#include diagrams/system-containers.puml}}
```

<details>
<summary>View PlantUML source</summary>

```text
{{#include diagrams/system-containers.puml}}
```

</details>
````

Keep boundaries meaningful. In a component view, external systems and databases sit outside the selected application boundary. Show architecturally significant calls to them, including direct route or dependency calls when those matter. A relationship represents the interaction actually established by the evidence.

Give elements recognizable names, responsibilities, and technology where useful at that level. Use distinct service and component labels so readers can distinguish a knowledge graph from Microsoft Graph. Label arrows with their action or data and, where useful, protocol. Preserve domain terminology and exact identifiers used in source links.

Choose layout for readability in the published page. Inspect the render for clipped text, crossing labels, ambiguous arrowheads, and an unreadable overall width. Keep related prose and labels synchronized. Link significant components to their implementation entry points so the diagram accelerates code exploration.

Keep the rendered view and collapsed source view pointed at the same `.puml` file. Validate through the repository's mdBook build with its PlantUML preprocessor, inspect the rendered page, and report any rendering check that could not be completed.
