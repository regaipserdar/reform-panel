import {useEffect,useRef,useState} from 'react';
import {applyNotePolicy} from '../../../domain/quoteNotes.mjs';

export default function useQuoteNotePolicy(pb,isNew,setDraft){
  const [policy,setPolicy]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
  const defaultsApplied=useRef(false);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');
    pb.send('/api/quote-notes').then(data=>{
      if(!active)return;
      if(isNew){
        const defaults=!defaultsApplied.current;
        setDraft(old=>({...old,notes:applyNotePolicy(old.notes,data,defaults)}));
        defaultsApplied.current=true;
      }
      setPolicy(data);
    }).catch(e=>{if(active)setError(e.message || 'Not kütüphanesi yüklenemedi.');}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[pb,isNew,setDraft,attempt]);
  return {policy,loading,error,refresh:()=>setAttempt(n=>n+1),blocked:isNew && (loading || !!error || !policy)};
}
