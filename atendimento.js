/* Atendimento automático: 3 perguntas, faixa de preço e contato. Nada é enviado antes do botão final. */
(function(){
  const WHATSAPP='5521991959786';
  /* Mesmo robô do formulário da página inicial (script.js). */
  const LEAD_ENDPOINT='https://script.google.com/macros/s/AKfycbyd4Xm0IH6V9zHuuGNPm8uP1HRCuhP6Of4Wme7WrP-dqo0DYhBcNsaIWkZWXRZbjIZM2Q/exec';
  const OTHER='Outro / preciso de orientação';
  const REVIEW='Revisar o seguro que já tenho';

  /* texto do botão → opção que o robô do cadastro aceita */
  const NEEDS={
    'Minha família':'Seguro de vida',
    'Minha renda':'Proteção de renda',
    'Carro ou moto':OTHER,
    'Saúde':OTHER,
    'Minha casa':'Seguro residencial',
    'Minha empresa':'Seguro empresarial',
    'Meu trabalho (responsabilidade civil)':'Responsabilidade civil',
    'Outra coisa ou não sei':OTHER
  };
  const OWN='Já tenho um seguro';

  /* Palavra do anúncio no link: atendimento.html?p=valor */
  const OPENINGS={
    valor:'Olá! Você quer ver um valor. Para ele fazer sentido, primeiro preciso entender o seu caso.',
    simular:'Olá! Vamos preparar a sua simulação. Para ela fazer sentido, primeiro preciso entender o seu caso.',
    filho:'Olá! Você quer cuidar do futuro de quem depende de você. Vamos começar pelo que já existe hoje.',
    revisao:'Olá! Vamos olhar o seguro que você já tem, com calma.'
  };
  const param=(new URLSearchParams(location.search).get('p')||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const word=Object.hasOwn(OPENINGS,param)?param:'';
  const review=word==='revisao';

  const answers={};
  if(word==='filho')answers.need='Minha família';
  if(review)answers.today=OWN;

  const STEPS=[
    {key:'need',label:review?'Quer revisar':'Quer proteger',ask:()=>review?'Qual seguro você quer revisar?':'O que você quer proteger?',options:Object.keys(NEEDS)},
    {key:'today',label:'O que tem hoje',ask:()=>word==='filho'?'O que você já tem hoje para proteger a sua família?':'O que você já tem hoje para isso?',options:['Ainda não tenho nada',OWN,'Tenho pela empresa onde trabalho','Não sei dizer']},
    {key:'expires',label:'Vencimento',when:()=>answers.today===OWN,ask:()=>'Quando ele vence?',options:['Já venceu','Neste mês','Nos próximos 3 meses','Mais para a frente','Não sei']},
    {key:'must',label:'Não pode faltar',ask:()=>'O que não pode faltar nesse seguro?',options:['Caber no meu mês','Cobertura bem completa','Ter com quem falar quando eu precisar','Ainda não sei'],
      input:{label:'Ou escreva do seu jeito. Não coloque informações de saúde nem documentos.',max:240,area:true}},
    {key:'range',label:'Valor por mês',ask:()=>'Quanto você imagina investir por mês? É só uma ideia, o valor real depende da análise da seguradora.',options:['Até R$ 100','De R$ 100 a R$ 300','De R$ 300 a R$ 600','Acima de R$ 600','Ainda não sei']},
    {key:'name',label:'Nome',ask:()=>'Obrigado. Como você se chama?',input:{label:'Seu nome',max:100,autocomplete:'name'}},
    {key:'phone',label:'WhatsApp',ask:()=>'Qual é o seu WhatsApp, com DDD?',input:{label:'WhatsApp com DDD',max:20,type:'tel',autocomplete:'tel-national',error:'Informe um telefone válido com DDD, como (21) 99999-9999.',valid:validBrazilianPhone}},
    {key:'city',label:'Cidade e estado',ask:()=>'Em qual cidade e estado você mora?',input:{label:'Cidade e estado',max:100,autocomplete:'address-level2'}}
  ];
  const preset=Object.keys(answers);

  const log=document.querySelector('#chat-log');
  const reply=document.querySelector('#chat-reply');

  function validBrazilianPhone(value){
    const digits=value.replace(/\D/g,'');
    const national=(digits.length===12||digits.length===13)&&digits.startsWith('55')?digits.slice(2):digits;
    return /^[1-9]{2}(?:[2-5]\d{7}|9\d{8})$/.test(national);
  }
  function el(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function say(who,text){log.appendChild(el('div','bubble '+who,text));}
  function active(){return STEPS.filter(s=>!s.when||s.when());}
  function asked(){return active().filter(s=>!preset.includes(s.key));}

  function render(moveFocus){
    log.replaceChildren();
    reply.replaceChildren();
    say('bot',OPENINGS[word]||'Olá! Sou o atendimento automático da Essencial. Primeiro o diagnóstico, produto depois.');
    say('bot','São poucas perguntas. Depois o Guilherme, nosso corretor, continua com você no WhatsApp.');
    let current=null;
    for(const step of asked()){
      say('bot',step.ask());
      if(answers[step.key]===undefined){current=step;break;}
      say('me',answers[step.key]);
    }
    if(current)renderStep(current);else renderSummary();
    if(asked().some(s=>answers[s.key]!==undefined)){
      const back=el('button','chat-back','Voltar uma pergunta');
      back.type='button';
      back.addEventListener('click',goBack);
      reply.appendChild(back);
    }
    if(moveFocus){
      const target=reply.querySelector('.chat-options')?reply.querySelector('button'):reply.querySelector('input,textarea,button');
      target.focus({preventScroll:true});
      reply.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }
  function goBack(){
    const done=asked().filter(s=>answers[s.key]!==undefined);
    delete answers[done[done.length-1].key];
    render(true);
  }
  function answer(step,value){
    answers[step.key]=value;
    render(true);
  }

  function renderStep(step){
    if(step.options){
      const group=el('div','chat-options');
      step.options.forEach(option=>{
        const button=el('button','chat-option',option);
        button.type='button';
        button.addEventListener('click',()=>answer(step,option));
        group.appendChild(button);
      });
      reply.appendChild(group);
    }
    if(!step.input)return;
    const {label,max,area,type,autocomplete,error,valid}=step.input;
    const form=el('form','chat-form');
    form.noValidate=true;
    const caption=el('label','',label);
    caption.htmlFor='chat-field';
    const field=el(area?'textarea':'input');
    field.id='chat-field';
    field.maxLength=max;
    if(type)field.type=type;
    if(autocomplete)field.autocomplete=autocomplete;
    field.setAttribute('aria-describedby','chat-error');
    const warning=el('p','chat-error');
    warning.id='chat-error';
    warning.setAttribute('role','alert');
    form.append(caption,field,el('button','btn btn-small','Continuar'),warning);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const value=field.value.replace(/\s+/g,' ').trim();
      if(!value||(valid&&!valid(value))){
        warning.textContent=error||'Escreva a sua resposta para continuar.';
        field.setAttribute('aria-invalid','true');
        field.focus();
        return;
      }
      answer(step,value);
    });
    reply.appendChild(form);
  }

  function lead(){
    const contact=['name','phone','city'];
    const lines=active().filter(s=>!contact.includes(s.key)).map(s=>s.label+': '+answers[s.key]);
    return {
      insurance:review?REVIEW:NEEDS[answers.need],
      name:answers.name,phone:answers.phone,city:answers.city,
      details:['Atendimento automático'+(word?' (palavra '+word.toUpperCase()+')':''),...lines].join('\n'),
      site:document.querySelector('#chat-site').value,
      lines
    };
  }
  function whatsappUrl(data){
    const text=['Olá, Essencial! Respondi ao atendimento automático.','',...data.lines,'','Nome: '+data.name,'WhatsApp: '+data.phone,'Cidade e estado: '+data.city].join('\n');
    return 'https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(text);
  }

  function renderSummary(){
    say('bot','Pronto, '+answers.name.split(' ')[0]+'. Confira o resumo e toque no botão para continuar no WhatsApp.');
    const box=el('div','chat-summary');
    const list=el('dl');
    active().forEach(step=>{
      const row=el('div');
      row.append(el('dt','',step.label),el('dd','',answers[step.key]));
      list.appendChild(row);
    });
    const send=el('button','btn btn-block','Continuar no WhatsApp');
    send.type='button';
    send.addEventListener('click',()=>finish(send));
    const note=el('p','note','Ao continuar, guardamos estas respostas para preparar o seu atendimento e falar com você, mesmo que a mensagem do WhatsApp não seja enviada. ');
    const policy=el('a','','Política de Privacidade');
    policy.href='privacidade.html';policy.target='_blank';
    note.append(policy,'.');
    box.append(list,send,note);
    reply.appendChild(box);
  }

  function finish(button){
    button.disabled=true;
    const data=lead();
    const url=whatsappUrl(data);
    if(window.fbq)fbq('track','Lead',{content_name:data.insurance});
    if(window.gtag)gtag('event','generate_lead',{seguro:data.insurance});
    saveLead(data);
    const done=el('div','chat-summary');
    done.setAttribute('role','status');
    const text=el('p','','Estamos abrindo o WhatsApp com o seu resumo. É só tocar em enviar por lá. Se não abriu, ');
    const link=el('a','','toque aqui');
    link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    text.append(link,'.');
    done.appendChild(text);
    reply.replaceChildren(done);
    setTimeout(()=>location.assign(url),400);
  }
  /* Guarda o lead no Notion da Essencial. Se falhar, o WhatsApp abre do mesmo jeito. */
  function saveLead({lines,...data}){
    try{fetch(LEAD_ENDPOINT,{method:'POST',mode:'no-cors',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data)}).catch(()=>{});}catch(e){}
  }

  document.querySelector('[data-direct]').addEventListener('click',()=>{
    if(window.fbq)fbq('track','Contact');
    if(window.gtag)gtag('event','clique_whatsapp');
  });
  render(false);
})();
