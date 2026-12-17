#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{path::PathBuf,process::Command,sync::atomic::{AtomicBool,Ordering}};
use std::os::windows::process::CommandExt;
use tauri_plugin_opener::OpenerExt;
#[derive(Clone)]
struct Personal {
    config: PathBuf, python: PathBuf, workspace: PathBuf, vscode: PathBuf, repo: String,
}
#[derive(Clone)]
enum Mode { Demo, Personal(Personal), Invalid }
static READING: AtomicBool = AtomicBool::new(false);
struct ReadGuard;
impl Drop for ReadGuard { fn drop(&mut self) { READING.store(false,Ordering::Release); } }
fn repo_valid(s:&str)->bool {
    let parts:Vec<_>=s.split('/').collect();
    parts.len()==2 && parts.iter().all(|x| !x.is_empty() && *x!="." && *x!=".." &&
        x.bytes().all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b)))
}
fn load_personal(path:PathBuf)->Option<Personal> {
    if !path.is_absolute() { return None; }
    let v:serde_json::Value=serde_json::from_slice(&std::fs::read(&path).ok()?).ok()?;
    let get=|k:&str| v.get(k)?.as_str();
    let python=PathBuf::from(get("python_exe")?);
    let workspace=PathBuf::from(get("workspace_dir")?);
    let vscode=PathBuf::from(get("vscode_exe")?);
    let repo=get("github_repo")?.to_string();
    if ![&python,&workspace,&vscode].iter().all(|p| p.is_absolute()) || !repo_valid(&repo) { return None; }
    Some(Personal{config:path,python,workspace,vscode,repo})
}
fn mode_from_env()->Mode {
    match std::env::var_os("STUDYMILESTONES_PERSONAL_CONFIG") {
        None=>Mode::Demo,
        Some(p)=>load_personal(PathBuf::from(p)).map(Mode::Personal).unwrap_or(Mode::Invalid),
    }
}
fn demo_snapshot()->Result<serde_json::Value,String>{
    serde_json::from_str(include_str!("../../adapter/demo.json")).map_err(|_|"Invalid demo snapshot".into())
}
fn personal_snapshot(c:Personal)->Result<serde_json::Value,String>{
    if READING.compare_exchange(false,true,Ordering::AcqRel,Ordering::Acquire).is_err() {
        return Err("Refresh already running".into());
    }
    let _guard=ReadGuard;
    // Embedded adapter is fixed application code. The renderer cannot supply a command or path.
    let out=Command::new(&c.python).args(["-B","-c",include_str!("../../adapter/snapshot.py")])
        .arg(&c.config).creation_flags(0x08000000).output().map_err(|_|"Local adapter unavailable")?;
    if !out.status.success(){return Err("Personal adapter failed".into());}
    let v:serde_json::Value=serde_json::from_slice(&out.stdout).map_err(|_|"Invalid personal snapshot")?;
    if v["schema_version"]!=1 || v["mode"]!="personal" {return Err("Unsupported personal snapshot".into());}
    Ok(v)
}
#[tauri::command]
async fn get_snapshot(mode:tauri::State<'_,Mode>)->Result<serde_json::Value,String>{
    match mode.inner().clone(){
        Mode::Demo=>demo_snapshot(),
        Mode::Invalid=>Err("Personal configuration invalid; demo is not substituted".into()),
        Mode::Personal(c)=>tauri::async_runtime::spawn_blocking(move||personal_snapshot(c))
            .await.map_err(|_|"Refresh task failed".to_string())?,
    }
}
#[tauri::command]
fn open_workspace(mode:tauri::State<'_,Mode>)->Result<(),String>{
    let Mode::Personal(c)=mode.inner() else {return Err("Workspace disabled outside personal mode".into());};
    if !c.workspace.is_dir() || !c.vscode.is_file(){return Err("Workspace or VS Code unavailable".into());}
    Command::new(&c.vscode).arg(&c.workspace).spawn().map(|_|()).map_err(|_|"Could not open workspace".into())
}
fn allowed(url:&tauri::Url,repo:&str)->bool{
    if url.scheme()!="https" || !url.username().is_empty() || url.password().is_some() || url.port().is_some(){return false;}
    match url.host_str(){
        Some("docs.google.com")=>url.path().starts_with("/document/d/"),
        Some("www.google.com")=>url.path()=="/calendar/event",
        Some("drive.google.com")=>url.path().starts_with("/drive/folders/"),
        Some("github.com")=>{let p=format!("/{}",repo);url.path()==p || url.path().starts_with(&(p+"/"))},
        _=>false
    }
}
#[tauri::command]
fn open_verified_link(app:tauri::AppHandle,mode:tauri::State<'_,Mode>,url:String)->Result<(),String>{
    let Mode::Personal(c)=mode.inner() else {return Err("External links disabled outside personal mode".into());};
    let u=tauri::Url::parse(&url).map_err(|_|"Invalid URL")?;
    if !allowed(&u,&c.repo){return Err("Link not permitted".into());}
    app.opener().open_url(u.as_str(),None::<&str>).map_err(|_|"Could not open link".into())
}
fn main(){
    tauri::Builder::default().manage(mode_from_env()).plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![get_snapshot,open_workspace,open_verified_link])
        .run(tauri::generate_context!()).expect("StudyMilestones startup failed");
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn embedded_demo_is_offline(){let v=demo_snapshot().unwrap();assert_eq!(v["mode"],"demo");assert_eq!(v["workspace"]["available"],false);}
    #[test]fn repo_scope(){assert!(repo_valid("example-owner/example-repo"));assert!(!repo_valid("a/.."));assert!(!repo_valid("a/b/c"));}
    #[test]fn restrict_links(){for (u,ok) in [
        ("https://github.com/example-owner/example-repo/commit/abc",true),
        ("https://github.com/example-owner/example-repo-other",false),
        ("https://docs.google.com/document/d/abc/edit",true),
        ("https://docs.google.com.evil.example/document/d/abc",false),
        ("file:///C:/Windows",false),("https://user@docs.google.com/document/d/a",false)]{
        assert_eq!(allowed(&tauri::Url::parse(u).unwrap(),"example-owner/example-repo"),ok);}}
    #[test]fn relative_config_rejected(){assert!(load_personal(PathBuf::from("config.json")).is_none());}
}
