import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from './pages/Authentication/Login';
import { PocketBaseContext } from './PocketBaseContext';

jest.mock('./Components/Common/Turnstile', () => function TestTurnstile({ onToken, resetKey }) {
  require('react').useEffect(() => { onToken(''); }, [onToken, resetKey]);
  return <button type="button" onClick={() => onToken('verified-token')}>Doğrulamayı tamamla</button>;
});
function setup(config, auth = jest.fn().mockResolvedValue(undefined)) {
  const pb = { authStore: { isValid: false, model: { mustChangePassword: false } }, send: jest.fn().mockResolvedValue(config), collection: () => ({ authWithPassword: auth }) };
  render(<MemoryRouter><PocketBaseContext.Provider value={pb}><Login /></PocketBaseContext.Provider></MemoryRouter>);
  return auth;
}
test('login waits for Turnstile and submits its token with credentials', async () => {
  const auth = setup({ ready: true, required: true, siteKey: 'site-key' });
  fireEvent.change(screen.getByLabelText('Kullanıcı adı veya e-posta'), { target: { value: 'demo' } });
  fireEvent.change(screen.getByLabelText('Şifre'), { target: { value: 'temporary-password' } });
  expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled();
  fireEvent.click(await screen.findByText('Doğrulamayı tamamla'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));
  await waitFor(() => expect(auth).toHaveBeenCalledWith('demo', 'temporary-password', 'verified-token'));
});
test('unconfigured production verification keeps login unavailable and explains why', async () => {
  setup({ ready: false, required: true, siteKey: '' });
  expect(await screen.findByText(/Giriş doğrulaması yapılandırılmamış/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled();
});
test('a failed login requires a new verification token', async () => {
  setup({ ready: true, required: true, siteKey: 'site-key' }, jest.fn().mockRejectedValue({ data: { message: 'Giriş bilgileri hatalı.' } }));
  fireEvent.change(screen.getByLabelText('Kullanıcı adı veya e-posta'), { target: { value: 'demo' } });
  fireEvent.change(screen.getByLabelText('Şifre'), { target: { value: 'temporary-password' } });
  fireEvent.click(await screen.findByText('Doğrulamayı tamamla'));
  fireEvent.click(screen.getByRole('button', { name: 'Giriş yap' }));
  expect(await screen.findByText('Giriş bilgileri hatalı.')).toBeVisible();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Giriş yap' })).toBeDisabled());
});
