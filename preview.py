"""Explicitly generate an ignored local personal preview; default demo is frontend/index.html."""
import argparse,json,pathlib,shutil,subprocess,sys,webbrowser
ROOT=pathlib.Path(__file__).resolve().parent
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--personal-config",required=True,type=pathlib.Path)
    parser.add_argument("--no-open",action="store_true")
    args=parser.parse_args()
    run=subprocess.run([sys.executable,"-B",str(ROOT/"adapter/snapshot.py"),str(args.personal_config.resolve())],capture_output=True,timeout=900)
    run.check_returncode()
    data=json.loads(run.stdout.decode("utf-8"))
    if data.get("mode")!="personal":raise ValueError("Expected personal data")
    out=ROOT/".preview";out.mkdir(exist_ok=True)
    for name in ("style.css","app.js"):shutil.copyfile(ROOT/"frontend"/name,out/name)
    template=(ROOT/"frontend/index.html").read_text(encoding="utf-8")
    marker='id="snapshot">'
    prefix,remainder=template.split(marker,1)
    _,suffix=remainder.split("</script>",1)
    payload=json.dumps(data,ensure_ascii=False).replace("<",r"\u003c").replace(">",r"\u003e").replace("&",r"\u0026")
    temp=out/"index.tmp";temp.write_text(prefix+marker+payload+"</script>"+suffix,encoding="utf-8");temp.replace(out/"index.html")
    print("Personal preview written to ignored local directory.")
    if not args.no_open:webbrowser.open((out/"index.html").as_uri())
if __name__=="__main__":main()
