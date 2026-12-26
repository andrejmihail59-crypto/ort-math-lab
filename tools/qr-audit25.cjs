'use strict';
// Reproducible coverage audit of the repository bank, without a database connection.
const bank=require('../bank-server');
const managed=require('../managed-question-bank17-server');
const {prepare,recipes}=require('../qr25-server');
const topics=bank.topics.filter(t=>['A','B'].includes(t.sec)&&t.id!=='logic');
const lines=[['language','id','topic','previous_rows','new_families','new_variants','available_types','available_variants','easy','medium','hard']];
for(const lang of ['ky','ru']){
  const raw=managed.teacherRows(null,lang);
  const current=require('../bank_core')({ORT_BANK_V7:raw.map(q=>({...q,topic:q.topicId})),ORT_TOPICS:bank.topics});
  for(const {id,title} of topics){
    const list=recipes(lang).filter(q=>q.tags.includes(id));
    const pool=prepare(current,lang,[id],'all');
    lines.push([lang,id,title,current.forTopic(id).length,new Set(list.map(q=>q.templateFamilyId)).size,list.length,
      pool.families,pool.count,...['Жеңил','Орто','Кыйын'].map(level=>prepare(current,lang,[id],level).count)]);
  }
}
for(const line of lines)console.log(line.map(x=>JSON.stringify(x).replaceAll('\\"','""')).join(','));
