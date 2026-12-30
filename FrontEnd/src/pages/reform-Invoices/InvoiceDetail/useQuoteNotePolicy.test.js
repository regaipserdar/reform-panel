import React,{useState} from 'react';
import {render,screen,fireEvent,waitFor,act} from '@testing-library/react';
import useQuoteNotePolicy from './useQuoteNotePolicy';
const policy={revision:1,items:[{id:'a',category:'A',content:'Varsayılan',is_default:true},{id:'b',category:'A',content:'Zorunlu',is_required:true}]};
function Harness({pb,isNew=true}){
 const [draft,setDraft]=useState({notes:[]});const library=useQuoteNotePolicy(pb,isNew,setDraft);
 return <><div>{JSON.stringify(draft.notes)}</div><p role="status">{library.blocked?'Bekliyor':'Hazır'}</p><p role="alert">{library.error}</p><button onClick={library.refresh}>Yenile</button><button onClick={()=>setDraft({notes:draft.notes.filter(n=>n.template_id!=='a')})}>Varsayılanı kaldır</button></>;
}
test('new quote waits for policy; retry applies defaults once and refresh preserves a removed default',async()=>{
 const pb={send:jest.fn().mockRejectedValueOnce(Error('Bağlantı hatası')).mockResolvedValue(policy)};render(<Harness pb={pb}/>);
 await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Bağlantı'));expect(screen.getByRole('status')).toHaveTextContent('Bekliyor');
 fireEvent.click(screen.getByText('Yenile'));await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('Hazır'));expect(screen.getByRole('status').previousSibling).toHaveTextContent('Varsayılan');
 fireEvent.click(screen.getByText('Varsayılanı kaldır'));fireEvent.click(screen.getByText('Yenile'));await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('Hazır'));expect(screen.getByRole('status').previousSibling).not.toHaveTextContent('Varsayılan');expect(screen.getByRole('status').previousSibling).toHaveTextContent('Zorunlu');
});
test('existing quotes do not receive new defaults or required notes and library errors do not block saving',async()=>{
 const pb={send:jest.fn().mockResolvedValueOnce(policy).mockRejectedValueOnce(Error('Hata'))};render(<Harness pb={pb} isNew={false}/>);
 await act(async()=>{});expect(screen.getByRole('status').previousSibling).toHaveTextContent('[]');fireEvent.click(screen.getByText('Yenile'));await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Hata'));expect(screen.getByRole('status')).toHaveTextContent('Hazır');
});
