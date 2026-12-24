"""Validate a2ui/catalog.json and example messages against the official A2UI v1.0 schemas.
Usage: python3 tools/validate-a2ui.py <path to a clone of github.com/google/A2UI> [messages.json ...]
Needs: pip install jsonschema referencing.
"""
import json, sys, pathlib
from jsonschema import Draft202012Validator
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

def ascii_ids(o):
    """Python's re has no \\p{XID_Start}; narrow those patterns to ASCII so the official schemas load."""
    if isinstance(o, dict):
        return {k: ("^[A-Za-z_][A-Za-z0-9_]*$" if k == "pattern" and isinstance(v, str) and "\\p{" in v else ascii_ids(v)) for k, v in o.items()}
    if isinstance(o, list):
        return [ascii_ids(x) for x in o]
    return o

spec = pathlib.Path(sys.argv[1]) / "specification" / "v1_0" / "json"
here = pathlib.Path(globals().get("__file__", "/home/claude/ds2/project/tools/x")).resolve().parent.parent
catalog = json.load(open(here / "a2ui" / "catalog.json"))
common = ascii_ids(json.load(open(spec / "common_types.json")))

def retrieve(uri):
    name = uri.rsplit("/", 1)[-1]
    p = spec / name
    if p.exists():
        return Resource.from_contents(ascii_ids(json.load(open(p))), default_specification=DRAFT202012)
    raise LookupError(uri)

registry = Registry(retrieve=retrieve)
base = catalog["$id"]
registry = registry.with_resource(base, Resource.from_contents(catalog, default_specification=DRAFT202012))
registry = registry.with_resource("https://a2ui.org/specification/v1_0/common_types.json", Resource.from_contents(common, default_specification=DRAFT202012))
# the catalog's relative "common_types.json" refs resolve against its own id; map that too
registry = registry.with_resource(base.rsplit("/", 1)[0] + "/common_types.json" if "/" in base else "common_types.json", Resource.from_contents(common, default_specification=DRAFT202012))
registry = registry.with_resource("common_types.json", Resource.from_contents(common, default_specification=DRAFT202012))
registry = registry.with_resource("urn:vc:catalog", Resource.from_contents(catalog, default_specification=DRAFT202012))

ok = True
# 1. the catalog against the catalog definition meta-schema
meta = json.load(open(spec / "catalog_definition.json"))
errs = sorted(Draft202012Validator(meta, registry=registry).iter_errors(catalog), key=lambda e: list(e.path))
print("catalog_definition:", "OK" if not errs else f"{len(errs)} error(s)")
for e in errs[:15]:
    ok = False; print("  -", "/".join(map(str, e.path)), "|", e.message[:160])

# 2. every component definition is itself a valid JSON Schema
for n, s in catalog["components"].items():
    try: Draft202012Validator.check_schema(s)
    except Exception as e: ok = False; print("  - schema", n, str(e)[:160])

# 3. messages
env = Draft202012Validator(ascii_ids(json.load(open(spec / "agent_to_renderer.json"))), registry=registry)
anyc = Draft202012Validator({"$ref": "urn:vc:catalog#/$defs/anyComponent"}, registry=registry)
for f in sys.argv[2:]:
    msgs = json.load(open(f)); bad = 0
    for i, m in enumerate(msgs):
        for e in env.iter_errors(m): bad += 1; print(f"  - {f}[{i}] envelope:", e.message[:140])
        body = m.get("updateComponents") or m.get("createSurface") or {}
        for c in body.get("components", []):
            for e in anyc.iter_errors(c): bad += 1; print(f"  - {f}[{i}] component {c.get('id')}:", e.message[:140]); break
    print(f"{f}:", "OK" if not bad else f"{bad} problem(s)"); ok = ok and not bad
sys.exit(0 if ok else 1)
