(()=>{
  const open=document.querySelector('#atlasOpen');
  const stamp=new URL(document.currentScript.src).search;
  open.onclick=async()=>{
    open.disabled=true;
    try{
      await import('/atlas32.js'+stamp);
      await import('/atlas27-catalog.js'+stamp);
      await import('/atlas27-notes.js'+stamp);
      await import('/atlas27-links.js'+stamp);
      const {showAtlas}=await import('/atlas27.js'+stamp);
      showAtlas(stamp);
    }catch(e){
      console.error(e);
      open.textContent=document.documentElement.lang==='ru'?'Атлас недоступен · повторить':'Атлас жеткиликсиз · кайталоо';
    }finally{open.disabled=false}
  };
})();
