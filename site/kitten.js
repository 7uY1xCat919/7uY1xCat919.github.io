/* 64 像素分层精灵。目标和瞳孔用猫身坐标，原点在身体中线上方。 */
window.mountKitten = function (host) {
  const field = host.querySelector('canvas');
  const ctx = field.getContext('2d');
  if (!ctx) return null;
  const sprite = new Image();
  const heart = new Image();
  const fish = new Image();
  fish.alt = '';
  fish.className = 'bait';
  fish.hidden = true;
  host.append(fish);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const WINDUP = 650, SWIPE = 130, HOLD = 140, RETURN = 260;
  const REACH = 24, PAD = 6;
  const lerp = (a, b, k) => a + (b-a)*k;
  let cx, cy, aim, action, previous, nearSince, touchUntil = 0;
  let running = true, frame, last = 0, lookX = 0, lookY = 0, love = 0;

  function reset() {
    action = previous = aim = nearSince = null;
    fish.hidden = true;
    love = touchUntil = lookX = lookY = 0;
    if (sprite.naturalWidth) host.dataset.pose = 'sit';
    delete host.dataset.result;
  }

  let drawnWidth, drawnHeight;
  function size() {
    const width = host.clientWidth, height = host.clientHeight;
    // 图片和首次尺寸通知可能先后到达。重复绘制会清掉刚收到的指针位置。
    if (!sprite.naturalWidth || !width || !height ||
        (width === drawnWidth && height === drawnHeight)) return;
    drawnWidth = width;
    drawnHeight = height;
    const unit = Math.min(height / 194, width / 107);
    field.width = Math.round(width / unit);
    field.height = Math.round(height / unit);
    ctx.imageSmoothingEnabled = false;
    cx = Math.round(field.width / 2);
    cy = Math.round(field.height * .64) - 59;
    reset();
    paint(performance.now());
  }

  // 两侧各有一个肩关节。够不到时只动眼睛，点击也不能扩大范围。
  function target(point) {
    if (!point) return null;
    const side = point.x < 0 ? -1 : 1;
    const dx = point.x - side*8, dy = point.y - 44;
    const distance = Math.hypot(dx, dy);
    if (distance > REACH + PAD - 1 || point.y > 63 || point.y < 20) return null;
    const scale = distance > REACH ? REACH / distance : 1;
    return {side, x: side*8 + dx*scale, y: Math.min(58, 44 + dy*scale)};
  }

  function track(point, deliberate = false) {
    aim = point;
    if (!action && (!motion.matches || deliberate)) {
      if (!target(aim)) {
        previous = nearSince = null;
      } else if (deliberate || !previous || Math.hypot(aim.x-previous.x,aim.y-previous.y) > 12) {
        // 短暂经过时不出手。收爪后鱼停在原处也不连抓。
        nearSince ??= performance.now();
      }
    }
    if (motion.matches) {
      paint(performance.now());
      if (deliberate) resume();
    }
  }

  function placeFish(point, limited, deliberate) {
    const x = (point.x+cx)*field.clientWidth/field.width;
    const y = (point.y+cy)*field.clientHeight/field.height;
    fish.hidden = !fish.naturalWidth;
    fish.style.transform = 'translate(' + Math.round(x-20) + 'px,' + Math.round(y-14) + 'px)';
    touchUntil = limited ? performance.now()+1450 : 0;
    track(point, deliberate);
  }

  function move(e) {
    if (!cx || !e.isPrimary) return;
    const r = field.getBoundingClientRect();
    const point = {
      x: (e.clientX-r.left)*field.width/r.width-cx,
      y: (e.clientY-r.top)*field.height/r.height-cy,
    };
    placeFish(point, e.pointerType === 'touch', e.type === 'pointerdown');
  }

  function leave() {
    fish.hidden = true;
    touchUntil = 0;
    track(null);
  }

  field.addEventListener('pointermove', move);
  field.addEventListener('pointerdown', move);
  field.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch') leave();
  });
  field.addEventListener('pointercancel', leave);
  window.addEventListener('blur', leave);

  // 键盘第一次放鱼，再按一次就把鱼挪开。
  field.addEventListener('click', e => {
    if (e.detail || !cx) return;
    const point = action ? {x:-action.side*40, y:26} : {x:27, y:35};
    placeFish(point,true,true);
  });
  field.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) field.click();
    }
  });

  function eyes(x, y, blink) {
    for (const offset of [22, 42]) {
      const u = x+offset, v = y+23;
      if (blink) {
        ctx.fillStyle = '#fff8e3';
        ctx.fillRect(u-5,v-4,10,9);
        ctx.fillStyle = '#3a2736';
        ctx.fillRect(u-4,v,8,1);
        ctx.fillRect(u-3,v+1,6,1);
        continue;
      }
      const a = u + Math.round(lookX*2), b = v + Math.round(lookY*1.6);
      ctx.fillStyle = '#302338';
      ctx.fillRect(a-3,b-2,6,5);
      ctx.fillRect(a-2,b-3,4,7);
      ctx.fillStyle = '#784343';
      ctx.fillRect(a-1,b+2,2,1);
      ctx.fillStyle = 'white';
      ctx.fillRect(a-2,b-2,2,2);
      ctx.fillRect(a+1,b+1,1,1);
    }
  }

  function advance(t) {
    if (!action && nearSince !== null && t-nearSince >= 85) {
      // 只在抬爪这一帧取目标，之后即使鱼换边，爪子也不能转向。
      const goal = target(aim);
      nearSince = null;
      if (goal) {
        action = {...goal, start:t};
        delete host.dataset.result;
      }
    }
    if (!action) return 'sit';
    const elapsed = t-action.start;
    if (elapsed < WINDUP) return 'windup';
    if (elapsed < WINDUP+SWIPE) return 'swipe';
    // 只在爪尖抵达时判定一次。错过后再把鱼挪回原地也不会补判。
    if (!action.result) {
      const hit = target(aim) && Math.hypot(aim.x-action.x,aim.y-action.y) <= PAD;
      action.result = hit ? 'caught' : 'missed';
      host.dataset.result = action.result;
      if (hit) {
        love = t;
        // 这一页里抓到过的鱼会挂在屋里。收爪、滚屏和下一次落空都不清除它。
        host.dataset.keepsake = 'fish';
      }
    }
    if (elapsed < WINDUP+SWIPE+HOLD) return 'grip';
    if (elapsed < WINDUP+SWIPE+HOLD+RETURN) return 'retract';
    previous = target(aim) ? aim : null;
    action = null;
    return 'sit';
  }

  // 依次画轮廓、阴影和白毛。肘部略弯，越靠近爪尖越细。
  function foreleg(side, x, y) {
    const sx = cx+side*8, sy = cy+44;
    const steps = Math.max(1,Math.ceil(Math.hypot(x-sx,y-sy)));
    for (const color of ['#693b40','#ffdfaf','#fff8e3']) {
      ctx.fillStyle = color;
      for (let i=0; i<=steps; i++) {
        const k = i/steps;
        const bend = k*(1-k)*Math.min(14,steps*.7);
        const u = Math.round(lerp(sx,x,k)+side*bend*Math.max(0,sy-y)/steps);
        const v = Math.round(lerp(sy,y,k)+bend);
        const r = (k<.6 ? 4 : 3) + Number(color==='#693b40');
        const height = 2*r + 1 - Number(color==='#fff8e3');
        for (let cut=0; cut<3; cut++) {
          ctx.fillRect(u-r+cut,v-r+2-cut,2*r+1-2*cut,height-4+2*cut);
        }
      }
    }
  }

  function paw(t, pose) {
    const {side, start, x, y} = action;
    const dt = t-start;
    // 鱼靠近胸口时从外向内捞，其他位置先收爪再向外伸。
    const inward = Math.hypot(x-side*14,y-36) < 10;
    const readyX = side*(inward ? 23 : 13), readyY = inward ? 39 : 36;
    let u, v, tile;
    if (pose === 'windup') {
      const k = 1-(1-Math.min(1,dt/230))**2;
      u = lerp(side*6, readyX, k);
      v = lerp(55, readyY, k) + (dt>440 && dt<555 ? 1 : 0);
      tile = dt < 120 ? 0 : 1;
    } else if (pose === 'swipe') {
      const k = (dt-WINDUP)/SWIPE;
      u = lerp(readyX, x, k);
      v = lerp(readyY, y, k) - 10*k*(1-k);
      tile = 1;
    } else if (pose === 'grip') {
      const k = (dt-WINDUP-SWIPE)/HOLD;
      const miss = action.result === 'missed';
      u = x;
      v = y + (miss ? Math.sin(k*Math.PI)*3 : 0);
      tile = miss ? 1 : 2;
    } else {
      const k = (dt-WINDUP-SWIPE-HOLD)/RETURN;
      const ease = k*k*(3-2*k);
      u = lerp(x,side*6,ease);
      v = lerp(y,55,ease);
      tile = k<.65 ? 0 : 2;
    }
    u = cx + Math.round(u);
    v = cy + Math.round(v);
    foreleg(side,u,v);
    ctx.drawImage(sprite,256+tile*16,0,16,16,u-8,v-8,16,16);
  }

  function paint(t) {
    if (!sprite.naturalWidth || !cx) return;
    if (touchUntil && t>=touchUntil) {
      touchUntil = 0;
      fish.hidden = true;
      aim = nearSince = null;
    }
    const still = motion.matches;
    // 减弱动态时保留同样的命中判定，省去抬爪动画。
    const phase = advance(t);
    const pose = still ? 'sit' : phase;
    if (host.dataset.pose !== pose) host.dataset.pose = pose;

    // 视线只跟随当前鱼的位置，抓空和收爪期间也继续追踪。
    const ax = aim ? aim.x : 0, ay = aim ? aim.y-23 : 0;
    const len = Math.max(12,Math.hypot(ax,ay));
    lookX = lerp(lookX,ax/len,still ? 1 : .42);
    lookY = lerp(lookY,ay/len,still ? 1 : .42);

    ctx.clearRect(0,0,field.width,field.height);
    ctx.fillStyle = '#468d5259';
    for (let j=-3;j<=3;j++) {
      const r = 25-j*j;
      ctx.fillRect(cx-r,cy+58+j,r*2,1);
    }
    const x = cx-32;
    function layer(col,row) {
      ctx.drawImage(sprite,col*64,row*64,64,64,x,cy,64,64);
    }
    layer(still ? 2 : Math.round(2+2*Math.sin(t/380)),1);
    layer(still || !action ? 1 : action.side<0 ? 2 : 3,0);
    layer(0,0);
    eyes(x,cy,!still && !action && t%3950>3790);
    if (action && !still) paw(t,pose);
    if (love && t-love<570 && heart.naturalWidth) {
      ctx.drawImage(heart,cx-6,cy-3-(still ? 0 : Math.floor((t-love)/80)));
    }
  }

  function tick(t) {
    if (!running) return;
    if (action || t-last>30 || motion.matches) { paint(t); last=t; }
    if (!motion.matches || nearSince !== null || action || touchUntil || (love && t-love<600)) frame = requestAnimationFrame(tick);
  }
  function resume() {
    running = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(frame);
    reset();
  }
  motion.addEventListener('change', () => { reset(); if (running) resume(); });
  sprite.onload = () => { field.hidden = false; size(); if (running) resume(); };
  sprite.src = './pixels/kitten.png';
  fish.src = './pixels/fish.png';
  heart.src = './pixels/heart.png';
  new ResizeObserver(size).observe(host);
  return { pause, resume, get running(){return running;}, get reducedMotion(){return motion.matches;} };
};
