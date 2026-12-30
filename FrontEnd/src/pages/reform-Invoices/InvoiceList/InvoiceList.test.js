import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PocketBaseContext } from '../../../PocketBaseContext';
import InvoiceList from './index';

test('changing archive filters ignores an older response that arrives after the trash list', async () => {
  let finishOld;
  const older = new Promise((resolve) => { finishOld = resolve; });
  const row = { id: 'one', title: 'Teklif', invoice_number: 'ACTIVE', version: 1, archived: false, amount_try: 100 };
  const getFullList = jest.fn().mockResolvedValueOnce([row]).mockReturnValueOnce(older)
    .mockResolvedValueOnce([{ ...row, invoice_number: 'TRASH', deleted_at: '2026-12-29' }]);
  const pb={authStore:{model:{id:'admin',role:'admin'}},collection: () => ({ getFullList }) };
  render(<MemoryRouter><PocketBaseContext.Provider value={pb}><InvoiceList /></PocketBaseContext.Provider></MemoryRouter>);
  await screen.findByText('ACTIVE');
  fireEvent.change(screen.getByLabelText('Teklif görünümü'), { target: { value: 'archived' } });
  await waitFor(() => expect(getFullList).toHaveBeenCalledTimes(2));
  fireEvent.change(screen.getByLabelText('Teklif görünümü'), { target: { value: 'trash' } });
  await screen.findByText('TRASH');
  await act(async () => { finishOld([{ ...row, archived: true, invoice_number: 'OLD' }]); await older; });
  expect(screen.getByText('TRASH')).toBeVisible();
  expect(screen.queryByText('OLD')).not.toBeInTheDocument();
});
