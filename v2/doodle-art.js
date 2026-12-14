/* Original geometric marks inspired by the supplied Nantou identity reference. */
const brandColors=Object.fromEntries(Object.entries(categoryLogos).map(([id,asset])=>[id,asset.color]));
const brandMarks={
 drop:'<path d="M52 13C31 10 20 28 21 49c1 20 13 29 31 28v15c16-11 29-30 29-50 0-17-11-28-29-29Z" fill="currentColor"/>',
 octagon:'<path d="m35 15 30-3 22 23v30L66 87H34L13 66V36Z" fill="none" stroke="currentColor" stroke-width="6"/>',
 knot:'<g fill="none" stroke="currentColor" stroke-width="3.1"><ellipse cx="39" cy="40" rx="21" ry="28" transform="rotate(32 39 40)"/><ellipse cx="61" cy="40" rx="21" ry="28" transform="rotate(-32 61 40)"/><ellipse cx="39" cy="64" rx="21" ry="28" transform="rotate(-32 39 64)"/><ellipse cx="61" cy="64" rx="21" ry="28" transform="rotate(32 61 64)"/></g>',
 arch:'<path d="M24 84V45c0-37 52-38 52-2v36Z" fill="none" stroke="currentColor" stroke-width="6"/>',
 sun:Array.from({length:20},(_,i)=>`<path d="M50 17v28" transform="rotate(${i*18} 50 50)"/>`).join(''),
 twin:'<path d="M18 82V45c0-26 30-26 30 0v37Zm34 0V45c0-26 30-26 30 0v37Z" fill="none" stroke="currentColor" stroke-width="4"/>',
 cross:'<path d="M41 18h18v23h23v18H59v23H41V59H18V41h23Z" fill="none" stroke="currentColor" stroke-width="4"/>'
};
const artFamily={meal:'food',snack:'food',dessert:'food',tea:'food',bread:'food',food:'food',retail:'retail',craft:'craft',fashion:'fashion',history:'history',art:'art',hotel:'hotel',service:'service'};
const categoryMark={food:'drop',retail:'octagon',craft:'knot',fashion:'drop',history:'arch',art:'sun',hotel:'twin',service:'cross'};
const doodleShapes=Object.fromEntries(Object.entries(artFamily).map(([id,family])=>[id,brandMarks[categoryMark[family]]]));
const doodleIllustration=id=>categoryLogo(artFamily[id]||id,'doodle-object brand-glyph');
const doodleStreet=`<svg class="doodle-street brand-pattern" viewBox="0 0 350 86" aria-hidden="true">${[
 ['knot',4,14,.57,'#d34458',-7],['drop',75,1,.65,'#b4a18f',8],['sun',154,21,.47,'#528f73',0],['octagon',209,4,.58,'#d4ae27',-7],['drop',288,14,.53,'#d34458',5]
].map(([mark,x,y,scale,color,rotate])=>`<g transform="translate(${x} ${y}) scale(${scale}) rotate(${rotate} 50 50)" fill="none" stroke="currentColor" stroke-width="2.7" style="color:${color}">${brandMarks[mark]}</g>`).join('')}</svg>`;
