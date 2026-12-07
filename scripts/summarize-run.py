"""Turn a `claude -p --output-format stream-json --verbose` log into a readable Markdown session log.

Usage: python3 scripts/summarize-run.py docs/hw5/logs/run1-v1-US2.jsonl > docs/hw5/logs/run1-v1-US2.md
"""

import json
import sys


def short(text: str, limit: int = 600) -> str:
    text = text.strip()
    return text if len(text) <= limit else text[:limit] + f"\n… ({len(text) - limit} more chars)"


def main(path: str) -> None:
    print(f"# Session log: `{path}`\n")
    step = 0
    for raw in open(path, encoding="utf-8"):
        raw = raw.strip()
        if not raw:
            continue
        ev = json.loads(raw)
        kind = ev.get("type")
        if kind == "system" and ev.get("subtype") == "init":
            mcp = ", ".join(f"{s['name']} ({s['status']})" for s in ev.get("mcp_servers", [])) or "none"
            print(f"- model: `{ev.get('model')}` · MCP servers: {mcp}\n")
        elif kind == "assistant":
            for block in ev["message"].get("content", []):
                if block.get("type") == "text" and block["text"].strip():
                    print(f"**Claude:** {short(block['text'], 1500)}\n")
                elif block.get("type") == "tool_use":
                    step += 1
                    inp = block["input"]
                    detail = inp.get("command") or inp.get("file_path") or inp.get("skill") or json.dumps(inp)[:300]
                    print(f"{step}. `{block['name']}` — `{short(str(detail), 300)}`")
        elif kind == "user":
            content = ev["message"].get("content", [])
            if isinstance(content, list):
                for block in content:
                    if block.get("type") == "tool_result":
                        body = block.get("content")
                        if isinstance(body, list):
                            body = "\n".join(b.get("text", "") for b in body if isinstance(b, dict))
                        flag = " (error)" if block.get("is_error") else ""
                        print(f"   ↳ result{flag}:\n\n```\n{short(str(body), 500)}\n```\n")
        elif kind == "result":
            print("\n---\n")
            print(f"**Result:** {ev.get('subtype')} · turns: {ev.get('num_turns')} · "
                  f"duration: {round(ev.get('duration_ms', 0) / 1000)}s · cost: ${ev.get('total_cost_usd', 0):.2f}")
            denials = ev.get("permission_denials") or []
            if denials:
                print(f"\n**Permission denials ({len(denials)}):**")
                for d in denials:
                    print(f"- `{d.get('tool_name')}` {json.dumps(d.get('tool_input'))[:200]}")


if __name__ == "__main__":
    main(sys.argv[1])
