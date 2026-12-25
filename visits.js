/* VISITOR COUNTER (GoatCounter)
   Counts page visits, plus taps on the Call, Text and Book buttons. See the numbers at https://innersolution.goatcounter.com
   Only the fixed names below are ever sent for a tap. Links in the booking window hold what the customer
   typed, so never send a link's address or text. If this changes, update "This website" in privacy.html too. */
(function(){
'use strict';
var waiting=[];

function tapName(a){
  var href=a.getAttribute('href')||'';
  if(a.closest('#bk')&&(a.closest('.send')||/^mailto:/.test(href)))return 'Tap: Send booking'; // last step of the booking window
  if(a.hasAttribute('data-book'))return 'Tap: Book';
  if(/^tel:/.test(href))return 'Tap: Call';
  if(/^sms:/.test(href))return 'Tap: Text';
}
function send(name){window.goatcounter.count({path:name,title:name,event:true})}

document.addEventListener('click',function(e){
  var a=e.target.closest('a'),name=a&&tapName(a);
  if(!name)return;
  if(window.goatcounter&&window.goatcounter.count)send(name);
  else waiting.push(name); // tapped before the counter finished loading
},true);

var s=document.createElement('script');
s.async=true;
s.src='https://gc.zgo.at/count.js';
s.setAttribute('data-goatcounter','https://innersolution.goatcounter.com/count');
s.onload=function(){waiting.splice(0).forEach(send)};
document.head.appendChild(s);
})();
