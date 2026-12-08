chrome.action.onClicked.addListener(tab => {
  let target = '';
  try { const u = new URL(tab.url || ''); if (['bearbotpro.com.br','www.bearbotpro.com.br'].includes(u.hostname) && u.protocol === 'https:') target = String(tab.id); } catch {}
  chrome.tabs.create({url:chrome.runtime.getURL('dashboard.html') + '?tab=' + target});
});
