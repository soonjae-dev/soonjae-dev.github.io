(() => {
  'use strict';
  const owner = 'soonjae-dev';
  const repo = '/repos/' + owner + '/' + owner + '.github.io';
  const galleryFile = 'gallery-data.json';
  const $ = id => document.getElementById(id);
  let token = '', head = '', baseTree = '', front = '', page = '', dirty = false, busy = false;
  let photos = [];
  function status(message) { $('status').textContent = message; }
  function lock(on) {
    busy = on;
    for (const control of document.querySelectorAll('button,input,textarea,select')) control.disabled = on;
  }
  function cleanup() {
    for (const p of photos) if (p.preview) URL.revokeObjectURL(p.preview);
    photos = [];
  }
  function logout() {
    token = ''; dirty = false; head = ''; page = ''; front = '';
    cleanup(); $('body').value = ''; $('photos').replaceChildren(); $('files').value = ''; $('token').value = '';
    $('receipt').hidden = true; $('login').hidden = false; $('workspace').hidden = true;
  }
  async function api(path, method = 'GET', data) {
    const response = await fetch('https://api.github.com' + path, {
      method, cache:'no-store', credentials:'omit', redirect:'error',
      headers:{Authorization:'Bearer ' + token, Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:data === undefined ? undefined : JSON.stringify(data)
    });
    if (response.ok) return response.json();
    if (response.status === 401) throw Error('토큰이 만료되었거나 올바르지 않습니다.');
    if (response.status === 403) throw Error('저장소 권한 또는 GitHub 요청 한도를 확인해 주세요.');
    if (response.status === 409 || response.status === 422) throw Error('저장소가 변경되었거나 게시가 거부됐습니다. 작성한 내용을 복사한 후 최신 버전을 다시 열어 주세요.');
    throw Error('GitHub 요청에 실패했습니다 (' + response.status + ').');
  }
  const gh = (path, method, data) => api(repo + path, method, data);
  async function loadPage(target) {
    const ref = await gh('/git/ref/heads/main');
    const sha = ref.object.sha;
    const [commit, file] = await Promise.all([gh('/git/commits/' + sha), gh('/contents/' + target + '?ref=' + sha)]);
    const content = new TextDecoder().decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0)));
    const gallery = target === galleryFile;
    let body = '', header = '', items = [];
    if (gallery) items = JSON.parse(content);
    else {
      const match = content.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
      if (!match) throw Error('페이지 앞부분의 Quarto 설정을 읽을 수 없습니다.');
      header = match[0]; body = content.slice(header.length);
    }
    cleanup(); head = sha; baseTree = commit.tree.sha; page = target; front = header; dirty = false;
    photos = items; $('body').value = body; $('files').value = '';
    $('gallery').hidden = !gallery; $('prose').hidden = gallery;
    if (gallery) drawPhotos();
  }
  $('login').onsubmit = async event => {
    event.preventDefault(); if (busy) return;
    token = $('token').value.trim(); $('token').value = ''; lock(true); status('GitHub 계정을 확인하는 중입니다.');
    try {
      const user = await api('/user');
      if (user.login !== owner) throw Error('이 사이트의 소유자만 편집할 수 있습니다.');
      const repository = await gh('');
      if (!repository.permissions?.admin) throw Error('저장소 관리자 권한이 필요합니다.');
      await loadPage($('page').value);
      $('login').hidden = true; $('workspace').hidden = false; status('관리자로 로그인했습니다.');
    } catch (error) { logout(); status(error.message); } finally { lock(false); }
  };
  $('logout').onclick = () => { if (dirty && !confirm('저장하지 않은 수정을 닫을까요?')) return; logout(); status('로그아웃했습니다.'); };
  $('page').onchange = async () => {
    const target = $('page').value;
    if (dirty && !confirm('저장하지 않은 수정을 닫고 페이지를 바꿀까요?')) { $('page').value = page; return; }
    lock(true);
    try { await loadPage(target); status(''); $('receipt').hidden = true; }
    catch (error) { $('page').value = page; status(error.message); } finally { lock(false); }
  };
  $('body').oninput = () => {dirty = true;};
  function drawPhotos() {
    const box = $('photos'); box.replaceChildren();
    for (const [index, photo] of photos.entries()) {
      const frame = document.createElement('div'); frame.className = 'photo';
      const img = document.createElement('img'); img.src = photo.preview || photo.src; img.alt = photo.description || '';
      frame.append(img);
      for (const [property, label] of [['caption','사진 문구'],['description','사진 설명 (대체 텍스트)']]) {
        const wrapper = document.createElement('label'); wrapper.textContent = label + ' ' + (index + 1);
        const input = document.createElement('input'); input.value = photo[property] || '';
        input.oninput = () => {photo[property] = input.value; dirty = true;};
        wrapper.append(input); frame.append(wrapper);
      }
      box.append(frame);
    }
  }
  async function preparePhoto(file) {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('JPEG, PNG, WebP 사진을 선택해 주세요.');
    const img = await createImageBitmap(file);
    const factor = Math.min(1, 1800 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1,Math.round(img.width*factor)); canvas.height = Math.max(1,Math.round(img.height*factor));
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0,canvas.width,canvas.height); img.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',.86));
    if (!blob) throw Error('사진을 변환하지 못했습니다.');
    return {src:'photos/' + crypto.randomUUID() + '.jpg',caption:'',description:'',blob,preview:URL.createObjectURL(blob)};
  }
  $('files').onchange = async () => {
    lock(true);
    try {
      for (const file of $('files').files) { photos.push(await preparePhoto(file)); dirty = true; }
      status('사진 문구를 입력한 뒤 저장하세요.');
    } catch (error) {status(error.message);} finally { $('files').value = ''; drawPhotos(); lock(false); }
  };
  function base64(blob) {
    return new Promise((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.onerror = reject; reader.readAsDataURL(blob); });
  }
  $('publish').onclick = async () => {
    if (!dirty || busy) { status('저장할 변경 사항이 없습니다.'); return; }
    lock(true); status('GitHub에 저장하고 있습니다.'); $('receipt').hidden = true;
    try {
      const ref = await gh('/git/ref/heads/main');
      if (ref.object.sha !== head) throw Error('다른 변경 사항이 먼저 저장됐습니다. 입력한 내용을 복사한 뒤 페이지를 다시 열어 주세요.');
      const tree = [];
      let content = front + $('body').value;
      if (page === galleryFile) {
        for (const photo of photos.filter(p => p.blob)) {
          const file = await gh('/git/blobs','POST',{encoding:'base64',content:await base64(photo.blob)});
          tree.push({path:photo.src,mode:'100644',type:'blob',sha:file.sha});
        }
        content = JSON.stringify(photos.map(({src,caption,description}) => ({src,caption,description})),null,2) + '\n';
      }
      tree.push({path:page,mode:'100644',type:'blob',content});
      const nextTree = await gh('/git/trees','POST',{base_tree:baseTree,tree});
      const commit = await gh('/git/commits','POST',{message:'Update ' + page + ' from the portfolio editor',tree:nextTree.sha,parents:[head]});
      await gh('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
      head = commit.sha; baseTree = nextTree.sha; dirty = false;
      for (const p of photos) delete p.blob;
      $('receipt').href = 'https://github.com' + repo.slice(6) + '/commit/' + head; $('receipt').hidden = false;
      status('저장했습니다. 자동 배포가 끝나면 공개 페이지에 반영됩니다.');
    } catch (error) {status(error.message);} finally {lock(false);}
  };
  window.addEventListener('beforeunload', event => { if (dirty) {event.preventDefault(); event.returnValue = '';} });
  window.addEventListener('pagehide', logout);
})();
