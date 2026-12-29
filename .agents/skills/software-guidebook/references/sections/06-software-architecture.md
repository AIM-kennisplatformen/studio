# Software architecture

Give developers structural maps that connect the system's big picture to its implementation. Use container views for runnable units, stores, technologies, and communication. Add component views where key responsibilities and interfaces inside a container need explanation.

Read [C4 and PlantUML diagram guidance](../c4-plantuml.md) when changing a view. Pair useful diagrams with a short narrative and navigation to important implementation entry points. Include external service calls at the relevant boundary.

Explain significant interactions or behavior spread across modules when tracing it would be costly. Publication order, state ownership, failure boundaries, and recovery can warrant a focused sequence or narrative. Cite the code for effects and separate decision evidence for reasons.
