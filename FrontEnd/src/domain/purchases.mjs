export const purchaseCurrencies=['TRY','USD','EUR','GBP','JPY'];
export const validPurchaseDay=value=>typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
function scaled(value,max,precision,label){
 const scale=10**precision,number=Number(value),integer=Math.round(number*scale);
 if(!['number','string'].includes(typeof value) || String(value).trim()==='' || !Number.isFinite(number) || number<0 || number>max || Math.abs(number*scale-integer)>0.0001)throw Error(`${label} geçersiz; en fazla ${precision} ondalık basamak kullanın.`);
 return BigInt(integer);
}
export function purchaseAmounts(quantity,price,vat){
 const q=scaled(quantity,1e9,6,'Miktar'),p=scaled(price,1e9,6,'Birim fiyat'),v=scaled(vat,100,2,'KDV');
 if(!q)throw Error('Miktar sıfırdan büyük olmalı.');
 const net=(q*p+5000000000n)/10000000000n,gross=(net*(10000n+v)+5000n)/10000n;
 if(gross>1000000000000n)throw Error('Alım tutarı 10 milyarı aşamaz.');
 return {net:Number(net)/100,gross:Number(gross)/100};
}
export function priceDifference(current,previous){
 if(previous==null)return null;
 const difference=Math.round((Number(current)-Number(previous))*1e6)/1e6;
 return {difference,percent:Number(previous)===0?null:difference/Number(previous)*100};
}
