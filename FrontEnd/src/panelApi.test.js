import {pb} from './panelApi';

test('activity filters and pagination reach the actual fetch URL without losing or splitting values',async()=>{
 const originalFetch=global.fetch;
 global.fetch=jest.fn().mockResolvedValue({ok:true,status:200,json:async()=>({items:[],totalItems:0,totalPages:0})});
 try{
  const query={group:'products',entity:'product-1',q:'Duman & ısı',from:'2026-01-01',to:'2026-07-01',page:2,perPage:10};
  await pb.send('/api/admin/activity',{query});
  const [url,options]=global.fetch.mock.calls[0];
  expect(url.pathname).toBe('/api/admin/activity');
  expect(Object.fromEntries(url.searchParams)).toEqual({...query,page:'2',perPage:'10'});
  expect(options.method).toBe('GET');
 }finally{global.fetch=originalFetch;}
});
