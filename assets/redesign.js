/* Navigation, theme switch and Finland/Nepal identity details. */
(function(){
  "use strict";
  var header=document.querySelector(".top");
  if(!header)return;
  var wrap=header.querySelector(".wrap");
  var nav=header.querySelector("nav");
  var lang=header.querySelector(".lang");
  if(!wrap||!nav)return;

  var controls=document.createElement("div");
  controls.className="rb-controls";
  controls.innerHTML='<div class="rb-flags" aria-label="Finland and Nepal"><span aria-hidden="true">🇫🇮</span><span aria-hidden="true">🇳🇵</span></div><button class="rb-icon-btn" type="button" aria-label="Switch colour theme" title="Switch colour theme">◐</button><button class="rb-menu-btn" type="button" aria-expanded="false" aria-label="Open navigation">☰</button>';
  wrap.appendChild(controls);

  var themeButton=controls.querySelector(".rb-icon-btn");
  var menuButton=controls.querySelector(".rb-menu-btn");
  var stored=null;
  try{stored=localStorage.getItem("rb-theme")}catch(e){}
  var prefersDark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;
  function setTheme(mode){
    document.body.classList.toggle("rb-dark",mode==="dark");
    themeButton.textContent=mode==="dark"?"☀":"◐";
    themeButton.setAttribute("aria-label",mode==="dark"?"Switch to light theme":"Switch to dark theme");
    var meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.setAttribute("content",mode==="dark"?"#171713":"#f8f1df");
  }
  setTheme(stored||(prefersDark?"dark":"light"));
  themeButton.addEventListener("click",function(){
    var next=document.body.classList.contains("rb-dark")?"light":"dark";
    setTheme(next);
    try{localStorage.setItem("rb-theme",next)}catch(e){}
  });

  menuButton.addEventListener("click",function(){
    var open=header.classList.toggle("rb-open");
    menuButton.setAttribute("aria-expanded",String(open));
    menuButton.setAttribute("aria-label",open?"Close navigation":"Open navigation");
    menuButton.textContent=open?"×":"☰";
  });
  nav.addEventListener("click",function(e){
    if(e.target.closest("a")){
      header.classList.remove("rb-open");
      menuButton.setAttribute("aria-expanded","false");
      menuButton.setAttribute("aria-label","Open navigation");
      menuButton.textContent="☰";
    }
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&header.classList.contains("rb-open")){
      header.classList.remove("rb-open");
      menuButton.setAttribute("aria-expanded","false");
      menuButton.textContent="☰";
      menuButton.focus();
    }
  });
})();