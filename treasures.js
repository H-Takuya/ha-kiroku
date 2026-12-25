// たからばこから 1つ えらんで もらえる もの：すいそうの おきもの（12）と けしき（4）。
// おきものは viewBox 80×80、下はしが 底すな。けしきは index.html の CSS（.scene-*）で かく。
(function (root) {
  'use strict';

  const TREASURES = [
    { id: 'castle', name: 'おしろ', type: 'ornament', size: 4.6 },
    { id: 'chest', name: 'たからばこ', type: 'ornament', size: 3.2 },
    { id: 'ship', name: 'しずんだ ふね', type: 'ornament', size: 5 },
    { id: 'diver', name: 'せんすいふ', type: 'ornament', size: 3.6 },
    { id: 'submarine', name: 'せんすいかん', type: 'ornament', size: 4 },
    { id: 'torii', name: 'とりい', type: 'ornament', size: 4.2 },
    { id: 'pot', name: 'つぼ', type: 'ornament', size: 2.8 },
    { id: 'moai', name: 'モアイ', type: 'ornament', size: 3.6 },
    { id: 'robot', name: 'ロボット', type: 'ornament', size: 3.4 },
    { id: 'pyramid', name: 'ピラミッド', type: 'ornament', size: 4.4 },
    { id: 'mushroom', name: 'きのこの いえ', type: 'ornament', size: 3.6 },
    { id: 'tooth', name: 'でんせつの は', type: 'ornament', size: 3.4 },
    { id: 'night', name: 'ほしぞらの けしき', type: 'scene' },
    { id: 'sunset', name: 'ゆうやけの けしき', type: 'scene' },
    { id: 'sakura', name: 'さくらの けしき', type: 'scene' },
    { id: 'snow', name: 'ゆきの けしき', type: 'scene' },
  ];

  const SHAPES = {
    castle: '<path d="M10,80V38h6v-6h5v6h5v-6h5v6h18v-6h5v6h5v-6h5v6h6V80Z" fill="#b9b4cf"/><path d="M28,40V20h24v20Z" fill="#cbc6de"/><path d="M24,22L40,4L56,22Z" fill="#e0709a"/><path d="M6,38L18,22L30,38ZM50,38L62,22L74,38Z" fill="#c95c88"/><path d="M32,80V64a8,8 0 0 1 16,0V80Z" fill="#4a4560"/><g fill="#5c5676"><rect x="37" y="26" width="6" height="9" rx="3"/><rect x="16" y="48" width="6" height="9" rx="3"/><rect x="58" y="48" width="6" height="9" rx="3"/></g>',
    chest: '<path d="M12,46C12,26 68,26 68,46Z" fill="#8a5228"/><path d="M16,46h48l-4,10H20Z" fill="#ffd84a"/><g fill="#fff2a8"><circle cx="27" cy="46" r="5"/><circle cx="40" cy="43" r="6"/><circle cx="53" cy="46" r="5"/></g><rect x="12" y="52" width="56" height="28" rx="3" fill="#a5662f"/><path d="M12,60h56M24,52v28M56,52v28" stroke="#e5b53c" stroke-width="4"/><rect x="35" y="55" width="10" height="12" rx="2" fill="#ffd84a"/><circle cx="40" cy="60" r="2" fill="#5a3412"/>',
    ship: '<g transform="rotate(-9 40 60)"><path d="M4,52H76L66,78H16Z" fill="#7a4e2c"/><path d="M8,60H73M12,68H70" stroke="#5c3819" stroke-width="2"/><rect x="38" y="8" width="4" height="46" fill="#5c3819"/><path d="M44,12C60,18 62,32 58,42L44,40Z" fill="#e9e2cf"/><path d="M36,16L18,40L36,42Z" fill="#d8cfb6"/><g fill="#2c1c10"><circle cx="28" cy="64" r="4"/><circle cx="44" cy="64" r="4"/><circle cx="59" cy="64" r="4"/></g></g>',
    diver: '<rect x="24" y="40" width="32" height="28" rx="8" fill="#d8a24a"/><path d="M26,66h11v12H24ZM43,66h11l2,12H43Z" fill="#b8822e"/><path d="M24,46L13,60M56,46L67,56" stroke="#d8a24a" stroke-width="8" stroke-linecap="round"/><circle cx="40" cy="26" r="18" fill="#e8b85c"/><circle cx="40" cy="26" r="11" fill="#2a5870" stroke="#9a6a20" stroke-width="3"/><path d="M34,22q4,-5 9,-3" stroke="#fff" stroke-width="2.5" fill="none"/><rect x="26" y="41" width="28" height="4" fill="#9a6a20"/>',
    submarine: '<path d="M44,34V16h10" stroke="#d99a1e" stroke-width="5" fill="none"/><rect x="28" y="30" width="24" height="14" rx="4" fill="#e8ad28"/><ellipse cx="40" cy="56" rx="32" ry="18" fill="#ffcb3d"/><path d="M70,46l9,-6v30l-9,-6Z" fill="#e8862a"/><g fill="#8fdcf0" stroke="#b57d12" stroke-width="3"><circle cx="24" cy="54" r="6"/><circle cx="41" cy="54" r="6"/><circle cx="57" cy="54" r="5"/></g><path d="M22,72v8M58,72v8" stroke="#b57d12" stroke-width="4"/>',
    torii: '<path d="M4,14C24,20 56,20 76,14V22C56,27 24,27 4,22Z" fill="#3a2a2a"/><path d="M8,24C26,28 54,28 72,24v6C54,33 26,33 8,30Z" fill="#e2482e"/><rect x="13" y="42" width="54" height="6" fill="#e2482e"/><path d="M19,30h8l-1,50h-9ZM53,30h8l2,50h-9Z" fill="#d23c24"/><rect x="36" y="31" width="8" height="12" fill="#3a2a2a"/><path d="M15,74h12v6H15ZM53,74h12v6H53Z" fill="#3a2a2a"/>',
    pot: '<path d="M26,18h28v7c-2,5 14,12 14,30c0,14 -10,25 -28,25S12,69 12,55C12,37 28,30 26,25Z" fill="#c4683c"/><rect x="22" y="12" width="36" height="8" rx="4" fill="#d9814f"/><path d="M14,46l8,7 8,-7 8,7 8,-7 8,7 8,-7" stroke="#f5d9a8" stroke-width="3.5" fill="none"/><path d="M15,64h50" stroke="#8c4322" stroke-width="3"/>',
    moai: '<path d="M22,80L24,18C26,6 54,6 57,18L60,80Z" fill="#8d8f8a"/><path d="M23,27h34v8H23Z" fill="#6b6d69"/><path d="M36,33h9l5,24H31Z" fill="#a3a59f"/><path d="M27,36h8v4h-8ZM46,36h8v4h-8Z" fill="#3c3e3b"/><path d="M32,64h17" stroke="#555752" stroke-width="4"/><path d="M22,34l-5,22 5,2ZM58,34l6,22 -5,2Z" fill="#7b7d78"/>',
    robot: '<path d="M40,14V6" stroke="#6b7a8a" stroke-width="3"/><circle cx="40" cy="5" r="4" fill="#ff5d6c"/><rect x="20" y="14" width="40" height="26" rx="7" fill="#a9c4d6"/><g fill="#ffe45c"><circle cx="31" cy="26" r="5"/><circle cx="49" cy="26" r="5"/></g><path d="M31,35h18" stroke="#4c6373" stroke-width="2.5"/><rect x="24" y="43" width="32" height="25" rx="4" fill="#7fa5bd"/><path d="M24,48L12,60M56,48L68,42" stroke="#a9c4d6" stroke-width="6" stroke-linecap="round"/><path d="M27,68h9v12h-9ZM44,68h9v12h-9Z" fill="#6b8ba0"/><g><circle cx="33" cy="54" r="3" fill="#ff5d6c"/><circle cx="41" cy="54" r="3" fill="#5ce08a"/></g>',
    pyramid: '<path d="M40,16L78,80H2Z" fill="#e3bd6a"/><path d="M40,16L78,80H50Z" fill="#c2974a"/><path d="M30,33h20M22,47h36M13,62h54" stroke="#a67e38" stroke-width="2"/><path d="M33,80V68h11v12Z" fill="#4e3818"/>',
    mushroom: '<path d="M27,42h26l5,38H22Z" fill="#f6ead2"/><path d="M4,46C4,4 76,4 76,46C60,53 20,53 4,46Z" fill="#e8483f"/><g fill="#fff"><circle cx="24" cy="28" r="6"/><circle cx="46" cy="20" r="7"/><circle cx="62" cy="36" r="5"/><circle cx="38" cy="40" r="4"/></g><path d="M34,80V67a6,6 0 0 1 12,0V80Z" fill="#8a5228"/>',
    tooth: '<path d="M18,14C28,6 34,14 40,14S52,6 62,14C74,26 62,42 60,54C58,68 55,78 50,78C44,78 46,58 40,58S36,78 30,78C25,78 22,68 20,54C18,42 6,26 18,14Z" fill="#fff" stroke="#ffd35a" stroke-width="3"/><path d="M20,24q3,-7 10,-6" stroke="#bfe9f6" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M66,4l2,6 6,2 -6,2 -2,6 -2,-6 -6,-2 6,-2Z" fill="#ffe27a"/><g fill="#444"><circle cx="32" cy="36" r="2.5"/><circle cx="48" cy="36" r="2.5"/></g><path d="M35,43q5,5 10,0" stroke="#e0709a" stroke-width="2.5" fill="none"/>',
  };

  function drawOrnament(id) {
    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${SHAPES[id] || ''}</svg>`;
  }

  const Treasures = { TREASURES, drawOrnament };
  if (typeof module !== 'undefined' && module.exports) module.exports = Treasures;
  else root.Treasures = Treasures;
})(this);
