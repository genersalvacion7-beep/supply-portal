(function(){
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}

  /* 1. Header brand: hide the old text logo block; the cardboard logo is drawn by CSS */
  $$('.sidebar-header,.employee-header-left').forEach(function(e){e.classList.add('brand-moved');});

  /* 2. Dashboard hero + live ring */
  var page=$('#page-admin-dashboard'),grid=page&&$('.metrics-grid',page);
  var C=2*Math.PI*48,COL=['#34d399','#f59e0b','#ef4444'];
  if(grid){
    var hero=document.createElement('div'); hero.className='dash-hero';
    hero.innerHTML='<div><span class="dh-eyebrow" id="dh-date"></span><h2 id="dh-greet">Welcome</h2><p id="dh-sum"></p></div>'+
      '<div class="dh-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="48" stroke="rgba(255,255,255,.1)"/>'+
      COL.map(function(c){return '<circle class="dh-seg" cx="60" cy="60" r="48" stroke="'+c+'" stroke-dasharray="0 '+C+'"/>';}).join('')+
      '</svg><div class="dh-ring-c"><b id="dh-pct">0%</b><span>in stock</span></div></div>'+
      '<ul class="dh-legend"><li><i style="background:'+COL[0]+'"></i>In stock<b id="dh-n0">0</b></li><li><i style="background:'+COL[1]+'"></i>Low stock<b id="dh-n1">0</b></li><li><i style="background:'+COL[2]+'"></i>Out of stock<b id="dh-n2">0</b></li></ul>';
    grid.parentNode.insertBefore(hero,grid);
  }
  function num(id){var e=document.getElementById(id);return e?(parseInt(e.dataset.v||e.textContent,10)||0):0;}
  function hero_(){
    if(!grid) return;
    var inv=(typeof inventory!=='undefined'&&inventory)||[],n=[0,0,0];
    inv.forEach(function(i){ if(i.stock<=0)n[2]++; else if(i.stock<=i.threshold)n[1]++; else n[0]++; });
    var tot=inv.length||1,off=0;
    $$('.dh-seg').forEach(function(c,k){var len=n[k]/tot*C; c.setAttribute('stroke-dasharray',Math.max(len-(n[k]?2:0),0)+' '+(C-Math.max(len-(n[k]?2:0),0))); c.setAttribute('stroke-dashoffset',-off); off+=len;});
    $('#dh-pct').textContent=Math.round(n[0]/tot*100)+'%';
    [0,1,2].forEach(function(k){$('#dh-n'+k).textContent=n[k];});
    var h=new Date().getHours(),nm=(typeof currentUser!=='undefined'&&currentUser&&currentUser.name)?currentUser.name.split(' ')[0]:'';
    $('#dh-greet').textContent=(h<12?'Good morning':h<18?'Good afternoon':'Good evening')+(nm?', '+nm:'');
    $('#dh-date').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
    var low=n[1]+n[2],pend=num('stat-pending-approvals');
    $('#dh-sum').textContent=(low?low+' item'+(low>1?'s need':' needs')+' restocking':'All items are well-stocked')+' \u00b7 '+(pend?pend+' request'+(pend>1?'s':'')+' awaiting your review':'no requests waiting');
    var cs=$$('.metric-card',grid); if(cs.length<4) return;
    cs[1].classList.toggle('is-alert',low>0); cs[1].classList.toggle('is-ok',!low);
    cs[3].classList.toggle('is-warn',num('stat-under-maintenance')>0);
    var c2=$('.mc-cta',cs[1]); if(c2)c2.textContent=low?'Restock now':'All stocked';
  }

  /* 3. Metric cards: CTA + navigation + count-up */
  if(grid){
    var CTA=[['View inventory','page-admin-inventory',''],['Restock now','page-admin-inventory','Low Stock'],['Review queue','page-admin-approval',''],['Open repairs','page-admin-return','']];
    $$('.metric-card',grid).forEach(function(c,k){
      var a=document.createElement('span'); a.className='mc-cta'; a.textContent=CTA[k][0]; c.appendChild(a);
      c.addEventListener('click',function(){
        if(typeof showPage==='function') showPage(CTA[k][1]);
        var sel=$('#inv-status-filter'); if(CTA[k][1]==='page-admin-inventory'&&sel){ sel.value=CTA[k][2]||'all'; if(typeof renderInventory==='function') renderInventory(); }
      });
    });
    ['stat-total-items','stat-low-stock','stat-pending-approvals','stat-under-maintenance'].forEach(function(id){
      var el=document.getElementById(id); if(!el) return; var tok=0;
      new MutationObserver(function(){
        var txt=el.textContent; if(txt===el.dataset.shown) return;
        var to=parseInt(txt,10); if(isNaN(to)){hero_();return;}
        var from=parseFloat(el.dataset.cur||0),t0=performance.now(),my=++tok;
        el.dataset.v=to;
        (function step(now){ if(my!==tok) return; var p=Math.min((now-t0)/650,1),v=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));
          el.dataset.shown=String(v); el.dataset.cur=v; el.textContent=v; if(p<1) requestAnimationFrame(step); else hero_(); })(t0);
      }).observe(el,{childList:true,characterData:true,subtree:true});
    });
    hero_();
  }

  /* 4. Inventory / Master List: live stock-level meters (threshold tick at one third) */
  function meter(td,stock,thr){
    if(!td||$('.mtr',td)) return;
    var r=thr>0?stock/(thr*3):(stock>0?1:0); r=Math.max(0,Math.min(1,r));
    var m=document.createElement('div'); m.className='mtr '+(stock<=0?'m-out':stock<=thr?'m-low':'');
    m.innerHTML='<i></i><b></b>'; td.appendChild(m);
    requestAnimationFrame(function(){requestAnimationFrame(function(){m.firstChild.style.width=(stock<=0?2:Math.max(r*100,6))+'%';});});
  }
  function watch(id,fn){var tb=document.getElementById(id); if(tb) new MutationObserver(function(){$$('tr',tb).forEach(function(tr){if(!tr.dataset.mt&&tr.children.length>7){tr.dataset.mt=1;fn(tr);}});}).observe(tb,{childList:true});}
  watch('inventory-table-body',function(tr){
    var inv=(typeof inventory!=='undefined')?inventory:[],k=tr.children[0].textContent.trim();
    var it=inv.filter(function(x){return (x.stockNo||'-')===k;})[0]; if(it) meter(tr.children[6],it.stock,it.threshold);
  });
  watch('master-table-body',function(tr){
    meter(tr.children[7],parseFloat(tr.children[7].textContent)||0,parseFloat(tr.children[8].textContent)||0);
  });
})();
