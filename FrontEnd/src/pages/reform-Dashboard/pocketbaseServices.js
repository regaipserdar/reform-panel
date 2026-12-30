import {canReadCollection} from '../../domain/access.mjs';
import { useMemo } from 'react';
import { usePocketBase } from '../../PocketBaseContext';

export const useDashboardServices = () => {
  const pb = usePocketBase();
  return useMemo(() => ({
    async getStatistics() {
      const count = async (name, filter) => canReadCollection(pb.authStore.model,name)?(await pb.collection(name).getList(1,1,{filter})).totalItems:null;
      const [products,invoices,customers,companies] = await Promise.all([
        count('products'),count('invoices'),count('customers'),count('customers','kurumsallik = "kurumsal"')
      ]);
      return {products,invoices,customers,companies};
    },
    async getRecentActivities() {
      if(!canReadCollection(pb.authStore.model,'invoices'))return [];
      const result = await pb.collection('invoices').getList(1,10,{expand:'customer',sort:'-updated'});
      return result.items.map(invoice => {
        const time=invoice.updated || invoice.created;
        const currency=invoice.currency || 'TRY';
        return {
          id:invoice.id, title:invoice.title || 'İsimsiz teklif', status:invoice.status,
          version:invoice.version, version_note:invoice.version_note,
          invoice_number:invoice.invoice_number, created_raw:time,
          created:time ? new Date(time).toLocaleString('tr-TR',{day:'numeric', month:'short',hour:'2-digit',minute:'2-digit'}) : '',
          user:invoice.modified_by || 'Sistem', customerName:invoice.expand?.customer?.name,
          amount:invoice.total_amount?.[currency] ?? invoice.amount_try ?? 0, currency
        };
      });
    }
  }),[pb]);
};
