import Decimal from 'decimal.js';
export const financeCurrencies=['TRY','USD','EUR','GBP','JPY'];
export const financeCategories=['Ürün','Adam/gün','Montaj','Hizmet','Nakliye','Diğer'];
export const currencyCode=value=>value==='TL'?'TRY':value==='YEN'?'JPY':value || 'TRY';
export const financeMoney=(value,currency='TRY')=>value==null?'—':new Intl.NumberFormat('tr-TR',{style:'currency',currency,maximumFractionDigits:2}).format(value);
const decimal=value=>value!=='' && value!=null && Number.isFinite(Number(value)) && Number(value)>=0?new Decimal(value):null;
// Keep every displayed amount within an exact, cent-safe reporting range.
const reportLimit=new Decimal('1000000000000');
export function calculateSheet(sheet){
 const rate=code=>code==='TRY'?new Decimal(1):decimal(sheet.fx_rates?.[code]);
 const convert=(amount,currency)=>{if(amount==null)return null;if(amount.isZero() || currency===sheet.base_currency)return amount;const from=rate(currency),to=rate(sheet.base_currency);return from?.gt(0) && to?.gt(0)?amount.times(from).div(to):null;};
 const rows=(sheet.lines || []).map(line=>{
  const problems=[];
  const purchaseQuantity=decimal(line.purchase_quantity),saleQuantity=decimal(line.sale_quantity),purchasePrice=decimal(line.purchase_unit),salePrice=decimal(line.sale_unit);
  let cost=purchaseQuantity?.isZero()?new Decimal(0):purchasePrice && purchaseQuantity?purchasePrice.times(purchaseQuantity):null;
  let sale=saleQuantity?.isZero()?new Decimal(0):salePrice && saleQuantity?salePrice.times(saleQuantity):null;
  if(cost==null)problems.push('Alış fiyatı eksik');
  if(sale==null)problems.push('Satış fiyatı eksik');
  if(cost && !cost.isZero() && sheet.basis==='gross'){const vat=decimal(line.purchase_vat_rate);if(vat==null){cost=null;problems.push('Alış KDV oranı eksik');}else cost=cost.times(vat.div(100).plus(1));}
  if(sale && !sale.isZero()){
   if(sheet.sale_vat_mode==='unknown'){sale=null;problems.push('Teklif KDV durumunu seçin');}
   else if((sheet.basis==='net' && sheet.sale_vat_mode==='included') || (sheet.basis==='gross' && sheet.sale_vat_mode==='excluded')){const vat=decimal(line.sale_vat_rate);if(vat==null){sale=null;problems.push('Satış KDV oranı eksik');}else sale=sheet.basis==='net'?sale.div(vat.div(100).plus(1)):sale.times(vat.div(100).plus(1));}
  }
  const convertedCost=convert(cost,line.purchase_currency),convertedSale=convert(sale,line.sale_currency);
  if(cost && convertedCost==null)problems.push(line.purchase_currency+' alış kuru eksik');
  if(sale && convertedSale==null)problems.push(line.sale_currency+' satış kuru eksik');
  const bounded=value=>{if(value==null)return null;if(!value.isFinite() || value.abs().gt(reportLimit)){problems.push('Tutar hesap sınırını aşıyor');return null;}return value.toDecimalPlaces(2,Decimal.ROUND_HALF_UP);};
  const costTotal=bounded(convertedCost),saleTotal=bounded(convertedSale);
  return {id:line.id,cost:costTotal?.toNumber() ?? null,sale:saleTotal?.toNumber() ?? null,profit:costTotal!=null && saleTotal!=null?saleTotal.minus(costTotal).toNumber():null,problems};
 });
 let overflow=false;
 const total=key=>{if(rows.some(row=>row[key]==null))return null;const sum=rows.reduce((value,row)=>value.plus(row[key]),new Decimal(0));if(sum.abs().gt(reportLimit)){overflow=true;return null;}return sum.toNumber();};
 const cost=total('cost'),sale=total('sale'),profit=cost!=null && sale!=null?new Decimal(sale).minus(cost).toNumber():null;
 return {rows,cost,sale,profit,margin:profit!=null && sale>0?new Decimal(profit).div(sale).times(100).toDecimalPlaces(2).toNumber():null,incomplete:rows.filter(row=>row.problems.length).length+(overflow?1:0),overflow};
}
export function newFinanceLine(kind='Adam/gün'){
 return {id:crypto.randomUUID(),source:'manual',kind,title:'',unit:kind==='Adam/gün'?'adam/gün':kind==='Montaj'?'iş':'adet',supplier_id:'',supplier_name:'',purchase_quantity:1,sale_quantity:1,purchase_unit:null,sale_unit:0,purchase_currency:'TRY',sale_currency:'TRY',purchase_vat_rate:null,sale_vat_rate:null,note:''};
}
export const ledgerState=row=>row.amount===row.paid_amount?'paid':row.due_date && row.due_date<new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'})?'overdue':row.paid_amount>0?'partial':'pending';
export const ledgerStateLabel=row=>({paid:row.direction==='receivable'?'Tahsil edildi':'Ödendi',overdue:'Vadesi geçti',partial:'Kısmi ödeme',pending:'Bekliyor'})[ledgerState(row)];
