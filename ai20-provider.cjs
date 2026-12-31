'use strict';

const moderation = 'omni-moderation-latest';
const maxOutput = 700;
const pii = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+|00)\d[\d ()-]{7,}\d|(?:https?:\/\/|www\.)|(?:менин атым|меня зовут|мой адрес|my name is|my address is)\s+\S/iu;
const personal = text => pii.test(text);

function providerFor({key,fetcher=fetch}) {
  async function api(path,body) {
    const response = await fetcher('https://api.openai.com/v1/'+path,{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify(body),signal:AbortSignal.timeout(20_000),redirect:'error'
    });
    if (!response.ok) throw Error('PROVIDER');
    return response.json();
  }
  async function safe(text) {
    const decision = (await api('moderations',{model:moderation,input:text})).results;
    if (!Array.isArray(decision) || decision.length!==1 || typeof decision[0]?.flagged!=='boolean') throw Error('PROVIDER');
    return !decision[0].flagged;
  }
  return {async generate({model,instructions,conversation,message}) {
    if (personal(message) || conversation.some(row=>personal(row.content)) ||
        !await safe([...conversation.map(row=>row.content),message].join('\n'))) throw Error('INPUT');
    const response = await api('responses',{model,instructions,store:false,max_output_tokens:maxOutput,
      input:[...conversation,{role:'user',content:message}]});
    const text = (response.output || []).filter(row=>row.type==='message' && row.role==='assistant')
      .flatMap(row=>row.content || []).filter(row=>row.type==='output_text' && typeof row.text==='string')
      .map(row=>row.text).join('\n').trim();
    if (!text || text.length>16_000) throw Error('PROVIDER');
    if (personal(text) || !await safe(text)) throw Error('OUTPUT');
    return {text,usage:response.usage};
  }};
}

module.exports = { providerFor, personal, maxOutput };
