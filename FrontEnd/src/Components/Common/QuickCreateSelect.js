import React,{useState} from 'react';
import {mayWrite} from '../../access';
import CreateOptionSelect from './CreateOptionSelect';
import QuickCreateDialog,{quickKinds,recordOption} from './QuickCreateDialog';

export default function QuickCreateSelect({pb,kind,options=[],value,onChange,onCreated,...props}){
 const [initial,setInitial]=useState(null),[added,setAdded]=useState([]);
 const config=quickKinds[kind],allowed=mayWrite(pb,config.module) && !props.isDisabled;
 const combined=[...options,...added.filter(option=>!options.some(item=>item.value===option.value))];
 return <><CreateOptionSelect {...props} options={combined} value={value} onChange={onChange}
  createLabel={config.action} onCreate={allowed?setInitial:undefined}/>
  {initial!==null && allowed && <QuickCreateDialog pb={pb} kind={kind} initialName={initial} options={combined} onClose={()=>setInitial(null)} onSaved={(record,created)=>{
   const option=recordOption(kind,record);setAdded(old=>[...old.filter(item=>item.value!==option.value),option]);setInitial(null);
   onChange?.(props.isMulti?[...(value || []).filter(item=>item.value!==option.value),option]:option,{action:'select-option',option,name:props.name});
   onCreated?.(record,created);
  }}/>}
 </>;
}
