import {usePocketBase} from '../../PocketBaseContext';
import {isAdmin} from '../../domain/access.mjs';
import React from 'react';
import { AccessLink as Link } from '../../access';
import { moneyText,paymentInfo,paymentTotals } from '../../domain/planning.mjs';
export default function PaymentOverview({data}) {
  const pb=usePocketBase();
  const events=data.boardEvents || data.events, tracked=events.filter(event=>paymentInfo(event).key!=='none');
  if(data.loading || (!data.updatedAt && data.error) || !tracked.length)return null;
  const totals=paymentTotals(events), overdue=tracked.filter(event=>paymentInfo(event).key==='overdue');
  const next=tracked.filter(event=>paymentInfo(event).remaining>0).sort((a,b)=>paymentInfo(a).row.payment_due_date.localeCompare(paymentInfo(b).row.payment_due_date)).slice(0,4);
  return <section className="card overview-payments" aria-label="Tahsilat ve ödeme özeti"><div className="operations-card-heading"><h3>Tahsilat ve ödemeler</h3><Link to={isAdmin(pb.authStore.model)?'/reform-accounting':'/reform-calendar?view=kanban&payment=open'}>{isAdmin(pb.authStore.model)?'Gelir–gider tablosu':'Kanban’da aç'} <i className="ri-arrow-right-line" aria-hidden="true"/></Link></div><div className="payment-overview-body"><div className="payment-overview-totals">{totals.map(total=><div key={total.mode+total.currency}><span>{total.mode==='receivable'?'Beklenen tahsilat':'Yapılacak ödeme'}</span><strong>{moneyText(total.amount,total.currency)}</strong><small>{total.count} açık kayıt</small></div>)}{!totals.length && <p>Takip edilen ödemelerin tamamı kapandı.</p>}<Link className={overdue.length?'payment-overdue-count':''} to="/reform-calendar?view=kanban&payment=overdue"><strong>{overdue.length}</strong><span>vadesi geçen kayıt</span></Link></div><div className="payment-overview-list">{next.map(event=>{const payment=paymentInfo(event);return <Link key={event.id} to={'/reform-calendar?view=kanban&manage='+encodeURIComponent(event.id)}><span><strong>{event.title}</strong><small>{payment.label} · {payment.row.payment_due_date}</small></span><b>{moneyText(payment.remaining,payment.row.payment_currency)}</b></Link>;})}</div></div></section>;
}
