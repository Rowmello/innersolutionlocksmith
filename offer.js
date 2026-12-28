/* $25 OFF EMAIL BOX
   Slides in once for first-time visitors. It never covers the Call buttons, and it isn't a pop-over that blocks the page,
   so someone who is locked out can ignore it and call.
   See it again any time with ?preview=offer. Sign-ups there are real once FORM_URL is filled in.
   If this changes what we collect or where it goes, update "Our email list" in privacy.html too. */
(function(){
'use strict';

/* ---------- Settings you may want to change ---------- */
var FORM_URL='https://77977cb9.sibforms.com/serve/MUIFANBQf8Pf7eQdDv80sxkPr5vEThSTkON1_TGfatmIHgmkcbXX2wWPMbujKYhdukp2GvWCPqv8nY8OgViIT6YkvAdzS2xmXhZvtNGhkd-eXO-XUZHk95_o2yFbM1OtEVj_uJWUmyPAYHY67GD64EpFzLIDBszVSFLA_U8vshi56kaN0hAP4Xa-lboiZBPWp993NRCeLbEcLKftzA=='; // Brevo sign-up form address. Empty = box is off for customers
var AMOUNT='$25';
var GOOD_FOR='Good on re-keys, keypad installs, and our Airbnb and Whole Home packages.';
var TERMS='New customers only, one per household. Not for lockouts or small jobs. Can\'t be combined with other deals.';
var WAIT_SECONDS=4;   // how long after the page opens

var preview=/[?&]preview=offer\b/.test(location.search), KEY='offer-seen', box;
if(!FORM_URL&&!preview)return;

// Some private browsing modes block storage. Then the box may simply show again next time.
function seen(){try{return !!localStorage.getItem(KEY)}catch(e){return false}}
function remember(){if(!preview)try{localStorage.setItem(KEY,'1')}catch(e){}}

function close(){remember();box.remove();document.removeEventListener('keydown',onKey)}
function onKey(e){if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close()}

// Resolves only when the email list says it saved the address.
function save(email){
  if(!FORM_URL)return Promise.resolve();
  var d=new FormData();
  d.append('EMAIL',email);d.append('email_address_check','');d.append('locale','en');
  return fetch(FORM_URL+(FORM_URL.indexOf('?')<0?'?':'&')+'isAjax=1',{method:'POST',body:d})
    .then(function(r){return r.json()})
    // When Brevo takes someone for a robot it drops the address but still says success, only without a message.
    .then(function(j){if(!j.success||!j.message)throw new Error('not saved')});
}

function show(){
  if(document.querySelector('dialog[open]')){setTimeout(show,5000);return} // booking window is open, so wait
  box=document.createElement('section');
  box.id='offer';
  box.setAttribute('aria-label',AMOUNT+' off your first service');
  box.innerHTML='<button type="button" class="x" aria-label="Close">×</button>'+
    '<div class="in"><h2>Get <span>'+AMOUNT+' off</span> your first service</h2>'+
    '<p>'+GOOD_FOR+'</p>'+
    '<form><label for="offer-email">Your email</label>'+
    '<div class="row"><input id="offer-email" type="email" required maxlength="254" autocomplete="email" inputmode="email" placeholder="you@example.com"><button class="go">Get '+AMOUNT+' off</button></div>'+
    '<input class="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'+
    '<p class="err" role="alert"></p>'+
    '<p><b>No coupon to wait for.</b> We save your '+AMOUNT+' off under your email. Just give us that email when you book.</p>'+
    '<small>'+TERMS+' By signing up, you agree that we may email you about our services and deals now and then. Unsubscribe any time. <a href="privacy.html#emails">Privacy</a></small></form></div>';
  document.body.appendChild(box);
  document.addEventListener('keydown',onKey);
  box.querySelector('.x').addEventListener('click',close);

  var form=box.querySelector('form'),btn=form.querySelector('.go'),err=form.querySelector('.err');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    if(form.querySelector('.trap').value)return; // only robots fill this in
    btn.disabled=true;btn.textContent='Saving...';err.textContent='';
    var email=form.querySelector('[type=email]').value.trim();
    save(email).then(function(){
      remember();
      box.querySelector('.in').innerHTML='<h2 tabindex="-1">You\'re all set. <span>'+AMOUNT+' off</span> is saved.</h2>'+
        '<p><b>We won\'t send a coupon by email or text.</b> Your '+AMOUNT+' off is saved under:</p><p class="saved"></p>'+
        '<p>Give us this email when you book or call, and we\'ll take '+AMOUNT+' off your price.</p>'+
        '<p><small>'+GOOD_FOR+' '+TERMS+'</small></p>'+
        (FORM_URL?'':'<p><b>Preview only. This email was not saved.</b></p>');
      box.querySelector('.saved').textContent=email;
      box.querySelector('h2').focus();
    }).catch(function(){
      btn.disabled=false;btn.textContent='Get '+AMOUNT+' off';
      err.textContent="That didn't go through. Please try again, or text us at 857-526-0748 to get your "+AMOUNT+' off.';
    });
  });
}

if(preview||!seen())setTimeout(show,WAIT_SECONDS*1000);
})();
