// js/anim.js
(() => {
  const textarea = document.getElementById("text");
  const overlay = document.getElementById("overlay");
  const sealBtn = document.getElementById("sealBtn");
  const clearBtn = document.getElementById("clearBtn");
  const toast = document.getElementById("toast");
  const holeEl = document.getElementById("hole");

  const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const rand = (a,b)=>a+Math.random()*(b-a);

  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add("is-show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(
      ()=>toast.classList.remove("is-show"),
      1600
    );
  }

  // textarea の折り返しを “だいたい” 再現して 1 文字ずつ座標化
  function layoutChars(text){
    overlay.innerHTML = "";

    const ta = textarea.getBoundingClientRect();
    const style = getComputedStyle(textarea);

    const paddingLeft = parseFloat(style.paddingLeft) || 0;
    const paddingTop  = parseFloat(style.paddingTop)  || 0;
    const paddingRight = parseFloat(style.paddingRight) || 0;

    const m = document.createElement("canvas").getContext("2d");
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    m.font = font;

    const maxW = ta.width - paddingLeft - paddingRight;
    const fontSize = parseFloat(style.fontSize) || 15;
    const lineH = parseFloat(style.lineHeight) || (fontSize * 1.8);

    let x = 0;
    let y = 0;
    const scrollY = textarea.scrollTop;
    const chars = [];

    for (let i = 0; i < text.length; i++){
      const ch = text[i];

      if (ch === "\n"){
        x = 0;
        y += lineH;
        continue;
      }

      const w = m.measureText(ch).width;
      if (x + w > maxW){
        x = 0;
        y += lineH;
      }

      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;

      const left = paddingLeft + x;
      const top  = paddingTop + y - scrollY;

      span.style.left = `${left}px`;
      span.style.top  = `${top}px`;
      span.style.font = `${style.fontSize}/${style.lineHeight} ${style.fontFamily}`;
      span.style.fontWeight = style.fontWeight;

      overlay.appendChild(span);
      chars.push({ el: span, left, top });

      x += w;
    }

    return chars;
  }

  function getHoleCenter(){
    const r = holeEl.getBoundingClientRect();
    return { x: r.left + r.width/2, y: r.top + r.height*0.55 };
  }

  async function sealAnimation(){
    const text = textarea.value;
    if (!text.trim()){
      textarea.focus();
      return;
    }

    sealBtn.disabled = true;
    clearBtn.disabled = true;

    const chars = layoutChars(text);

    textarea.style.opacity = "0";
    textarea.style.filter = "blur(2px)";

    holeEl.classList.add("is-open");
    await new Promise(r => setTimeout(r, 180));
    holeEl.classList.add("is-sucking");

    const center = getHoleCenter();
    const overlayRect = overlay.getBoundingClientRect();
    const hx = center.x - overlayRect.left;
    const hy = center.y - overlayRect.top;

    const animations = chars.map((c, idx) => {
      const dx = hx - c.left;
      const dy = hy - c.top;
      const dist = Math.hypot(dx, dy);

      const delay = idx * 10 + (Math.random()*140|0);
      const dur = clamp(980 + dist * 0.55, 980, 1850);

      return c.el.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${rand(-40,40)}px, ${rand(-30,30)}px) scale(0.7)`, opacity: 0.9 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.01)`, opacity: 0 }
        ],
        {
          duration: dur,
          delay,
          easing: "cubic-bezier(.15,.9,.1,1)",
          fill: "forwards"
        }
      );
    });

    await Promise.all(animations.map(a => a.finished.catch(()=>{})));

    overlay.innerHTML = "";
    textarea.style.opacity = "1";
    textarea.style.filter = "";

    holeEl.classList.remove("is-sucking");
    setTimeout(() => holeEl.classList.remove("is-open"), 220);

    sealBtn.disabled = false;
    clearBtn.disabled = false;
  }

  // ★ app.js から呼ばれる唯一の公開API
  window.playSinkSequence = async function(){
    await sealAnimation();
  };

})();
