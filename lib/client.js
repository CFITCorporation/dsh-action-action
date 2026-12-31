// dsh-action-action 客户端：输入框工具行里的动作按钮 + 浮窗选动作 + 设置页「动作互动」+ 会话里的动作行。
window.__ModuleLoader__.load({
  id: 'dsh-action-action',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const STATE_API = '/dsh-action-action/api/state';
    const ARM_API = '/dsh-action-action/api/arm';
    const DISARM_API = '/dsh-action-action/api/disarm';
    const SETTINGS_API = '/dsh-action-action/api/settings';
    const EVENTS_API = '/dsh-action-action/api/events';
    const STYLE_OWNER_ID = 'dsh-action-action';

    const ANIM_PALETTES = {
      bluepink: {
        ink: '#3f4d6b', cream: '#fff9f2', primary: '#ffb3c9', secondary: '#ffb3c9', accent: '#8fd0ff',
      },
      goldpink: {
        ink: '#5a3f52', cream: '#fff8f3', primary: '#ff86a8', secondary: '#ffb0c8', accent: '#ffd88a',
      },
      purplegold: {
        ink: '#3d3659', cream: '#f7f4ff', primary: '#b294ff', secondary: '#d9c8ff', accent: '#ffd88a',
      },
      tealgold: {
        ink: '#2f4a5e', cream: '#f7fbfa', primary: '#5fbcd4', secondary: '#a9e4ef', accent: '#ffe39a',
      },
    };
    const PALETTE_OPTIONS = [
      { id: 'bluepink', name: '蓝粉', note: '粉 + 天蓝' },
      { id: 'goldpink', name: '金粉', note: '深粉 + 金 + 浅粉' },
      { id: 'purplegold', name: '紫金', note: '薰衣草紫 + 金 + 浅紫' },
      { id: 'tealgold', name: '青金', note: '青蓝 + 金 + 浅青' },
    ];
    const DEFAULT_PALETTE = 'bluepink';
    const DEFAULT_PRONOUNS = { her: '她', you: '你' };
    let currentPronouns = { ...DEFAULT_PRONOUNS };

    function paletteOf(id) {
      return ANIM_PALETTES[id] || ANIM_PALETTES[DEFAULT_PALETTE];
    }

    const palette = {
      title: 'var(--dsw-alias-label-primary, #eaecef)',
      text: 'var(--dsw-alias-label-secondary, #93a0b4)',
      weak: 'var(--dsw-alias-label-tertiary, #6f7c8f)',
      card: 'var(--dsw-alias-bg-layer-2, rgba(255,255,255,0.03))',
      border: 'var(--dsw-alias-border-l1, rgba(255,255,255,0.10))',
      accent: 'var(--dsw-alias-brand-primary, #8b5cf6)',
      danger: 'var(--dsw-alias-state-error-primary, #e06c75)',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(255,255,255,0.12))',
    };

    const ID_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;

    const ACTION_CSS = [
      '.action-trigger{position:relative;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;cursor:pointer;color:var(--dsw-alias-label-secondary);background:transparent;border:none;line-height:1;outline:none;transition:background .12s,color .12s}',
      '.action-trigger:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.action-trigger.active{color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover)}',
      '.action-trigger.armed::after{content:"";position:absolute;top:5px;right:5px;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary)}',
      '.action-picker{position:absolute;bottom:calc(100% + 8px);left:0;box-sizing:border-box;width:min(440px,92vw);z-index:30;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.28);display:flex;flex-direction:column;gap:8px;padding:12px;max-height:min(52vh,calc(100vh - 32px));overflow:hidden;font-size:12px;color:var(--dsw-alias-label-primary)}',
      '.action-picker .ap-head{display:flex;align-items:center;gap:8px;flex:none}',
      '.action-picker .ap-title{font-size:13px;font-weight:600;flex:none}',
      '.action-picker .ap-state{font-size:11px;color:var(--dsw-alias-brand-primary);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.action-picker .ap-hint{font-size:11px;color:var(--dsw-alias-label-secondary);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.action-picker .ap-close{flex:none;border:none;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:16px;line-height:1;padding:0 2px}',
      '.action-picker .ap-selected{display:flex;align-items:center;gap:6px;flex:none}',
      '.action-picker .ap-selected-name{font-size:12px;font-weight:600;color:var(--dsw-alias-brand-primary);flex:none;max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.action-picker .ap-input{flex:1 1 auto;min-width:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:5px 9px;font-size:12px;outline:none;font-family:inherit}',
      '.action-picker .ap-input:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.action-picker .ap-cancel,.action-picker .ap-done{flex:none;padding:4px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:11px;font-family:inherit}',
      '.action-picker .ap-cancel:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary)}',
      '.action-picker .ap-done{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1)}',
      '.action-picker .ap-grid{display:flex;flex-wrap:wrap;gap:6px;overflow-y:auto;min-height:0;padding:2px}',
      '.action-picker .ap-chip{padding:4px 11px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);cursor:pointer;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;font-family:inherit;white-space:nowrap;flex:none;transition:background .12s,color .12s,border-color .12s}',
      '.action-picker .ap-chip:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary)}',
      '.action-picker .ap-chip.on{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-layer-1)}',
      '.action-picker .ap-empty{font-size:12px;color:var(--dsw-alias-label-secondary);padding:10px 0;width:100%;text-align:center}',
      '.action-picker .ap-foot{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);border-top:1px solid var(--dsw-alias-border-l1);padding-top:6px}',
      '.action-picker .ap-error{flex:none;font-size:11px;color:var(--dsw-alias-state-error-primary)}',
      '.action-stage{position:fixed;inset:0;z-index:9990;pointer-events:none;overflow:hidden}',
      '.action-actor{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}',
      '.action-actor .aa-svg{display:block;overflow:visible}',
      '.aa-scene{position:relative;width:420px;height:420px;pointer-events:none}',
      '.aa-pat .aa-hand-wrap{position:absolute;left:50px;top:40px;width:360px;transform-origin:50% 55%;animation:aaPatHand 1500ms cubic-bezier(.3,.8,.3,1) both}',
      '.aa-pat .aa-hand-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaPatHand{0%{transform:translate(74px,-76px) rotate(-8deg);opacity:0}12%{opacity:1}28%{transform:translate(0,-8px) rotate(0deg)}38%{transform:translate(-4px,26px) rotate(5deg)}47%{transform:translate(0,-3px) rotate(0deg)}58%{transform:translate(-4px,26px) rotate(5deg)}67%{transform:translate(0,-3px) rotate(0deg)}80%{transform:translate(0,-8px) rotate(0deg);opacity:1}100%{transform:translate(66px,-70px) rotate(-6deg);opacity:0}}',
      '.aa-ruffle .aa-hand-wrap{animation:aaRuffleHand 1500ms cubic-bezier(.3,.8,.3,1) both}',
      '@keyframes aaRuffleHand{0%{transform:translate(74px,-76px) rotate(-8deg);opacity:0}12%{opacity:1}26%{transform:translate(0,-6px) rotate(0deg)}36%{transform:translate(-22px,2px) rotate(-5deg)}46%{transform:translate(18px,2px) rotate(5deg)}56%{transform:translate(-18px,2px) rotate(-4deg)}66%{transform:translate(16px,2px) rotate(4deg)}76%{transform:translate(0,-8px) rotate(0deg);opacity:1}100%{transform:translate(66px,-70px) rotate(-6deg);opacity:0}}',
      '.aa-bonk .aa-hand-wrap{left:55px;top:46px;width:310px;transform-origin:100% 100%;animation:aaBonkHand 1400ms cubic-bezier(.3,.8,.3,1) both}',
      '@keyframes aaBonkHand{0%{transform:translate(34px,-24px) rotate(9deg);opacity:0}12%{opacity:1}26%{transform:translate(10px,-6px) rotate(8deg)}38%{transform:translate(-4px,4px) rotate(-8deg)}47%{transform:translate(0,0) rotate(3deg)}57%{transform:translate(0,0) rotate(0deg)}72%{transform:translate(0,0) rotate(0deg);opacity:1}100%{transform:translate(44px,-22px) rotate(8deg);opacity:0}}',
      '.aa-bonk .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-bonk .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaMark 1400ms ease both}',
      '@keyframes aaMark{0%,36%{opacity:0;transform:scale(.6) rotate(-12deg)}42%{opacity:1;transform:scale(1.05) rotate(0deg)}56%{opacity:0;transform:scale(1.3) rotate(6deg)}100%{opacity:0;transform:scale(1.3) rotate(6deg)}}',
      '.aa-fist .aa-fist-wrap{position:absolute;left:0;top:0;width:320px;offset-path:path("M 330 330 C 305 250 250 190 175 160");offset-rotate:0deg;offset-anchor:50% 50%;animation:aaFistMove 1400ms linear both}',
      '.aa-fist .aa-hand-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaFistMove{0%{offset-distance:0%;opacity:0}12%{opacity:1}36%{offset-distance:100%}43%{offset-distance:85%}52%{offset-distance:100%}60%{offset-distance:92%}72%{offset-distance:100%;opacity:1}100%{offset-distance:0%;opacity:0}}',
      '.aa-fist .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-fist .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaMark 1400ms ease both}',
      '.aa-poke .aa-poke-wrap{position:absolute;left:0;top:0;width:310px;offset-path:path("M 350 340 C 320 290 280 250 245 222");offset-rotate:0deg;offset-anchor:50% 50%;animation:aaPokeMove 1400ms linear both}',
      '.aa-poke .aa-hand-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaPokeMove{0%{offset-distance:0%;opacity:0}12%{opacity:1}34%{offset-distance:100%}41%{offset-distance:86%}50%{offset-distance:100%}58%{offset-distance:93%}70%{offset-distance:100%;opacity:1}100%{offset-distance:0%;opacity:0}}',
      '.aa-poke .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-poke .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaMark 1400ms ease both}',
      '.aa-pinch .aa-pinch-wrap{position:absolute;left:50%;top:50%;width:320px;height:317px;margin-left:-160px;margin-top:-158px;animation:aaPinchWrap 1400ms ease both}',
      '.aa-pinch .aa-frame{position:absolute;left:0;top:0;width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}',
      '.aa-pinch .aa-frame-a{animation:aaPinchA 1400ms linear both}',
      '.aa-pinch .aa-frame-b{animation:aaPinchB 1400ms linear both}',
      '@keyframes aaPinchWrap{0%{opacity:0;transform:scale(.94)}10%{opacity:1;transform:scale(1)}22%{transform:scale(1)}30%{transform:scale(.985)}40%{transform:scale(1)}54%{transform:scale(1)}62%{transform:scale(.985)}72%{transform:scale(1);opacity:1}86%{opacity:1}100%{opacity:0;transform:scale(1.02)}}',
      '@keyframes aaPinchA{0%,21.99%{opacity:1}22%,39.99%{opacity:0}40%,53.99%{opacity:1}54%,71.99%{opacity:0}72%,100%{opacity:1}}',
      '@keyframes aaPinchB{0%,21.99%{opacity:0}22%,39.99%{opacity:1}40%,53.99%{opacity:0}54%,71.99%{opacity:1}72%,100%{opacity:0}}',
      '.aa-pinch .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-pinch .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaHeart 1400ms ease-out both}',
      '.aa-pinch .aa-heart.h2{animation-delay:180ms}',
      '.aa-pinch .aa-heart.h3{animation-delay:360ms}',
      '.aa-flick .aa-flick-wrap{position:absolute;left:50%;top:50%;width:285px;height:275px;margin-left:-142.5px;margin-top:-137.5px;animation:aaFlickWrap 1400ms ease both}',
      '.aa-flick .aa-frame{position:absolute;left:0;top:0;width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}',
      '.aa-flick .aa-frame-a{animation:aaFlickA 1400ms linear both,aaFlickTremble 1400ms linear both}',
      '.aa-flick .aa-frame-b{animation:aaFlickB 1400ms linear both,aaFlickSnap 1400ms cubic-bezier(.2,.9,.3,1) both}',
      '@keyframes aaFlickWrap{0%{opacity:0;transform:scale(.96)}8%{opacity:1;transform:scale(1)}46%{transform:scale(1)}50%{transform:scale(1.015) translate(-2px,-2px)}56%{transform:scale(1)}82%{opacity:1}100%{opacity:0;transform:scale(1.02) translate(2px,0)}}',
      '@keyframes aaFlickA{0%,45.99%{opacity:1}46%,100%{opacity:0}}',
      '@keyframes aaFlickB{0%,45.99%{opacity:0}46%,100%{opacity:1}}',
      '@keyframes aaFlickTremble{0%,7.99%{transform:translate(0,0) rotate(0deg)}10%{transform:translate(-1px,0) rotate(-.5deg)}13%{transform:translate(1px,-1px) rotate(.5deg)}16%{transform:translate(-1px,1px) rotate(-.4deg)}19%{transform:translate(1px,0) rotate(.4deg)}22%{transform:translate(-1px,0) rotate(-.5deg)}25%{transform:translate(1px,-1px) rotate(.5deg)}28%{transform:translate(-1px,1px) rotate(-.4deg)}31%{transform:translate(1px,0) rotate(.4deg)}34%{transform:translate(-1px,0) rotate(-.5deg)}37%{transform:translate(1px,-1px) rotate(.5deg)}40%{transform:translate(-1px,1px) rotate(-.4deg)}43%{transform:translate(1px,0) rotate(.4deg)}46%,100%{transform:translate(0,0) rotate(0deg)}}',
      '@keyframes aaFlickSnap{0%,45.99%{transform:translate(0,0) rotate(0deg) scale(1)}46%{transform:translate(-6px,2px) rotate(-4deg) scale(1.015)}52%{transform:translate(2px,-2px) rotate(2deg) scale(1)}58%{transform:translate(0,0) rotate(0deg)}100%{transform:translate(0,0) rotate(0deg)}}',
      '.aa-flick .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-flick .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaFlickMark 1400ms ease both}',
      '@keyframes aaFlickMark{0%,42%{opacity:0;transform:scale(.6) rotate(-10deg)}48%{opacity:1;transform:scale(1.08) rotate(0deg)}62%{opacity:0;transform:scale(1.3) rotate(6deg)}100%{opacity:0;transform:scale(1.3) rotate(6deg)}}',
      '.aa-bump .aa-hand-wrap{position:absolute;left:50px;top:44px;width:320px;transform-origin:100% 100%;animation:aaBumpHand 1400ms cubic-bezier(.3,.8,.3,1) both}',
      '.aa-bump .aa-hand-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaBumpHand{0%{transform:translate(34px,-24px) rotate(9deg);opacity:0}12%{opacity:1}26%{transform:translate(8px,-6px) rotate(8deg)}38%{transform:translate(-4px,4px) rotate(-9deg)}47%{transform:translate(0,0) rotate(3deg)}57%{transform:translate(0,0) rotate(0deg)}72%{transform:translate(0,0) rotate(0deg);opacity:1}100%{transform:translate(42px,-22px) rotate(8deg);opacity:0}}',
      '.aa-bump .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-bump .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaMark 1400ms ease both}',
      '.aa-slap .aa-hand-wrap{position:absolute;left:50px;top:40px;width:360px;transform-origin:100% 100%;animation:aaSlapHand 1400ms cubic-bezier(.3,.8,.3,1) both}',
      '.aa-slap .aa-hand-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaSlapHand{0%{transform:translate(34px,-24px) rotate(9deg);opacity:0}12%{opacity:1}26%{transform:translate(10px,-6px) rotate(8deg)}38%{transform:translate(-4px,6px) rotate(-9deg)}47%{transform:translate(0,0) rotate(3deg)}57%{transform:translate(0,0) rotate(0deg)}72%{transform:translate(0,0) rotate(0deg);opacity:1}100%{transform:translate(44px,-22px) rotate(8deg);opacity:0}}',
      '.aa-slap .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-slap .aa-mark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaMark 1400ms ease both}',
      '.aa-hug .aa-hug-wrap{position:absolute;left:50%;top:50%;width:320px;height:316px;margin-left:-160px;margin-top:-158px;animation:aaHugWrap 1400ms ease both}',
      '.aa-hug .aa-hug-hand{position:absolute;left:0;top:0;width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}',
      '.aa-hug .aa-hug-left{transform-origin:14% 100%;animation:aaHugLeft 1400ms cubic-bezier(.3,.8,.3,1) both}',
      '.aa-hug .aa-hug-right{transform-origin:86% 100%;animation:aaHugRight 1400ms cubic-bezier(.3,.8,.3,1) both}',
      '@keyframes aaHugWrap{0%{opacity:0}10%{opacity:1}86%{opacity:1}100%{opacity:0}}',
      '@keyframes aaHugLeft{0%,12%{transform:translate(16px,6px) rotate(4deg)}34%{transform:translate(-14px,-4px) rotate(-9deg)}46%{transform:translate(-18px,-6px) rotate(-11deg)}58%{transform:translate(-6px,0) rotate(-3deg)}72%{transform:translate(-2px,2px) rotate(0deg)}86%{transform:translate(-2px,2px) rotate(0deg)}100%{transform:translate(8px,6px) rotate(3deg)}}',
      '@keyframes aaHugRight{0%,12%{transform:translate(-16px,6px) rotate(-4deg)}34%{transform:translate(14px,-4px) rotate(9deg)}46%{transform:translate(18px,-6px) rotate(11deg)}58%{transform:translate(6px,0) rotate(3deg)}72%{transform:translate(2px,2px) rotate(0deg)}86%{transform:translate(2px,2px) rotate(0deg)}100%{transform:translate(-8px,6px) rotate(-3deg)}}',
      '.aa-hug .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-hug .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaHeart 1400ms ease-out both}',
      '.aa-hug .aa-heart.h2{animation-delay:180ms}',
      '.aa-hug .aa-heart.h3{animation-delay:360ms}',
      '.aa-nuzzle .aa-nuzzle-wrap{position:absolute;left:50%;top:50%;width:320px;height:316px;margin-left:-160px;margin-top:-158px;transform-origin:50% 6%;animation:aaNuzzleSway 1400ms ease-in-out both}',
      '.aa-nuzzle .aa-hug-hand{position:absolute;left:0;top:0;width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaNuzzleSway{0%{opacity:0;transform:rotate(0deg)}8%{opacity:1}14%{transform:rotate(0deg)}24%{transform:rotate(-8deg)}38%{transform:rotate(7deg)}52%{transform:rotate(-6deg)}66%{transform:rotate(5deg)}78%{transform:rotate(-3deg)}88%{transform:rotate(0deg);opacity:1}100%{opacity:0;transform:rotate(0deg)}}',
      '.aa-nuzzle .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-nuzzle .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaHeart 1400ms ease-out both}',
      '.aa-nuzzle .aa-heart.h2{animation-delay:180ms}',
      '.aa-nuzzle .aa-heart.h3{animation-delay:360ms}',
      '.aa-pat .aa-taps,.aa-pat .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-pat .aa-tap{opacity:0;transform-box:fill-box;transform-origin:50% 50%;animation:aaTapPulse 1500ms ease both}',
      '.aa-pat .aa-tap.t2{animation-delay:60ms}',
      '@keyframes aaTapPulse{0%,33%{opacity:0;transform:scale(.7)}39%{opacity:.85;transform:scale(1.05)}49%{opacity:0;transform:scale(1.25)}54%{opacity:0;transform:scale(.8)}60%{opacity:.85;transform:scale(1.08)}70%{opacity:0;transform:scale(1.28)}100%{opacity:0;transform:scale(1.28)}}',
      '.aa-pat .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaHeart 1500ms ease-out both}',
      '.aa-pat .aa-heart.h2{animation-delay:160ms}',
      '.aa-pat .aa-heart.h3{animation-delay:320ms}',
      '@keyframes aaHeart{0%{opacity:0;transform:translateY(16px) scale(.4)}30%{opacity:1;transform:translateY(-6px) scale(1)}70%{opacity:1;transform:translateY(-20px) scale(1)}100%{opacity:0;transform:translateY(-48px) scale(.9)}}',
      '.aa-feed .aa-feed-wrap{position:absolute;left:50%;top:50%;width:240px;height:192px;margin-left:-120px;margin-top:-82px;animation:aaFeedBowl 1500ms cubic-bezier(.3,.8,.3,1) both}',
      '.aa-feed .aa-feed-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaFeedBowl{0%{transform:translate(170px,150px) rotate(7deg);opacity:0}10%{opacity:1}34%{transform:translate(-10px,-5px) rotate(-2deg)}42%{transform:translate(5px,3px) rotate(1deg)}50%{transform:translate(-2px,0) rotate(0deg)}58%,86%{transform:translate(0,0) rotate(0deg);opacity:1}100%{transform:translate(0,0) scale(1.03) rotate(0deg);opacity:0}}',
      '.aa-feed .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-feed .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaFeedHeart 1500ms ease-out both}',
      '.aa-feed .aa-heart.h2{animation-delay:80ms}',
      '.aa-feed .aa-heart.h3{animation-delay:160ms}',
      '@keyframes aaFeedHeart{0%,36%{opacity:0;transform:translateY(16px) scale(.4)}46%{opacity:1;transform:translateY(-6px) scale(1)}70%{opacity:1;transform:translateY(-20px) scale(1)}100%{opacity:0;transform:translateY(-48px) scale(.9)}}',
      '.aa-stare .aa-stare-wrap{position:absolute;left:50%;top:50%;width:320px;height:317px;margin-left:-160px;margin-top:-158px;animation:aaStareWrap 1500ms ease both}',
      '.aa-stare .aa-stare-hand{position:absolute;left:0;top:0;width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}',
      '.aa-stare .aa-stare-left{transform-origin:14% 100%;animation:aaStareLeft 1500ms cubic-bezier(.4,.1,.3,1) both}',
      '.aa-stare .aa-stare-right{transform-origin:86% 100%;animation:aaStareRight 1500ms cubic-bezier(.4,.1,.3,1) both}',
      '@keyframes aaStareWrap{0%{opacity:0}8%{opacity:1}88%{opacity:1}100%{opacity:0}}',
      '@keyframes aaStareLeft{0%,8%{transform:rotate(0deg)}34%{transform:rotate(11deg)}46%{transform:rotate(11deg)}78%{transform:rotate(0deg)}100%{transform:rotate(0deg)}}',
      '@keyframes aaStareRight{0%,8%{transform:rotate(0deg)}34%{transform:rotate(-11deg)}46%{transform:rotate(-11deg)}78%{transform:rotate(0deg)}100%{transform:rotate(0deg)}}',
      '.aa-smile .aa-smile-wrap{position:absolute;left:0;top:0;width:420px;height:420px}',
      '.aa-smile .aa-smile-hand{position:absolute;top:76px;width:310px;height:auto;display:block;user-select:none;-webkit-user-drag:none;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 72%,rgba(0,0,0,0) 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 72%,rgba(0,0,0,0) 100%)}',
      '.aa-smile .aa-smile-left{left:-206px;transform-origin:12% 100%;animation:aaSmileLeft 2000ms ease-in-out both}',
      '.aa-smile .aa-smile-right{left:311px;transform-origin:88% 100%;animation:aaSmileRight 2000ms ease-in-out both}',
      '@keyframes aaSmileLeft{0%{transform:rotate(33deg);opacity:0}10%{opacity:1}20%{transform:rotate(33deg)}48%{transform:rotate(-9deg)}78%{transform:rotate(33deg)}88%{transform:rotate(33deg);opacity:1}100%{transform:rotate(30deg);opacity:0}}',
      '@keyframes aaSmileRight{0%{transform:rotate(-33deg);opacity:0}10%{opacity:1}20%{transform:rotate(-33deg)}50%{transform:rotate(10deg)}80%{transform:rotate(-33deg)}88%{transform:rotate(-33deg);opacity:1}100%{transform:rotate(-30deg);opacity:0}}',
      '.aa-smile .aa-hearts{position:absolute;inset:0;pointer-events:none}',
      '.aa-smile .aa-heart{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaSmileHeart 2000ms ease-out both}',
      '.aa-smile .aa-heart.h2{animation-delay:200ms}',
      '.aa-smile .aa-heart.h3{animation-delay:400ms}',
      '@keyframes aaSmileHeart{0%,12%{opacity:0;transform:translateY(16px) scale(.4)}30%{opacity:1;transform:translateY(-6px) scale(1)}70%{opacity:1;transform:translateY(-20px) scale(1)}100%{opacity:0;transform:translateY(-40px) scale(.9)}}',
      '.aa-wave .aa-wave-wrap{position:absolute;left:80px;top:88px;width:260px;height:245px;transform-origin:80% 100%;animation:aaWaveHand 1600ms ease-in-out both}',
      '.aa-wave .aa-wave-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
      '@keyframes aaWaveHand{0%{transform:rotate(-10deg);opacity:0}8%{opacity:1}14%{transform:rotate(-10deg)}26%{transform:rotate(14deg)}38%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}62%{transform:rotate(-12deg)}74%{transform:rotate(10deg)}84%{transform:rotate(0deg);opacity:1}100%{transform:rotate(0deg);opacity:0}}',
      '.aa-wave .aa-wave-ghost{position:absolute;left:80px;top:88px;width:260px;height:245px;display:block;transform-origin:80% 100%;pointer-events:none;animation:aaWaveHand 1600ms ease-in-out both}',
      '.aa-wave .aa-wave-ghost.g1{filter:opacity(.16);animation-delay:70ms}',
      '.aa-wave .aa-wave-ghost.g2{filter:opacity(.08);animation-delay:140ms}',
      '.aa-wave .aa-marks{position:absolute;inset:0;pointer-events:none}',
      '.aa-wave .aa-spark{transform-box:fill-box;transform-origin:50% 50%;opacity:0;animation:aaWaveSpark 1600ms ease both}',
      '.aa-wave .aa-spark.s2{animation-delay:90ms}',
      '.aa-wave .aa-spark.s3{animation-delay:180ms}',
      '@keyframes aaWaveSpark{0%,10%{opacity:0;transform:scale(.5) rotate(-10deg)}20%{opacity:.95;transform:scale(1) rotate(0deg)}30%{opacity:0;transform:scale(1.3) rotate(18deg)}40%{opacity:.95;transform:scale(1) rotate(0deg)}50%{opacity:0;transform:scale(1.3) rotate(18deg)}60%{opacity:.95;transform:scale(1) rotate(0deg)}70%{opacity:0;transform:scale(1.3) rotate(18deg)}100%{opacity:0;transform:scale(1.3) rotate(18deg)}}',
      '.aa-generic .aa-badge{transform-box:fill-box;transform-origin:50% 50%;animation:aaBadge 1100ms cubic-bezier(.2,.9,.3,1) both}',
      '@keyframes aaBadge{0%{opacity:0;transform:scale(.82) translateY(10px)}22%{opacity:1;transform:scale(1.03)}34%{transform:scale(.99)}60%{opacity:1;transform:scale(1)}100%{opacity:0;transform:translateY(-10px) scale(.98)}}',
      '@media (prefers-reduced-motion: reduce){.aa-pat .aa-hand-wrap,.aa-pat .aa-heart,.aa-generic .aa-badge{animation:none!important;opacity:1!important;transform:none!important}.aa-pat .aa-tap{display:none}.aa-fist .aa-fist-wrap{animation:none!important;opacity:1!important;offset-distance:100%!important}.aa-poke .aa-poke-wrap{animation:none!important;opacity:1!important;offset-distance:100%!important}.aa-pinch .aa-pinch-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-pinch .aa-frame{animation:none!important}.aa-pinch .aa-frame-b{opacity:0!important}.aa-flick .aa-flick-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-flick .aa-frame{animation:none!important}.aa-flick .aa-frame-b{opacity:0!important}.aa-bump .aa-hand-wrap,.aa-slap .aa-hand-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-hug .aa-hug-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-hug .aa-hug-hand{animation:none!important}.aa-nuzzle .aa-nuzzle-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-feed .aa-feed-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-feed .aa-heart{animation:none!important;opacity:1!important;transform:none!important}.aa-stare .aa-stare-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-stare .aa-stare-hand{animation:none!important}.aa-smile .aa-smile-hand{animation:none!important;opacity:1!important}.aa-smile .aa-heart{animation:none!important;opacity:1!important;transform:none!important}.aa-wave .aa-wave-wrap{animation:none!important;opacity:1!important;transform:none!important}.aa-wave .aa-wave-ghost,.aa-wave .aa-spark{display:none}}',
    ].join('');

    function createOwnedStyle(css) {
      const el = document.createElement('style');
      el.setAttribute('data-plugin', STYLE_OWNER_ID);
      el.textContent = css;
      document.head.appendChild(el);
      return el;
    }

    async function getJson(url) {
      try {
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) return null;
        return await response.json();
      } catch {
        return null;
      }
    }

    async function postJson(url, payload) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await response.json().catch(() => null);
        if (data && typeof data === 'object') return { ...data, httpStatus: response.status };
        return { ok: false, status: response.status };
      } catch {
        return null;
      }
    }

    function describeError(res) {
      if (!res) return '宿主接口不可用';
      if (res.error === 'unknown_action') return '这个动作不存在了，刷新一下';
      if (res.error === 'disabled') return '动作互动已被宿主配置关闭';
      if (res.error === 'missing_session') return '当前会话还没准备好';
      if (res.error === 'bad_settings') return (Array.isArray(res.errors) && res.errors[0]) || res.detail || '保存失败';
      if (res.error === 'bad_json') return '请求格式不对';
      return res.error || '操作失败';
    }

    function displayDescription(description, actor = 'user', pronouns) {
      const p = pronouns && typeof pronouns === 'object' ? pronouns : currentPronouns;
      const her = typeof p.her === 'string' && p.her.trim() ? p.her.trim() : DEFAULT_PRONOUNS.her;
      const you = typeof p.you === 'string' && p.you.trim() ? p.you.trim() : DEFAULT_PRONOUNS.you;
      const to = actor === 'assistant' ? her : you;
      const from = actor === 'assistant' ? you : her;
      const raw = String(description ?? '').trim() || '动作';
      const body = raw.split('{ta}').join(to);
      return `${from}${body}`;
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    const HEART_PATH = 'M0 6 C-6 -4 -20 0 -20 12 C-20 22 -8 28 0 36 C8 28 20 22 20 12 C20 0 6 -4 0 6 Z';

    function patAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-pat">
  <div class="aa-hand-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/hand-pat.webp" alt="" draggable="false"></div>
  <svg class="aa-taps" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-tap t1" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round">
      <path d="M90 186 q30 16 58 0"/><path d="M150 186 q26 14 52 0"/>
    </g>
    <g class="aa-tap t2" fill="none" stroke="${c.primary}" stroke-width="4" stroke-linecap="round">
      <path d="M98 202 q38 18 82 0"/>
    </g>
  </svg>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(72 92) scale(.72) rotate(-14)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(350 96) scale(.62) rotate(12)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(300 44) scale(.5) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function ruffleAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-pat aa-ruffle">
  <div class="aa-hand-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/hand-pat.webp" alt="" draggable="false"></div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(72 92) scale(.72) rotate(-14)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(350 96) scale(.62) rotate(12)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(300 44) scale(.5) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function bonkAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-pat aa-bonk">
  <div class="aa-hand-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/hand-open.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M104 162 L86 148" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M98 182 L74 180" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M106 202 L88 218" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M130 208 L132 232" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M84 192 l4 7 l7 4 l-7 4 l-4 7 l-4 -7 l-7 -4 l7 -4 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function hammerAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-fist">
  <div class="aa-fist-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/fist.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M70 96 L44 84" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M62 118 L34 118" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M74 140 L52 158" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M104 62 L106 34" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M114 92 l5 9 l9 5 l-9 5 l-5 9 l-5 -9 l-9 -5 l9 -5 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function pokeAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-poke">
  <div class="aa-poke-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/hand-open.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M74 92 L52 80" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M68 112 L44 114" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M82 128 L62 144" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M112 72 L116 46" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M120 98 l5 9 l9 5 l-9 5 l-5 9 l-5 -9 l-9 -5 l9 -5 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function pinchAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-pinch">
  <div class="aa-pinch-wrap">
    <img class="aa-frame aa-frame-a" src="/dsh-action-action/assets/hug.webp" alt="" draggable="false">
    <img class="aa-frame aa-frame-b" src="/dsh-action-action/assets/pinch.webp" alt="" draggable="false">
  </div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(190 150) scale(.56) rotate(-12)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(238 122) scale(.48) rotate(10)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(212 84) scale(.42) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function flickAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-flick">
  <div class="aa-flick-wrap">
    <img class="aa-frame aa-frame-a" src="/dsh-action-action/assets/flick-1.webp" alt="" draggable="false">
    <img class="aa-frame aa-frame-b" src="/dsh-action-action/assets/flick-2.webp" alt="" draggable="false">
  </div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M62 64 L38 54" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M54 84 L30 86" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M68 102 L50 118" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M92 46 L96 20" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M100 72 l5 9 l9 5 l-9 5 l-5 9 l-5 -9 l-9 -5 l9 -5 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function headbuttAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-bump">
  <div class="aa-hand-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/fist.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M70 96 L44 84" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M62 118 L34 118" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M74 140 L52 158" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M104 62 L106 34" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M114 92 l5 9 l9 5 l-9 5 l-5 9 l-5 -9 l-9 -5 l9 -5 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function slapAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-slap">
  <div class="aa-hand-wrap"><img class="aa-hand-img" src="/dsh-action-action/assets/hand-pat.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-mark">
      <path d="M118 208 L92 196" fill="none" stroke="${c.primary}" stroke-width="6" stroke-linecap="round"/>
      <path d="M108 228 L82 230" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M122 248 L102 266" fill="none" stroke="${c.primary}" stroke-width="5" stroke-linecap="round"/>
      <path d="M150 178 L156 154" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
      <path d="M160 206 l5 9 l9 5 l-9 5 l-5 9 l-5 -9 l-9 -5 l9 -5 z" fill="${c.accent}"/>
    </g>
  </svg>
</div>`;
    }

    function hugAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-hug">
  <div class="aa-hug-wrap">
    <img class="aa-hug-hand aa-hug-left" src="/dsh-action-action/assets/hug-left.webp" alt="" draggable="false">
    <img class="aa-hug-hand aa-hug-right" src="/dsh-action-action/assets/hug-right.webp" alt="" draggable="false">
  </div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(190 150) scale(.56) rotate(-12)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(238 122) scale(.48) rotate(10)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(212 84) scale(.42) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function nuzzleAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-nuzzle">
  <div class="aa-nuzzle-wrap">
    <img class="aa-hug-hand" src="/dsh-action-action/assets/hug-left.webp" alt="" draggable="false">
    <img class="aa-hug-hand" src="/dsh-action-action/assets/hug-right.webp" alt="" draggable="false">
  </div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(190 150) scale(.56) rotate(-12)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(238 122) scale(.48) rotate(10)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(212 84) scale(.42) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function feedAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-feed">
  <div class="aa-feed-wrap"><img class="aa-feed-img" src="/dsh-action-action/assets/rice.webp" alt="" draggable="false"></div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(120 120) scale(.72) rotate(-14)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(304 116) scale(.62) rotate(12)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(230 86) scale(.5) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function stareAnimation() {
      return `<div class="aa-scene aa-stare">
  <div class="aa-stare-wrap">
    <img class="aa-stare-hand aa-stare-left" src="/dsh-action-action/assets/pinch-left.webp" alt="" draggable="false">
    <img class="aa-stare-hand aa-stare-right" src="/dsh-action-action/assets/pinch-right.webp" alt="" draggable="false">
  </div>
</div>`;
    }

    function smileAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-smile">
  <div class="aa-smile-wrap">
    <img class="aa-smile-hand aa-smile-left" src="/dsh-action-action/assets/hand-open-flip.webp" alt="" draggable="false">
    <img class="aa-smile-hand aa-smile-right" src="/dsh-action-action/assets/hand-open.webp" alt="" draggable="false">
  </div>
  <svg class="aa-hearts" viewBox="0 0 420 420" aria-hidden="true">
    <g class="aa-heart h1"><g transform="translate(150 156) scale(.62) rotate(-12)"><path d="${HEART_PATH}" fill="${c.primary}"/></g></g>
    <g class="aa-heart h2"><g transform="translate(286 138) scale(.54) rotate(10)"><path d="${HEART_PATH}" fill="${c.secondary}"/></g></g>
    <g class="aa-heart h3"><g transform="translate(216 100) scale(.44) rotate(-6)"><path d="${HEART_PATH}" fill="${c.accent}"/></g></g>
  </svg>
</div>`;
    }

    function waveAnimation(paletteId) {
      const c = paletteOf(paletteId);
      return `<div class="aa-scene aa-wave">
  <img class="aa-wave-ghost g2" src="/dsh-action-action/assets/wave.webp" alt="" draggable="false">
  <img class="aa-wave-ghost g1" src="/dsh-action-action/assets/wave.webp" alt="" draggable="false">
  <div class="aa-wave-wrap"><img class="aa-wave-img" src="/dsh-action-action/assets/wave.webp" alt="" draggable="false"></div>
  <svg class="aa-marks" viewBox="0 0 420 420" aria-hidden="true">
    <g transform="translate(150 118)"><g class="aa-spark s1"><path transform="scale(.8)" d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="${c.accent}"/></g></g>
    <g transform="translate(226 76)"><g class="aa-spark s2"><path transform="scale(.62)" d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="${c.secondary}"/></g></g>
    <g transform="translate(112 178)"><g class="aa-spark s3"><path transform="scale(.55)" d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="${c.primary}"/></g></g>
  </svg>
</div>`;
    }

    function genericAnimation(paletteId, event) {
      const c = paletteOf(paletteId);
      const name = escapeHtml((event && event.name) || '动作');
      return `<svg class="aa-svg" viewBox="0 0 320 200" width="300" height="190" aria-hidden="true">
  <g class="aa-badge">
    <rect x="52" y="70" width="216" height="58" rx="29" fill="${c.cream}" stroke="${c.ink}" stroke-width="5"/>
    <text x="160" y="107" text-anchor="middle" font-size="22" font-weight="600" fill="${c.ink}">${name}</text>
  </g>
</svg>`;
    }

    function createActionStage() {
      if (typeof document === 'undefined' || !document.body) return null;
      const previous = window.__DSH_ACTION_STAGE__;
      if (previous && typeof previous.dispose === 'function') {
        try { previous.dispose(); } catch { /* 旧舞台已不在 */ }
      }
      const root = document.createElement('div');
      root.className = 'action-stage';
      root.setAttribute('data-action-stage', '1');
      root.setAttribute('aria-hidden', 'true');
      document.body.appendChild(root);
      const seen = new Set();
      const stage = {
        root,
        play(event, paletteId) {
          if (!event) return;
          const key = `${event.seq ?? ''}:${event.at ?? ''}`;
          if (seen.has(key)) return;
          seen.add(key);
          if (seen.size > 200) seen.delete(seen.values().next().value);
          const actionId = String(event.actionId || '');
          const isPat = actionId === 'pat' || (!actionId && event.name === '摸摸头');
          const isRuffle = actionId === 'ruffle' || (!actionId && event.name === '揉头发');
          const isBonk = actionId === 'bonk' || (!actionId && event.name === '敲一下');
          const isHammer = actionId === 'hammer' || (!actionId && event.name === '锤了一下');
          const isPoke = actionId === 'poke' || (!actionId && event.name === '戳一下');
          const isPinch = actionId === 'pinch' || (!actionId && event.name === '捏脸');
          const isFlick = actionId === 'flick' || (!actionId && event.name === '弹脑门');
          const isBump = actionId === 'headbutt' || (!actionId && event.name === '撞一下');
          const isSlap = actionId === 'slap' || (!actionId && event.name === '拍一下');
          const isHug = actionId === 'hug' || (!actionId && event.name === '抱抱');
          const isNuzzle = actionId === 'nuzzle' || (!actionId && event.name === '蹭蹭');
          const isFeed = actionId === 'feed' || (!actionId && event.name === '投喂');
          const isStare = actionId === 'stare' || (!actionId && event.name === '盯着看');
          const isSmile = actionId === 'smile' || (!actionId && event.name === '笑了一下');
          const isWave = actionId === 'wave' || (!actionId && event.name === '挥挥手');
          const isHand = isPat || isRuffle;
          const actor = document.createElement('div');
          actor.className = 'action-actor ' + (isPat ? 'aa-pat' : isRuffle ? 'aa-pat aa-ruffle' : isBonk ? 'aa-pat aa-bonk' : isHammer ? 'aa-fist' : isPoke ? 'aa-poke' : isPinch ? 'aa-pinch' : isFlick ? 'aa-flick' : isBump ? 'aa-bump' : isSlap ? 'aa-slap' : isHug ? 'aa-hug' : isNuzzle ? 'aa-nuzzle' : isFeed ? 'aa-feed' : isStare ? 'aa-stare' : isSmile ? 'aa-smile' : isWave ? 'aa-wave' : 'aa-generic');
          actor.dataset.action = actionId || 'generic';
          actor.dataset.actor = event.actor === 'assistant' ? 'assistant' : 'user';
          actor.innerHTML = isPat
            ? patAnimation(paletteId)
            : isRuffle ? ruffleAnimation(paletteId)
              : isBonk ? bonkAnimation(paletteId)
                : isHammer ? hammerAnimation(paletteId)
                  : isPoke ? pokeAnimation(paletteId)
                    : isPinch ? pinchAnimation(paletteId)
                      : isFlick ? flickAnimation(paletteId)
                        : isBump ? headbuttAnimation(paletteId)
                          : isSlap ? slapAnimation(paletteId)
                            : isHug ? hugAnimation(paletteId)
                              : isNuzzle ? nuzzleAnimation(paletteId)
                                : isFeed ? feedAnimation(paletteId)
                                  : isStare ? stareAnimation()
                                    : isSmile ? smileAnimation(paletteId)
                                      : isWave ? waveAnimation(paletteId) : genericAnimation(paletteId, event);
          root.appendChild(actor);
          window.setTimeout(() => { actor.remove(); }, isSmile ? 2160 : isWave ? 1760 : (isFeed || isStare || isHand) ? 1660 : (isBonk || isHammer || isPoke || isPinch || isFlick || isBump || isSlap || isHug || isNuzzle) ? 1560 : 1260);
        },
        dispose() {
          root.remove();
          if (window.__DSH_ACTION_STAGE__ === stage) {
            try { delete window.__DSH_ACTION_STAGE__; } catch { window.__DSH_ACTION_STAGE__ = undefined; }
          }
        },
      };
      window.__DSH_ACTION_STAGE__ = stage;
      return stage;
    }

    function HandIcon(props) {
      const size = Number(props?.size) || 20;
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
        strokeLinecap: 'round', strokeLinejoin: 'round', style: { display: 'block' },
      },
        h('path', { d: 'M8 13V5.5a1.5 1.5 0 0 1 3 0V11' }),
        h('path', { d: 'M11 11V4.5a1.5 1.5 0 0 1 3 0V11' }),
        h('path', { d: 'M14 11V6a1.5 1.5 0 0 1 3 0v7' }),
        h('path', { d: 'M17 13v-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.8-2.4l-3.6-4.8a1.6 1.6 0 0 1 2.5-2l1.4 1.7' }),
      );
    }

    function makeActionStore() {
      let state = { open: false, actions: [], pending: null, palette: DEFAULT_PALETTE, pronouns: { ...DEFAULT_PRONOUNS } };
      const subs = new Set();
      return {
        get: () => state,
        set: (patch) => {
          state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
          for (const fn of [...subs]) fn();
        },
        subscribe: (fn) => {
          subs.add(fn);
          return () => subs.delete(fn);
        },
      };
    }

    function ActionTrigger(props) {
      const store = props.store;
      const state = React.useSyncExternalStore(store.subscribe, store.get);
      const pending = state.pending;
      const pendingName = pending
        ? (state.actions.find((item) => item.id === pending.actionId)?.name ?? pending.actionId)
        : '';
      return h('button', {
        type: 'button',
        className: 'action-trigger' + (state.open ? ' active' : '') + (pending ? ' armed' : ''),
        title: pendingName ? `动作互动（已选：${pendingName}）` : '动作互动',
        'aria-label': pendingName ? `动作互动，已选：${pendingName}` : '动作互动',
        'aria-expanded': Boolean(state.open),
        'data-action-trigger': '1',
        onClick: (event) => {
          event.preventDefault();
          event.stopPropagation();
          store.set((prev) => ({ ...prev, open: !prev.open }));
        },
      }, h(HandIcon, { size: 20 }));
    }

    function ActionPicker(props) {
      const store = props.store;
      const stage = props.stage || null;
      const sessionId = typeof props.sessionId === 'string' ? props.sessionId : '';
      const state = React.useSyncExternalStore(store.subscribe, store.get);
      const { open, pending, actions } = state;
      const [speech, setSpeech] = React.useState('');
      const [error, setError] = React.useState('');
      const [loaded, setLoaded] = React.useState(false);
      const pendingRef = React.useRef(null);
      const speechRef = React.useRef('');
      const paletteRef = React.useRef(DEFAULT_PALETTE);
      const sinceRef = React.useRef(null);
      pendingRef.current = pending;
      speechRef.current = speech;

      React.useEffect(() => {
        if (!sessionId) return undefined;
        let alive = true;
        const token = {};
        window.__DSH_ACTION_ACTION_POLLER__ = token;
        const isCurrent = () => alive && window.__DSH_ACTION_ACTION_POLLER__ === token;
        const refresh = async () => {
          if (!isCurrent()) return;
          const data = await getJson(`${STATE_API}?sessionId=${encodeURIComponent(sessionId)}`);
          if (!isCurrent() || !data) return;
          setLoaded(true);
          if (Array.isArray(data.actions)) store.set({ actions: data.actions });
          if (typeof data.palette === 'string') {
            paletteRef.current = data.palette;
            store.set({ palette: data.palette });
          }
          if (data.pronouns && typeof data.pronouns === 'object') {
            const next = {
              her: typeof data.pronouns.her === 'string' && data.pronouns.her.trim() ? data.pronouns.her.trim() : DEFAULT_PRONOUNS.her,
              you: typeof data.pronouns.you === 'string' && data.pronouns.you.trim() ? data.pronouns.you.trim() : DEFAULT_PRONOUNS.you,
            };
            currentPronouns = next;
            store.set({ pronouns: next });
          }
          const server = data.pending ?? null;
          const current = pendingRef.current;
          if (!server) {
            if (current) {
              pendingRef.current = null;
              store.set({ pending: null });
              setSpeech('');
            }
          } else if (!current || current.actionId !== server.actionId) {
            pendingRef.current = server;
            store.set({ pending: server });
            setSpeech(String(server.speech ?? ''));
          } else if (current.armedAt !== server.armedAt) {
            pendingRef.current = server;
            store.set({ pending: server });
          }
          const since = sinceRef.current;
          const query = since === null
            ? `${EVENTS_API}?sessionId=${encodeURIComponent(sessionId)}`
            : `${EVENTS_API}?sessionId=${encodeURIComponent(sessionId)}&since=${since}`;
          const log = await getJson(query);
          if (!isCurrent() || !log) return;
          if (typeof log.cursor === 'number') sinceRef.current = log.cursor;
          if (stage && Array.isArray(log.events)) {
            for (const item of log.events) stage.play(item, paletteRef.current);
          }
        };
        refresh();
        const timer = window.setInterval(refresh, 900);
        return () => {
          alive = false;
          window.clearInterval(timer);
          if (window.__DSH_ACTION_ACTION_POLLER__ === token) {
            try { delete window.__DSH_ACTION_ACTION_POLLER__; } catch { window.__DSH_ACTION_ACTION_POLLER__ = undefined; }
          }
        };
      }, [sessionId, store, stage]);

      React.useEffect(() => {
        if (!open) return undefined;
        const onDown = (event) => {
          const target = event?.target;
          if (target && typeof target.closest === 'function'
            && (target.closest('.action-picker') || target.closest('.action-trigger'))) return;
          store.set({ open: false });
        };
        const onKey = (event) => {
          if (event.key === 'Escape') store.set({ open: false });
        };
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
          document.removeEventListener('pointerdown', onDown);
          document.removeEventListener('keydown', onKey);
        };
      }, [open, store]);

      const arm = async (actionId, nextSpeech, keepLocal) => {
        if (!sessionId) return false;
        setError('');
        const res = await postJson(ARM_API, { sessionId, actionId, speech: nextSpeech ?? '' });
        if (res?.ok && res.pending) {
          pendingRef.current = res.pending;
          store.set({ pending: res.pending });
          if (!keepLocal) setSpeech(String(res.pending.speech ?? ''));
          return true;
        }
        setError(describeError(res));
        return false;
      };

      const choose = (item) => {
        void arm(item.id, typeof item.speech === 'string' ? item.speech : '', false);
      };

      const changeSpeech = (value) => {
        setSpeech(value);
        speechRef.current = value;
        const current = pendingRef.current;
        if (current) void arm(current.actionId, value, true);
      };

      const clearPending = async () => {
        pendingRef.current = null;
        store.set({ pending: null });
        setSpeech('');
        setError('');
        const res = await postJson(DISARM_API, { sessionId });
        if (!res?.ok) setError(describeError(res));
      };

      if (!open) return null;

      const selected = pending ? actions.find((item) => item.id === pending.actionId) : null;
      const selectedName = selected?.name ?? pending?.actionId ?? '';

      return h('div', {
        className: 'action-picker',
        'data-action-picker': '1',
        role: 'dialog',
        'aria-label': '动作互动',
        onClick: (event) => event.stopPropagation(),
      },
        h('div', { className: 'ap-head' },
          h('span', { className: 'ap-title' }, '动作互动'),
          pending
            ? h('span', { className: 'ap-state' }, `已就绪：${selectedName}`)
            : h('span', { className: 'ap-hint' }, '选一个动作，随下一条消息一起发出去'),
          h('button', {
            type: 'button', className: 'ap-close', 'aria-label': '关闭',
            onClick: () => store.set({ open: false }),
          }, '×'),
        ),
        pending ? h('div', { className: 'ap-selected' },
          h('span', { className: 'ap-selected-name' }, selectedName),
          h('input', {
            type: 'text', className: 'ap-input', value: speech,
            placeholder: '附带一句（可选）', 'aria-label': '动作附带话语',
            onChange: (event) => changeSpeech(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                store.set({ open: false });
              }
            },
          }),
          h('button', { type: 'button', className: 'ap-cancel', onClick: () => { void clearPending(); } }, '取消动作'),
          h('button', { type: 'button', className: 'ap-done', onClick: () => store.set({ open: false }) }, '好了'),
        ) : null,
        h('div', { className: 'ap-grid' },
          actions.length === 0
            ? h('span', { className: 'ap-empty' }, loaded ? '还没有动作，去设置里加一个' : '加载中…')
            : actions.map((item) => h('button', {
              key: item.id,
              type: 'button',
              className: 'ap-chip' + (pending?.actionId === item.id ? ' on' : ''),
              title: displayDescription(item.description, 'user', state.pronouns),
              'aria-pressed': pending?.actionId === item.id,
              onClick: () => choose(item),
            }, item.name)),
        ),
        h('div', { className: 'ap-foot' }, '设置 → 动作互动：改动作、加动作、恢复默认'),
        error ? h('div', { className: 'ap-error' }, error) : null,
      );
    }

    function Modal({ title, children, onClose }) {
      return h('div', {
        style: {
          position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
        },
        onClick: onClose,
      },
        h('div', {
          onClick: (event) => event.stopPropagation(),
          style: {
            width: 'min(680px, 92vw)', maxHeight: '86vh', overflow: 'auto',
            background: 'var(--dsw-alias-bg-layer-1, #1b1b1d)',
            border: `1px solid ${palette.border}`, borderRadius: 14,
            padding: 18, display: 'flex', flexDirection: 'column', gap: 12,
            boxShadow: '0 18px 60px rgba(0,0,0,0.45)',
          },
        },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 } },
            h('div', { style: { color: palette.title, fontSize: 15, fontWeight: 600 } }, title),
            h('button', {
              type: 'button', onClick: onClose,
              style: { border: 'none', background: 'transparent', color: palette.weak, cursor: 'pointer', fontSize: 18 },
              'aria-label': '关闭',
            }, '×'),
          ),
          children,
        ),
      );
    }

    function buttonStyle(primary) {
      return {
        padding: '7px 14px', borderRadius: 9, cursor: 'pointer', fontSize: 12,
        border: primary ? 'none' : `1px solid ${palette.border}`,
        background: primary ? palette.accent : palette.card,
        color: primary ? '#fff' : palette.title,
      };
    }

    function fieldStyle(multiline) {
      return {
        width: '100%', minHeight: multiline ? 64 : undefined, resize: 'vertical',
        padding: '7px 10px', borderRadius: 8, boxSizing: 'border-box',
        background: palette.card, color: palette.title, border: `1px solid ${palette.border}`,
        fontSize: 12, lineHeight: 1.5, fontFamily: 'inherit',
      };
    }

    function ActionEditor({ draft, isNew, actions, onClose, onSave }) {
      const [id, setId] = React.useState(draft.id ?? '');
      const [name, setName] = React.useState(draft.name ?? '');
      const [description, setDescription] = React.useState(draft.description ?? '');
      const [speech, setSpeech] = React.useState(draft.speech ?? '');
      const [errors, setErrors] = React.useState([]);

      const submit = () => {
        const next = [];
        const nextId = String(id).trim();
        const nextName = name.trim();
        if (!ID_PATTERN.test(nextId)) next.push('id 要写成小写英文开头，只能含小写字母、数字、下划线或连字符，最长 32 位');
        if (!nextName) next.push('动作名不能为空');
        if (nextName.length > 24) next.push('动作名最多 24 字');
        if (isNew && actions.some((item) => item.id === nextId)) next.push(`id ${nextId} 已经存在`);
        if (description.length > 200) next.push('动作描写最多 200 字');
        if (speech.length > 120) next.push('默认话语最多 120 字');
        if (next.length > 0) {
          setErrors(next);
          return;
        }
        onSave({
          id: nextId,
          name: nextName,
          description: description.trim() || nextName,
          speech: speech.trim(),
        });
      };

      const field = (label, value, onChange, placeholder, multiline, disabled) => h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: 4 },
      },
        h('span', { style: { color: palette.text, fontSize: 12 } }, label),
        h(multiline ? 'textarea' : 'input', {
          value,
          placeholder,
          disabled: Boolean(disabled),
          onChange: (event) => onChange(event.target.value),
          style: { ...fieldStyle(multiline), opacity: disabled ? 0.65 : 1 },
        }),
      );

      return h(Modal, { title: isNew ? '新增动作' : '编辑动作', onClose },
        field('id（英文小写，作为动作的标识）', id, setId, '例如 pat', false, !isNew),
        field('动作名', name, setName, '例如 摸摸头'),
        field('动作描写（{ta} 会替换成动作对象）', description, setDescription, '例如 轻轻摸了摸{ta}的头', true),
        field('默认话语（可选，选中这个动作时带入输入框）', speech, setSpeech, '例如 乖。'),
        description.trim() || name.trim()
          ? h('div', {
            style: { color: palette.weak, fontSize: 11, padding: '8px 10px', borderRadius: 8, border: `1px solid ${palette.border}` },
          }, `模型会看到：${displayDescription(description.trim() || name.trim())}`)
          : null,
        errors.length > 0 ? h('div', {
          style: { color: palette.danger, fontSize: 12, padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(224,108,117,0.35)' },
        }, ...errors.map((error) => h('div', { key: error }, error))) : null,
        h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
          h('button', { type: 'button', style: buttonStyle(false), onClick: onClose }, '取消'),
          h('button', { type: 'button', style: buttonStyle(true), onClick: submit }, '保存'),
        ),
      );
    }

    function SettingsPage() {
      const [actions, setActions] = React.useState(null);
      const [file, setFile] = React.useState('');
      const [animPalette, setAnimPalette] = React.useState(DEFAULT_PALETTE);
      const [pronouns, setPronouns] = React.useState({ ...DEFAULT_PRONOUNS });
      const [errors, setErrors] = React.useState([]);
      const [notice, setNotice] = React.useState('');
      const [editor, setEditor] = React.useState(null);
      const [confirmReset, setConfirmReset] = React.useState(false);
      const [confirmDelete, setConfirmDelete] = React.useState(null);

      React.useEffect(() => {
        let alive = true;
        getJson(SETTINGS_API).then((data) => {
          if (!alive) return;
          if (Array.isArray(data?.actions)) {
            setActions(data.actions);
            setFile(String(data.file ?? ''));
            if (typeof data.palette === 'string') setAnimPalette(data.palette);
            if (data.pronouns && typeof data.pronouns === 'object') {
              const nextPronouns = {
                her: typeof data.pronouns.her === 'string' && data.pronouns.her.trim() ? data.pronouns.her : DEFAULT_PRONOUNS.her,
                you: typeof data.pronouns.you === 'string' && data.pronouns.you.trim() ? data.pronouns.you : DEFAULT_PRONOUNS.you,
              };
              setPronouns(nextPronouns);
              currentPronouns = nextPronouns;
            }
          } else {
            setErrors(['设置接口不可用，宿主插件可能还没加载']);
          }
        });
        return () => { alive = false; };
      }, []);

      const saveActions = async (next) => {
        const res = await postJson(SETTINGS_API, { actions: next, palette: animPalette, pronouns });
        if (res?.ok && Array.isArray(res.actions)) {
          setActions(res.actions);
          if (typeof res.palette === 'string') setAnimPalette(res.palette);
          if (res.pronouns && typeof res.pronouns === 'object') {
            const nextPronouns = { her: res.pronouns.her, you: res.pronouns.you };
            setPronouns(nextPronouns);
            currentPronouns = nextPronouns;
          }
          setErrors([]);
          setNotice('已保存');
          return true;
        }
        setNotice('');
        setErrors(Array.isArray(res?.errors) && res.errors.length > 0 ? res.errors : [describeError(res)]);
        return false;
      };

      const changePalette = async (id) => {
        setAnimPalette(id);
        const res = await postJson(SETTINGS_API, { actions, palette: id, pronouns });
        if (res?.ok && Array.isArray(res.actions)) {
          setActions(res.actions);
          if (typeof res.palette === 'string') setAnimPalette(res.palette);
          if (res.pronouns && typeof res.pronouns === 'object') {
            const nextPronouns = { her: res.pronouns.her, you: res.pronouns.you };
            setPronouns(nextPronouns);
            currentPronouns = nextPronouns;
          }
          setErrors([]);
          setNotice('配色已保存');
        } else {
          setNotice('');
          setErrors(Array.isArray(res?.errors) && res.errors.length > 0 ? res.errors : [describeError(res)]);
        }
      };

      const savePronouns = async (next = pronouns) => {
        const res = await postJson(SETTINGS_API, { pronouns: next });
        if (res?.ok && Array.isArray(res.actions)) {
          setActions(res.actions);
          if (typeof res.palette === 'string') setAnimPalette(res.palette);
          if (res.pronouns && typeof res.pronouns === 'object') {
            const nextPronouns = { her: res.pronouns.her, you: res.pronouns.you };
            setPronouns(nextPronouns);
            currentPronouns = nextPronouns;
          }
          setErrors([]);
          setNotice('人称已保存');
          return true;
        }
        setNotice('');
        setErrors(Array.isArray(res?.errors) && res.errors.length > 0 ? res.errors : [describeError(res)]);
        return false;
      };

      const resetPronouns = async () => {
        const next = { ...DEFAULT_PRONOUNS };
        setPronouns(next);
        await savePronouns(next);
      };

      const resetAll = async () => {
        setConfirmReset(false);
        const res = await postJson(SETTINGS_API, { action: 'reset' });
        if (res?.ok && Array.isArray(res.actions)) {
          setActions(res.actions);
          if (typeof res.palette === 'string') setAnimPalette(res.palette);
          if (res.pronouns && typeof res.pronouns === 'object') {
            const nextPronouns = { her: res.pronouns.her, you: res.pronouns.you };
            setPronouns(nextPronouns);
            currentPronouns = nextPronouns;
          }
          else { setPronouns({ ...DEFAULT_PRONOUNS }); currentPronouns = { ...DEFAULT_PRONOUNS }; }
          setErrors([]);
          setNotice('已恢复默认');
        } else {
          setNotice('');
          setErrors(Array.isArray(res?.errors) && res.errors.length > 0 ? res.errors : [describeError(res)]);
        }
      };

      if (actions === null) {
        return h('div', { style: { color: palette.text, fontSize: 13, padding: 4 } },
          errors.length > 0 ? errors[0] : '动作互动设置加载中…');
      }

      const saveDraft = async (draft, isNew) => {
        const next = isNew
          ? [...actions, draft]
          : actions.map((item) => (item.id === draft.id ? { ...item, ...draft } : item));
        const ok = await saveActions(next);
        if (ok) setEditor(null);
        return ok;
      };

      const removeAction = async (id) => {
        setConfirmDelete(null);
        if (actions.length <= 1) {
          setErrors(['至少要保留一个动作']);
          return;
        }
        await saveActions(actions.filter((item) => item.id !== id));
      };

      const pronounField = (label, key) => h('label', {
        style: { display: 'flex', flexDirection: 'column', gap: 4, color: palette.text, fontSize: 12 },
      },
        h('span', null, `${label}（默认 ${DEFAULT_PRONOUNS[key]}）`),
        h('input', {
          value: pronouns[key],
          maxLength: 8,
          onChange: (event) => setPronouns({ ...pronouns, [key]: event.target.value }),
          style: { ...fieldStyle(false), width: 110 },
        }),
      );

      return h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: 14, padding: '4px 2px', maxWidth: 760, fontSize: 13, lineHeight: 1.6 },
      },
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' } },
          h('div', { style: { color: palette.title, fontSize: 15, fontWeight: 600 } }, '动作互动'),
          h('div', { style: { color: palette.weak, fontSize: 11 } }, file),
        ),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          h('div', { style: { color: palette.title, fontSize: 13, fontWeight: 600 } }, '人称'),
          h('div', { style: { color: palette.weak, fontSize: 11 } },
            '动作块与描写里用到的人称：「她」默认 她、「你」默认 你；{ta} 跟着动作对象走（她对你做时是「你」，你对她做时是「她」）。'),
          h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' } },
            pronounField('她', 'her'),
            pronounField('你', 'you'),
            h('button', { type: 'button', style: buttonStyle(true), onClick: () => { void savePronouns(); } }, '保存人称'),
            h('button', { type: 'button', style: buttonStyle(false), onClick: () => { void resetPronouns(); } }, '恢复默认'),
          ),
        ),

        errors.length > 0 ? h('div', {
          style: { color: palette.danger, fontSize: 12, padding: '8px 10px', borderRadius: 8, border: '1px solid rgba(224,108,117,0.35)' },
        }, ...errors.map((error) => h('div', { key: error }, error))) : null,

        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          h('div', { style: { color: palette.title, fontSize: 13, fontWeight: 600 } }, '动画配色'),
          h('div', { style: { color: palette.weak, fontSize: 11 } }, '动作浮层动画用的色系。切换后新播的动作立刻用新配色。'),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            ...PALETTE_OPTIONS.map((item) => {
              const colors = paletteOf(item.id);
              const active = animPalette === item.id;
              return h('button', {
                key: item.id,
                type: 'button',
                'aria-pressed': active,
                onClick: () => { void changePalette(item.id); },
                style: {
                  display: 'inline-flex', alignItems: 'center', gap: 8, padding: '7px 12px', borderRadius: 10, cursor: 'pointer',
                  border: `1px solid ${active ? palette.accent : palette.border}`,
                  background: palette.card, color: palette.title, fontSize: 12, fontFamily: 'inherit',
                },
              },
                h('span', { style: { display: 'inline-flex', gap: 3 } },
                  ...[colors.primary, colors.accent, colors.secondary].filter((color, index, list) => list.indexOf(color) === index).map((color, index) => h('span', {
                    key: index,
                    style: { width: 12, height: 12, borderRadius: 999, background: color, border: `1px solid ${colors.ink}` },
                  })),
                ),
                h('span', null, `${item.name}（${item.note}）`),
              );
            }),
          ),
        ),

        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 } },
          h('div', { style: { color: palette.title, fontSize: 13, fontWeight: 600 } }, `动作预设（${actions.length}）`),
          h('button', {
            type: 'button', style: buttonStyle(false),
            onClick: () => setEditor({ isNew: true, draft: { id: '', name: '', description: '', speech: '' } }),
          }, '新增动作'),
        ),
        ...actions.map((item) => h('div', {
          key: item.id,
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            padding: '9px 12px', borderRadius: 10, background: palette.card, border: `1px solid ${palette.border}`,
          },
        },
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 } },
            h('span', { style: { color: palette.title } }, item.name),
            h('span', { style: { color: palette.weak, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
              `${item.id}：${displayDescription(item.description, 'user', pronouns)}${item.speech ? ` 话语：「${item.speech}」` : ''}`),
          ),
          h('div', { style: { display: 'flex', gap: 8, flex: '0 0 auto' } },
            h('button', {
              type: 'button', style: buttonStyle(false),
              onClick: () => setEditor({ isNew: false, draft: { ...item } }),
            }, '编辑'),
            h('button', {
              type: 'button', style: buttonStyle(false), disabled: actions.length <= 1,
              onClick: () => setConfirmDelete(item.id),
            }, '删除'),
          ),
        )),

        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
          h('button', { type: 'button', style: buttonStyle(false), onClick: () => setConfirmReset(true) }, '恢复默认'),
          notice ? h('span', { style: { color: palette.text, fontSize: 11 } }, notice) : null,
        ),

        confirmReset ? h(Modal, { title: '恢复默认？', onClose: () => setConfirmReset(false) },
          h('div', { style: { color: palette.text, fontSize: 12, lineHeight: 1.7 } },
            '会丢掉你改过的动作和新增的动作，配色也回到默认，动作回到内置的 15 个。这个动作不能撤销。确定要恢复吗？'),
          h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
            h('button', { type: 'button', style: buttonStyle(false), onClick: () => setConfirmReset(false) }, '取消'),
            h('button', {
              type: 'button', style: { ...buttonStyle(true), background: palette.danger },
              onClick: () => { void resetAll(); },
            }, '确认恢复默认'),
          ),
        ) : null,

        confirmDelete ? h(Modal, { title: '删除这个动作？', onClose: () => setConfirmDelete(null) },
          h('div', { style: { color: palette.text, fontSize: 12, lineHeight: 1.7 } },
            `「${actions.find((item) => item.id === confirmDelete)?.name ?? confirmDelete}」会从动作列表里删掉，之后选不到它。确定要删除吗？`),
          h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
            h('button', { type: 'button', style: buttonStyle(false), onClick: () => setConfirmDelete(null) }, '取消'),
            h('button', {
              type: 'button', style: { ...buttonStyle(true), background: palette.danger },
              onClick: () => { void removeAction(confirmDelete); },
            }, '确认删除'),
          ),
        ) : null,

        editor ? h(ActionEditor, {
          draft: editor.draft,
          isNew: editor.isNew,
          actions,
          onClose: () => setEditor(null),
          onSave: (draft) => { void saveDraft(draft, editor.isNew); },
        }) : null,
      );
    }

    const UI_KIND = 'action-action';
    const UI_TARGET = 'chat';
    const contextKey = (id) => `${UI_KIND.length}:${UI_KIND}${id}`;

    const safe = (fn, fallback) => {
      try { return fn(); } catch { return fallback; }
    };

    function textOfMessage(message) {
      return (message?.content ?? [])
        .filter((block) => block?.type === 'text')
        .map((block) => String(block.text ?? ''))
        .join('\n');
    }

    function textField(text, label) {
      const line = String(text ?? '').split('\n').find((item) => item.startsWith(`【${label}】`));
      return line ? line.slice(label.length + 2).trim() : '';
    }

    function actionState(message) {
      const source = message?.source ?? {};
      const meta = source.meta && typeof source.meta === 'object' ? source.meta : {};
      const text = textOfMessage(message);
      const tag = String(text).match(/<action\b([^>]*)>/i);
      const attrs = {};
      if (tag) {
        const re = /([a-zA-Z][\w-]*)="([^"]*)"/g;
        let hit;
        while ((hit = re.exec(tag[1])) !== null) attrs[hit[1]] = hit[2];
      }
      const actor = meta.actor === 'assistant' || attrs.from === '你' ? 'assistant' : 'user';
      const name = typeof meta.name === 'string' && meta.name
        ? meta.name
        : (textField(text, '动作') || attrs.name || '动作');
      const detail = typeof meta.detail === 'string' && meta.detail
        ? meta.detail
        : textField(text, '描写');
      const speech = typeof meta.speech === 'string'
        ? meta.speech
        : textField(text, '话语').replace(/^「/, '').replace(/」$/, '');
      const note = typeof meta.note === 'string' ? meta.note : textField(text, '备注');
      const summary = typeof source.summary === 'string' && source.summary
        ? source.summary
        : `${actor === 'assistant' ? '模型动作' : '你的动作'}：${name}`;
      return {
        id: String(message?.id ?? ''),
        summary,
        actor,
        actionId: String(meta.actionId ?? ''),
        name,
        detail,
        speech,
        note,
        at: String(meta.at ?? ''),
      };
    }

    function actionMessageOf(event) {
      const message = event?.data ?? event;
      if (!message || message.source?.kind !== UI_KIND) return null;
      return message;
    }

    const emptyState = { id: '', summary: '动作', actor: 'user', name: '', detail: '', speech: '', note: '' };

    function ActionRow(props) {
      const data = props?.node?.data ?? emptyState;
      const [open, setOpen] = React.useState(false);
      return h('div', { style: { margin: '2px 0' } },
        h('button', {
          type: 'button',
          onClick: () => setOpen((value) => !value),
          'aria-expanded': open,
          style: {
            color: 'var(--dsw-alias-label-secondary, currentColor)', fontSize: '0.85em', lineHeight: 1.6,
            background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer', fontFamily: 'inherit',
            display: 'inline-flex', alignItems: 'baseline', gap: '0.4em',
          },
        },
          h('span', { 'aria-hidden': true }, open ? '▾' : '▸'),
          h('span', null, String(data.summary || '动作')),
        ),
        open ? h('div', {
          style: {
            margin: '0.2em 0 0.2em 1.1em',
            color: 'var(--dsw-alias-label-secondary, currentColor)', fontSize: '0.85em', lineHeight: 1.7,
          },
        },
          data.detail ? h('div', null, String(data.detail)) : null,
          data.speech ? h('div', null, `话语：「${data.speech}」`) : null,
          data.note ? h('div', null, `备注：${data.note}`) : null,
        ) : null,
      );
    }

    const actionDefinition = {
      kind: UI_KIND,
      target: UI_TARGET,
      match: {
        'user/message': (event) => safe(() => {
          const message = actionMessageOf(event);
          if (!message?.id) return null;
          return { id: String(message.id), role: 'start' };
        }, null),
      },
      start: (context, match) => safe(() => {
        const message = actionMessageOf(match?.event);
        if (message) return actionState(message);
        return { ...emptyState, id: String(match?.id ?? '') };
      }, emptyState),
      update: (context, match) => safe(() => {
        const message = actionMessageOf(match?.event);
        if (message) return actionState(message);
        return context?.state ?? emptyState;
      }, emptyState),
      buildViewNode: (context) => safe(() => {
        const state = context?.state;
        if (!state?.id) return null;
        const start = context?.start;
        const location = start?.location;
        if (!location || location.kind === 'unresolved') return null;
        const seq = start?.event ? Number(start.event.seq) : NaN;
        return {
          key: contextKey(state.id),
          kind: UI_KIND,
          id: state.id,
          target: UI_TARGET,
          data: state,
          anchorSeq: Number.isFinite(seq) ? seq : 0,
          location,
          visibility: 'visible',
        };
      }, null),
    };

    return {
      inject: ['slots'],
      apply(ctx) {
        let styleEl = null;
        try {
          if (typeof document !== 'undefined' && document.head) {
            styleEl = createOwnedStyle(ACTION_CSS);
            if (typeof ctx.effect === 'function') {
              ctx.effect(() => () => styleEl.remove(), 'dsh-action-action: styles');
            }
          }
        } catch (error) {
          console.warn('dsh-action-action: style injection failed', error);
        }

        const store = makeActionStore();
        let stage = null;
        try {
          stage = createActionStage();
          if (stage && typeof ctx.effect === 'function') {
            ctx.effect(() => () => stage.dispose(), 'dsh-action-action: animation stage');
          }
        } catch (error) {
          console.warn('dsh-action-action: animation stage failed', error);
        }

        try {
          ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
            name: 'conversation.input.left',
            id: 'action-action',
            order: 6,
            label: '动作互动',
          }, () => React.createElement(ActionTrigger, { store })));
        } catch (error) {
          console.warn('dsh-action-action: input.left registration failed', error);
        }
        try {
          ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
            name: 'conversation.input.overlay',
            id: 'action-action',
            order: 6,
            label: '动作互动',
          }, (props) => React.createElement(ActionPicker, { store, stage, sessionId: props?.sessionId })));
        } catch (error) {
          console.warn('dsh-action-action: input.overlay registration failed', error);
        }
        try {
          ctx.slots.inject('settings.section', () => ctx.slots.register({
            name: 'settings.section',
            id: 'action-action',
            order: 62,
            label: '动作互动',
          }, SettingsPage));
        } catch (error) {
          console.warn('dsh-action-action: settings section registration failed', error);
        }
        try {
          ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
            name: 'conversation.chat.node',
            id: UI_KIND,
            key: UI_KIND,
            order: 52,
          }, ActionRow));
        } catch (error) {
          console.warn('dsh-action-action: chat.node registration failed', error);
        }
        try {
          if (typeof ctx.inject === 'function') {
            ctx.inject(['uiConversation'], (scoped) => {
              try {
                scoped.uiConversation.events.register(actionDefinition);
              } catch (error) {
                console.warn('dsh-action-action: annotation row registration failed', error);
              }
            });
          }
        } catch (error) {
          console.warn('dsh-action-action: uiConversation inject failed', error);
        }
      },
    };
  },
});
