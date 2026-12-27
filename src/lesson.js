// Carried over unchanged from the current Second Point app.
const tests=Object.freeze([0,1,2,3,4]);
function observe(x){
 if(!tests.includes(x)) throw new RangeError('Choose one of the listed trial sizes.');
 const a=2*x+4,b=4*x;
 return {x,a,b,distinguishes:a!==b,gap:Math.abs(a-b)};
}
function ratioEvidence(r){
 if(r.x===0) return 'At zero minutes, total pieces ÷ minutes is undefined. Compare starting counts instead: A starts with 4, B starts with 0.';
 const aRate=r.a%r.x===0?String(r.a/r.x):r.a+'/'+r.x;
 const bRate=String(r.b/r.x);
 const comparison=r.x===2?'Both ratios are 4 at the shared reference trial; that single match does not establish a rule.':'Compared with 4 each at 2 minutes, A’s ratio changes and B’s stays 4. That supports B’s proportional rule among these two fictional rules.';
 return 'Total pieces ÷ minutes: A = '+aRate+', B = '+bRate+'. '+comparison;
}
const transfer=Object.freeze({earlier:5,later:10,firstA:25,firstB:25,secondA:45,secondB:50});
function explain(choice){
 const feedback={
  meeting:'Both matched at five trays, but A changed from 25 to 45 when trays doubled. B changed from 25 to 50.',
  steady:'Adding the same amount each time is not enough. A counts the five starting pieces once, so doubling trays does not double its total.',
  doubles:'Yes. B doubles from 25 to 50 when trays double. A rises only to 45 because its five starting counters are counted once. These results fit the two stated rules; arbitrary rules need more evidence.',
  unequal:'Different totals rule out the idea that these are the same rule; they do not rule out a proportional relationship for B.'
 };
 if (!Object.hasOwn(feedback,choice)) throw new RangeError('Choose a reason.');
 return {correct:choice==='doubles',message:feedback[choice]};
}

const get=id=>document.getElementById(id);
const trials=[...get('trials').querySelectorAll('button')];
const answers=[...get('answers').querySelectorAll('button')];
function mark(buttons,on){for(const button of buttons)button.setAttribute('aria-pressed',String(button===on));}
for(const button of trials) button.addEventListener('click',()=>{
 const r=observe(Number(button.dataset.x));mark(trials,button);
 get('a').textContent=r.a;get('b').textContent=r.b;
 get('ratio').textContent=ratioEvidence(r);
 get('reason').textContent=!r.distinguishes?'At 2 minutes both agree. This observation cannot distinguish the two rules.':r.x===0?'At 0 minutes, A already has 4 pieces and B has none. The starting count distinguishes the rules.':`At ${r.x} minute${r.x===1?'':'s'}, the counts differ by ${r.gap} pieces. This trial distinguishes these two rules.`;
});
for(const button of answers) button.addEventListener('click',()=>{
 const result=explain(button.dataset.choice);mark(answers,button);
 const feedback=get('feedback');
 feedback.textContent=result.message;
 feedback.tabIndex=0;
});
