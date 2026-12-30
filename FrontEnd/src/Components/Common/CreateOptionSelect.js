import React,{useState} from 'react';
import {createFilter} from 'react-select';
import Select from './TurkishSelect';
import './quick-create.css';

const standardFilter=createFilter();
export default function CreateOptionSelect({options=[],onCreate,createLabel,onChange,onInputChange,inputValue,filterOption=standardFilter,formatOptionLabel,...props}){
 const [search,setSearch]=useState('');
 const text=inputValue ?? search;
 const action={value:'__quick_create__',label:createLabel,quickCreate:true,draftName:text.trim()};
 const enabled=!!onCreate && !props.isDisabled && !props.isLoading;
 return <Select {...props} options={enabled?[...options,action]:options} inputValue={text}
  onInputChange={(value,meta)=>{setSearch(value);onInputChange?.(value,meta);}}
  filterOption={(option,input)=>option.data.quickCreate || filterOption?.(option,input)!==false}
  formatOptionLabel={(option,meta)=>option.quickCreate?<span className="quick-create-option"><i className="ri-add-circle-line" aria-hidden="true"/><span>{createLabel}{option.draftName && <small>“{option.draftName}” adıyla oluştur</small>}</span></span>:formatOptionLabel?formatOptionLabel(option,meta):option.label}
  onChange={(value,meta)=>{const picked=meta.option || (!Array.isArray(value)?value:null);if(picked?.quickCreate){setSearch('');onCreate(picked.draftName);return;}onChange?.(value,meta);}}/>;
}
