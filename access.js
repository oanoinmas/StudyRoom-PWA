// 秘密キーは URL フラグメントから取得し、この端末だけに保存します。
let studyRoomKey = '';
async function requestStudyRoom(body) {
  const url = window.STUDY_ROOM_API_URL || '';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url))
    throw Error('config.js に GAS の /exec URL を設定してください。');
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 35000);
  try {
    const response = await fetch(url, {method:'POST', redirect:'follow',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({...body,accessKey:studyRoomKey}), signal:controller.signal});
    if (!response.ok) throw Error('GAS との通信に失敗しました。');
    const result = await response.json();
    if (!result.ok) throw Error(result.error || 'GAS エラー');
    return result;
  } finally { clearTimeout(timeout); }
}
function keyFromLink(value) {
  try {
    const fragment = value.startsWith('http') ? new URL(value).hash : value;
    return new URLSearchParams(fragment.replace(/^#/,'')).get('key') || '';
  } catch(e) { return ''; }
}
async function openStudyRoom() {
  const fromUrl = keyFromLink(location.hash);
  let saved = '';
  try { saved = localStorage.getItem('studyroom-access-key') || ''; } catch(e) {}
  studyRoomKey = fromUrl || saved;
  if (!/^[a-f0-9]{64}$/.test(studyRoomKey)) throw Error('限定 URL を入力してください。');
  const result = await requestStudyRoom({action:'state'});
  try { localStorage.setItem('studyroom-access-key',studyRoomKey); } catch(e) {}
  if (fromUrl) history.replaceState(null,'',location.pathname+location.search);
  return result;
}
function showStudyRoomLogin(message) {
  if (document.getElementById('loginPanel')) return;
  const panel=document.createElement('section');
  panel.id='loginPanel';panel.className='panel';panel.style.cssText='max-width:520px;margin:24px auto;padding:20px';
  const title=document.createElement('h2');title.textContent='Study Room';
  const error=document.createElement('p');error.className='error';error.textContent=message==='AUTH_REQUIRED'?'限定 URL が無効です。':message;
  const form=document.createElement('form'), input=document.createElement('input'), button=document.createElement('button');
  input.type='password';input.placeholder='限定 URL';input.setAttribute('aria-label','限定 URL');input.style.cssText='width:100%;padding:12px;margin:12px 0';
  button.className='primary';button.textContent='開く';
  form.append(input,button);panel.append(title,error,form);document.body.append(panel);
  form.onsubmit=e=>{
    e.preventDefault();const key=keyFromLink(input.value.trim());
    if(!/^[a-f0-9]{64}$/.test(key)){error.textContent='限定 URL を確認してください。';return}
    location.href=location.pathname+'#key='+key;location.reload();
  };
}
if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
