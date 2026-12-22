#!/usr/bin/env python3
"""Preview by default. Publication requires --publish plus interactive PUBLISH confirmation."""
import argparse, json, os, subprocess, sys, urllib.parse, urllib.request, urllib.error
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Sem encoding explícito, o Windows usa cp1252 e trava ou corrompe emojis e acentos.
TEXT = {"text": True, "encoding": "utf-8", "errors": "replace", "capture_output": True}

def run_gate(path):
    p = subprocess.run([sys.executable, str(HERE/"review_gate.py"), str(path)], **TEXT)
    if p.returncode: raise RuntimeError("review_gate recusou a publicação:\n" + p.stdout + p.stderr)

def markdown(data):
    s = data["summary"].rstrip() + "\n"
    if data.get("findings"):
        s += "\n## Comentários inline\n"
        for f in data["findings"]:
            if f.get("severity") != "pre-existing":
                s += f"\n- **{f['id']} · {f['severity']} · {f['path']}:{f['line']}**\n  {f['body']}\n"
    return s

def write_preview(data, source):
    target = Path(source).with_name("review.md")
    target.write_text(markdown(data), encoding="utf-8")
    print(f"Preview salvo em: {target.resolve()}")
    print(f"Destino: {data.get('change_url') or data.get('project') or 'revisão local'}")
    print(f"Veredito: {data['verdict']} | Achados: {len(data['findings'])}")
    return target

def gitlab_api(data, method, path, payload=None):
    token = os.getenv("GITLAB_TOKEN")
    if not token: raise RuntimeError("GITLAB_TOKEN não configurado.")
    host = data.get("host") or os.getenv("GITLAB_HOST")
    if not host: raise RuntimeError("Host GitLab ausente.")
    base = host if host.startswith("https://") else "https://" + host
    if urllib.parse.urlparse(base).hostname != host.replace("https://","").replace("http://","").split("/")[0]:
        raise RuntimeError("Host GitLab inválido.")
    project = urllib.parse.quote(data["project"], safe="")
    url = f"{base.rstrip('/')}/api/v4/projects/{project}/{path.lstrip('/')}"
    body = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=body, method=method,
        headers={"PRIVATE-TOKEN":token,"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            raw = response.read().decode()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"GitLab API HTTP {exc.code}: {exc.read().decode(errors='replace')[:1000]}")

def publish_github(data):
    if not data.get("project") or not data.get("change_id"): raise RuntimeError("Metadados GitHub incompletos.")
    owner, repo = data["project"].split("/",1)
    current = json.loads(subprocess.run(["gh","pr","view",str(data["change_id"]),"--json","author,headRefOid"],check=True,**TEXT).stdout)
    if data.get("head_sha") and current.get("headRefOid") != data["head_sha"]:
        raise RuntimeError("Head do PR mudou desde a revisão; refaça a análise antes de publicar.")
    author = current["author"]["login"]
    me = subprocess.run(["gh","api","user","--jq",".login"],check=True,**TEXT).stdout.strip()
    comments = [{"path":f["path"],"line":f["line"],"side":"RIGHT","body":f["body"]}
                for f in data["findings"] if f.get("severity") != "pre-existing" and f.get("line")]
    # GitHub's formal review event is intentionally COMMENT; the technical verdict stays in the summary.
    body = data["summary"]
    if me == author:
        body += "\n\n_Review publicado como comentário; aprovação/rejeição formal não é executada por O Revisor._"
    payload = {"body":body,"event":"COMMENT","comments":comments}
    p = subprocess.run(["gh","api",f"repos/{owner}/{repo}/pulls/{data['change_id']}/reviews","--method","POST","--input","-"],
                       input=json.dumps(payload,ensure_ascii=False),**TEXT)
    if p.returncode: raise RuntimeError(p.stderr or p.stdout)
    result = json.loads(p.stdout)
    print("Publicado no GitHub:", result.get("html_url","review criado"))

def publish_gitlab(data):
    iid = data.get("change_id")
    if not iid: raise RuntimeError("IID do Merge Request ausente.")
    # Revalidate current diff refs immediately before writing.
    versions = gitlab_api(data,"GET",f"merge_requests/{iid}/versions")
    if not versions: raise RuntimeError("GitLab não retornou versões do MR; publicação interrompida.")
    latest = versions[0]
    # A API devolve *_commit_sha em /versions; position usa *_sha.
    refs = {f"{k}_sha": latest.get(f"{k}_commit_sha") for k in ("base","start","head")}
    if not all(refs.values()): raise RuntimeError("GitLab não retornou os SHAs da versão do MR; publicação interrompida.")
    expected = data.get("diff_refs") or {}
    for key in ("base_sha","start_sha","head_sha"):
        if not expected.get(key):
            raise RuntimeError(f"findings.json sem diff_refs.{key}; copie diff_refs de review-context.json.")
        if refs[key] != expected[key]:
            raise RuntimeError(f"Diff do MR mudou ({key}); refaça a revisão antes de publicar.")
    # One summary note, then one discussion per inline finding.
    note = gitlab_api(data,"POST",f"merge_requests/{iid}/notes",{"body":data["summary"]})
    print("Resumo publicado:", note.get("web_url","nota criada"))
    published = 0
    for finding in data["findings"]:
        if finding.get("severity") == "pre-existing" or not finding.get("line"): continue
        path = finding["path"]
        line = finding["line"]
        position = {"position_type":"text","base_sha":refs["base_sha"],"start_sha":refs["start_sha"],
                    "head_sha":refs["head_sha"],"old_path":path,"new_path":path,"new_line":line}
        try:
            result = gitlab_api(data,"POST",f"merge_requests/{iid}/discussions",
                                {"body":finding["body"],"position":position})
            published += 1
        except Exception as exc:
            raise RuntimeError(f"Publicação parcial: resumo e {published} discussões publicados; falha em {finding.get('id')}: {exc}")
    print(f"Publicado no GitLab: resumo + {published} discussões inline.")

def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("findings", nargs="?", default="findings.json")
    ap.add_argument("--publish", action="store_true", help="solicita publicação; ainda exige confirmação interativa")
    args = ap.parse_args()
    data = json.loads(Path(args.findings).read_text(encoding="utf-8"))
    run_gate(args.findings)
    write_preview(data,args.findings)
    if not args.publish:
        print("Modo preview: nenhuma chamada de escrita foi realizada.")
        return
    if not sys.stdin.isatty():
        raise RuntimeError("Publicação recusada: confirmação interativa indisponível.")
    print("\nATENÇÃO: esta ação publicará comentários no destino remoto.")
    print(f"Plataforma: {data['provider']} | Destino: {data.get('change_url')}")
    print(f"Veredito técnico: {data['verdict']} | Comentários inline: {sum(1 for f in data['findings'] if f.get('line') and f.get('severity') != 'pre-existing')}")
    print("A publicação não aprova, rejeita nem faz merge.")
    if input("Digite PUBLISH para autorizar esta publicação: ").strip() != "PUBLISH":
        print("Cancelado. Nada foi publicado."); return
    if data["provider"] == "github": publish_github(data)
    elif data["provider"] == "gitlab": publish_gitlab(data)
    else: raise RuntimeError("Provider não publicável.")
if __name__ == "__main__":
    try: main()
    except Exception as exc: raise SystemExit(f"publish_review: {exc}")
