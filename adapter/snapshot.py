"""Fixed read-only commands; JSON contract, independent of the UI."""
import base64, json, re, shutil, subprocess, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Explicit local configuration; never loaded at import time.
CLI = LAB = REPO = AUTHOR = SHEET = None
NOTEBOOK = NOTEBOOK_DATE = None
TZ = timezone(timedelta(hours=8))
DOC = re.compile(r"https://docs\.google\.com/document/d/[A-Za-z0-9_-]+(?:/edit)?")
def configure(path):
    global CLI, LAB, REPO, AUTHOR, SHEET, NOTEBOOK, NOTEBOOK_DATE
    config = json.loads(Path(path).read_text(encoding="utf-8"))
    for key in ("workspace_cli", "workspace_dir", "github_repo", "github_author", "spreadsheet_id"):
        if not isinstance(config.get(key),str) or not config[key].strip():
            raise ValueError("Missing configuration field: " + key)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+",config["github_repo"]):
        raise ValueError("Invalid repository")
    if not re.fullmatch(r"[A-Za-z0-9-]+",config["github_author"]):
        raise ValueError("Invalid author")
    if not re.fullmatch(r"[A-Za-z0-9_-]+",config["spreadsheet_id"]):
        raise ValueError("Invalid spreadsheet identifier")
    cli, lab = Path(config["workspace_cli"]), Path(config["workspace_dir"])
    if not cli.is_absolute() or not lab.is_absolute():
        raise ValueError("Use absolute local paths")
    notebook = config.get("notebook_relative_path") or ""
    notebook_date = config.get("notebook_date") or ""
    if notebook and (Path(notebook).is_absolute() or ".." in Path(notebook).parts):
        raise ValueError("Notebook path must stay in the workspace")
    CLI, LAB, REPO, AUTHOR, SHEET = cli, lab, config["github_repo"], config["github_author"], config["spreadsheet_id"]
    NOTEBOOK, NOTEBOOK_DATE = notebook, notebook_date
def command(args):
    p = subprocess.run([str(a) for a in args], capture_output=True, timeout=35, shell=False)
    if p.returncode: raise RuntimeError("Source read failed")
    return json.loads(p.stdout.decode("utf-8-sig"))
def gh_file(name):
    if name not in ("ACHIEVEMENTS.md","LEARNING_LOG.md"): raise ValueError("Unsupported file")
    gh = shutil.which("gh.exe") or shutil.which("gh")
    if not gh: raise RuntimeError("Missing GitHub CLI")
    obj = command([gh,"api",f"repos/{REPO}/contents/{name}"])
    return base64.b64decode(obj["content"]).decode("utf-8")
def parse_awards(raw):
    out=[]
    for line in raw.splitlines():
        m=re.match(r"^- \[([ xX])\] (.+?) — (.+)$",line)
        if m: out.append({"unlocked":m[1].lower()=="x","name":m[2],"description":m[3]})
    if not out or len({x["name"] for x in out})!=len(out): raise ValueError("Unexpected achievement schema")
    return out
def parse_journal(raw):
    rows=[]
    for m in re.finditer(r"^## (\d{4}-\d{2}-\d{2})\s*[—-]\s*(.+)$",raw,re.M):
        rows.append({"date":m[1],"title":m[2]})
    return sorted(rows,key=lambda x:x["date"],reverse=True)
def normalize_events(events):
    rows=[]
    seen=set()
    for e in events:
        if e.get("status")=="cancelled" or not e.get("summary","").startswith("Learning |"): continue
        if not e.get("id") or e["id"] in seen: continue
        a=datetime.fromisoformat(e["start"]["dateTime"]).astimezone(TZ)
        b=datetime.fromisoformat(e["end"]["dateTime"]).astimezone(TZ)
        if b<=a: raise ValueError("Invalid event interval")
        seen.add(e["id"])
        desc=e.get("description","")
        m=DOC.search(desc)
        url=e.get("htmlLink","")
        rows.append({"id":e["id"],"title":e["summary"].split("|",1)[1].strip(),"start":a.isoformat(),"end":b.isoformat(),"description":desc.splitlines()[0] if desc else "","material_url":m.group() if m else None,"event_url":url if url.startswith("https://www.google.com/calendar/event?") else None})
    return sorted(rows,key=lambda e:e["start"])
def calendar(day):
    end=day+timedelta(days=1)
    out=[]; token=None
    for _ in range(10):
        args=[CLI,"calendar","list_events","--calendarId","primary","--startTime",f"{day}T00:00:00","--endTime",f"{end}T00:00:00","--timeZone","Asia/Shanghai","--fullText","Learning","--pageSize","30"]
        if token: args.extend(["--pageToken",token])
        obj=command(args)
        if not isinstance(obj.get("events"),list): raise ValueError("Unexpected calendar schema")
        out.extend(obj["events"]); token=obj.get("nextPageToken")
        if not token: return normalize_events(out)
    raise ValueError("Pagination limit reached")
def activity_start(day):
    return day-timedelta(days=day.weekday()+12*7)
def normalize_activity(commits,day):
    start=activity_start(day)
    counts={start+timedelta(days=i):{"count":0,"latest_sha":None,"latest":None} for i in range((day-start).days+1)}
    seen=set()
    for obj in commits:
        sha=obj["sha"]
        if not isinstance(sha,str) or not re.fullmatch(r"[0-9a-f]{40}",sha): raise ValueError("Invalid commit SHA")
        dt=datetime.fromisoformat(obj["commit"]["committer"]["date"])
        if dt.tzinfo is None: raise ValueError("Missing commit timezone")
        dt=dt.astimezone(TZ)
        if sha in seen: continue
        seen.add(sha)
        row=counts.get(dt.date())
        if row is None: continue
        row["count"]+=1
        if row["latest"] is None or dt>row["latest"]:
            row["latest"],row["latest_sha"]=dt,sha
    rows=[{"date":d.isoformat(),"count":v["count"],"latest_sha":v["latest_sha"]} for d,v in counts.items()]
    return {"repo":REPO,"author":AUTHOR,"start":start.isoformat(),"end":day.isoformat(),"days":rows,"total":sum(v["count"] for v in rows),"active_days":sum(v["count"]>0 for v in rows)}
def github_activity(day):
    gh=shutil.which("gh.exe") or shutil.which("gh")
    if not gh: raise RuntimeError("Missing GitHub CLI")
    branch=command([gh,"api",f"repos/{REPO}"])["default_branch"]
    if not isinstance(branch,str) or not branch: raise ValueError("Missing branch")
    since=(datetime.combine(activity_start(day),datetime.min.time(),TZ)-timedelta(seconds=1)).astimezone(timezone.utc).isoformat()
    until=datetime.combine(day+timedelta(days=1),datetime.min.time(),TZ).astimezone(timezone.utc).isoformat()
    rows=[]
    for page in range(1,6):
        batch=command([gh,"api","--method","GET",f"repos/{REPO}/commits","-f",f"sha={branch}","-f",f"author={AUTHOR}","-f",f"since={since}","-f",f"until={until}","-f","per_page=100","-f",f"page={page}"])
        if not isinstance(batch,list) or len(batch)>100: raise ValueError("Unexpected commits response")
        rows.extend(batch)
        if len(batch)<100:
            result=normalize_activity(rows,day)
            result["branch"]=branch
            return result
    raise ValueError("Activity pagination limit reached")
def metrics():
    o=command([CLI,"sheets","get_values","--spreadsheetId",SHEET,"--range","Dashboard!A1:C5"])
    v=o["values"]
    if len(v)<5 or len(v[3])<2 or len(v[4])<2: raise ValueError("Unexpected dashboard schema")
    return {"diagnostic_modules":v[3][1],"diagnostic_progress":v[4][1]}
def read_source(fn):
    try:
        data=fn()
        return {"status":"ok","fetched_at":datetime.now(TZ).isoformat(),"data":data}
    except Exception: return {"status":"unavailable","fetched_at":None,"data":None}
def snapshot():
    if CLI is None: raise RuntimeError("Explicit personal configuration required")
    day=datetime.now(TZ).date()
    jobs={"calendar":lambda:calendar(day),"achievements":lambda:parse_awards(gh_file("ACHIEVEMENTS.md")),"journal":lambda:parse_journal(gh_file("LEARNING_LOG.md")),"dashboard":metrics,"activity":lambda:github_activity(day)}
    # Keep calls sequential to avoid concurrent token refresh.
    sources={}
    for name,fn in jobs.items(): sources[name]=read_source(fn)
    repo_url = "https://github.com/"+REPO
    links = {"repo":repo_url}
    if sources["activity"]["status"]=="ok":
        from urllib.parse import quote
        branch=quote(sources["activity"]["data"]["branch"],safe="")
        links.update(journal=repo_url+"/blob/"+branch+"/LEARNING_LOG.md",achievements=repo_url+"/blob/"+branch+"/ACHIEVEMENTS.md")
    return {"schema_version":1,"mode":"personal","links":links,"date":day.isoformat(),"timezone":"Asia/Shanghai","generated_at":datetime.now(TZ).isoformat(),"sources":sources,"workspace":{"available":LAB.is_dir(),"notebook_available":bool(NOTEBOOK and NOTEBOOK_DATE==day.isoformat() and (LAB/NOTEBOOK).is_file())},"tutor_url":None}
if __name__=="__main__":
    if len(sys.argv)!=2: raise SystemExit("Usage: snapshot.py CONFIG_PATH")
    configure(sys.argv[1])
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(snapshot(),ensure_ascii=False))
