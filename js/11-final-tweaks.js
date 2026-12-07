(function(){
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}

  /* Night mode is the default on every load (the toggle still works during the session) */
  var root=document.documentElement; root.setAttribute('data-theme','dark');
  try{localStorage.setItem('supply-theme','dark');}catch(e){}
  var tg=document.getElementById('theme-toggle'); if(tg){tg.innerHTML='<i class="fas fa-sun"></i>';tg.title='Switch to light mode';}

  /* Employee summary strips, computed from the same request/return data the tables use */
  function mine(){ if(typeof currentUser==='undefined'||!currentUser||typeof requests==='undefined') return []; return requests.filter(function(r){return r.requesterEmail===currentUser.email||r.requester===currentUser.name;}); }
  function strip(pageId,tiles){
    var a=$('#'+pageId+' .employee-search-area'); if(!a) return null;
    var s=document.createElement('div'); s.className='emp-strip'; s.style.setProperty('--n',tiles.length);
    s.innerHTML=tiles.map(function(t){return '<div class="es-tile '+t[0]+'"><i class="fas '+t[1]+'"></i><div><b>0</b><span>'+t[2]+'</span></div></div>';}).join('');
    a.parentNode.insertBefore(s,a); return $$('.es-tile',s);
  }
  var reqT=strip('page-employee-requests',[['t-amber','fa-clock','Pending review'],['','fa-check-circle','Approved'],['t-red','fa-exclamation-circle','Rejected'],['t-blue','fa-undo-alt','In return']]);
  var retT=strip('page-employee-return',[['t-amber','fa-box-open','Currently holding'],['t-blue','fa-search','Awaiting inspection'],['','fa-check-circle','Returned & cleared']]);
  function set(t,i,n,hot){ if(!t) return; $('b',t[i]).textContent=n; if(hot!==undefined) t[i].classList.toggle('is-hot',hot); }
  function refresh(){
    var m=mine(),c=function(s){return m.filter(function(r){return r.status===s;}).length;};
    var pend=c('Pending'); set(reqT,0,pend,pend>0); set(reqT,1,c('Approved')); set(reqT,2,c('Rejected')); set(reqT,3,c('Return Pending')+c('Returned'));
    var ids=m.map(function(r){return r.id;}),hold=m.filter(function(r){return r.category==='Equipment'&&r.status==='Approved';}).length;
    var rt=(typeof returns!=='undefined'?returns:[]).filter(function(x){return ids.indexOf(x.requestId)>-1;});
    set(retT,0,hold,hold>0); set(retT,1,rt.filter(function(x){return x.inspectionStatus==='Pending Inspection';}).length); set(retT,2,rt.filter(function(x){return x.inspectionStatus!=='Pending Inspection';}).length);
    tracker();
  }


  /* Return tracker: shows the employee what happened to returned items (data comes from the existing returns list) */
  var rp=$('#page-employee-return .panel-table-full'),rtBox=null;
  if(rp){ rtBox=document.createElement('div'); rtBox.className='rt-panel'; rp.parentNode.appendChild(rtBox); }
  function E(s){return typeof esc==='function'?esc(String(s==null?'':s)):String(s==null?'':s);}
  function tracker(){
    if(!rtBox) return;
    var ids=mine().map(function(r){return r.id;}),rt=(typeof returns!=='undefined'?returns:[]).filter(function(x){return ids.indexOf(x.requestId)>-1;});
    rtBox.innerHTML='<div class="rt-head"><i class="fas fa-undo-alt"></i> Return tracker</div>'+(rt.length?rt.map(function(x){
      var pend=x.inspectionStatus==='Pending Inspection',fix=/repair|reject/i.test(x.inspectionStatus)&&!/restock/i.test(x.inspectionStatus);
      var cls=pend?'status-orange':fix?'status-red':'status-green',card=pend?'':fix?'fix':'done';
      var note=pend?'Waiting for the admin to inspect this item.':'Condition: '+E(x.condition||'-')+(x.remarks?' \u00b7 '+E(x.remarks):'');
      return '<div class="rt-card '+card+'"><div class="rt-ic"><i class="fas '+(pend?'fa-search':fix?'fa-tools':'fa-check-circle')+'"></i></div><div class="rt-main"><strong>'+E(x.item)+' <span style="font-weight:500;color:var(--text-muted)">\u00b7 '+E(x.reqNo)+'</span></strong><small>Returned '+E(x.dateReturned)+' \u00b7 '+note+'</small></div><span class="status-badge '+cls+'">'+E(x.inspectionStatus)+'</span></div>';
    }).join(''):'<div class="rt-empty">Nothing returned yet. Items you return will be tracked here until the admin finishes inspection.</div>');
  }

  /* Return rows: days-held meter + progress stepper */
  function deco(tr){
    var c=tr.children; if(c.length<7||tr.dataset.dc) return; tr.dataset.dc=1;
    var d=parseInt(c[3].textContent,10)||0,st=c[4].textContent.trim(),ret=st!=='Not yet returned',done=ret&&st!=='Pending Inspection';
    c[3].insertAdjacentHTML('beforeend','<div class="mtr '+(d>30?'m-out':d>14?'m-low':'')+'"><i style="width:'+Math.max(Math.min(d/45*100,100),4)+'%"></i></div>');
    c[4].insertAdjacentHTML('beforeend','<div class="stp" title="Issued \u2192 Returned \u2192 Inspected"><i class="on"></i><u class="'+(ret?'on':'')+'"></u><i class="'+(ret?'on':'')+'"></i><u class="'+(done?'on':'')+'"></u><i class="'+(done?'on':'')+'"></i></div>');
  }
  ['employee-return-body','employee-request-body'].forEach(function(id){
    var tb=document.getElementById(id); if(!tb) return;
    new MutationObserver(function(){ if(id==='employee-return-body') $$('tr',tb).forEach(deco); refresh(); }).observe(tb,{childList:true});
  });
  var _sp=showPage; showPage=function(id){ _sp(id); refresh(); };
  refresh();
})();
