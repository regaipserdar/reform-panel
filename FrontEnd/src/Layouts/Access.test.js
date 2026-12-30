import React,{useState} from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {PocketBaseContext} from '../PocketBaseContext';
import Layout from './index';
jest.mock('react-redux',()=>({useDispatch:()=>jest.fn(),useSelector:fn=>fn({Layout:{layoutModeType:'light'}})}));
jest.mock('../slices/thunks',()=>({changeLayoutMode:jest.fn()}));
jest.mock('../Components/Common/SearchOption',()=>()=>null);
jest.mock('../Components/Common/FullScreenDropdown',()=>()=>null);
let originalFetch;
beforeEach(()=>{originalFetch=global.fetch;global.fetch=jest.fn().mockResolvedValue({ok:true});window.scrollTo=jest.fn();});
afterEach(()=>{global.fetch=originalFetch;});
function wrap(user,path='/reform-products/list',children=<p>Ürün listesi içeriği</p>){return <MemoryRouter initialEntries={[path]}><PocketBaseContext.Provider value={{authStore:{model:user}}}><Layout>{children}</Layout></PocketBaseContext.Provider></MemoryRouter>;}
test('read-only navigation contains permitted groups and offers collapsible sections',async()=>{
 render(wrap({role:'viewer',permissions:{products:'read'},accessVersion:'1'}));
 expect(screen.getByRole('link',{name:'Ürünler'})).toBeVisible();expect(screen.getByRole('link',{name:'Envanter'})).toBeVisible();expect(screen.queryByRole('link',{name:'Kullanıcılar'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Sistem yönetimi'})).not.toBeInTheDocument();
 expect(screen.getByRole('status')).toHaveTextContent('Görüntüleme yetkisi');
 fireEvent.click(screen.getByRole('button',{name:'Stok ve tedarik'}));expect(screen.queryByRole('link',{name:'Ürünler'})).not.toBeInTheDocument();
 await screen.findByText('Sistem çevrimiçi');
});
test('a closed route does not mount its data-loading child',async()=>{
 const mount=jest.fn();function Child(){mount();return <p>Yönetim verisi</p>;}
 render(wrap({role:'operator',permissions:{products:'write'}},'/reform-users',<Child/>));
 expect(screen.getByText('Bu bölüme erişiminiz yok')).toBeVisible();expect(mount).not.toHaveBeenCalled();await screen.findByText('Sistem çevrimiçi');
});
test('permission version refresh clears mounted module state even when the route stays readable',async()=>{
 function Draft(){const [value,setValue]=useState('');return <input aria-label="Yerel taslak" value={value} onChange={e=>setValue(e.target.value)}/>;}
 const user={role:'operator',permissions:{products:'write'},accessVersion:'1'};
 const view=render(wrap(user,undefined,<Draft/>));fireEvent.change(screen.getByLabelText('Yerel taslak'),{target:{value:'Geçici içerik'}});
 view.rerender(wrap({...user,permissions:{products:'read'},accessVersion:'2'},undefined,<Draft/>));
 expect(screen.getByLabelText('Yerel taslak')).toHaveValue('');expect(screen.getByRole('status')).toHaveTextContent('Görüntüleme yetkisi');await screen.findByText('Sistem çevrimiçi');
});
