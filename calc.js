// The calculator beside the sketch pad. Always in degrees. Each key press is one token, so Delete takes back a whole "sin(".
const CALC=(()=>{
const KEYS=['sin','cos','tan','(',')','sin⁻¹','cos⁻¹','tan⁻¹','√','x²','7','8','9','⌫','AC','4','5','6','×','÷','1','2','3','+','−','0','.','π','Ans','='];
const FN=/^(sin|cos|tan|√)/,OP=/^[+−×÷²]$/,rad=Math.PI/180;
const fns={sin:x=>Math.sin(x*rad),cos:x=>Math.cos(x*rad),tan:x=>Math.abs(Math.cos(x*rad))<1e-12?NaN:Math.tan(x*rad),'sin⁻¹':x=>Math.asin(x)/rad,'cos⁻¹':x=>Math.acos(x)/rad,'tan⁻¹':x=>Math.atan(x)/rad,'√':Math.sqrt};
// Works left to right, so 8/2sin(30) is (8/2)·sin(30), the same way the answer box reads it. Open parentheses close themselves.
function run(toks,ans=0){const s=[];let n='';for(const t of toks){if(/^[\d.]$/.test(t)){n+=t;continue}if(n)s.push(n);n='';if(FN.test(t))s.push(t.slice(0,-1),'(');else s.push(t)}if(n)s.push(n);
 let k=0;const starts=t=>t!==undefined&&!/^[+−×÷²)]$/.test(t);
 const sum=()=>{let v=prod();while(s[k]==='+'||s[k]==='−')v=s[k++]==='+'?v+prod():v-prod();return v};
 const prod=()=>{let v=neg();for(;;){if(s[k]==='×'){k++;v*=neg()}else if(s[k]==='÷'){k++;v/=neg()}else if(starts(s[k]))v*=sq();else return v}};
 const neg=()=>s[k]==='−'?(k++,-neg()):sq();
 const sq=()=>{let v=atom();while(s[k]==='²'){k++;v*=v}return v};
 const atom=()=>{const t=s[k++];if(t==='('){const v=sum();if(s[k]===')')k++;return v}if(t in fns)return fns[t](atom());if(t==='π')return Math.PI;if(t==='Ans')return ans;return /^(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};
 const v=sum();return k<s.length||!isFinite(v)?NaN:Math.abs(v)<1e-12?0:+v.toPrecision(13)}
const show=v=>{const s=String(+v.toPrecision(10)).replace('e+','e');return s.replace(/e(.+)/,' × 10^$1').replace(/-/g,'−')};
// state: toks being typed, ans from the last sum, out what the big line says, done once = was pressed
const fresh=()=>({toks:[],ans:0,out:'0',done:0});
function press(c,key){
 if(key==='AC')return{...c,toks:[],out:'0',done:0};
 if(key==='='){if(!c.toks.length)return c;const v=run(c.toks,c.ans);return isNaN(v)?{...c,out:'Can’t work that out',done:0}:{...c,ans:v,out:show(v),done:1}}
 if(key==='⌫')return{...c,toks:c.toks.slice(0,-1),out:'',done:0};
 const t=key==='x²'?'²':FN.test(key)?key+'(':key,from=c.done?(OP.test(t)?['Ans']:[]):c.toks;
 return from.length>=60?c:{...c,toks:[...from,t],out:'',done:0}}
const text=c=>c.toks.map((t,i,a)=>/^[+×÷]$/.test(t)||t==='−'&&i&&!/^[+−×÷]$|\($/.test(a[i-1])?` ${t} `:t).join('');
return{KEYS,run,show,fresh,press,text}})();
if(typeof module!=='undefined')module.exports=CALC;
