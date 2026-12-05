"""Data loader for knowledge graph example data and QnA questions."""

from pathlib import Path
from typing import ClassVar

from pydantic import BaseModel, ConfigDict, Field

from src.models.json_value import JsonValue
from src.utility.graph_api_models import Edge, Node


class NuggetInput(BaseModel):
    model_config: ClassVar[ConfigDict] = ConfigDict(extra="allow")
    id: int
    type: str | None = None
    title: str | None = None


class RelationshipInput(BaseModel):
    id: int
    source_id: int
    target_id: int
    description: str | None = None
    label_forward: str | None = None
    label_backward: str | None = None


class GraphInput(BaseModel):
    nuggets: list[NuggetInput] = Field(default_factory=list)
    relationships: list[RelationshipInput] = Field(default_factory=list)


class KnowledgeGraphData:
    """Container for loaded knowledge graph data."""

    def __init__(self) -> None:
        self.entities: dict[int, Node] = {}
        self.relations: dict[int, Edge] = {}
        self.questions: list[dict[str, JsonValue]] = []

    def load_from_files(self, data_path: str) -> None:
        """Load data from JSON files."""
        # Load example data
        graph = GraphInput.model_validate_json(
            Path(data_path).read_bytes(),
            strict=True,
        )

        for nugget in graph.nuggets:
            entity_id = nugget.id
            node = Node(
                id=entity_id,
                type=nugget.type or "nugget",
                title=nugget.title or f"Entity {entity_id}",
                attributes=dict(nugget.model_extra or {}),
            )
            self.entities[entity_id] = node

        for relationship in graph.relationships:
            attributes: dict[str, JsonValue] = {}
            if relationship.description is not None:
                attributes["description"] = relationship.description

            edge = Edge(
                id=relationship.id,
                source_id=relationship.source_id,
                target_id=relationship.target_id,
                labelToTarget=relationship.label_forward,
                labelToSource=relationship.label_backward,
                type="relation",
                attributes=attributes,
            )
            self.relations[relationship.id] = edge

    def get_entity(self, entity_id: int) -> Node | None:
        """Get entity by ID."""
        return self.entities.get(entity_id)

    def get_relation(self, relation_id: int) -> Edge | None:
        """Get relation by ID."""
        return self.relations.get(relation_id)

    def get_question(self, question_id: int) -> dict[str, JsonValue] | None:
        """Get question by ID."""
        for q in self.questions:
            if q.get("id") == question_id:
                return q
        return None

    def get_all_entities(self) -> list[Node]:
        """Get all entities as a list."""
        return list(self.entities.values())

    def get_all_relations(self) -> list[Edge]:
        """Get all relations as a list."""
        return list(self.relations.values())


def load_knowledge_graph() -> KnowledgeGraphData:
    """Load knowledge graph data from JSON files."""
    kg_data = KnowledgeGraphData()
    # Get paths relative to this file
    base_path = Path(__file__).parent.parent
    data_path = base_path / "knowledge-graph" / "example-data.json"

    kg_data.load_from_files(str(data_path))
    return kg_data
