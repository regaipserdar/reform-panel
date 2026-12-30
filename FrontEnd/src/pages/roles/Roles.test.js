import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {RolePolicyEditor} from './index';
import AssignRole from './AssignRole';
const role={id:'operator',name:'Operasyon',updated:'v1',permissions:{products:'read'}};
test('role policy preserves other modules and submits the version shown to the administrator',async()=>{
 const send=jest.fn().mockResolvedValue({...role,updated:'v2'}),saved=jest.fn();
 render(<RolePolicyEditor pb={{send}} role={role} onSaved={saved}/>);
 expect(screen.getByRole('button',{name:'Yetkileri kaydet'})).toBeDisabled();
 fireEvent.click(screen.getByRole('radio',{name:'Takvim ve Kanban · Düzenle'}));
 fireEvent.click(screen.getByRole('button',{name:'Yetkileri kaydet'}));
 await waitFor(()=>expect(saved).toHaveBeenCalled());
 expect(send).toHaveBeenCalledWith('/api/admin/roles/operator',{method:'PATCH',body:{expectedUpdated:'v1',permissions:expect.objectContaining({products:'read',calendar:'write',invoices:'none'})}});
});
test('read-only role has no write option and administrator policy is locked',()=>{
 const view=render(<RolePolicyEditor pb={{}} role={{...role,id:'viewer',name:'Salt okunur'}} onSaved={jest.fn()}/>);
 expect(screen.queryByRole('radio',{name:/Düzenle/})).not.toBeInTheDocument();
 view.rerender(<RolePolicyEditor key="admin" pb={{}} role={{...role,id:'admin'}} onSaved={jest.fn()}/>);
 screen.getAllByRole('radio').forEach(input=>expect(input).toBeDisabled());
 expect(screen.queryByRole('button',{name:'Yetkileri kaydet'})).not.toBeInTheDocument();
});
test('concurrent policy edit keeps the draft visible and does not report success',async()=>{
 const saved=jest.fn(),send=jest.fn().mockRejectedValue(Error('Rol başka bir işlemle değişmiş. Listeyi yenileyin.'));
 render(<RolePolicyEditor pb={{send}} role={role} onSaved={saved}/>);
 fireEvent.click(screen.getByRole('radio',{name:'Ürünler ve envanter · Düzenle'}));fireEvent.click(screen.getByRole('button',{name:'Yetkileri kaydet'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Listeyi yenileyin');
 expect(screen.getByRole('radio',{name:'Ürünler ve envanter · Düzenle'})).toBeChecked();expect(saved).not.toHaveBeenCalled();
});
test('assigning a fixed role sends one request and preserves selection on a stale-user response',async()=>{
 const send=jest.fn().mockRejectedValue(Error('Kullanıcı değişmiş. Listeyi yenileyin.')),saved=jest.fn();
 render(<AssignRole pb={{send}} user={{id:'u',username:'deneme',role:'viewer',updated:'u1'}} roles={[{id:'viewer',name:'Salt okunur'},{id:'operator',name:'Operasyon'},{id:'admin',name:'Yönetici'}]} onClose={jest.fn()} onSaved={saved}/>);
 fireEvent.change(screen.getByRole('combobox',{name:'Rol'}),{target:{value:'operator'}});const save=screen.getByRole('button',{name:'Rolü kaydet'});fireEvent.click(save);fireEvent.click(save);
 expect(await screen.findByRole('alert')).toHaveTextContent('Kullanıcı değişmiş');expect(send).toHaveBeenCalledTimes(1);expect(send).toHaveBeenCalledWith('/api/admin/users/u/role',{method:'PATCH',body:{role:'operator',expectedUpdated:'u1'}});expect(saved).not.toHaveBeenCalled();
});
