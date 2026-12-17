"""Deterministic, fictional showcase data. Never read live sources."""
from datetime import date, timedelta
def snapshot():
    day = date(2026, 6, 18)
    start = day - timedelta(days=day.weekday()+84)
    stamp = "2026-06-18T09:00:00+08:00"
    def source(data): return {"status":"ok","fetched_at":stamp,"data":data}
    def session(n,title,desc,a,b):
        return {"id":f"example-{n}","title":title,"description":desc,
                "start":f"{day}T{a}:00+08:00","end":f"{day}T{b}:00+08:00",
                "material_url":None,"event_url":None}
    days = [{"date":(start+timedelta(days=i)).isoformat(),
             "count":[0,1,0,3,2,0,0,4,0,1,6,0,2,8,0,3,1][i%17],
             "latest_sha":None} for i in range((day-start).days+1)]
    awards = [
        ("First Step","Complete an independent exercise.",True),
        ("Bug Hunter","Diagnose and fix a sample bug.",True),
        ("The Scientist","Reproduce an example calculation.",True),
        ("Consistency","Complete seven planned study days.",False),
        ("Trust but Verify","Design meaningful tests.",False),
        ("No Copilot Needed","Complete a task independently.",False),
        ("From Scratch","Implement a model from first principles.",False),
        ("Beyond the Tutorial","Transfer learning to a new problem.",False)]
    return {"schema_version":1,"mode":"demo","date":day.isoformat(),
        "timezone":"Asia/Shanghai","generated_at":stamp,
        "sources":{
          "calendar":source([session(1,"Python foundations","Functions and reusable code","09:30","11:00"),
              session(2,"Independent practice","Boundary cases and unit tests","13:30","15:00"),
              session(3,"Scientific data analysis","Explore a sample dataset","15:30","17:00")]),
          "achievements":source([{"name":n,"description":d,"unlocked":u} for n,d,u in awards]),
          "journal":source([{"date":"2026-06-17","title":"Data cleaning and reproducibility"},
              {"date":"2026-06-16","title":"Independent Python practice"},
              {"date":"2026-06-15","title":"Version control fundamentals"}]),
          "dashboard":source({"diagnostic_modules":4,"diagnostic_progress":"2 / 4"}),
          "activity":source({"repo":None,"author":None,"branch":"main","start":start.isoformat(),
            "end":day.isoformat(),"days":days,"total":sum(x["count"] for x in days),
            "active_days":sum(x["count"]>0 for x in days)})},
        "workspace":{"available":False,"notebook_available":False},"tutor_url":None}
