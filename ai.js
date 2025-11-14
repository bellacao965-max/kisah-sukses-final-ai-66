const sendBtn = document.getElementById('sendBtn');
const userText = document.getElementById('userText');
const resultEl = document.getElementById('result');
const tempEl = document.getElementById('temp');

function sanitize(s){
  return String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function callAI(prompt, temperature){
  const body = { prompt: prompt, temperature: temperature, max_tokens: 400 };
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(body)
  });
  return res.json();
}

sendBtn.addEventListener('click', async function(){
  var text = userText.value.trim();
  if(!text){ resultEl.innerHTML = '<em>Masukkan teks dulu.</em>'; return; }
  sendBtn.disabled = true;
  resultEl.innerHTML = '<em>Menghubungi AI...</em>';
  try{
    var p = "Kamu adalah mentor yang membantu. Ringkas teks ini menjadi 3 pelajaran singkat, berikan 2 langkah aksi, dan satu kalimat motivasi. Teks: "" + text + """;
    var json = await callAI(p, parseFloat(tempEl.value));
    if(json.error) resultEl.innerHTML = '<strong>Error:</strong> ' + sanitize(json.error);
    else resultEl.innerHTML = '<pre>' + sanitize(json.text || JSON.stringify(json)) + '</pre>';
  }catch(err){
    console.error(err);
    resultEl.innerHTML = '<strong>Gagal:</strong> ' + sanitize(err.message || err);
  }finally{
    sendBtn.disabled = false;
  }
});