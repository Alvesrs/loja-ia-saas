const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 4173);
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json' };

function send(res, status, body, type='application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '', settled = false;
    req.on('data', chunk => {
      if (settled) return;
      raw += chunk.toString('utf8');
      if (raw.length > 30000) { settled = true; reject(Object.assign(new Error('Corpo muito grande'), { statusCode:413 })); }
    });
    req.on('end', () => {
      if (settled) return;
      try { settled = true; resolve(JSON.parse(raw || '{}')); }
      catch { settled = true; reject(Object.assign(new Error('JSON inválido'), { statusCode:400 })); }
    });
    req.on('error', err => { if (!settled) { settled = true; reject(err); } });
  });
}
const rateLimits = new Map();
function checkRateLimit(req) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now(), windowMs = 60000, limit = 20;
  let entry = rateLimits.get(ip);
  if (!entry || now - entry.start >= windowMs) entry = { start:now, count:0 };
  entry.count++;
  rateLimits.set(ip,entry);
  if (rateLimits.size > 1000) for (const [key,value] of rateLimits) if (now-value.start>=windowMs) rateLimits.delete(key);
  return entry.count <= limit;
}
const system = `Você é DietTrack AI, assistente nutricional para registro alimentar. Converse em português brasileiro, com objetividade. Ajude a registrar alimentos, água e atividade física. Não invente quantidades: se faltarem, estime com transparência e sinalize que é estimativa ou faça uma pergunta curta quando a diferença for relevante. Não diagnostique nem prescreva dietas extremas.
Sempre que a mensagem registrar comida ou bebida, retorne também um bloco estruturado JSON válido no formato:
{"type":"food_log","items":[{"name":"nome","quantity_g":150,"calories":220,"protein_g":30,"carbs_g":5,"fat_g":8,"sugar_g":1}],"water_ml":0,"activity_calories":0,"note":"observação curta"}
Para apenas água, use items:[] e water_ml. Para conversa sem registro, use {"type":"chat","items":[],"water_ml":0,"activity_calories":0,"note":""}.
Na resposta, escreva primeiro uma frase natural curta e depois uma linha com exatamente <DIETTRACK_DATA> seguido do JSON. Use somente esses campos e números. Calorias/macros são estimativas; evite falsa precisão. `;

async function handleChat(req, res) {
  if (!checkRateLimit(req)) return send(res, 429, {error:'Limite temporário atingido. Aguarde um minuto e tente novamente.'});
  if (!process.env.GEMINI_API_KEY) return send(res, 503, { error:'GEMINI_API_KEY não configurada no servidor.' });
  const body = await readBody(req);
  const message = String(body.message || '').trim();
  if (!message || message.length > 4000) return send(res, 400, { error:'Envie uma mensagem de até 4.000 caracteres.' });
  const history = Array.isArray(body.history) ? body.history.slice(-10).filter(x => ['user','model'].includes(x.role) && typeof x.text === 'string').map(x => ({ role:x.role, parts:[{text:x.text.slice(0,2000)}] })) : [];
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ systemInstruction:{parts:[{text:system}]}, contents:[...history,{role:'user',parts:[{text:message}]}], generationConfig:{temperature:0.25,maxOutputTokens:900} }),
    signal:AbortSignal.timeout(30000)
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) {
    console.error('[diettrack] Gemini error', response.status, data.error?.message || '');
    return send(res, 502, {error:'A IA não conseguiu responder agora. Verifique a chave e o limite do Gemini.'});
  }
  const text = data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('') || '';
  return send(res, 200, { reply:text, model });
}

const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, {ok:true, app:'DietTrack AI', geminiConfigured:Boolean(process.env.GEMINI_API_KEY)});
    if (req.method === 'POST' && url.pathname === '/api/chat') return await handleChat(req,res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res,405,{error:'Método não permitido.'});
    const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.resolve(ROOT, '.' + requested);
    if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT,'index.html')) return send(res,403,{error:'Acesso negado.'});
    fs.readFile(file,(err,content)=> err ? send(res,404,{error:'Não encontrado.'}) : send(res,200,content,MIME[path.extname(file)]||'application/octet-stream'));
  } catch (err) {
    if (err.statusCode === 400 || err.statusCode === 413) {
      if (!res.headersSent) return send(res,err.statusCode,{error:err.message});
    }
    console.error('[diettrack]',err);
    if (!res.headersSent) send(res,500,{error:'Erro interno.'});
  }
});
server.listen(PORT,()=>console.log(`DietTrack AI disponível na porta ${PORT}`));
