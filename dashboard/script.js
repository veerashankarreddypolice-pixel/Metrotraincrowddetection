// MetroSense dashboard
// Starts in DEMO mode. Set API_BASE_URL and connect your Flask backend when ready.
const API_BASE_URL = ""; // Example: "http://127.0.0.1:5000"
const REFRESH_INTERVAL_MS = 5000;
let isDemoMode = true;
let cameras = [
  {camera_id:"CAM01",coach_id:"Coach 1",passenger_count:12,crowd_level:"Low",status:"Online"},
  {camera_id:"CAM02",coach_id:"Coach 2",passenger_count:28,crowd_level:"Medium",status:"Online"},
  {camera_id:"CAM03",coach_id:"Coach 3",passenger_count:45,crowd_level:"High",status:"Online"},
  {camera_id:"CAM04",coach_id:"Coach 4",passenger_count:18,crowd_level:"Low",status:"Online"}
];
const history = [86,91,88,97,94,104,99,108,103];
const $ = (id) => document.getElementById(id);
const total = () => cameras.reduce((sum,c) => sum + (c.status === "Online" ? Number(c.passenger_count || 0) : 0),0);
const crowdClass = level => String(level || "Low").toLowerCase();
const timeNow = () => new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"});

function render() {
  const online = cameras.filter(c => c.status === "Online").length;
  const high = cameras.filter(c => c.crowd_level === "High" && c.status === "Online").length;
  $("activeCameras").innerHTML = `${online} <small>/ ${cameras.length}</small>`;
  $("totalPassengers").textContent = total();
  $("coachCount").textContent = cameras.length;
  $("highCrowdCount").textContent = high;
  $("highestCoach").textContent = cameras.filter(c=>c.status==="Online").sort((a,b)=>b.passenger_count-a.passenger_count)[0]?.coach_id || "—";
  const sum = total() || 1;
  $("distribution").textContent = cameras.map(c=>`${Math.round((c.passenger_count/sum)*100)}%`).join(" / ");
  $("lastUpdated").textContent = timeNow();
  $("cameraGrid").innerHTML = cameras.map(c => `
    <article class="feed-card">
      <div class="feed-head"><div><strong>${escapeHtml(c.camera_id)} <span class="camera-coach">· ${escapeHtml(c.coach_id)}</span></strong><small>Wi-Fi camera stream</small></div><span class="status ${c.status==="Online"?"online":"offline"}">● ${escapeHtml(c.status)}</span></div>
      <div class="feed-screen ${c.status==="Offline"?"offline-screen":""}">
        <div class="feed-placeholder"><span class="camera-symbol">${c.status==="Online"?"▣":"⚠"}</span><strong>${c.status==="Online"?"Camera preview unavailable":"Camera disconnected"}</strong><small>${c.status==="Online"?"Waiting for backend stream":"No data received from this camera"}</small></div>
        <span class="feed-label">${isDemoMode?"DEMO PREVIEW":"BACKEND STREAM"}</span><span class="feed-time">${timeNow()}</span>
      </div>
      <div class="feed-foot"><div><small>PERSONS DETECTED</small><strong>${c.status==="Online"?c.passenger_count:"—"} <em>people</em></strong></div><span class="crowd-chip ${crowdClass(c.crowd_level)}">${c.status==="Online"?escapeHtml(c.crowd_level)+" crowd":"Unavailable"}</span></div>
    </article>`).join("");
  $("coachGrid").innerHTML = cameras.map(c => {
    const width = Math.min(100, Math.max(4, Number(c.passenger_count||0)*2));
    return `<article class="coach-card ${c.crowd_level==="High"?"attention":""}">
      <div class="coach-card-top"><span class="coach-icon">🚇</span><span class="crowd-chip ${crowdClass(c.crowd_level)}">${c.status==="Online"?escapeHtml(c.crowd_level)+" crowd":"Offline"}</span></div>
      <small>${escapeHtml(c.coach_id).toUpperCase()}</small><div class="coach-number">${c.status==="Online"?c.passenger_count:"—"} <span>passengers</span></div>
      <div class="meter ${c.crowd_level==="Medium"?"medium-meter":c.crowd_level==="High"?"high-meter":""}"><i style="width:${width}%"></i></div>
      <div class="coach-meta"><span>${escapeHtml(c.camera_id)}</span><span>${c.status==="Online"?"Updated "+timeNow():"No recent data"}</span></div>
    </article>`;
  }).join("");
  $("cameraTable").innerHTML = cameras.map(c=>`<tr><td><strong>${escapeHtml(c.camera_id)}</strong></td><td>${escapeHtml(c.coach_id)}</td><td><span class="table-status ${c.status==="Online"?"online":"offline"}">● ${escapeHtml(c.status)}</span></td><td>${c.status==="Online"?c.passenger_count:"—"}</td><td>${c.status==="Online"?timeNow():"Connection lost"}</td><td><span class="row-menu">···</span></td></tr>`).join("");
  renderBars();
}
function renderBars(){
  const area=$("barChart")?.querySelector(".bars-area");
  if(!area)return;
  const max=Math.max(50,...cameras.map(c=>Number(c.passenger_count||0)));
  area.innerHTML=`<div class="grid-lines"><i></i><i></i><i></i><i></i><i></i><i></i></div>`+cameras.map(c=>{
    const value=c.status==="Online"?Number(c.passenger_count||0):0;
    return `<div class="bar-column"><div class="bar-value">${c.status==="Online"?value:"—"}</div><div class="bar ${c.crowd_level==="High"?"high-bar":""}" style="height:${Math.max(2,value/max*90)}%"></div><span>${escapeHtml(c.coach_id.replace(" "," "))}</span></div>`;
  }).join("");
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function showToast(message){const toast=$("toast");toast.textContent=message;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),2600);}
function normalizeData(data){
  if(!data || !Array.isArray(data.coaches)) throw new Error("Unexpected API response. Expected a coaches array.");
  return data.coaches.map(c=>({camera_id:c.camera_id,coach_id:c.coach_id,passenger_count:Number(c.passenger_count||0),crowd_level:c.crowd_level||"Low",status:c.status||"Offline"}));
}
async function fetchCrowdData(){
  if(!API_BASE_URL){isDemoMode=true;return;}
  try{
    const response=await fetch(`${API_BASE_URL}/api/crowd-data`,{cache:"no-store"});
    if(!response.ok)throw new Error(`API returned ${response.status}`);
    const data=await response.json();
    cameras=normalizeData(data);isDemoMode=false;render();
  }catch(error){showToast(`Backend unavailable: ${error.message}`);}
}
function refreshDemo(){
  if(!isDemoMode)return fetchCrowdData();
  cameras=cameras.map(c=>{
    if(c.status==="Offline")return c;
    const count=Math.max(0,c.passenger_count+Math.round((Math.random()-.5)*4));
    return {...c,passenger_count:count,crowd_level:count>=35?"High":count>=20?"Medium":"Low"};
  });
  render();showToast("Sample dashboard data refreshed.");
}
$("refreshBtn").addEventListener("click",()=>refreshDemo());
$("simulateDisconnect").addEventListener("click",()=>{
  const offline=cameras.find(c=>c.status==="Online");
  if(!offline){cameras=cameras.map(c=>({...c,status:"Online"}));showToast("Demo cameras reconnected.");}
  else{offline.status="Offline";showToast(`${offline.camera_id} connection interrupted (simulation).`);}
  render();
});
$("noticeClose").addEventListener("click",()=>document.querySelector(".notice-banner").remove());
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("exportBtn").addEventListener("click",()=>{
  const rows=[["Camera ID","Coach","Status","Passenger Count","Crowd Level"],...cameras.map(c=>[c.camera_id,c.coach_id,c.status,c.passenger_count,c.crowd_level])];
  const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv"});const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download="metro-crowd-report.csv";a.click();URL.revokeObjectURL(url);
  showToast("Crowd report exported as CSV.");
});
$("topDate").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"});
render();
if(API_BASE_URL){fetchCrowdData();setInterval(fetchCrowdData,REFRESH_INTERVAL_MS);}
else{setInterval(()=>{if(isDemoMode)refreshDemoSilently();},REFRESH_INTERVAL_MS);}
function refreshDemoSilently(){
  cameras=cameras.map(c=>{if(c.status==="Offline")return c;const count=Math.max(0,c.passenger_count+Math.round((Math.random()-.5)*2));return {...c,passenger_count:count,crowd_level:count>=35?"High":count>=20?"Medium":"Low"};});
  render();
}

/*
FLASK BACKEND CONTRACT (example):
GET /api/crowd-data
{
  "total_passengers": 103,
  "active_cameras": 4,
  "coaches": [
    {"coach_id":"Coach 1","camera_id":"CAM01","passenger_count":12,"crowd_level":"Low","status":"Online"}
  ]
}
For a live annotated MJPEG stream, your Flask app can expose e.g. /video-feed/CAM01.
When ready, set API_BASE_URL above (e.g. "http://127.0.0.1:5000").
The video element / stream URL should be added by the backend integration; this demo intentionally
does not pretend to show a real camera stream or YOLO bounding boxes.
*/
