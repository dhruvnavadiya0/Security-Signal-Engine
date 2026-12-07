"""Bounded, read-only project map with heuristic security review candidates."""
from __future__ import annotations

import ast
import re
from pathlib import Path

IGNORED_DIRS = {".git", ".venv", "venv", "node_modules", "dist", "build", "coverage", "__pycache__", ".next", "vendor", "target"}
SOURCE_SUFFIXES = {".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".go", ".rb", ".php", ".cs", ".sql", ".yaml", ".yml", ".toml", ".env.example"}
RULES = [
    ("dynamic execution", re.compile(r"\b(eval|exec)\s*\("), "Dynamic code execution can turn attacker-controlled input into code."),
    ("unsafe deserialization", re.compile(r"\bpickle\.(loads|load)\s*\("), "Deserializing untrusted pickle data can execute code."),
    ("unsafe YAML loading", re.compile(r"\byaml\.load\s*\("), "Review YAML loader configuration; unsafe loaders can construct arbitrary objects."),
    ("shell execution", re.compile(r"\bsubprocess\.(run|Popen|call|check_output)\s*\([^\n]*shell\s*=\s*True"), "Shell execution needs careful review if arguments can be influenced by a user."),
    ("embedded credential candidate", re.compile(r"(?i)\b(api[_-]?key|secret|password|token)\b\s*[:=]\s*['\"][^'\"]{8,}['\"]"), "A credential-like literal appears in source; confirm it is not a real secret and rotate if exposed."),
    ("SQL construction candidate", re.compile(r"(?i)(execute|executemany)\s*\(\s*(f['\"]|['\"][^'\"]*%s|['\"][^'\"]*\+\s*[a-z_])"), "Review whether untrusted data is concatenated into a database query; parameterized queries are safer."),
]


def _kind(path: Path) -> str:
    parts = {part.lower() for part in path.parts}
    name = path.name.lower()
    if any(x in name for x in ("auth", "permission", "policy", "access", "session", "login")):
        return "identity"
    if any(x in name for x in ("route", "view", "controller", "endpoint", "api")) or "routes" in parts:
        return "entry point"
    if any(x in name for x in ("model", "repository", "database", "db", "store")) or "models" in parts:
        return "data layer"
    if any(x in name for x in ("config", "setting", "secret", "docker", "deploy")):
        return "configuration"
    if any(x in name for x in ("payment", "billing", "checkout", "tenant", "customer")):
        return "business asset"
    return "application"


def inspect_project(root: str, max_files: int = 160) -> dict:
    """Extract source-file relationships and explainable review candidates."""
    base = Path(root).resolve(strict=True)
    if not base.is_dir():
        raise ValueError("Target must be a directory")

    paths: list[Path] = []
    for current, dirs, files in __import__("os").walk(base, followlinks=False):
        dirs[:] = sorted(d for d in dirs if d not in IGNORED_DIRS and not d.startswith("."))
        for name in sorted(files):
            path = Path(current) / name
            if path.suffix.lower() in SOURCE_SUFFIXES and not path.is_symlink():
                paths.append(path)
                if len(paths) >= 2000:
                    break
        if len(paths) >= 2000:
            break

    known: dict[str, Path] = {}
    ambiguous_stems: set[str] = set()
    module_paths: dict[str, Path] = {}
    for path in paths:
        relative_module = path.relative_to(base).with_suffix("").as_posix().lower()
        module_paths[relative_module] = path
        stem = path.stem.lower()
        if stem in known or stem in ambiguous_stems:
            known.pop(path.stem.lower(), None)
            ambiguous_stems.add(stem)
        else:
            known[stem] = path
        if path.name == "__init__.py":
            module_paths[path.parent.relative_to(base).as_posix().lower()] = path
    nodes = []
    edges: list[dict[str, str]] = []
    candidates = []
    budget_chars = 8_000_000
    for path in paths:
        if budget_chars <= 0:
            break
        try:
            with path.open(encoding="utf-8", errors="replace") as source:
                content = source.read(min(120_000, budget_chars))
            budget_chars -= len(content)
        except OSError:
            continue
        rel = path.relative_to(base).as_posix()
        kind = _kind(path.relative_to(base))
        imports: set[str] = set()
        if path.suffix == ".py":
            try:
                tree = ast.parse(content)
                for node in ast.walk(tree):
                    if isinstance(node, ast.Import):
                        imports.update(alias.name.lower() for alias in node.names)
                    elif isinstance(node, ast.ImportFrom) and node.module:
                        imports.add(node.module.lower())
            except SyntaxError:
                pass
        else:
            imports.update(re.findall(r"(?:from|import)\s+[\"']([^\"']+)[\"']", content))

        findings_here = []
        for label, pattern, rationale in RULES:
            for match in pattern.finditer(content):
                line = content.count("\n", 0, match.start()) + 1
                finding = {"file": rel, "line": line, "signal": label, "rationale": rationale}
                findings_here.append(finding)
                if len(candidates) < 100:
                    candidates.append(finding)
                if len(findings_here) >= 8:
                    break
        nodes.append({"id": rel, "file": rel, "kind": kind, "imports": len(imports), "review_signals": len(findings_here)})
        for module in imports:
            normalized = module.replace("\\", "/").removeprefix("./").lstrip(".")
            module_path = normalized.replace(".", "/")
            target = module_paths.get(module_path) or module_paths.get(module_path.removeprefix("src/"))
            if not target and (module.startswith(".") or "/" in module):
                target = module_paths.get(Path(normalized).with_suffix("").as_posix().lower())
            if not target:
                target = known.get(Path(module_path).name.lower())
            if target and target != path and len(edges) < 900:
                edges.append({"from": rel, "to": target.relative_to(base).as_posix()})

    nodes.sort(key=lambda n: (-n["review_signals"], n["kind"], n["file"]))
    visible = nodes[:max_files]
    visible_ids = {n["id"] for n in visible}
    edges = [e for e in edges if e["from"] in visible_ids and e["to"] in visible_ids][:350]
    return {
        "project": base.name,
        "root": str(base),
        "files_seen": len(paths),
        "files_mapped": len(visible),
        "truncated": len(paths) > len(visible),
        "nodes": visible,
        "edges": edges,
        "review_candidates": candidates,
        "notice": "Heuristic source review only. These signals are not confirmed vulnerabilities; run a security scan to validate code paths and impact.",
    }
