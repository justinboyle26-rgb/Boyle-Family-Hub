// ══════════════════════════════════════
// DAILY OFFICE (2019 BCP)
// ══════════════════════════════════════
let currentOffice='morning';
function renderOffice(){
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Daily Office';
  document.getElementById('topbar-color').style.background='var(--accent)';
  document.getElementById('main-content').innerHTML=`
  <div style="text-align:center;margin-bottom:8px">
    <div style="font-family:'Outfit',serif;font-size:1.8rem;margin-bottom:4px">Daily Office</div>
    <div style="font-size:.8rem;color:var(--text3);letter-spacing:.06em;text-transform:uppercase">2019 Book of Common Prayer</div>
  </div>
  <div class="office-btn-row">
    <button class="office-btn ${currentOffice==='morning'?'active':''}" onclick="showOffice('morning')">☀️ Morning Prayer</button>
    <button class="office-btn ${currentOffice==='midday'?'active':''}" onclick="showOffice('midday')">🕛 Mid-Day Prayer</button>
    <button class="office-btn ${currentOffice==='evening'?'active':''}" onclick="showOffice('evening')">🌙 Evening Prayer</button>
    <button class="office-btn ${currentOffice==='combined'?'active':''}" onclick="showOffice('combined')">📖 Combined</button>
  </div>
  <div id="office-body" class="office-content">${getOfficeHtml(currentOffice)}</div>`;
}
function showOffice(which){
  currentOffice=which;
  document.querySelectorAll('.office-btn').forEach(b=>b.classList.remove('active'));
  const btns=document.querySelectorAll('.office-btn');
  const map={morning:0,midday:1,evening:2,combined:3};
  if(btns[map[which]])btns[map[which]].classList.add('active');
  const body=document.getElementById('office-body');
  if(body){body.style.opacity='0';body.style.transition='opacity .2s';setTimeout(()=>{body.innerHTML=getOfficeHtml(which);body.style.opacity='1';},200);}
}
function getOfficeHtml(which){
  if(which==='morning')return getMorning();
  if(which==='midday')return getMidday();
  if(which==='evening')return getEvening();
  return getCombined();
}
function getMorning(){return`
<div class="office-section">
  <h2>Morning Prayer</h2>
  <div class="office-subtitle">Rite I · Daily Morning Office</div>
  <div class="rubric">The Officiant begins the service with one or more of the following sentences of Scripture.</div>
  <p><em>"I will bless the LORD at all times; his praise shall continually be in my mouth."</em> — Psalm 34:1</p>
  <p><em>"From the rising of the sun to its setting, the name of the LORD is to be praised."</em> — Psalm 113:3</p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Confession of Sin</h3>
  <div class="rubric">The Officiant says:</div>
  <p>Dearly beloved, we have come together in the presence of Almighty God our heavenly Father, to render thanks for the great benefits that we have received at his hands, to set forth his most worthy praise, to hear his holy Word, and to ask, for ourselves and on behalf of others, those things that are necessary for our life and our salvation. And so that we may prepare ourselves in heart and mind to worship him, let us kneel in silence, and with penitent and obedient hearts confess our sins, that we may obtain forgiveness by his infinite goodness and mercy.</p>
  <div class="rubric" style="margin-top:12px">A period of silence follows. Then all say:</div>
  <div class="office-psalm">
    <p>Almighty and most merciful Father, we have erred and strayed from thy ways like lost sheep, we have followed too much the devices and desires of our own hearts, we have offended against thy holy laws, we have left undone those things which we ought to have done, and we have done those things which we ought not to have done. But thou, O Lord, have mercy upon us, spare thou those who confess their faults, restore thou those who are penitent, according to thy promises declared unto mankind in Christ Jesus our Lord; and grant, O most merciful Father, for his sake, that we may hereafter live a godly, righteous, and sober life, to the glory of thy holy Name. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Absolution</h3>
  <div class="rubric">The Officiant declares:</div>
  <p>The Almighty and merciful Lord grant you absolution and remission of all your sins, true repentance, amendment of life, and the grace and consolation of his Holy Spirit. <strong>Amen.</strong></p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Invitatory and Psalter</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>Lord, open our lips.</div>
    <div><span class="v-label">R.</span>And our mouth shall proclaim your praise.</div>
  </div>
  <div style="margin-top:12px" class="versicle">
    <div><span class="v-label">V.</span>O God, make speed to save us.</div>
    <div><span class="v-label">R.</span>O Lord, make haste to help us.</div>
  </div>
  <div style="margin-top:12px" class="versicle">
    <div><span class="v-label">V.</span>Glory be to the Father, and to the Son, and to the Holy Spirit;</div>
    <div><span class="v-label">R.</span>As it was in the beginning, is now, and ever shall be, world without end. Amen.</div>
  </div>
  <div style="margin-top:12px" class="versicle">
    <div><span class="v-label">V.</span>Praise the Lord.</div>
    <div><span class="v-label">R.</span>The Lord's name be praised.</div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Venite — Psalm 95:1–7</h3>
  <div class="office-psalm">
    <p>Come, let us sing to the Lord; let us shout for joy to the Rock of our salvation.<br>
    Let us come before his presence with thanksgiving and raise a loud shout to him with psalms.<br>
    For the Lord is a great God, and a great King above all gods.<br>
    In his hand are the caverns of the earth, and the heights of the hills are his also.<br>
    The sea is his, for he made it, and his hands have molded the dry land.<br>
    Come, let us bow down and bend the knee, and kneel before the Lord our Maker.<br>
    For he is our God, and we are the people of his pasture and the sheep of his hand.<br>
    Oh, that today you would hearken to his voice!</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Apostles' Creed</h3>
  <div class="rubric">Officiant and People together, all standing:</div>
  <div class="office-psalm">
    <p>I believe in God, the Father almighty, maker of heaven and earth;<br>
    And in Jesus Christ his only Son our Lord; who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, dead, and buried. He descended into hell. The third day he rose again from the dead. He ascended into heaven, and sitteth on the right hand of God the Father Almighty. From thence he shall come to judge the quick and the dead.<br>
    I believe in the Holy Ghost, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and the life everlasting. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Prayers</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>The Lord be with you.</div>
    <div><span class="v-label">R.</span>And with thy spirit.</div>
    <div><span class="v-label">V.</span>Let us pray.</div>
  </div>
  <div style="margin-top:14px">
    <p><strong>The Lord's Prayer</strong></p>
    <div class="office-psalm"><p>Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.</p></div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Collect for the Day</h3>
  <p>O Lord, our heavenly Father, almighty and everlasting God, you have safely brought us to the beginning of this day: Defend us in the same with your mighty power; and grant that this day we fall into no sin, neither run into any kind of danger; but that all our doings, being ordered by your governance, may be righteous in your sight; through Jesus Christ our Lord. <strong>Amen.</strong></p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Closing Versicles</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>Let us bless the Lord.</div>
    <div><span class="v-label">R.</span>Thanks be to God.</div>
  </div>
  <p style="margin-top:14px;font-style:italic">The grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen. — 2 Corinthians 13:14</p>
</div>`;}
function getMidday(){return`
<div class="office-section">
  <h2>Mid-Day Prayer</h2>
  <div class="office-subtitle">A Brief Office for Noon</div>
  <div class="rubric">One or more of the following verses is read:</div>
  <p><em>"O God, you are my God; eagerly I seek you; my soul thirsts for you."</em> — Psalm 63:1</p>
  <p><em>"Blessed are those who hunger and thirst for righteousness, for they will be filled."</em> — Matthew 5:6</p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>A Hymn</h3>
  <div class="office-psalm">
    <p>O God of truth and love,<br>
    Who gives us light from above,<br>
    Scatter the shades of night,<br>
    And grant us thy true light.<br>
    Drive far our ancient foe,<br>
    That peace we here may know;<br>
    Through all that life may bring,<br>
    To thee our praise we sing.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Psalm 119:105–112</h3>
  <div class="office-psalm">
    <p>Your word is a lantern to my feet and a light upon my path.<br>
    I have sworn and am determined to keep your righteous judgments.<br>
    I am deeply troubled; preserve my life, O Lord, according to your word.<br>
    Accept, O Lord, the willing tribute of my lips, and teach me your judgments.<br>
    My life is always in my hand, yet I do not forget your law.<br>
    The wicked have set a trap for me, but I have not strayed from your commandments.<br>
    Your testimonies have been my delight; they are my counselors.<br>
    I am as determined to keep your statutes; I will keep them to the end.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>A Reading</h3>
  <div class="office-psalm">
    <p>Come to me, all you who are weary and burdened, and I will give you rest. Take my yoke upon you and learn from me, for I am gentle and humble in heart, and you will find rest for your souls. For my yoke is easy and my burden is light. — Matthew 11:28–30</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Kyrie</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>Lord, have mercy upon us.</div>
    <div><span class="v-label">R.</span>Christ, have mercy upon us.</div>
    <div><span class="v-label">V.</span>Lord, have mercy upon us.</div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Lord's Prayer</h3>
  <div class="office-psalm">
    <p>Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Collect</h3>
  <p>Blessed Savior, at this hour you hung upon the cross, stretching out your loving arms: Grant that all the peoples of the earth may look to you and be saved; for your tender mercies' sake. <strong>Amen.</strong></p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <div class="versicle">
    <div><span class="v-label">V.</span>Let us bless the Lord.</div>
    <div><span class="v-label">R.</span>Thanks be to God.</div>
  </div>
</div>`;}
function getEvening(){return`
<div class="office-section">
  <h2>Evening Prayer</h2>
  <div class="office-subtitle">Rite I · Daily Evening Office</div>
  <div class="rubric">The Officiant begins with a Sentence of Scripture:</div>
  <p><em>"Yours is the day, O God, yours also the night; you established the moon and the sun. You fixed all the boundaries of the earth; you made both summer and winter."</em> — Psalm 74:15, 16</p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Confession of Sin</h3>
  <div class="rubric">The Officiant says:</div>
  <p>Dearly beloved, we have come together in the presence of Almighty God our heavenly Father, to render thanks for the great benefits that we have received at his hands, to set forth his most worthy praise, to hear his holy Word, and to ask, for ourselves and on behalf of others, those things that are necessary for our life and our salvation.</p>
  <div class="office-psalm" style="margin-top:12px">
    <p>Most merciful God, we confess that we have sinned against thee in thought, word, and deed, by what we have done, and by what we have left undone. We have not loved thee with our whole heart; we have not loved our neighbors as ourselves. We are truly sorry and we humbly repent. For the sake of thy Son Jesus Christ, have mercy on us and forgive us; that we may delight in thy will, and walk in thy ways, to the glory of thy Name. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Phos Hilaron — O Gracious Light</h3>
  <div class="office-psalm">
    <p>O gracious Light, pure brightness of the everliving Father in heaven,<br>
    O Jesus Christ, holy and blessed!<br>
    Now as we come to the setting of the sun,<br>
    and our eyes behold the vesper light,<br>
    we sing your praises, O God: Father, Son, and Holy Spirit.<br>
    You are worthy at all times to be praised by happy voices,<br>
    O Son of God, O Giver of life,<br>
    and to be glorified through all the worlds.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Invitatory</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>O God, make speed to save us.</div>
    <div><span class="v-label">R.</span>O Lord, make haste to help us.</div>
    <div style="margin-top:8px"><span class="v-label">V.</span>Glory be to the Father, and to the Son, and to the Holy Ghost;</div>
    <div><span class="v-label">R.</span>As it was in the beginning, is now, and ever shall be, world without end. Amen.</div>
    <div style="margin-top:8px"><span class="v-label">V.</span>Praise the Lord.</div>
    <div><span class="v-label">R.</span>The Lord's Name be praised.</div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Magnificat — Luke 1:46–55</h3>
  <div class="office-psalm">
    <p>My soul doth magnify the Lord, and my spirit hath rejoiced in God my Savior.<br>
    For he hath regarded the lowliness of his handmaiden.<br>
    For behold from henceforth all generations shall call me blessed.<br>
    For he that is mighty hath magnified me, and holy is his Name.<br>
    And his mercy is on them that fear him throughout all generations.<br>
    He hath showed strength with his arm; he hath scattered the proud in the imagination of their hearts.<br>
    He hath put down the mighty from their seat, and hath exalted the humble and meek.<br>
    He hath filled the hungry with good things, and the rich he hath sent empty away.<br>
    He remembering his mercy hath holpen his servant Israel, as he promised to our forefathers, Abraham and his seed, forever.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Apostles' Creed</h3>
  <div class="office-psalm">
    <p>I believe in God, the Father almighty, maker of heaven and earth; And in Jesus Christ his only Son our Lord; who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, dead, and buried. He descended into hell. The third day he rose again from the dead. He ascended into heaven, and sitteth on the right hand of God the Father Almighty. From thence he shall come to judge the quick and the dead. I believe in the Holy Ghost, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and the life everlasting. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Prayers</h3>
  <div class="versicle">
    <div><span class="v-label">V.</span>The Lord be with you.</div>
    <div><span class="v-label">R.</span>And with thy spirit.</div>
  </div>
  <div style="margin-top:14px">
    <div class="office-psalm"><p>Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.</p></div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Collect for Evening</h3>
  <p>Lord God, whose Son our Savior Jesus Christ triumphed over the powers of death and prepared for us our place in the new Jerusalem: Grant that we, who have this day given thanks for his resurrection, may praise you in that City of which he is the light, and where he lives and reigns for ever and ever. <strong>Amen.</strong></p>
  <p style="margin-top:10px">Keep watch, dear Lord, with those who work, or watch, or weep this night, and give your angels charge over those who sleep. Tend the sick, Lord Christ; give rest to the weary, bless the dying, soothe the suffering, pity the afflicted, shield the joyous; and all for your love's sake. <strong>Amen.</strong></p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Nunc Dimittis — Luke 2:29–32</h3>
  <div class="office-psalm">
    <p>Lord, now lettest thou thy servant depart in peace, according to thy word;<br>
    For mine eyes have seen thy salvation,<br>
    Which thou hast prepared before the face of all people;<br>
    To be a light to lighten the Gentiles, and to be the glory of thy people Israel.</p>
  </div>
  <div class="versicle" style="margin-top:10px">
    <div><span class="v-label">V.</span>Let us bless the Lord.</div>
    <div><span class="v-label">R.</span>Thanks be to God.</div>
  </div>
  <p style="margin-top:14px;font-style:italic">The grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen.</p>
</div>`;}
function getCombined(){return`
<div class="office-section">
  <h2>Combined Daily Office</h2>
  <div class="office-subtitle">Morning · Mid-Day · Evening — 2019 Book of Common Prayer</div>
  <p style="color:var(--text3);font-size:.85rem">A condensed form drawing from all three offices, suitable for a single daily reading.</p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>☀️ Opening — Morning</h3>
  <p><em>"From the rising of the sun to its setting, the name of the LORD is to be praised."</em> — Psalm 113:3</p>
  <div class="office-psalm" style="margin-top:12px">
    <p>Almighty and most merciful Father, we have erred and strayed from thy ways like lost sheep. We have left undone those things which we ought to have done, and we have done those things which we ought not to have done. But thou, O Lord, have mercy upon us. Restore thou those who are penitent, according to thy promises declared unto mankind in Christ Jesus our Lord. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Venite — Psalm 95:1–7</h3>
  <div class="office-psalm">
    <p>Come, let us sing to the Lord; let us shout for joy to the Rock of our salvation.<br>
    Let us come before his presence with thanksgiving and raise a loud shout to him with psalms.<br>
    For the Lord is a great God, and a great King above all gods.<br>
    Come, let us bow down and bend the knee, and kneel before the Lord our Maker.<br>
    For he is our God, and we are the people of his pasture and the sheep of his hand.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>🕛 Mid-Day Reading</h3>
  <div class="office-psalm">
    <p>Come to me, all you who are weary and burdened, and I will give you rest. Take my yoke upon you and learn from me, for I am gentle and humble in heart, and you will find rest for your souls. For my yoke is easy and my burden is light. — Matthew 11:28–30</p>
  </div>
  <div class="versicle" style="margin-top:14px">
    <div><span class="v-label">V.</span>Lord, have mercy upon us.</div>
    <div><span class="v-label">R.</span>Christ, have mercy upon us.</div>
    <div><span class="v-label">V.</span>Lord, have mercy upon us.</div>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Lord's Prayer</h3>
  <div class="office-psalm">
    <p>Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>🌙 Evening — Phos Hilaron</h3>
  <div class="office-psalm">
    <p>O gracious Light, pure brightness of the everliving Father in heaven,<br>
    O Jesus Christ, holy and blessed!<br>
    Now as we come to the setting of the sun,<br>
    and our eyes behold the vesper light,<br>
    we sing your praises, O God: Father, Son, and Holy Spirit.<br>
    You are worthy at all times to be praised by happy voices,<br>
    O Son of God, O Giver of life,<br>
    and to be glorified through all the worlds.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Magnificat — Luke 1:46–55</h3>
  <div class="office-psalm">
    <p>My soul doth magnify the Lord, and my spirit hath rejoiced in God my Savior.<br>
    For he that is mighty hath magnified me, and holy is his Name.<br>
    And his mercy is on them that fear him throughout all generations.<br>
    He hath filled the hungry with good things, and the rich he hath sent empty away.<br>
    He remembering his mercy hath holpen his servant Israel, as he promised to our forefathers, Abraham and his seed, forever.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>The Apostles' Creed</h3>
  <div class="office-psalm">
    <p>I believe in God, the Father almighty, maker of heaven and earth; And in Jesus Christ his only Son our Lord; who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, dead, and buried. He descended into hell. The third day he rose again from the dead. He ascended into heaven, and sitteth on the right hand of God the Father Almighty. From thence he shall come to judge the quick and the dead. I believe in the Holy Ghost, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and the life everlasting. Amen.</p>
  </div>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Closing Collect</h3>
  <p>Keep watch, dear Lord, with those who work, or watch, or weep this night, and give your angels charge over those who sleep. Tend the sick, Lord Christ; give rest to the weary, bless the dying, soothe the suffering, pity the afflicted, shield the joyous; and all for your love's sake. <strong>Amen.</strong></p>
</div>
<div class="office-divider"></div>
<div class="office-section">
  <h3>Nunc Dimittis — Luke 2:29–32</h3>
  <div class="office-psalm">
    <p>Lord, now lettest thou thy servant depart in peace, according to thy word;<br>
    For mine eyes have seen thy salvation,<br>
    Which thou hast prepared before the face of all people;<br>
    To be a light to lighten the Gentiles, and to be the glory of thy people Israel.</p>
  </div>
  <div class="versicle" style="margin-top:12px">
    <div><span class="v-label">V.</span>Let us bless the Lord.</div>
    <div><span class="v-label">R.</span>Thanks be to God.</div>
  </div>
  <p style="margin-top:14px;font-style:italic">The grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen.</p>
</div>`;}
