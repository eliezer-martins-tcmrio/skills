#!/usr/bin/env python3
"""Collect PR/MR context and diff using gh/glab. Read-only."""
import argparse, json, os, subprocess, sys, re
from urllib.parse import urlparse, quote

def run(args, check=True):
    p = subprocess.run(args, text=True, encoding="utf-8", errors="replace", capture_output=True)
    if check and p.returncode:
        raise RuntimeError(p.stderr.strip() or p.stdout.strip() or f"command failed: {args}")
    return p.stdout.strip()

def diff_refs_from_version(version):
    """GET .../versions devolve *_commit_sha; position e diff_refs usam *_sha."""
    refs = {f"{k}_sha": version.get(f"{k}_commit_sha") for k in ("base", "start", "head")}
    if not all(refs.values()): raise RuntimeError("GitLab não retornou os SHAs da versão do MR.")
    return refs

def git_remote():
    for name in ("origin",):
        try: return run(["git", "remote", "get-url", name])
        except Exception: pass
    return ""

def remote_host(remote):
    if remote.startswith("git@"):
        m = re.match(r"git@([^:]+):", remote)
        return m.group(1) if m else ""
    return urlparse(remote).hostname or ""

def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--provider", choices=("auto","github","gitlab"), default="auto")
    ap.add_argument("--pr", type=int)
    ap.add_argument("--mr", type=int)
    ap.add_argument("--output", default="review-context.json")
    args = ap.parse_args()
    remote = git_remote()
    provider = args.provider
    if provider == "auto":
        provider = "gitlab" if "gitlab" in remote.lower() or os.getenv("GITLAB_HOST") else "github"
    if args.pr and provider != "github": raise SystemExit("--pr exige provider github")
    if args.mr and provider != "gitlab": raise SystemExit("--mr exige provider gitlab")
    if provider == "github":
        cmd = ["gh", "pr", "view"]
        if args.pr: cmd.append(str(args.pr))
        raw = run(cmd + ["--json","number,title,body,author,url,baseRefName,headRefName,baseRefOid,headRefOid,additions,deletions,changedFiles"])
        meta = json.loads(raw)
        diff = run(["gh","pr","diff",str(meta["number"])])
        repo = json.loads(run(["gh","repo","view","--json","nameWithOwner"]))
        context = {"provider":"github","project":repo["nameWithOwner"],"change_id":meta["number"],
                   "change_url":meta["url"],"title":meta["title"],"description":meta.get("body") or "",
                   "author":meta["author"]["login"],"base":meta["baseRefName"],"head":meta["headRefName"],"base_sha":meta.get("baseRefOid"),"head_sha":meta.get("headRefOid"),
                   "additions":meta["additions"],"deletions":meta["deletions"],"changed_files":meta["changedFiles"],
                   "diff":diff}
    else:
        host = os.getenv("GITLAB_HOST") or remote_host(remote)
        if not host: raise SystemExit("Defina GITLAB_HOST ou configure o remote GitLab.")
        cmd = ["glab","mr","view"]
        if args.mr: cmd.append(str(args.mr))
        raw = run(cmd + ["--output","json"])
        meta = json.loads(raw)
        iid = meta.get("iid") or meta.get("id")
        diff = run(["glab","mr","diff",str(iid)])
        full_ref = meta.get("references",{}).get("full") or ""
        project = full_ref.rsplit("!", 1)[0] if "!" in full_ref else (meta.get("project_path") or "")
        if not project:
            web_url = meta.get("web_url") or ""
            match = re.search(r"https?://[^/]+/(.+?)/-/merge_requests/", web_url)
            project = match.group(1) if match else ""
        if not project: raise SystemExit("Não foi possível determinar o caminho completo do projeto GitLab.")
        encoded_project = quote(project, safe="")
        versions = json.loads(run(["glab","api",f"projects/{encoded_project}/merge_requests/{iid}/versions"]))
        if not versions: raise SystemExit("GitLab não retornou versões do MR.")
        diff_refs = diff_refs_from_version(versions[0])
        context = {"provider":"gitlab","host":host,"project":project,"change_id":iid,"diff_refs":diff_refs,
                   "change_url":meta.get("web_url"),"title":meta.get("title"),"description":meta.get("description") or "",
                   "author":(meta.get("author") or {}).get("username"),"base":meta.get("target_branch"),
                   "head":meta.get("source_branch"),"changed_files":meta.get("changes_count"),"diff":diff}
    with open(args.output,"w",encoding="utf-8") as f: json.dump(context,f,ensure_ascii=False,indent=2)
    diff_path = os.path.splitext(args.output)[0] + ".diff"
    with open(diff_path,"w",encoding="utf-8") as f: f.write(context["diff"])
    print(f"context: {args.output}\ndiff: {diff_path}\nprovider: {provider}\nchange: {context['change_id']}")
if __name__ == "__main__":
    try: main()
    except Exception as exc: raise SystemExit(f"collect_context: {exc}")
