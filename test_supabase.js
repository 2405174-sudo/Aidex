const url = 'https://fonbrczaaztsgzeskamz.supabase.co/rest/v1/knowledge_entries';
const key = 'sb_publishable_zhZ6Uczei0-dFH9Ykp-Ghw_-UtPyxKf';

fetch(url, {
  method: 'POST',
  headers: {
    'apikey': key,
    'Authorization': 'Bearer ' + key,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  },
  body: JSON.stringify({
    title: "Test Title",
    category: "Test",
    content: "Test Content",
    createdat: new Date().getTime()
  })
})
.then(r => r.json().then(data => ({status: r.status, data})))
.then(console.log)
.catch(console.error);
