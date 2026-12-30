import React,{useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {usePocketBase} from '../../PocketBaseContext';
import {accessModules,accessLevels} from '../../domain/access.mjs';
import './roles.css';

export default function Roles(){
  const pb=usePocketBase();
  const [rows,setRows]=useState(null),[selected,setSelected]=useState('operator'),[attempt,setAttempt]=useState(0),[error,setError]=useState(''),[notice,setNotice]=useState('');
  useEffect(()=>{let active=true;setError('');document.title='Roller ve yetkiler | Reform Panel';pb.send('/api/admin/roles').then(data=>{if(active)setRows(data.items);}).catch(e=>{if(active)setError(e.message);});return ()=>{active=false;};},[pb,attempt]);
  const current=rows?.find(row=>row.id===selected);
  return <div className="page-content roles-page"><header className="roles-heading"><div><span className="text-muted small">SİSTEM YÖNETİMİ</span><h1 className="h3 mt-2">Roller ve yetkiler</h1><p className="text-muted mb-0">Menü görünürlüğünü ve kayıt işlemlerini üç sabit rol üzerinden yönetin.</p></div><Link to="/reform-users" className="btn btn-outline-primary">Kullanıcılara rol ata</Link></header>
    {error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-light btn-sm" onClick={()=>setAttempt(n=>n+1)}>Yenile</button></div>}{notice && <p role="status" className="alert alert-success">{notice}</p>}
    {!rows?<p role="status">Roller yükleniyor…</p>:<><div className="role-cards" role="group" aria-label="Rol seçimi">{rows.map(role=><button key={role.id} aria-pressed={selected===role.id} onClick={()=>{setSelected(role.id);setNotice('');}}><i className={'ri-'+(role.id==='admin'?'shield-star':role.id==='operator'?'user-settings':'eye')+'-line'} aria-hidden="true"/><strong>{role.name}</strong><span>{role.description}</span><small>{role.user_count} kullanıcı</small></button>)}</div>
      {current && <RolePolicyEditor key={current.id+current.updated} pb={pb} role={current} onSaved={saved=>{setRows(old=>old.map(row=>row.id===saved.id?{...row,...saved}:row));setNotice('Rol yetkileri güncellendi. Yeni sunucu isteklerinde geçerlidir; açık ekranlar yetkilerini yeniler.');}}/>}
    </>}
    <div className="card card-body mt-4"><h2 className="h6">Yöneticiye özel bölüm</h2><p className="text-muted mb-0">Kategoriler ve şablonlar, teklif notları, kullanıcılar, roller ve oturumlar yalnızca yöneticide görünür. Teklif arşivleme, silme ve geri yükleme de yöneticiye aittir. Profil ve kişisel şifre işlemleri her kullanıcıda açıktır.</p></div>
  </div>;
}
export function RolePolicyEditor({pb,role,onSaved}){
  const [values,setValues]=useState(Object.fromEntries(accessModules.map(item=>[item.id,role.permissions[item.id] || 'none']))),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const pending=useRef(false),admin=role.id==='admin';
  const dirty=accessModules.some(item=>values[item.id] !== (role.permissions[item.id] || 'none'));
  async function save(event){event.preventDefault();if(pending.current || admin || !dirty)return;pending.current=true;setBusy(true);setError('');try{onSaved(await pb.send('/api/admin/roles/'+role.id,{method:'PATCH',body:{permissions:values,expectedUpdated:role.updated}}));}catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}}
  return <form className="card" onSubmit={save}><div className="card-body"><h2 className="h5">{role.name} · Modül yetkileri</h2><p className="text-muted">{admin?'Yönetici tüm modülleri yönetir. Bu rolün yetkileri değiştirilemez.':role.id==='viewer'?'Salt okunur rolü yalnızca açık modülleri görüntüler. Mevcut kısıtlı hesaplara kendiliğinden erişim eklenmemiştir.':'Düzenle: kayıt ekleme, güncelleme ve modülün izin verdiği silme işlemleri. Kapalı modüller menüden ve aramadan kaldırılır.'}</p>
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    <fieldset disabled={busy || admin}><div className="table-responsive"><table className="table align-middle role-matrix"><thead><tr><th>Modül</th>{accessLevels.filter(level=>role.id!=='viewer' || level.value!=='write').map(level=><th key={level.value}>{level.label}</th>)}</tr></thead><tbody>{accessModules.map(item=><tr key={item.id}><td><strong>{item.label}</strong><small>{item.group}</small></td>{accessLevels.filter(level=>role.id!=='viewer' || level.value!=='write').map(level=><td key={level.value}><input className="form-check-input" type="radio" name={'role-'+item.id} aria-label={item.label+' · '+level.label} checked={(admin?'write':values[item.id])===level.value} onChange={()=>setValues(old=>({...old,[item.id]:level.value}))}/></td>)}</tr>)}</tbody></table></div></fieldset>
    {!admin && <div className="d-flex justify-content-between align-items-center gap-3 mt-3"><span className="small text-muted">Bağlı kayıtlar yalnızca ilgili modüle erişim varsa gösterilir.</span><button className="btn btn-primary" disabled={busy || !dirty}>{busy?'Kaydediliyor…':'Yetkileri kaydet'}</button></div>}
  </div></form>;
}
