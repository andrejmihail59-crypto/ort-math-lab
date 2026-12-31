(function(g){'use strict';
const labels={A:['Колонкалар','Колонки'],B:['Математика','Математика'],C:['Сөздүк логика','Словесная логика'],D:['Окуп түшүнүү','Чтение'],E:['Грамматика','Грамматика']};
function guidance(q,mode='explain',wrong=null){const ru=q.language==='ru',s=q.sec;let intro=ru?{A:'Сравни обе величины при всех допустимых значениях. При недостатке данных выбирай Г.',B:'Определи, что дано, что требуется найти, затем вычисли и проверь единицы.',C:'Определи точную связь между словами или частями предложения.',D:'Найди в тексте подтверждение ответа, не опирайся только на собственное мнение.',E:'Определи проверяемое правило и сравни варианты.'}:{A:'Эки чоңдукту шарттагы бардык мүмкүн болгон маанилерде салыштыр. Маалымат жетишсиз болсо, Г вариантын танда.',B:'Берилгендерди жана изделген чоңдукту аныкта. Эсептеп, өлчөө бирдиктерин текшер.',C:'Сөздөрдүн же сүйлөмдүн бөлүктөрүнүн логикалык байланышын аныкта.',D:'Жоопту тексттеги далилдер менен салыштыр.',E:'Кайсы эреже текшерилип жатканын аныкта жана варианттарды салыштыр.'};
 if(mode==='hint')return intro[s];
 let label='АБВГДЕ'[q.answer], value=q.columns?'':` — ${q.options[q.answer]}`;
 const first=wrong!==null&&wrong!==q.answer?(ru?'Твой вариант не совпал с правильным. ':'Сенин жообуң туура жоопко дал келген жок. '):'';
 return `${first}${intro[s]}\n\n${ru?'Правильный ответ':'Туура жооп'}: ${label}${value}\n${q.explanation}`;
}
function recommend(pool,stats,lang){let candidates=pool.filter(q=>q.language===lang);let weakest=Object.keys(labels).filter(s=>candidates.some(q=>q.sec===s)).sort((a,b)=>{let f=s=>stats[s]?.n?stats[s].ok/stats[s].n:-1;return f(a)-f(b)});return weakest[0]||'all'}
const api={guidance,recommend,labels};if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.ORT_TUTOR73=api;
})(typeof window!=='undefined'?window:globalThis);
