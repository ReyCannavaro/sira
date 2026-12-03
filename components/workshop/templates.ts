export interface WorkshopTemplate {
  label: string
  html: string
  css: string
  js: string
}

export const WORKSHOP_TEMPLATES: Record<string, WorkshopTemplate> = {
  blank: {
    label: 'Blank',
    html: `<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8">\n  <title>Workshop</title>\n</head>\n<body>\n  \n</body>\n</html>`,
    css: `* {\n  margin: 0;\n  padding: 0;\n  box-sizing: border-box;\n}\n\nbody {\n  font-family: Arial, sans-serif;\n}`,
    js: `// Tulis JavaScript kamu di sini\nconsole.log('Halo dari Workshop!');`,
  },
  hello: {
    label: 'Hello World',
    html: `<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8">\n  <title>Hello World</title>\n</head>\n<body>\n  <div class="container">\n    <h1>Halo, Dunia!</h1>\n    <p>Selamat datang di Workshop SIRA.</p>\n    <button id="btn">Klik Aku</button>\n  </div>\n</body>\n</html>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }\n\nbody {\n  font-family: Arial, sans-serif;\n  background: #0f172a;\n  color: #f8fafc;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 100vh;\n}\n\n.container { text-align: center; padding: 40px; }\n\nh1 { font-size: 2rem; color: #2dd4bf; margin-bottom: 12px; }\n\nbutton {\n  margin-top: 20px;\n  padding: 10px 24px;\n  background: #2dd4bf;\n  color: #080a0c;\n  border: none;\n  border-radius: 8px;\n  font-size: 14px;\n  font-weight: 700;\n  cursor: pointer;\n}`,
    js: `document.getElementById('btn').addEventListener('click', function() {\n  alert('Kamu mengklik tombolnya!');\n  console.log('Tombol diklik!');\n});`,
  },
  counter: {
    label: 'Counter',
    html: `<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8">\n  <title>Counter</title>\n</head>\n<body>\n  <div class="counter">\n    <h2>Counter</h2>\n    <div id="count">0</div>\n    <div class="btns">\n      <button id="dec">-</button>\n      <button id="reset">Reset</button>\n      <button id="inc">+</button>\n    </div>\n  </div>\n</body>\n</html>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }\nbody { background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: monospace; }\n.counter { text-align: center; }\nh2 { color: #94a3b8; font-size: 14px; letter-spacing: .1em; margin-bottom: 16px; }\n#count { font-size: 72px; font-weight: 800; color: #2dd4bf; margin-bottom: 24px; }\n.btns { display: flex; gap: 12px; justify-content: center; }\nbutton { width: 48px; height: 48px; border-radius: 50%; border: 2px solid #2dd4bf; background: transparent; color: #2dd4bf; font-size: 20px; cursor: pointer; }\n#reset { width: auto; padding: 0 16px; border-radius: 24px; font-size: 12px; }`,
    js: `let count = 0;\nconst el = document.getElementById('count');\ndocument.getElementById('inc').onclick   = () => { count++; el.textContent = count; };\ndocument.getElementById('dec').onclick   = () => { count--; el.textContent = count; };\ndocument.getElementById('reset').onclick = () => { count = 0; el.textContent = 0; };`,
  },
  calculator: {
    label: 'Kalkulator',
    html: `<!DOCTYPE html>\n<html lang="id">\n<head><meta charset="UTF-8"><title>Kalkulator</title></head>\n<body>\n<div class="calc">\n  <div id="display">0</div>\n  <div class="grid">\n    <button class="op" data-v="C">C</button><button class="op" data-v="+/-">+/-</button><button class="op" data-v="%">%</button><button class="act" data-v="/">/</button>\n    <button data-v="7">7</button><button data-v="8">8</button><button data-v="9">9</button><button class="act" data-v="*">*</button>\n    <button data-v="4">4</button><button data-v="5">5</button><button data-v="6">6</button><button class="act" data-v="-">-</button>\n    <button data-v="1">1</button><button data-v="2">2</button><button data-v="3">3</button><button class="act" data-v="+">+</button>\n    <button class="wide" data-v="0">0</button><button data-v=".">.</button><button class="act" data-v="=">=</button>\n  </div>\n</div>\n</body></html>`,
    css: `* { margin:0; padding:0; box-sizing:border-box; }\nbody { background:#1a1a2e; display:flex; justify-content:center; align-items:center; min-height:100vh; font-family:Arial; }\n.calc { background:#16213e; border-radius:20px; padding:20px; width:280px; }\n#display { background:#0f3460; color:#e94560; text-align:right; padding:20px 16px; border-radius:12px; font-size:32px; margin-bottom:16px; min-height:68px; word-break:break-all; }\n.grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }\nbutton { padding:16px; border:none; border-radius:12px; background:#1a1a2e; color:#e2e8f0; font-size:16px; cursor:pointer; }\nbutton.act { background:#e94560; color:#fff; }\nbutton.op { background:#0f3460; }\nbutton.wide { grid-column:span 2; text-align:left; padding-left:24px; }\nbutton:active { opacity:.7; }`,
    js: `let expr='';\nconst disp=document.getElementById('display');\nfunction update(v){disp.textContent=v||'0';}\ndocument.querySelectorAll('button').forEach(btn=>{\n  btn.onclick=()=>{\n    const v=btn.dataset.v;\n    if(v==='C'){expr='';update('0');}\n    else if(v==='='){try{const r=eval(expr);update(r);expr=String(r);}catch{update('Error');expr='';}}\n    else if(v==='+/-'){try{expr=String(eval(expr)*-1);update(expr);}catch{}}\n    else if(v==='%'){try{expr=String(eval(expr)/100);update(expr);}catch{}}\n    else{expr+=v;update(expr);}\n  };\n});`,
  },
}
