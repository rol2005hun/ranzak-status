export default defineEventHandler((event) => {
  const script = `(function(){
  var targets = document.querySelectorAll('[data-ranzak-status]');
  if (!targets.length) return;
  var colors = { operational: '#16a34a', degraded: '#d97706', outage: '#dc2626', unknown: '#6b7280' };
  var labels = { operational: 'All systems operational', degraded: 'Some systems degraded', outage: 'Service outage', unknown: 'Status unknown' };
  fetch('https://status.ranzak.dev/api/status')
    .then(function(r){ return r.json(); })
    .then(function(data){
      var status = (data && data.overall) || 'unknown';
      var color = colors[status] || colors.unknown;
      var label = labels[status] || labels.unknown;
      targets.forEach(function(el){
        el.innerHTML = '';
        var link = document.createElement('a');
        link.href = 'https://status.ranzak.dev';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font-family:system-ui,sans-serif;font-size:12px;color:inherit;text-decoration:none;padding:4px 10px;border-radius:9999px;border:1px solid rgba(128,128,128,0.25);';
        var dot = document.createElement('span');
        dot.style.cssText = 'width:7px;height:7px;border-radius:9999px;background:' + color + ';display:inline-block;';
        var text = document.createElement('span');
        text.textContent = label;
        link.appendChild(dot);
        link.appendChild(text);
        el.appendChild(link);
      });
    })
    .catch(function(){});
})();`;

  setHeader(event, 'content-type', 'application/javascript; charset=utf-8');
  setHeader(event, 'cache-control', 'public, max-age=300');
  return script;
});
