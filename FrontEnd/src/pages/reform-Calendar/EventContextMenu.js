import {isWorkOrder} from '../../domain/calendar.mjs';
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { colors,eventColor } from '../../domain/planning.mjs';
export default function EventContextMenu({readOnly=false,context,onClose,onOpen,onManage,onColor,onFilterColor}) {
  const menu=useRef(null),{event,x,y,anchor}=context;
  useEffect(()=>{
    const prior=anchor || document.activeElement;
    menu.current?.querySelector('button')?.focus();
    const outside=e=>{if(!menu.current?.contains(e.target))onClose();};
    const close=()=>onClose();
    document.addEventListener('pointerdown',outside);window.addEventListener('resize',close);window.addEventListener('scroll',close,true);
    return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',close);window.removeEventListener('scroll',close,true);if(prior?.isConnected)prior.focus?.();};
  },[anchor,onClose]);
  const action=callback=>{onClose();callback();};
  function keyboard(e){const buttons=[...menu.current.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);if(e.key==='Escape'||e.key==='Tab'){onClose();if(e.key==='Escape')e.preventDefault();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}}
  return createPortal(<div ref={menu} className="schedule-menu" role="menu" aria-label="Kayıt işlemleri" style={{left:Math.max(8,Math.min(x,window.innerWidth-304)),top:Math.max(8,Math.min(y,window.innerHeight-440))}} onKeyDown={keyboard}>
    <div className="schedule-menu-title">{event.title}</div>
    <button role="menuitem" onClick={()=>action(()=>onOpen(event))}><i className="ri-edit-line" aria-hidden="true"/>{readOnly?'Kaydı görüntüle':'Kaydı aç / düzenle'}</button>
    <button role="menuitem" onClick={()=>action(()=>onManage(event))}><i className="ri-bank-card-line" aria-hidden="true"/>{isWorkOrder(event)?'İş dosyası ve geçmiş':'Durum, ödeme ve geçmiş'}</button>
    <button hidden={readOnly || isWorkOrder(event)} role="menuitem" onClick={()=>action(()=>onManage(event,{status:'Tamamlandı'}))}><i className="ri-checkbox-circle-line" aria-hidden="true"/>Tamamlandı olarak işaretle</button>
    <button hidden={readOnly || isWorkOrder(event)} role="menuitem" onClick={()=>action(()=>onManage(event,{status:'İptal Edildi'}))}><i className="ri-close-circle-line" aria-hidden="true"/>Etkinliği / işi iptal et</button>
    <div hidden={readOnly} className="schedule-menu-colors"><span>RENK ETİKETİ</span><div role="group" aria-label="Kayıt rengi">{colors.map(([key,label])=><button key={key} role="menuitem" className={'color-swatch tone-'+key} aria-label={label+' yap'} title={label} onClick={()=>action(()=>onColor(event,key))}><span/>{eventColor(event)===key && <i className="ri-check-line" aria-hidden="true"/>}</button>)}</div></div>
    <button hidden={readOnly} role="menuitem" onClick={()=>action(()=>onColor(event,'auto'))}>Duruma göre otomatik renk</button>
    <button role="menuitem" onClick={()=>action(()=>onFilterColor(eventColor(event)))}><i className="ri-filter-3-line" aria-hidden="true"/>Bu renkteki kayıtları göster</button>
  </div>,document.body);
}
