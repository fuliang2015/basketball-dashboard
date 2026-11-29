'use strict';
// Published data stays in memory. Device-local records are never merged or overwritten.
(() => {
  const root=document.querySelector('.app');
  for(const id of ['cloudHome','cloudProgress','cloudGames','cloudTeam','cloudReport','cloudDetail']){
    const s=document.createElement('section');s.id=id;s.className='screen';root.append(s);
  }
  let connected=false,client=null,member=null,user=null,rows=[],reports=[],selected=null,epoch=0,lastLoad=0,progressRange='all';
  const byId=id=>document.getElementById(id);
  const route={home:'cloudHome',progress:'cloudProgress',games:'cloudGames',team:'cloudTeam'};
  const originalShow=show;
  show=function(id){
    if(connected&&['addgame','checkin'].includes(id)){
      id='settings';
    }
    const target=connected?(route[id]||id):id;
    originalShow(target);
    const tab=Object.keys(route).find(k=>route[k]===target)||(target==='cloudDetail'?'games':target==='cloudReport'?'progress':null);
    if(tab)document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  };
  function clearScreens(){for(const id of Object.values(route).concat('cloudDetail','cloudReport'))byId(id).replaceChildren();}
  function begin(){
    ++epoch;connected=true;rows=[];reports=[];selected=null;progressRange='all';clearScreens();
    byId('cloudHome').innerHTML='<h1>Your published journey</h1><p class="card" role="status">Checking your account and loading published records…</p>';
    if(!byId('settings').classList.contains('active'))show('home');
  }
  function reset(){
    ++epoch;connected=false;client=null;member=null;user=null;rows=[];reports=[];selected=null;progressRange='all';clearScreens();
    if(document.querySelector('.screen.active')?.id.startsWith('cloud'))show('home');
  }
  function fail(message){
    clearScreens();
    for(const id of Object.values(route).concat('cloudReport','cloudDetail'))byId(id).innerHTML='<h1>Published records</h1><div class="card"><p>'+esc(message)+'</p><button class="button cloud-retry">Try again</button><button class="link cloud-settings">Account settings</button></div>';
    document.querySelectorAll('.cloud-retry').forEach(b=>b.onclick=()=>{if(client&&member)void load(client,user,member);else show('settings')});
    document.querySelectorAll('.cloud-settings').forEach(b=>b.onclick=()=>show('settings'));
  }
  async function all(table,columns){
    const out=[];
    for(let offset=0;offset<10000;offset+=500){
      const {data,error}=await client.from(table).select(columns).eq('family_id',member.family_id)
        .order('id').range(offset,offset+499);
      if(error)throw error;
      out.push(...data);
      if(data.length<500)return out;
    }
    throw Error('Dataset exceeds supported size');
  }
  function games(){
    const map=new Map();
    for(const r of rows.filter(r=>r.player_id===selected&&r.state==='published')){
      if(!map.has(r.source_key)||map.get(r.source_key).version<r.version)map.set(r.source_key,r);
    }
    return [...map.values()].sort((a,b)=>b.played_on.localeCompare(a.played_on)||a.source_key.localeCompare(b.source_key));
  }
  function currentReport(){
    return [...reports].filter(r=>r.player_id===selected&&r.published_at)
      .sort((a,b)=>b.published_at.localeCompare(a.published_at)||b.id.localeCompare(a.id))[0];
  }
  function fresh(report){
    const keys=a=>a.map(x=>x.source_key+':'+x.version).sort().join('|');
    return report&&Array.isArray(report.body?.game_versions)&&keys(report.body.game_versions)===keys(games());
  }
  const appeared=g=>!['dnp','did_not_participate'].includes(g.participation);
  const participationLabel=g=>g.participation==='dnp'?'DNP · Did not play':g.participation==='did_not_participate'?'Did not participate':(g.importReview?.minutesOriginal||'—')+' played';
  function stats(g){if(!appeared(g))return '<p class="pill">'+esc(participationLabel(g))+'</p><p class="muted">Team result retained. Excluded from personal appearances and averages.</p>';return '<div class="stats">'+[['PTS',g.pts],['REB',g.reb],['AST',g.ast],['STL',g.stl]].map(([l,v])=>'<div><strong>'+esc(v??'—')+'</strong><span>'+l+'</span></div>').join('')+'</div>';}
  const known=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
  const dateLabel=date=>new Date(date+'T12:00:00+11:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'Australia/Sydney'});
  const dateRange=gs=>gs.length?dateLabel(gs[0].date)+' – '+dateLabel(gs.at(-1).date):'No appearances recorded';
  function overview(gs){
    const average=k=>gs.length&&gs.every(g=>known(g[k]))?(gs.reduce((n,g)=>n+g[k],0)/gs.length).toFixed(1):'—';
    const seconds=gs.length&&gs.every(g=>known(g.minutes))?gs.reduce((n,g)=>n+Math.round(g.minutes*60),0):null;
    const minutes=seconds===null?'—':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    return '<div class="report-metrics">'+[['Appearances',gs.length],['Minutes',minutes],['Avg points',average('pts')],['Avg steals',average('stl')]].map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
  }
  function pointsChart(gs,withTurnovers=false){
    if(!gs.length)return '<p class="empty">Your next chapter starts here. Record an appearance to see your progress.</p>';
    const width=Math.max(300,gs.length*44+44),height=220,max=Math.max(10,...gs.flatMap(g=>[known(g.pts)?g.pts:0,withTurnovers&&known(g.to)?g.to:0])),x=i=>gs.length===1?width/2:40+i*(width-65)/(gs.length-1),y=v=>175-v/max*140;
    let svg='<svg viewBox="0 0 '+width+' '+height+'" style="width:'+width+'px" role="img" aria-label="'+(withTurnovers?'Points and turnovers':'Points')+' by appearance. Missing values have no point.">';
    for(const t of [0,.5,1])svg+='<line class="gridline" x1="30" x2="'+(width-10)+'" y1="'+y(t*max)+'" y2="'+y(t*max)+'"/><text x="2" y="'+(y(t*max)+4)+'">'+Math.round(t*max)+'</text>';
    gs.forEach((g,i)=>{const last=gs[i-1];if(known(g.pts)){if(last&&known(last.pts))svg+='<line x1="'+x(i-1)+'" y1="'+y(last.pts)+'" x2="'+x(i)+'" y2="'+y(g.pts)+'" stroke="#249be9" stroke-width="3"/>';svg+='<circle cx="'+x(i)+'" cy="'+y(g.pts)+'" r="5"/><text class="value" x="'+x(i)+'" y="'+(y(g.pts)-14)+'" text-anchor="middle">'+g.pts+'</text>';}svg+='<text x="'+x(i)+'" y="208" text-anchor="middle">'+esc(g.date.slice(5))+'</text>';});
    if(withTurnovers)gs.forEach((g,i)=>{const last=gs[i-1];if(!known(g.to))return;if(last&&known(last.to))svg+='<line x1="'+x(i-1)+'" y1="'+y(last.to)+'" x2="'+x(i)+'" y2="'+y(g.to)+'" stroke="#d67b14" stroke-width="3"/>';svg+='<circle cx="'+x(i)+'" cy="'+y(g.to)+'" r="5" style="fill:#d67b14;stroke:#fff"/>';});
    return (withTurnovers?'<p class="muted">Blue: points · Orange: turnovers</p>':'')+'<div class="report-chart line-chart cloud-points" tabindex="0" aria-label="Recorded trend, scroll horizontally for more appearances">'+svg+'</svg></div><details class="cloud-chart-values"><summary>View recorded values</summary><ul>'+gs.map(g=>'<li>'+esc(dateLabel(g.date))+' · '+esc(g.opponent)+' · '+esc(known(g.pts)?g.pts+' points':'Points not recorded')+(withTurnovers?' · '+esc(known(g.to)?g.to+' turnovers':'Turnovers not recorded'):'')+'</li>').join('')+'</ul></details>';
  }
  function paintProgress(gs,r,valid){
    const all=gs.map(x=>x.statistics).filter(appeared).sort((a,b)=>a.date.localeCompare(b.date));
    const scoped=progressRange==='all'?all:all.slice(-Number(progressRange));
    const reportMeta=valid?'<p class="muted">'+esc(r.body.scope_label)+'</p><p class="muted">Prepared '+esc(r.body.generated_on)+' · Published '+esc(new Date(r.published_at).toLocaleDateString('en-AU',{timeZone:'Australia/Sydney'}))+'</p>':'';
    byId('cloudProgress').innerHTML='<h1>Every game is a step.</h1><div class="journey" aria-label="Play, reflect, grow"><span>01<br>PLAY</span><span>02<br>REFLECT</span><span>03<br>GROW</span></div><p class="muted">Trends from recorded box scores, not invented ratings.</p>'+
      '<div class="card cloud-progress-overview"><div class="row"><h2>Your progress</h2><label class="cloud-range">View<select class="field" id="cloudProgressRange"><option value="all">All appearances</option><option value="5">Last 5 appearances</option><option value="3">Last 3 appearances</option></select></label></div><p class="muted" id="cloudProgressScope">'+esc(dateRange(scoped))+' · '+scoped.length+' appearances</p>'+overview(scoped)+'<p class="muted">'+gs.length+' team games · '+all.length+' appearances. DNP and non-participation are excluded from personal statistics.</p></div>'+
      '<div class="card"><h2>Points by game</h2>'+pointsChart(scoped)+'</div>'+
      '<div class="card report-launcher"><h2>Player development report</h2>'+(valid?'<span class="pill">AI-assisted review · all recorded appearances</span>'+reportMeta+'<h3>'+esc(r.body.title)+'</h3><p class="muted">What’s going well, next opportunities and practical suggestions.</p><button class="button" id="cloudProgressReport">View full report →</button>':'<p>'+(r?'Your games have changed. An updated review has not been published yet.':'Your review has not been published yet.')+'</p>')+'</div>';
    byId('cloudProgressRange').value=progressRange;
    byId('cloudProgressRange').onchange=e=>{progressRange=e.target.value;paintProgress(games(),currentReport(),fresh(currentReport()));};
    if(byId('cloudProgressReport'))byId('cloudProgressReport').onclick=()=>show('cloudReport');
    byId('cloudReport').innerHTML='<button class="link" id="cloudReportBack">← Progress</button><h1>Player development report</h1>'+
      (valid?reportMeta+'<div class="card"><h2>Overview · all appearances</h2>'+overview(all)+'<p class="muted">'+esc(dateRange(all))+'</p></div>'+reportSections(r)+'<div class="card"><h2>Trends · all appearances</h2>'+pointsChart(all,true)+'</div>':'<div class="card">'+(r?'The saved review covers older game revisions. An updated review must be published before it appears here.':'No published review yet.')+'</div>');
    byId('cloudReportBack').onclick=()=>show('progress');
  }
  function reportSections(report){
    const b=report.body;
    const group=(title,items)=>'<div class="card"><h2>'+title+'</h2>'+(Array.isArray(items)?items:[]).map(x=>'<h3>'+esc(x.title)+'</h3><p>'+esc(x.detail)+'</p>').join('')+'</div>';
    return '<div class="card"><span class="pill">AI-assisted · prepared locally</span><h2>'+esc(b.title)+'</h2><p>'+esc(b.summary)+'</p></div>'+
      group("What's going well",b.positives)+group('Your next opportunities',b.focus)+
      '<div class="card mint"><h2>Suggested next step</h2><h3>'+esc(b.next_step?.title)+'</h3><p>'+esc(b.next_step?.detail)+'</p><p class="muted">'+esc(b.reflection_prompt)+'</p></div>'+
      '<details class="card"><summary>About this report & data notes</summary>'+(b.data_notes||[]).map(n=>'<p class="muted">'+esc(n)+'</p>').join('')+'</details>';
  }
  function list(){
    return games().map(r=>{const g=r.statistics;return '<button class="card cloud-game" data-cloud-game="'+esc(r.id)+'"><span class="kicker">'+esc(g.date)+'</span><strong>'+esc(g.importReview?.team)+' '+esc(g.ours)+' – '+esc(g.theirs)+' '+esc(g.opponent)+'</strong><span>'+(appeared(g)?esc(g.pts??'—')+' points · ':'')+esc(participationLabel(g))+'</span><span class="link">View game & team →</span></button>'}).join('')||'<div class="card">No published games for this player yet.</div>';
  }
  function wire(){document.querySelectorAll('[data-cloud-game]').forEach(b=>b.onclick=()=>detail(b.dataset.cloudGame));}
  function paint(){
    const gs=games(),latest=gs[0],g=latest?.statistics,r=currentReport(),valid=fresh(r);
    const name=g?.importReview?.player||'Your player';
    const options=[...new Map(rows.map(x=>[x.player_id,x.statistics?.importReview?.player||'Player'])).entries()];
    const chooser=member.role==='parent'&&options.length?'<label for="cloudPlayer">Player<select class="field" id="cloudPlayer">'+options.map(([id,n])=>'<option value="'+esc(id)+'"'+(id===selected?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'';
    byId('cloudHome').innerHTML='<div class="cloud-identity"><span class="pill verified">Private published records</span><h1>'+esc(name)+'</h1><p class="muted">'+esc(g?.importReview?.team||'Your team')+' · '+gs.length+' recorded games · '+gs.filter(x=>appeared(x.statistics)).length+' appearances</p></div>'+chooser+
      '<div class="row"><span class="muted">Updated from your private database</span><button id="cloudRefresh" class="link">Refresh</button></div>'+
      (g?'<div class="card"><div class="row"><h2>Latest game</h2><button class="link" data-cloud-game="'+esc(latest.id)+'">View →</button></div><p>'+esc(g.date)+' · vs '+esc(g.opponent)+' · '+esc(g.ours)+'–'+esc(g.theirs)+'</p>'+stats(g)+'</div>':'<div class="card">No published games yet.</div>')+
      '<div class="card"><h2>My development</h2>'+(valid?'<span class="pill">AI-assisted review</span><p>'+esc(r.body.summary)+'</p><button class="button" id="cloudReadReport">View full report →</button>':'<p>'+(r?'Your games have changed. An updated review has not been published yet.':'Your review has not been published yet.')+'</p>')+'</div>'+
      '<div class="card"><h2>Team performance</h2>'+(g?'<p>'+esc(g.importReview?.team)+' '+esc(g.ours)+'–'+esc(g.theirs)+' '+esc(g.opponent)+'</p><p class="muted">Explore team totals and every recorded player.</p><button class="link" data-cloud-game="'+esc(latest.id)+'">Explore latest team box score →</button>':'<p>No team records yet.</p>')+'</div>';
    byId('cloudGames').innerHTML='<h1>Games</h1><p class="muted">Latest published versions. Source differences remain visible in each game.</p>'+list();
    byId('cloudTeam').innerHTML='<h1>Team & Me</h1><p class="muted">Open a game for both teams, quarter scores and player statistics.</p>'+list();
    paintProgress(gs,r,valid);
    byId('cloudRefresh').onclick=()=>void load(client,user,member);
    if(byId('cloudReadReport'))byId('cloudReadReport').onclick=()=>show('cloudReport');
    if(byId('cloudPlayer'))byId('cloudPlayer').onchange=e=>{selected=e.target.value;progressRange='all';paint();};
    wire();
  }
  function detail(id){
    const row=games().find(r=>r.id===id);if(!row)return;
    const g=row.statistics,r=g.importReview||{},review=currentReport();
    const insight=fresh(review)?review.body.per_game?.find(x=>x.date===g.date):null;
    byId('cloudDetail').innerHTML='<button class="link" id="cloudBack">← Games</button><p class="kicker">'+esc(g.date)+'</p><h1>'+esc(r.team)+' '+esc(g.ours)+'–'+esc(g.theirs)+' '+esc(g.opponent)+'</h1><p class="muted">'+esc(r.player)+' · '+esc(participationLabel(g))+'</p><div class="card">'+stats(g)+'</div>'+
      (insight?'<div class="card"><span class="pill">Published AI-assisted review</span><h2>'+esc(insight.headline)+'</h2><p>'+esc(insight.detail)+'</p></div>':'')+
      '<h2>Quarter scores</h2><div class="quarter-grid">'+(r.quarterScores||[]).map((q,i)=>'<div><span>Q'+(i+1)+'</span><strong>'+esc(q[0])+'–'+esc(q[1])+'</strong></div>').join('')+'</div><h2>Team totals</h2>'+(r.teamTotals||[]).map(teamTotalHTML).join('')+
      '<h2>Team box score</h2><p class="muted">Your row is highlighted. Swipe tables sideways to see more statistics.</p>'+[...new Set([r.team,g.opponent])].map(t=>rosterTable(r.roster||[],t,r.player)).join('')+
      '<details class="card"><summary>Source & review notes</summary><p class="muted">Transcribed values; independent source review is pending. Team totals may include team/coach statistics.</p>'+(r.issues||[]).map(n=>'<p class="muted">'+esc(n.message)+'</p>').join('')+'</details>';
    byId('cloudBack').onclick=()=>show('games');show('cloudDetail');
  }
  async function load(c,u,m){
    client=c;user=u;member=m;connected=true;const ticket=++epoch;
    try{
      const [gr,rr]=await Promise.all([all('bj_games','id,player_id,source_key,version,played_on,state,statistics'),all('bj_reports','id,player_id,body,published_at')]);
      if(ticket!==epoch)return;
      if(gr.some(r=>!r.statistics||typeof r.statistics!=='object'||!r.source_key||!Number.isInteger(r.version)))throw Error('Invalid records');
      rows=gr;reports=rr;
      selected=m.role==='player'?u.id:(rows.some(r=>r.player_id===selected)?selected:rows[0]?.player_id);
      lastLoad=Date.now();paint();
      if(!byId('settings').classList.contains('active'))show('home');
    }catch{if(ticket===epoch)fail('Published records could not be loaded. Check your connection and try again. Your device records have not been changed.');}
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&connected&&client&&member&&Date.now()-lastLoad>60000)void load(client,user,member)});
  window.familyCloud={begin,reset,load,fail};
})();
