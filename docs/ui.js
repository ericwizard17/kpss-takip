'use strict';
const themeButton=$('themeButton');
function syncTheme(){
 const dark=document.documentElement.dataset.theme==='dark';
 themeButton.textContent=dark?'☀':'◐';
 themeButton.setAttribute('aria-label',dark?'Açık temayı aç':'Koyu temayı aç');
 themeButton.setAttribute('aria-pressed',String(dark));
}
themeButton.onclick=()=>{
 const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
 document.documentElement.dataset.theme=theme;
 try{localStorage.setItem('kpss-theme',theme)}catch{}
 syncTheme()
};
syncTheme();
$('profileButton').onclick=()=>{
 if($('profilePanel').classList.contains('hidden')){view='all';render()}
 $('profilePanel').scrollIntoView({block:'start',behavior:'smooth'});$('highScore').focus({preventScroll:true});
};
