import os
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

_ = os.environ.setdefault("MCP_TOOL_CONFIG_PATH", "/tmp/mcp-tool-config.json")
_ = os.environ.setdefault("LLM_MODEL", "test-model")
_ = os.environ.setdefault("OPENAI_HOST", "http://localhost:11434/v1")
_ = os.environ.setdefault("OPENAI_API_KEY", "test-key")
