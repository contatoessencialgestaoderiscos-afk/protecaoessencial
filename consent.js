/* Consentimento de cookies (LGPD): Google e Meta só carregam depois do "sim" do visitante. */
(function(){
  const KEY='essencial-consent';
  const VERSION=1;
  const MAX_AGE=180*24*60*60*1000; // pergunta de novo depois de 6 meses

  function read(){
    try{
      const c=JSON.parse(localStorage.getItem(KEY));
      return c&&c.version===VERSION&&Date.now()-c.date<MAX_AGE?c:null;
    }catch(e){return null;}
  }
  function save(stats,ads){
    const c={version:VERSION,date:Date.now(),stats,ads};
    try{localStorage.setItem(KEY,JSON.stringify(c));}catch(e){}
    return c;
  }

  function loadGoogle(){
    if(window.gtag)return;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){dataLayer.push(arguments);};
    gtag('js',new Date());
    const s=document.createElement('script');
    s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=GTM-T6GMFTLF';
    document.head.appendChild(s);
  }
  function loadMeta(){
    if(window.fbq)return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init','29541914128737626');
    fbq('track','PageView');
  }
  function clearCookies(pattern){
    const host=location.hostname.replace(/^www\./,'');
    document.cookie.split('; ').map(c=>c.split('=')[0]).filter(n=>pattern.test(n)).forEach(n=>{
      ['','; domain='+host,'; domain=.'+host].forEach(d=>{document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+d;});
    });
  }
  function apply(c){
    const revoked=(!c.stats&&window.gtag)||(!c.ads&&window.fbq);
    if(!c.stats)clearCookies(/^_ga/);
    if(!c.ads)clearCookies(/^_fb/);
    if(revoked){location.reload();return;} // descarrega o que já estava rodando
    if(c.stats)loadGoogle();
    if(c.ads)loadMeta();
  }

  const box=document.createElement('section');
  box.className='consent';
  box.hidden=true;
  box.setAttribute('aria-label','Aviso de cookies');
  box.innerHTML=
    '<p><b>Podemos usar cookies?</b> Eles medem as visitas (Google) e os nossos anúncios (Meta). O site funciona igual se você recusar. <a href="privacidade.html#cookies">Saiba mais</a></p>'+
    '<div class="consent-options" id="consent-options" hidden>'+
      '<label><input type="checkbox" name="stats"> Estatísticas de visita (Google)</label>'+
      '<label><input type="checkbox" name="ads"> Medição de anúncios (Meta)</label>'+
      '<button type="button" class="consent-btn" data-consent="save">Salvar escolha</button>'+
    '</div>'+
    '<div class="consent-actions">'+
      '<button type="button" class="consent-btn" data-consent="reject">Recusar</button>'+
      '<button type="button" class="consent-btn" data-consent="accept">Aceitar</button>'+
      '<button type="button" class="consent-link" data-consent="options" aria-expanded="false" aria-controls="consent-options">Escolher</button>'+
    '</div>';
  document.body.appendChild(box);
  const options=box.querySelector('.consent-options');
  const toggle=box.querySelector('[data-consent="options"]');
  const stats=box.querySelector('[name="stats"]');
  const ads=box.querySelector('[name="ads"]');
  function showOptions(open){options.hidden=!open;toggle.setAttribute('aria-expanded',String(open));}

  box.addEventListener('click',e=>{
    const button=e.target.closest('[data-consent]');
    if(!button)return;
    const action=button.dataset.consent;
    if(action==='options'){showOptions(options.hidden);return;}
    box.hidden=true;
    if(action==='accept')apply(save(true,true));
    if(action==='reject')apply(save(false,false));
    if(action==='save')apply(save(stats.checked,ads.checked));
  });

  /* Links "Preferências de cookies" */
  document.querySelectorAll('[data-cookie-settings]').forEach(b=>b.addEventListener('click',()=>{
    const c=read();
    stats.checked=!!(c&&c.stats);ads.checked=!!(c&&c.ads);
    showOptions(true);box.hidden=false;stats.focus();
  }));

  const current=read();
  if(current)apply(current);else box.hidden=false;
})();
