export const CSS = `
.hx{--g:#C8922A;--gl:#E5A83A;--paper:#F3E9D2;position:relative;color:var(--text,#F0EDE6);overflow-x:clip;font-family:'IBM Plex Sans',system-ui,sans-serif}
.hx *{box-sizing:border-box}
.hx a{color:inherit}
.hx-wrap{width:min(1180px,100%);margin:0 auto;padding:0 clamp(16px,4vw,32px)}
.hx-prog{position:fixed;top:0;left:0;right:0;height:3px;z-index:999;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#8A6320,#E5A83A,#fff3c8);box-shadow:0 0 12px rgba(229,168,58,.7)}
.hx-hero{position:relative;min-height:78vh;display:flex;align-items:flex-end;overflow:hidden;background:#09090B;isolation:isolate}
.hx-hero-img{position:absolute;inset:-4% -2%;width:104%;height:108%;object-fit:cover;object-position:50% 35%;transform:translate3d(0,var(--py,0),0) scale(1.06);animation:hxKen 30s ease-in-out infinite alternate;filter:saturate(1.05) contrast(1.04);z-index:-4}
.hx-hero.portrait .hx-hero-img{filter:blur(22px) brightness(.5) saturate(1.1);object-position:50% 30%}
@keyframes hxKen{from{transform:translate3d(0,var(--py,0),0) scale(1.06)}to{transform:translate3d(-1.5%,var(--py,0),0) scale(1.15)}}
.hx-hero-shade{position:absolute;inset:0;z-index:-3;background:linear-gradient(180deg,rgba(9,9,11,.4) 0%,rgba(9,9,11,.3) 30%,rgba(9,9,11,.86) 80%,#09090B 100%)}
.hx-embers{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.hx-hero-card{position:absolute;right:max(4vw,calc(50% - 560px));top:50%;transform:translateY(-52%);width:min(300px,30vw);z-index:-1;border:1px solid rgba(229,168,58,.45);box-shadow:0 30px 80px rgba(0,0,0,.65),0 0 0 6px rgba(9,9,11,.5)}
.hx-hero-card img{display:block;width:100%;height:auto}
.hx-hero-in{padding-top:120px;padding-bottom:clamp(36px,7vw,72px)}
.hx-crumb{display:flex;gap:8px;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;color:#9CA3AF;margin-bottom:18px}
.hx-crumb a{color:var(--gl,#E5A83A);text-decoration:none}
.hx-kick{font:700 12px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--gl,#E5A83A);margin-bottom:14px}
.hx-hero h1{font-family:'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:clamp(40px,7.4vw,92px);line-height:.98;letter-spacing:.01em;margin:0 0 18px;max-width:17ch;text-wrap:balance}
.hx-hero.portrait h1{max-width:15ch}
.hx-dek{font-size:clamp(16px,2vw,21px);line-height:1.5;color:#D8D3C6;max-width:46ch;margin:0 0 20px}
.hx-meta{display:flex;flex-wrap:wrap;gap:6px 18px;font:500 11px 'IBM Plex Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#9CA3AF}
.hx-body{display:grid;grid-template-columns:220px minmax(0,1fr);gap:clamp(24px,4vw,56px);padding-top:48px;padding-bottom:80px}
.hx-toc{position:sticky;top:90px;align-self:start;max-height:calc(100vh - 120px);overflow:auto;font-size:13px}
.hx-toc-t{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#6B7280;margin-bottom:12px}
.hx-toc a{display:flex;gap:10px;padding:7px 0 7px 12px;color:#9CA3AF;text-decoration:none;border-left:2px solid #1F2428;line-height:1.35;transition:.2s}
.hx-toc a i{font:600 10px 'IBM Plex Mono',monospace;color:#6B7280;font-style:normal;padding-top:2px}
.hx-toc a.on{color:#F0EDE6;border-left-color:var(--gl,#E5A83A)}
.hx-toc a.on i{color:var(--gl,#E5A83A)}
.hx-art{max-width:760px;min-width:0}
.hx.js .rv{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}
.hx.js .rv.in{opacity:1;transform:none}
.hx-h{display:flex;align-items:baseline;gap:16px;font-family:'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:clamp(30px,4.4vw,46px);line-height:1.02;margin:64px 0 18px;scroll-margin-top:90px}
.hx-hn{font:700 13px 'IBM Plex Mono',monospace;color:var(--gl,#E5A83A);letter-spacing:.16em;border:1px solid rgba(229,168,58,.5);padding:4px 8px;flex:none;transform:translateY(-6px)}
.hx-p{font-size:clamp(17px,1.5vw,19px);line-height:1.78;color:#DDD8CB;margin:0 0 22px}
.hx-p strong{color:#fff}
.hx-p.lead::first-letter{font-family:'Bebas Neue',Impact,sans-serif;font-size:4.6em;float:left;line-height:.8;padding:6px 12px 0 0;color:var(--gl,#E5A83A)}
.hx-quote{margin:38px 0;padding:26px clamp(18px,3vw,34px);border-left:3px solid var(--gl,#E5A83A);background:linear-gradient(90deg,rgba(200,146,42,.12),transparent)}
.hx-quote blockquote{margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:clamp(20px,2.4vw,27px);line-height:1.45;color:#F3E9D2}
.hx-quote figcaption{font:500 12px 'IBM Plex Mono',monospace;letter-spacing:.06em;color:#9CA3AF}
.hx-quote figcaption b{color:var(--gl,#E5A83A);font-weight:600}
.hx-box-t{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--gl,#E5A83A);margin-bottom:12px}
.hx-src,.hx-tl,.hx-cmp,.hx-sides,.hx-bars,.hx-check,.hx-quiz,.hx-terms,.hx-end{margin:34px 0;padding:clamp(18px,3vw,28px);background:#111318;border:1px solid #1F2428;position:relative}
.hx-src{background:linear-gradient(180deg,#F3E9D2,#E9DDBF);color:#2a2418;border-color:#b39a5c;box-shadow:0 18px 50px rgba(0,0,0,.45)}
.hx-src-tag{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#7a5a12;margin-bottom:6px}
.hx-src h4{font-family:Georgia,serif;font-size:20px;margin:0 0 10px;color:#2a2418}
.hx-src-text{font-family:Georgia,serif;font-size:17px;line-height:1.65;margin:0 0 10px;color:#2a2418;white-space:pre-line}
.hx-src-cite{font:500 12px 'IBM Plex Mono',monospace;color:#6b5a2e}
.hx-src-note{overflow:hidden;transition:max-height .45s ease;font-size:15px;line-height:1.65;color:#3b3220}
.hx-src-note p{margin:12px 0 0}
.hx-link{background:none;border:0;color:var(--gl,#E5A83A);font:600 12px 'IBM Plex Mono',monospace;letter-spacing:.08em;cursor:pointer;padding:10px 0 0;text-decoration:underline;text-underline-offset:3px}
.hx-src .hx-link{color:#7a5a12}
.hx-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin:36px 0}
.hx-tilt{transition:transform .25s ease;will-change:transform}
.hx-stat{padding:22px 18px;background:radial-gradient(240px circle at var(--gx,50%) var(--gy,0%),rgba(229,168,58,.16),transparent 70%),#111318;border:1px solid #1F2428}
.hx-stat-n{font-family:'Bebas Neue',Impact,sans-serif;font-size:clamp(38px,5vw,54px);line-height:1;color:var(--gl,#E5A83A)}
.hx-stat-l{margin-top:8px;font-size:13px;line-height:1.4;color:#9CA3AF}
.hx-tl-row{display:flex;gap:0;overflow-x:auto;padding:6px 0 4px;scrollbar-width:thin}
.hx-tl-dot{flex:1 0 auto;min-width:64px;background:none;border:0;color:#6B7280;cursor:pointer;position:relative;padding:18px 6px 6px;font:600 12px 'IBM Plex Mono',monospace}
.hx-tl-dot i{position:absolute;top:4px;left:50%;width:11px;height:11px;margin-left:-6px;border-radius:50%;background:#1F2428;border:2px solid #6B7280;transition:.25s}
.hx-tl-dot::before{content:'';position:absolute;top:9px;left:-50%;right:50%;height:2px;background:#1F2428}
.hx-tl-dot:first-child::before{display:none}
.hx-tl-dot.past::before,.hx-tl-dot.on::before{background:var(--gl,#E5A83A)}
.hx-tl-dot.past i{background:var(--g,#C8922A);border-color:var(--g,#C8922A)}
.hx-tl-dot.on{color:#fff}
.hx-tl-dot.on i{background:var(--gl,#E5A83A);border-color:#fff;box-shadow:0 0 0 5px rgba(229,168,58,.25)}
.hx-range{width:100%;margin:10px 0 4px;accent-color:#E5A83A}
.hx-tl-card{animation:hxIn .4s ease;padding-top:8px}
.hx-tl-y{font-family:'Bebas Neue',Impact,sans-serif;font-size:44px;color:var(--gl,#E5A83A);line-height:1}
.hx-tl-card h4,.hx-sides h4,.hx-q h4{margin:6px 0 8px;font-size:19px;line-height:1.3}
.hx-tl-card p,.hx-cmp-text{margin:0;color:#CFCABD;line-height:1.7;font-size:16px}
@keyframes hxIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hx-cmp-text{animation:hxIn .35s ease}
.hx-seg{display:flex;flex-wrap:wrap;gap:0;margin:6px 0 14px;border:1px solid #2A2F38;width:fit-content;max-width:100%}
.hx-seg button{background:transparent;color:#9CA3AF;border:0;padding:10px 16px;font:600 12px 'IBM Plex Mono',monospace;letter-spacing:.06em;cursor:pointer;transition:.2s}
.hx-seg button.on{background:var(--gl,#E5A83A);color:#09090B}
.hx-flips{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:34px 0}
.hx-flip{text-align:left;cursor:pointer;background:#111318;border:1px solid #1F2428;color:inherit;padding:20px;display:flex;flex-direction:column;gap:10px;min-height:190px;transition:.3s;font-family:inherit}
.hx-flip:hover{border-color:var(--g,#C8922A);transform:translateY(-3px)}
.hx-flip.on{background:linear-gradient(160deg,rgba(200,146,42,.2),#111318);border-color:var(--gl,#E5A83A)}
.hx-flip-k{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--gl,#E5A83A)}
.hx-flip-t{font-size:16px;line-height:1.55;color:#E7E2D5;flex:1}
.hx-flip-h{font:500 11px 'IBM Plex Mono',monospace;color:#6B7280}
.hx-call{margin:30px 0;padding:18px 22px;border:1px solid #2A2F38;border-left:4px solid var(--gl,#E5A83A);background:#111318}
.hx-call p{margin:0;font-size:16px;line-height:1.7;color:#DDD8CB}
.hx-call-k{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--gl,#E5A83A);margin-bottom:8px}
.hx-call.k-fact{border-left-color:#16A34A}.hx-call.k-fact .hx-call-k{color:#4ADE80}
.hx-call.k-analysis{border-left-color:#3B82F6}.hx-call.k-analysis .hx-call-k{color:#60A5FA}
.hx-call.k-warn{border-left-color:#EF4444}.hx-call.k-warn .hx-call-k{color:#F87171}
.hx-bar{display:grid;grid-template-columns:minmax(110px,190px) 1fr auto;align-items:center;gap:12px;margin:10px 0;font-size:14px}
.hx-bar-track{height:14px;background:#1C2028;position:relative;overflow:hidden}
.hx-bar-fill{height:100%;background:linear-gradient(90deg,#8A6320,#E5A83A);transition:width 1.1s cubic-bezier(.2,.7,.2,1)}
.hx-bar-v{font:600 13px 'IBM Plex Mono',monospace;color:var(--gl,#E5A83A);min-width:48px;text-align:right}
.hx-note{margin-top:12px;font-size:12px;color:#6B7280;line-height:1.5}
.hx-meter{position:relative;height:30px;background:#1C2028;margin-bottom:14px;overflow:hidden}
.hx-meter i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8A6320,#E5A83A);transition:width .5s}
.hx-meter b{position:relative;display:block;text-align:center;font:600 12px/30px 'IBM Plex Mono',monospace;color:#fff;mix-blend-mode:difference}
.hx-ck{display:flex;gap:14px;width:100%;text-align:left;cursor:pointer;background:#0d0f13;border:1px solid #1F2428;color:inherit;padding:14px 16px;margin-bottom:8px;font-family:inherit;transition:.2s}
.hx-ck:hover{border-color:var(--g,#C8922A)}
.hx-ck.on{border-color:#16A34A;background:rgba(22,163,74,.08)}
.hx-box{flex:none;width:24px;height:24px;border:2px solid #6B7280;display:grid;place-items:center;font-weight:700;color:#4ADE80;margin-top:2px}
.hx-ck.on .hx-box{border-color:#16A34A}
.hx-ck b{display:block;font-size:16px;margin-bottom:4px}
.hx-ck em{display:block;font-style:normal;font-size:14px;line-height:1.55;color:#9CA3AF}
.hx-win{margin-top:12px;padding:14px;background:rgba(22,163,74,.12);border:1px solid #16A34A;color:#BBF7D0;font-weight:600}
.hx-q{margin:0 0 22px}
.hx-opts{display:grid;gap:8px}
.hx-opt{text-align:left;background:#0d0f13;border:1px solid #2A2F38;color:#E7E2D5;padding:12px 14px;font:inherit;font-size:15px;cursor:pointer;transition:.2s}
.hx-opt:not(:disabled):hover{border-color:var(--gl,#E5A83A);background:#16191F}
.hx-opt.right{border-color:#16A34A;background:rgba(22,163,74,.14)}
.hx-opt.wrong{border-color:#EF4444;background:rgba(239,68,68,.12)}
.hx-opt.dim{opacity:.45}
.hx-why{margin:10px 0 0;font-size:14px;line-height:1.6;color:#CFCABD}
.hx-score{padding:14px;background:rgba(200,146,42,.12);border:1px solid var(--g,#C8922A);font-weight:600;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.hx-term{border-top:1px solid #1F2428}
.hx-term button{width:100%;display:flex;justify-content:space-between;background:none;border:0;color:#F0EDE6;font:600 16px 'IBM Plex Sans',sans-serif;padding:14px 0;cursor:pointer;text-align:left}
.hx-term button i{font-style:normal;color:var(--gl,#E5A83A)}
.hx-term>div{overflow:hidden;transition:max-height .35s}
.hx-term p{margin:0 0 14px;color:#CFCABD;line-height:1.65;font-size:15px}
.hx-fig{margin:36px 0}
.hx-fig img{display:block;width:100%;height:auto;border:1px solid #1F2428}
.hx-fig figcaption{margin-top:8px;font-size:13px;color:#9CA3AF;line-height:1.5}
.hx-fig figcaption span{display:block;font:500 11px 'IBM Plex Mono',monospace;color:#6B7280;margin-top:4px}
.hx-end{margin-top:64px}
.hx-end ol{margin:0 0 14px;padding-left:20px;font-size:14px;line-height:1.7;color:#CFCABD}
.hx-end a{color:var(--gl,#E5A83A)}
.hx-credit{font-size:12px;color:#6B7280;line-height:1.6;margin:8px 0 0}
.hx-share{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:28px 0}
.hx-share span{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#6B7280;margin-right:6px}
.hx-share a,.hx-share button{border:1px solid #2A2F38;background:#111318;color:#E7E2D5;padding:8px 14px;font:600 12px 'IBM Plex Mono',monospace;text-decoration:none;cursor:pointer}
.hx-share a:hover,.hx-share button:hover{border-color:var(--gl,#E5A83A);color:var(--gl,#E5A83A)}
.hx-pn{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:20px}
.hx-pn-a{display:block;padding:18px;border:1px solid #1F2428;background:#111318;text-decoration:none;transition:.25s}
a.hx-pn-a:hover{border-color:var(--gl,#E5A83A);transform:translateY(-2px)}
.hx-pn-a small{display:block;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.14em;color:var(--gl,#E5A83A);margin-bottom:6px;text-transform:uppercase}
.hx-pn-a b{display:block;font-size:15px;line-height:1.35}
.hx-pn-a.r{text-align:right}
.hx-pn-a.soon{opacity:.7}
.hx-pn-a em{display:block;margin-top:6px;font:500 11px 'IBM Plex Mono',monospace;color:#6B7280;font-style:normal}

/* Hub */
.hx-hub-hero{position:relative;min-height:84vh;display:flex;align-items:flex-end;overflow:hidden;background:#09090B;isolation:isolate}
.hx-hub-hero .hx-hero-img{object-position:50% 40%}
.hx-hub-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
.hx-btn{display:inline-block;padding:14px 22px;font:700 12px 'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;border:1px solid var(--gl,#E5A83A);transition:.25s}
.hx-btn.pri{background:var(--gl,#E5A83A);color:#09090B}
.hx-btn.pri:hover{background:#fff}
.hx-btn.sec{color:var(--gl,#E5A83A)}
.hx-btn.sec:hover{background:rgba(229,168,58,.12)}
.hx-sec{padding:clamp(48px,7vw,84px) 0;border-top:1px solid #1F2428}
.hx-sec h2{font-family:'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:clamp(34px,5vw,56px);margin:0 0 10px;line-height:1}
.hx-sec .sub{color:#9CA3AF;max-width:62ch;line-height:1.6;margin:0 0 30px}
.hx-era{position:relative;padding:34px 0 10px}
.hx-era-line{position:relative;height:4px;background:#1F2428;margin:56px 14px 70px}
.hx-era-fill{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8A6320,#E5A83A);transition:width .5s}
.hx-pin{position:absolute;top:50%;transform:translate(-50%,-50%);width:18px;height:18px;border-radius:50%;background:#16191F;border:3px solid #6B7280;cursor:pointer;padding:0;transition:.25s}
.hx-pin.rel{border-color:var(--gl,#E5A83A);background:var(--g,#C8922A)}
.hx-pin.on{transform:translate(-50%,-50%) scale(1.5);box-shadow:0 0 0 6px rgba(229,168,58,.25);background:#fff}
.hx-pin span{position:absolute;top:26px;left:50%;transform:translateX(-50%);font:600 10px 'IBM Plex Mono',monospace;color:#9CA3AF;white-space:nowrap}
.hx-era-card{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px;align-items:center;padding:24px;background:#111318;border:1px solid #1F2428;animation:hxIn .35s ease}
.hx-era-card h3{margin:0 0 6px;font-size:22px}
.hx-era-card p{margin:0;color:#CFCABD;line-height:1.6}
.hx-part{margin:0 0 54px}
.hx-part-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;margin-bottom:6px}
.hx-part-h b{font:700 12px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:var(--gl,#E5A83A)}
.hx-part-h h3{font-family:'Bebas Neue',Impact,sans-serif;font-weight:400;font-size:34px;margin:0}
.hx-part-h span{font:500 12px 'IBM Plex Mono',monospace;color:#6B7280}
.hx-part p.b{color:#9CA3AF;margin:0 0 18px}
.hx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.hx-card{position:relative;display:flex;flex-direction:column;min-height:330px;background:#111318;border:1px solid #1F2428;text-decoration:none;overflow:hidden;transition:.3s}
a.hx-card:hover{border-color:var(--gl,#E5A83A);transform:translateY(-4px);box-shadow:0 18px 40px rgba(0,0,0,.5)}
.hx-card-img{height:150px;overflow:hidden;background:#09090B;position:relative}
.hx-card-img img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
a.hx-card:hover .hx-card-img img{transform:scale(1.08)}
.hx-card.locked .hx-card-img img{filter:grayscale(1) brightness(.35) blur(2px)}
.hx-card-n{position:absolute;top:10px;left:10px;font:700 11px 'IBM Plex Mono',monospace;letter-spacing:.12em;background:rgba(9,9,11,.85);color:var(--gl,#E5A83A);padding:4px 8px;border:1px solid rgba(229,168,58,.4)}
.hx-card-b{padding:16px 18px 18px;display:flex;flex-direction:column;gap:8px;flex:1}
.hx-card-b h4{margin:0;font-size:17px;line-height:1.3;color:#F0EDE6}
.hx-card-b p{margin:0;font-size:13px;line-height:1.55;color:#9CA3AF}
.hx-card-f{margin-top:auto;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:var(--gl,#E5A83A);text-transform:uppercase}
.hx-card.locked .hx-card-f{color:#6B7280}
.hx-lock{position:absolute;top:10px;right:10px;font-size:16px}
.hx-method{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.hx-method div{padding:20px;background:#111318;border:1px solid #1F2428}
.hx-method b{display:block;color:var(--gl,#E5A83A);font:700 11px 'IBM Plex Mono',monospace;letter-spacing:.16em;margin-bottom:8px}
.hx-method p{margin:0;font-size:14px;line-height:1.6;color:#CFCABD}
@media(max-width:960px){.hx-body{grid-template-columns:1fr}.hx-toc{display:none}.hx-hero-card{display:none}.hx-bar{grid-template-columns:1fr auto}.hx-bar-l{grid-column:1/-1}.hx-pn{grid-template-columns:1fr}.hx-era-card{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.hx-hero-img{animation:none}.hx.js .rv{opacity:1;transform:none;transition:none}}
.hx-bar{position:sticky;bottom:0;z-index:40;display:flex;align-items:stretch;justify-content:center;gap:0;background:rgba(9,9,11,.94);backdrop-filter:blur(8px);border-top:1px solid #2A2F38}
.hx-bar-a{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:14px 18px;font:700 12px 'IBM Plex Mono',monospace;letter-spacing:.08em;color:#E5A83A;text-decoration:none;text-transform:uppercase}
.hx-bar-a.off{color:#4B5563}
.hx-bar-a:hover:not(.off){background:#16191F}
.hx-bar-m{position:relative;flex:1 1 auto;max-width:560px;text-align:center}
.hx-bar-m summary{list-style:none;cursor:pointer;padding:14px 10px;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#E5E5E5}
.hx-bar-m summary::-webkit-details-marker{display:none}
.hx-bar-m ol{position:absolute;bottom:100%;left:0;right:0;max-height:60vh;overflow-y:auto;margin:0;padding:6px 0;list-style:none;text-align:left;background:#111318;border:1px solid #2A2F38;border-bottom:none}
.hx-bar-m li a,.hx-bar-m li .soon{display:flex;gap:10px;align-items:baseline;padding:9px 14px;font:500 13px 'IBM Plex Sans',sans-serif;color:#D1D5DB;text-decoration:none}
.hx-bar-m li a:hover{background:#16191F;color:#fff}
.hx-bar-m li i{font:700 11px 'IBM Plex Mono',monospace;color:#C8922A;font-style:normal;min-width:20px}
.hx-bar-m li.on a{color:#E5A83A;background:#16191F}
.hx-bar-m li a.soon,.hx-bar-m li .soon{color:#6B7280}
.hx-bar-m li .soon em,.hx-bar-m li a.soon em{margin-left:auto;font:500 10px 'IBM Plex Mono',monospace;font-style:normal;color:#6B7280}
@media(max-width:600px){.hx-bar-a{padding:14px 12px}.hx-bar-m summary{font-size:10px}}
`
