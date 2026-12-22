#!/usr/bin/env python3
"""Deterministic, standard-library-only gate for O Revisor findings."""
import json
import re
import sys
import unicodedata

SEVERITIES = {"blocker": "🔴", "should-fix": "🟠", "nit": "🟡", "pre-existing": "🟣"}
VERDICTS = {"APPROVE", "COMMENT", "REQUEST_CHANGES"}
MAX_NITS = 5
INTERNAL = re.compile(r"^.+:\d+$")
BANNED = [
    "obviamente", "simplesmente", "ademais", "parabéns", "desculpe",
    "ótimo trabalho", "espero que ajude", "vale ressaltar", "vale a pena notar",
    "fique à vontade", "você esqueceu", "great job", "nice work", "hope this helps",
    "let me know", "feel free", "obviously", "simply", "delve", "seamless",
    "streamline", "leverage", "crucial", "pivotal", "tapestry", "furthermore",
]
def norm(s):
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).lower()

def clean_code(s):
    s = re.sub(r"```.*?```", " ", s, flags=re.S)
    return re.sub(r"`[^`\n]*`", " ", s)

def text_checks(s, label):
    t = clean_code(s)
    n = norm(t)
    out = []
    if "!" in t: out.append(f"{label}: ponto de exclamação")
    if "—" in t or "–" in t: out.append(f"{label}: travessão")
    for word in BANNED:
        if norm(word) in n: out.append(f"{label}: expressão proibida '{word}'")
    return out

def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    if len(sys.argv) != 2:
        print("uso: review_gate.py findings.json", file=sys.stderr); return 2
    try:
        data = json.load(open(sys.argv[1], encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"JSON inválido: {exc}", file=sys.stderr); return 2

    errors = []
    if data.get("provider") not in {"github", "gitlab", "local"}:
        errors.append("provider deve ser github, gitlab ou local")
    if not isinstance(data.get("summary"), str) or not data["summary"].strip():
        errors.append("summary é obrigatório")
    if data.get("verdict") not in VERDICTS:
        errors.append("verdict inválido")
    findings = data.get("findings")
    if not isinstance(findings, list):
        errors.append("findings deve ser uma lista"); findings = []
    if sum(f.get("severity") == "nit" for f in findings) > MAX_NITS:
        errors.append("máximo de cinco achados nit inline")
    for i, f in enumerate(findings, 1):
        sev = f.get("severity")
        if sev not in SEVERITIES:
            errors.append(f"F{i}: severidade inválida"); continue
        body = f.get("body", "")
        if not isinstance(body, str) or not body.strip():
            errors.append(f"F{i}: body vazio"); continue
        if not body.startswith(SEVERITIES[sev]):
            errors.append(f"F{i}: body deve começar com {SEVERITIES[sev]}")
        if len(body) > (400 if sev == "nit" else 900):
            errors.append(f"F{i}: body excede limite de caracteres")
        if body.count("\n") + 1 > (10 if sev != "nit" else 5):
            errors.append(f"F{i}: body excede limite de linhas")
        if sev == "pre-existing":
            if f.get("line") is not None: errors.append(f"F{i}: pre-existing não pode ter line")
        elif not f.get("path") or not isinstance(f.get("line"), int) or f["line"] < 1:
            errors.append(f"F{i}: path e line positiva são obrigatórios")
        evidence = f.get("evidence") or []
        if sev in {"blocker", "should-fix"} and not evidence:
            errors.append(f"F{i}: {sev} exige evidência")
        for e in evidence:
            typ, ref = e.get("type"), str(e.get("ref", ""))
            if typ == "internal" and not INTERNAL.match(ref): errors.append(f"F{i}: evidência internal inválida")
            elif typ == "external" and not ref.startswith("https://"): errors.append(f"F{i}: external exige HTTPS")
            elif typ == "repro" and not ref.strip(): errors.append(f"F{i}: repro exige comando")
            elif typ not in {"internal", "external", "repro"}: errors.append(f"F{i}: tipo de evidência inválido")
        errors += text_checks(body, f"F{i}")
    summary = data.get("summary", "")
    for section in ("TL;DR", "Findings", "Promote to lint rule", "Research log", "Checks run", "Skipped files"):
        if section.lower() not in summary.lower(): errors.append(f"summary: seção ausente: {section}")
    errors += text_checks(summary, "summary")
    verdict = data.get("verdict")
    carry = data.get("carryover") or {}
    sevs = {f.get("severity") for f in findings}
    if "blocker" in sevs or carry.get("blocker", 0) > 0: expected = "REQUEST_CHANGES"
    elif "should-fix" in sevs or carry.get("should-fix", 0) > 0: expected = "COMMENT"
    else: expected = "APPROVE"
    if verdict in VERDICTS and verdict != expected:
        errors.append(f"verdict inconsistente: esperado {expected}")
    round_n = data.get("round", 1)
    if not isinstance(round_n, int) or round_n < 1: errors.append("round deve ser inteiro >= 1")
    elif round_n >= 2:
        if not isinstance(data.get("carryover"), dict): errors.append("rodadas >=2 exigem carryover")
        if any(f.get("severity") != "blocker" for f in findings):
            errors.append("rodadas >=2 aceitam somente novos blockers")
        if "resolution" not in summary.lower(): errors.append("rodadas >=2 exigem seção Resolution")
    if verdict in VERDICTS and verdict not in summary:
        errors.append("TL;DR deve conter o token do veredito")
    if errors:
        print("\n".join(f"- {e}" for e in errors)); return 1
    print("review gate: OK"); return 0

if __name__ == "__main__":
    raise SystemExit(main())
