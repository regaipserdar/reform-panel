import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CreateEventModal from './CreateEventModal';

jest.mock('react-flatpickr', () => function Picker({ onChange }) {
  return <button type="button" onClick={() => onChange([new Date('2027-01-03T10:00:00Z'), new Date('2027-01-03T12:00:00Z')])}>Yeni tarih seç</button>;
});
jest.mock('../../Components/Common/TurkishSelect', () => function Select({ name, onChange, isMulti }) {
  return <button type="button" onClick={() => onChange(isMulti ? [{ value: 'Bakım' }] : null)}>{name}</button>;
});
test('saving a clicked calendar day uses subsequently edited dates and a valid description', async () => {
  const create = jest.fn().mockResolvedValue({ id: 'event' });
  const pb={authStore:{model:{id:'admin',role:'admin'}},collection: () => ({ getFullList: jest.fn().mockResolvedValue([]), create }) };
  const added = jest.fn();
  render(<CreateEventModal isOpen pb={pb} selectedEvent={{ start: new Date('2026-12-29'), end: new Date('2026-12-29') }} toggle={jest.fn()} onEventAdded={added} />);
  fireEvent.click(await screen.findByText('Yeni tarih seç'));
  fireEvent.change(document.querySelector('input[name="title"]'), { target: { value: 'Filtre değişimi' } });
  fireEvent.click(screen.getByText('event_type'));
  fireEvent.click(screen.getByRole('button', { name: 'Etkinlik Oluştur' }));
  await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({
    start_date: '2027-01-03T10:00:00.000Z', end_date: '2027-01-03T12:00:00.000Z',
    title: 'Filtre değişimi', description: 'Filtre değişimi', event_type: ['Bakım'],
  })));
  expect(added).toHaveBeenCalledTimes(1);
});
