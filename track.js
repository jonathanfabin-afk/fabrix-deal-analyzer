// Microsoft Clarity: heatmaps + session recordings. Dashboard: https://clarity.microsoft.com/projects/view/zseb2uw6mz
// Deal links (#d= #e= #s=) are not tracked: the whole deal sits in the URL, and Clarity sends the URL to its servers.
if (!/^#[des]=/.test(location.hash)) {
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "zseb2uw6mz");
// Opening the site once with ?me marks this browser as the owner's, so those visits can be filtered out.
(() => {
  let me = new URLSearchParams(location.search).has('me');
  try { if (me) localStorage.setItem('owner', 'true'); me = me || localStorage.getItem('owner') === 'true'; } catch {}
  clarity('set', 'visitor', me ? 'owner' : 'guest');
})();
}
