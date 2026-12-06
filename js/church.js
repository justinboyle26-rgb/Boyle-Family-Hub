// CHURCH CALENDAR (2019 BCP): principal feasts, holy days and key fasts, worked out here so it needs no network.
// Shared with .github/gcal-sync.mjs, which sends the major ones (google:true) to the family Google calendar.
(function(G){
const D=(y,m,d)=>new Date(Date.UTC(y,m-1,d)),iso=d=>d.toISOString().slice(0,10),add=(d,n)=>new Date(d.getTime()+n*864e5);
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return D(y,Math.floor(n/31),n%31+1);}
// [month, day, title, rank]  P principal feast · L feast of our Lord · H holy day
const FIXED=[[1,1,'Holy Name of Our Lord Jesus Christ','L'],[1,6,'The Epiphany','P'],[1,18,'Confession of Saint Peter','H'],[1,25,'Conversion of Saint Paul','H'],[2,2,'Presentation of Christ in the Temple','L'],[2,24,'Saint Matthias','H'],[3,19,'Saint Joseph','H'],[3,25,'The Annunciation','L'],[4,25,'Saint Mark','H'],[5,1,'Saint Philip and Saint James','H'],[5,31,'The Visitation','H'],[6,11,'Saint Barnabas','H'],[6,24,'Nativity of Saint John the Baptist','H'],[6,29,'Saint Peter and Saint Paul','H'],[7,22,'Saint Mary Magdalene','H'],[7,25,'Saint James','H'],[8,6,'The Transfiguration','L'],[8,15,'Saint Mary the Virgin','H'],[8,24,'Saint Bartholomew','H'],[9,14,'Holy Cross Day','H'],[9,21,'Saint Matthew','H'],[9,29,'Holy Michael and All Angels','H'],[10,18,'Saint Luke','H'],[10,23,'Saint James of Jerusalem','H'],[10,28,'Saint Simon and Saint Jude','H'],[11,1,'All Saints’ Day','P'],[11,30,'Saint Andrew','H'],[12,21,'Saint Thomas','H'],[12,25,'Christmas Day','P'],[12,26,'Saint Stephen','H'],[12,27,'Saint John','H'],[12,28,'The Holy Innocents','H']];
const STAY=['1-1','2-2','8-6'];// feasts of our Lord that keep their day even on a Sunday
const GOOGLE=['P','L','W','A'];// principal feasts, feasts of our Lord, Holy Week, Ash Wednesday and Advent Sunday go to Google
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const memo={};
function churchYear(y){if(memo[y])return memo[y];
  const E=easter(y),xmas=D(y,12,25),w=xmas.getUTCDay(),adv=add(xmas,-(w||7)-21),ep=D(y,1,6),bap=add(ep,7-ep.getUTCDay());
  // Moveable days: [date, title, rank]  W Holy Week · A Ash Wednesday / Advent Sunday · S other named Sundays
  const mov=[[add(E,-46),'Ash Wednesday','A'],[add(E,-7),'Palm Sunday','W'],[add(E,-3),'Maundy Thursday','W'],[add(E,-2),'Good Friday','W'],[add(E,-1),'Holy Saturday','S'],[E,'Easter Day','P'],[add(E,39),'Ascension Day','P'],[add(E,49),'The Day of Pentecost','P'],[add(E,56),'Trinity Sunday','P'],[adv,'First Sunday of Advent','A'],[bap,'The Baptism of Our Lord','S']];
  const out=mov.map(([d,t,r])=>({date:iso(d),title:t,rank:r}));
  const taken=new Set(out.map(o=>o.date)),holyWk=[iso(add(E,-7)),iso(add(E,7))],ashW=iso(add(E,-46));
  let afterEaster=add(E,8);// holy days that land in Holy Week or Easter Week move to the Monday after Easter 2
  FIXED.forEach(([m,d,t,r])=>{let dt=D(y,m,d),ds=iso(dt);
    if(r!=='P'){if(ds>=holyWk[0]&&ds<=holyWk[1]){while(taken.has(iso(afterEaster)))afterEaster=add(afterEaster,1);dt=afterEaster;}
      else if((dt.getUTCDay()===0&&!STAY.includes(m+'-'+d))||ds===ashW||taken.has(ds)){do dt=add(dt,1);while(dt.getUTCDay()===0||taken.has(iso(dt)));}}
    ds=iso(dt);taken.add(ds);out.push({date:ds,title:t,rank:r,moved:ds!==iso(D(y,m,d))});});
  return memo[y]=out.map(o=>Object.assign(o,{key:y+'-'+slug(o.title),google:GOOGLE.includes(o.rank)})).sort((a,b)=>a.date<b.date?-1:1);}
function churchDays(from,to){const out=[];for(let y=+from.slice(0,4);y<=+to.slice(0,4);y++)churchYear(y).forEach(o=>{if(o.date>=from&&o.date<=to)out.push(o);});return out;}
G.churchDays=churchDays;G.churchYear=churchYear;
if(typeof module!=='undefined'&&module.exports)module.exports={churchDays,churchYear};
})(typeof globalThis!=='undefined'?globalThis:this);
