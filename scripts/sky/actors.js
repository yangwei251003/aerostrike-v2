// Profile model sheets. Camera side stays fixed for the entire exchange.
const ruby={base:'#c41e29',shade:'#641327',lit:'#fd4a30',band:'#ffddb1',hair:'#321524',edge:'#ae3324'}
const sea={base:'#114973',shade:'#1d204b',lit:'#18899b',band:'#fff8d1',hair:'#13132c',edge:'#423575'}
const skin='#f69a69',tan='#b65042',shadow='#713139',deep='#21192f'
function crown(c,f,drive,open){
 const b=c===sea,t=sin(f*.38),u=cos(f*.27)
 if(!b){
  layer(-40,-10,drive+.061*t)
  path('M0 -4C-42 -62 -77 -72 -120 -55Q-161 -35 -145 9Q-145 -25 -121 -32Q-155 1 -146 45Q-131 16 -111 10Q-136 40 -113 72Q-119 56 -98 36C-62 9 -41 17 -8 5Z',c.hair,black,2)
  path('M-9 -3Q-73 -69 -127 -35Q-78 -87 -9 -3M-9 0Q-84 -29 -118 10Q-91 -36 -9 0','#6d1d26')
  ink('M-12 -8Q-111 -107 -148 -23 M0 0Q-76 5 -122 44M-16 -9 Q-53 -49 -131 -26','#932432',1)
  ink('M-14 -9C-51 -61 -147 -96 -149 -7M-111 -34Q-134 -24 -143 3',rim,1.3)
  ink('M-98 -57Q-162 -63 -160 -2M-99 34Q-129 54 -111 83','#f78038')
  ink('M-27 -11C-63 -47 -142 -48 -147 18M-76 -14Q-116 -9 -118 23M-118 -31Q-134 -25 -135 -15M-41 -26Q-12 -9 -12 -6','#c7382c',1.21)
  ink('M-13 4C-98 1 -93 59 -116 69M-39 -27Q-112 -102 -171 -25M-57 11Q-91 22 -96 42',c.hair,1.22)
  oval(-2,-1,8,14,ruby.base,black,1.8,-.34)
  ink('M-2 -13Q-11 -9 -8 6',ruby.lit,2)
  pop()
 }
 layer(0,0,0,1,1)
 path('M37 -21Q37 -8 40 -4L38 1L49 14L43 16L42 22L40 24L41 31Q43 38 35 39L18 38Q3 35 -10 20L-19 20Q-32 12 -28 2Q-24 -6 -18 -1L-17 -22Q4 -50 37 -21Z',skin,black,1.75)
 path('M-22 3Q-15 8 -13 -17L23 -29L11 -14L18 -17L3 6L7 -10L-8 6L-11 21Q-30 15 -22 3M15 34L39 37L34 39L20 38Z',tan)
 ink('M35 -24Q37 -4 40 -4L38 1L49 14L43 16L43 22',rim,1.63)
 ink('M-22 7Q-19 2 -15 11L-18 12L-13 15M6 26L16 34',shadow,1.15)
 path('M13 -6Q21 -4 36 1L32 4Q25 12 13 -6','#fffce2',black,1)
 oval(30,2.8,3.7,4.17,'#632411',black,1);oval(31.6,1,1.45,1.34,'white')
 path('M9 -11L32 -4L36 -6L33 -2ZM10 -4L18 -4L35 1L38 0L34 4L14 -1Z',black)
 ink('M-4 -13Q-11 8 -2 11M6 -18Q2 -11 6 -4M30 -19L37 -10',black,1)
 if(open>.4){
  path('M26 21Q36 18 42 22L41 31Q32 31 26 21Z',shadow,black,1.37)
  path('M28 21Q34 20 42 22L41 24L30 23Z',paper)
  path('M32 28Q38 27 41 29L41 31L36 30Z','#fa7058')
 }else ink('M29 23Q36 21 42 23M37 28L41 28',shadow,1.55)
 ink('M6 10L9 13M10 9L13 12M14 9L17 12',tan,.85)
 drop(4,15,1.66)
 path('M-14 -3Q-25 -10 -26 7L-18 18Q-20 26 -10 36Q-24 32 -33 20L-30 33Q-56 14 -47 -18Q-31 -58 6 -50Q34 -49 44 -17L52 -7Q41 -9 36 -18L40 -8Q30 -15 27 -23Q29 -10 14 -3L18 -15Q9 -4 12 12Q0 6 2 -8Q-7 10 -4 16Z',c.hair,black,1.75)
 if(b){
  layer(-11,-19,.085*t)
  path('M12 -14 Q-73 -57 -122 -18Q-86 -27 -97 -23L-134 -6Q-95 -16 -82 -5Q-136 1 -136 17Q-113 5 -80 12Q-116 22 -112 47Q-105 35 -53 29L-78 43Q-28 43 -14 25L-4 14Z',c.hair)
  path('M-16 -10Q-60 -35 -110 -19L-85 -20L-88 -15L-78 -17L-74 -10Q-56 -19 -16 -10M-28 9Q-87 -4 -98 5Q-75 2 -61 12Z',c.edge)
  ink('M-115 -22Q-63 -60 11 -14M-94 -20Q-140 -12 -143 2M-102 2Q-118 1 -136 16',rim,1)
  ink('M-60 -21C-101 -55 -120 -25 -149 -39M-85 19Q-109 20 -132 50',c.hair,1.6);pop()
  ink('M-35 -4L-17 -14M-31 0L-14 -10','#ffbd47',3.32)
 }
 if(b){
  ink('M-27 -15Q-48 -24 -103 -11M-30 -12Q-97 13 -115 44M-34 -22Q-94 -60 -128 -17M-49 -19Q-112 -15 -148 -26',c.hair,1.11)
  ink('M-40 -20Q-76 -40 -116 -9M-69 2Q-84 5 -97 30',c.edge,1.1)
 }
 path('M-43 -19Q-9 -66 34 -25Q20 -35 12 -28L8 -33L4 -28L-1 -31Q-13 -22 -21 -24L-20 -27ZM-41 -12Q-17 -22 -3 -20Q-13 -19 -21 -14Z',c.edge)
 ink('M-42 -24Q-20 -58 13 -48Q35 -42 42 -24M19 -46L29 -43M36 -29Q42 -10 53 -8',rim,2.16)
 ink('M11 -47Q-13 -71 -33 -40M19 -41Q44 -44 51 -9M-12 -39Q-56 -35 -48 3M-41 -24Q-12 -50 11 -43','#ff9e48',.91)
 ink('M9 -39Q15 -24 -5 7M16 -41Q30 -29 19 -12M8 -11Q8 8 -3 12M36 -32Q46 -27 45 -12',c.hair,1.3)
 pop()
}
function shoe(x,y,a,c){
 layer(x,y,a*R)
 path('M-17 -21L-1 -15L10 -21Q16 -11 26 -5L50 6Q65 6 62 17L51 22Q40 26 16 23L3 21L-1 24L-24 23Q-31 20 -25 10L-26 1Z','#f4e7cd',black,2)
 path('M-24 7L-13 4L-17 -16L-9 -12L-2 1L20 -7L31 -1L19 4L-7 16L-22 13Z',c.base)
 path('M-26 12L-12 12L1 15L41 18L60 11L61 17L53 21L14 22L-22 22Z','#8b7390')
 path('M-26 16L-9 19L29 20L58 16L55 21L22 23L-25 23Z','#462139')
 path('M-19 8L12 0L-3 10L24 1L-3 15Z','#a2e1e2')
 ink('M-13 -14L-2 -10L8 -19L26 -4L46 4Q58 6 61 12',rim,2.7)
 ink('M1 -12L17 -8M6 -8L23 -3M12 -4L27 0M20 0L34 3M29 5Q41 1 45 13M-22 15L24 19','#392d46',1.19)
 for(let i=0;i<4;i++)ink('M'+(i*11+3)+' 18l5 4','#ffbf80',1)
 pop()
}
function segment(a,b,r,z,col,dark,calf=false){
 const len=hypot(...diff(b,a))
 layer(...a,lineAngle(a,b),len/100,1)
 const d='M-4 '+(-r*.97)+' Q20 '+(-r*1.1)+' 52 '+(-r*.86)+' L97 '+(-z)+' Q111 0 99 '+z+' Q72 '+(z*.85)+' 41 '+(r*(calf?1.23:.91))+' Q-6 '+(r*1.2)+' -4 '+(r*.83)
 path(d,col,deep,1.8)
 path('M8 '+(-r*.5)+' Q28 '+(r*.46)+' 56 '+(r*.29)+' L45 0L96 '+(z*.47)+' L99 '+z+' Q70 '+(z*.84)+' 41 '+(r*(calf?1.18:.89))+' Q3 '+r+' 0 '+(r*.5)+'Z',dark)
 ink('M4 '+(-r*.96)+' Q25 '+(-r*1.07)+' 54 '+(-r*.85)+' L96 '+(-z),rim,2)
 ink('M25 '+(r*.66)+'L48 '+(r*.41),shadow,1)
 pop()
}
function leg(c,near,x,y,angle){
 const a=V(near?12:-10,0),b=V(x,y)
 const d=hypot(...diff(b,a)),bend=Math.acos(sat(d/284,0,1))
 const k=add(a,polar(max(142,d/2),lineAngle(a,b)-bend))
 const light=near?skin:'#ce664a',dark=near?tan:'#88333b'
 segment(a,k,29,17,light,dark)
 segment(k,b,18,10,light,dark,true)
 oval(...k,17.3,16.7,light)
 layer(...k,lineAngle(k,b));ink('M-9 13L2 10L10 12',dark,1.4);pop()
 layer(...a,lineAngle(a,k))
 path('M-22 -41Q0 -39 34 -41L30 -37L81 -35L90 -8L84 35L35 38L20 32L-14 39Q-41 21 -41 -8Z',near?'#2e2849':'#1e1c35',black,1.97)
 path('M-22 -26L38 -19L13 -19L81 11L34 3L58 20L84 24L82 34L34 37L-21 23Z','#17152d')
 path('M-16 -39L33 -38L26 -35L82 -35L83 -27L39 -28L6 -32Z',c===sea?'#35b5ba':'#f04c43')
 ink('M4 -40L73 -34M77 -35L81 -35L87 -11',rim,2.15)
 ink('M74 -31L80 -12L76 33M9 -20L37 -15','#696086',1.3);pop()
 layer(...b,lineAngle(b,k))
 path('M-6 -11L42 -15L43 16L0 11Z','#fff4df',deep,1.7)
 rect(31,-14,5,29,c.shade);rect(37,-14,3,29,c.lit)
 ink('M13 -9L15 7M18 0L19 6','#9a6b73',1);pop()
 shoe(x,y,angle,c)
}
function arm(c,near,origin,upper,fore,shaft){
 const a=add(origin,polar(93,upper*R)),b=add(a,polar(89,fore*R))
 segment(origin,a,16,11,skin,tan)
 segment(a,b,12,8,skin,tan,true)
 oval(...a,11.65,11.38,skin)
 layer(...origin,upper*R)
 path('M-24 -13Q-11 -35 15 -31L28 -24L59 -25L54 24L20 31L-24 20Z',c.base,deep,1.9)
 path('M-21 -9L13 -11L41 8L22 3L55 17L53 24L22 30L-20 17Z',c.shade)
 path('M-19 -20L2 -31L22 -26L14 -26L58 -24L56 -16L31 -18L8 -19Z',c.band)
 ink('M-22 -15Q-12 -34 16 -30L28 -24L58 -25',rim,2.9)
 ink('M51 -22L47 22',deep,1.89);pop()
 layer(...b,fore*R)
 if(near){
  path('M-6 -8L10 -13L19 -10L19 8L12 13L-6 8',tan,deep,1.5)
  racket(c===sea,(shaft-fore)*R,.63)
  layer(0,0,(shaft-fore)*R)
  path('M-13 2L-12 -6Q-11 -13 -6 -9Q-1 -13 3 -9Q9 -14 13 -10Q22 -10 20 -4L18 4L12 6L10 11L0 13L-8 10Z',skin,deep,1.69)
  ink('M-6 -9L-6 2M3 -9L1 4M12 -10L9 0M0 6L10 0L16 1L14 6L8 10',shadow,1.45)
  ink('M-12 -6Q-10 -13 -6 -9L11 -10Q19 -11 20 -5',rim,2.27);pop()
 }else{
  path('M-4 -8L14 -10L25 -16Q30 -15 27 -12L21 -7L43 -9Q48 -6 43 -5L31 -2L48 -2L49 1L29 3L42 6L40 9L21 7L34 12L31 14L8 10L-5 8',skin,deep,1.5)
  ink('M0 -8L15 -10L25 -16',rim,2.12)
 }
 pop()
 return add(b,polar(161,shaft*R))
}


// Hip-rooted profile. Front and trailing foot targets are in court coordinates.
// Shoulder, forearm and racket angles lead one another through the stroke.
function athlete(x,y,m,blue,f,p,paint=true){
 const c=blue?sea:ruby,sign=blue?-1:1
 const [a,look,kx,ky,kt,hx,hy,ht,upper,fore,shaft,other,free,open=0]=p
 const shoulder=polar(164,(a-90)*R),near=add(shoulder,[-7,4])
 const elbow=add(near,polar(93,upper*R)),wrist=add(elbow,polar(89,fore*R))
 const spot=add(wrist,polar(161,shaft*R))
 const xy=q=>[x+sign*m*q[0],y+m*q[1]]
 if(!paint)return xy(spot)
 layer(x,y,0,m*sign,m)
 arm(c,false,add(shoulder,[15,3]),other,free,0)
 leg(c,false,hx,hy,ht)
 if(!blue||f<247||f>=287)leg(c,true,kx,ky,kt)
 layer(0,0,a*R)
 path('M-2 -231L21 -218L23 -187L43 -166L22 -136L-30 -173Q-1 -190 -2 -231',skin,deep,2.15)
 path('M-6 -209L26 -198L17 -193L26 -170L7 -184L7 -172L-10 -187Z',tan)
 path('M-40 -159L-11 -183Q14 -155 33 -177L53 -148Q71 -133 62 -109L51 -80L41 -47L54 -21L43 -17L54 -4L27 -1L-12 4L-54 -4L-65 -20L-54 -44L-59 -68L-51 -104Z',c.base,deep,2.1)
 path('M-41 -156L5 -158L34 -150L16 -153L53 -146L59 -133Q33 -147 2 -125L-37 -139L-42 -130L-48 -141Z',c.lit)
 path('M-46 -122L-18 -130Q7 -111 44 -110L26 -106L56 -111Q50 -99 12 -98L31 -96Q-29 -83 -48 -111L-24 -88L-56 -94Z',c.shade)
 path('M-58 -86Q-9 -62 48 -94L39 -84L50 -87L42 -63L34 -49L44 -55L42 -41L3 -22L43 -32L53 -19L30 -15L49 -10L41 -3L-46 -3L-57 -18L-49 -39L-56 -61L-28 -43L-33 -54L16 -48Z',c.shade)
 path('M-61 -15L-49 -36L-16 -29L-49 -47L-58 -68L-17 -34L18 -32L-36 -19L-32 -10Z',c.lit)
 path('M-49 -45L-30 -36Q1 -21 43 -42L20 -30L-27 -28Z',c.base)
 ink('M-9 -182Q15 -151 33 -176L52 -148Q70 -132 62 -111M-56 -45L-63 -22',rim,2.7)
 ink('M-15 -180Q8 -146 36 -169M-51 -17L-19 -12M-34 -64Q6 -68 30 -85M-44 -34L-16 -24',c.shade,2.3)
 ink('M39 -161L49 -148M55 -144L58 -138',c.band,4)
 pop()
 if(blue&&f>=247&&f<287)leg(c,true,kx,ky,kt)
 pathStripes(c,a)
 const head=add(shoulder,polar(65,(a-77)*R))
 layer(...head,look*R,.98)
 crown(c,f,-(a*.53+look)*R-.02*(kt-ht),open);pop()
 arm(c,true,near,upper,fore,shaft)
 pop()
 return xy(spot)
}
function pathStripes(c,a){
 layer(0,0,a*R)
 ink('M-33 -135L-24 -154L-17 -160M-53 -72L-44 -54M40 -124L52 -119M-30 -32L-6 -29',c.lit,1.66)
 ink('M-47 -90L-38 -86M-25 -83L5 -73M-33 -43L-19 -37M-16 -40L16 -47',deep,1.16)
 path('M-44 -136Q-39 -92 -16 -87L-20 -91L-3 -76Q-21 -78 -42 -96Z',c.lit)
 path('M47 -98L30 -83L38 -89L23 -68L46 -80Z',c.lit)
 ink('M-50 -75L-45 -81M50 -91L45 -83M-18 -128L-9 -130M22 -107L31 -109',c.band,1.24)
 pop()
}
