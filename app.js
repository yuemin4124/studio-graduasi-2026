'use strict';
const $ = id => document.getElementById(id);
const video = $('video'), canvas = $('canvas'), ctx = canvas.getContext('2d',{alpha:false});
const soft = document.createElement('canvas'), softCtx = soft.getContext('2d');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
const windows = {potret:[58,587,964,838],landskap:[116,289,1689,608]};
let color = 'biru', shape, frame, source, front = true, mirror = true;
let stage = 'home', version = 0, raf = 0, counting = false, saved, installedPrompt;
try {if(localStorage.warna==='merah') color='merah'} catch {}
function theme(c) {
  color=c; document.body.classList.toggle('merah',c==='merah');
  document.querySelector('meta[name="theme-color"]').content=c==='merah'?'#54182b':'#153b60';
  try {localStorage.warna=c} catch {}
  for(const b of document.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed',b.dataset.color===c);
  for(const b of document.querySelectorAll('[data-frame]')) b.querySelector('img').src='frames/'+c+'-'+b.dataset.frame+'.png';
}
theme(color);
document.querySelectorAll('[data-color]').forEach(b => b.onclick=()=>theme(b.dataset.color));
document.querySelectorAll('[data-frame]').forEach(b => b.onclick=()=>enter(b.dataset.frame));
function clearSource() {
  cancelAnimationFrame(raf);
  video.srcObject?.getTracks().forEach(t=>t.stop());
  video.srcObject=null; source=null;
}
function clean() {
  version++; clearSource(); counting=false; $('count').textContent=''; $('count').classList.remove('flash');
  $('file').value=''; $('msg').textContent=''; saved=null;
}
function buttons() {
  $('snap').disabled=!source || counting;
  $('switchCam').disabled=counting || !frame;
  $('gallery').disabled=counting || !frame;
  $('zoom').disabled=counting;
}
function draw() {
  if(!frame) return;
  ctx.fillStyle='#dce6eb';ctx.fillRect(0,0,canvas.width,canvas.height);
  const [x,y,w,h]=windows[shape];
  const sw=source?.videoWidth || source?.naturalWidth, sh=source?.videoHeight || source?.naturalHeight;
  if(sw && sh) {
    const fit=Math.min(w/sw,h/sh), fill=Math.max(w/sw,h/sh), z=Number($('zoom').value);
    const scale=z<=1 ? fit+(fill-fit)*z : fill*z;
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    if(source===video && mirror){ctx.translate(w,0);ctx.scale(-1,1)}
    if(z<1 && Math.abs(fit-fill)>0.00001){
      // Downsample then enlarge with interpolation, including on Safari without canvas filters.
      soft.width=22;soft.height=Math.max(2,Math.round(22*h/w));
      const cw=w/fill,ch=h/fill;
      softCtx.drawImage(source,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,soft.width,soft.height);
      ctx.imageSmoothingEnabled=true;ctx.drawImage(soft,0,0,w,h);
    }
    ctx.drawImage(source,(w-sw*scale)/2,(h-sh*scale)/2,sw*scale,sh*scale);ctx.restore();
  }
  ctx.drawImage(frame,0,0);
}
function live() {
  cancelAnimationFrame(raf);
  if(stage==='camera'){draw();if(source===video) raf=requestAnimationFrame(live)}
}
async function openCamera() {
  const ticket=++version; clearSource();buttons();draw();
  $('msg').textContent='Sedang membuka kamera…';
  let stream;
  try {
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:front?'user':'environment'},width:{ideal:1600},height:{ideal:1200},aspectRatio:{ideal:4/3},resizeMode:{ideal:'none'}}});
    if(ticket!==version){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream;await video.play();
    if(ticket!==version)return;
    source=video;const facing=stream.getVideoTracks()[0].getSettings().facingMode;
    mirror=facing?facing==='user':front;
    $('msg').textContent='';buttons();live();
  } catch {
    stream?.getTracks().forEach(t=>t.stop());
    if(ticket===version) $('msg').textContent='Kamera tidak tersedia. Benarkan akses kamera atau pilih foto daripada Galeri.';
  }
}
async function enter(s) {
  clean();const ticket=version;shape=s;stage='camera';frame=null;
  $('home').hidden=true;$('studio').hidden=false;$('cameraControls').hidden=false;$('resultControls').hidden=true;
  $('kind').textContent=(color+' · '+shape).toUpperCase();$('heading').textContent='Ambil foto';$('zoom').value=1;
  buttons();window.scrollTo(0,0);
  const img=new Image();img.src='frames/'+color+'-'+shape+'.png';
  try {await img.decode()} catch {if(ticket===version)$('msg').textContent='Bingkai gagal dimuatkan. Cuba buka semula aplikasi.';return}
  if(ticket!==version)return;
  frame=img;canvas.width=img.width;canvas.height=img.height;draw();await openCamera();
}
$('zoom').oninput=()=>{if(stage==='camera')draw()};
$('back').onclick=()=>{clean();stage='home';$('studio').hidden=true;$('home').hidden=false};
$('switchCam').onclick=()=>{front=!front;void openCamera()};
$('again').onclick=()=>enter(shape);
$('gallery').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  const ticket=++version,url=URL.createObjectURL(file),img=new Image();img.src=url;
  try {
    await img.decode();if(ticket!==version)return;
    clearSource();source=img;$('zoom').value=1;$('msg').textContent='Laraskan zum, kemudian tekan Ambil foto.';buttons();draw();
  } catch {if(ticket===version)$('msg').textContent='Foto ini gagal dibuka. Pilih gambar JPEG atau PNG.'}
  finally{URL.revokeObjectURL(url);$('file').value=''}
};
function filename(d) {
  const pad=(n,len=2)=>String(n).padStart(len,'0');
  return 'SJKCYM2026_'+color+'_'+shape+'_'+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'_'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())+pad(d.getMilliseconds(),3)+'.jpg';
}
$('snap').onclick=async()=>{
  if(counting || !source)return;
  counting=true;buttons();const ticket=version;
  for(let n=3;n>0;n--){$('count').textContent=n;await new Promise(r=>setTimeout(r,1000));if(ticket!==version)return}
  draw();stage='result';cancelAnimationFrame(raf);$('count').textContent='';$('count').classList.add('flash');
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.94));if(ticket!==version)return;
  if(!blob){stage='camera';counting=false;buttons();live();$('msg').textContent='Foto gagal dihasilkan. Cuba lagi.';return}
  clearSource();saved=new File([blob],filename(new Date()),{type:'image/jpeg'});
  $('heading').textContent='Foto anda';$('cameraControls').hidden=true;$('resultControls').hidden=false;
  $('save').textContent=ios?'Simpan ke Foto':'Muat Turun';
  $('msg').textContent=ios?'Dalam menu kongsi, pilih Simpan Imej untuk menyimpan foto.':'';
  try {await uploads.add({id:crypto.randomUUID(),name:saved.name,blob})}
  catch {$('queueStatus').textContent='Storan peranti tidak tersedia. Simpan salinan foto sekarang.'}
};
$('save').onclick=async()=>{
  if(!saved)return;
  if(ios && navigator.canShare?.({files:[saved]})) {
    try{await navigator.share({files:[saved]});return}
    catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a'),url=URL.createObjectURL(saved);a.href=url;
  if(ios){a.target='_blank';$('msg').textContent='Tekan lama pada imej dan pilih Simpan ke Foto.'}
  else a.download=saved.name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
};
function installed(){return matchMedia('(display-mode: standalone)').matches || navigator.standalone}
$('install').hidden=ios || installed();
if(ios && !installed())$('installTip').textContent='Untuk memasang pada iPhone, buka dalam Safari, tekan Kongsi dan pilih Tambah ke Skrin Utama.';
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installedPrompt=e});
$('install').onclick=async()=>{
  if(installedPrompt){await installedPrompt.prompt();await installedPrompt.userChoice;installedPrompt=null}
  else $('installTip').textContent='Buka menu pelayar Chrome atau Edge, kemudian pilih pilihan untuk memasang aplikasi atau menambahkannya ke skrin utama.';
};
addEventListener('appinstalled',()=>{$('install').hidden=true;$('installTip').textContent='Aplikasi telah dipasang.'});
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offlineReady').textContent='Sedia digunakan di luar talian.'}).catch(()=>{$('offlineReady').textContent='Buka semula dalam talian untuk menyediakan mod luar talian.'});
