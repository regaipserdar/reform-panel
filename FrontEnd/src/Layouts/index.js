import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Dropdown, DropdownMenu, DropdownToggle } from 'reactstrap';
import { changeLayoutMode } from '../slices/thunks';
import { usePocketBase } from '../PocketBaseContext';
import SearchOption from '../Components/Common/SearchOption';
import FullScreenDropdown from '../Components/Common/FullScreenDropdown';
import logo from '../assets/images/logo.png';
import Footer from './Footer';
import './panel.css';

const groups = [
  [
    'Çalışma alanı',
    [
      ['dashboard', 'Genel bakış', 'layout-grid', ''],
      ['invoices', 'Teklifler', 'file-list-3', '/list'],
      ['calendar', 'Takvim', 'calendar-2', ''],
      ['customers', 'Müşteriler', 'group', '/list'],
    ],
  ],
  [
    'Yönetim',
    [
      ['products', 'Ürünler', 'archive', '/list'],
      ['categories', 'Kategoriler', 'price-tag-3', ''],
      ['suppliers', 'Tedarikçiler', 'truck', '/list'],
      ['personel', 'Çalışanlar', 'contacts', ''],
      ['users', 'Kullanıcılar', 'user-settings', ''],
    ],
  ],
];

function ServerStatus() {
  const [state, setState] = useState('checking');
  useEffect(() => {
    let alive = true;
    async function check() {
      try {
        const res = await fetch('/api/health');
        if (alive) setState(res.ok ? 'online' : 'offline');
      } catch {
        if (alive) setState('offline');
      }
    }
    check();
    const timer = setInterval(check, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <a
      className={'panel-health ' + state}
      href="/api/health"
      target="_blank"
      rel="noreferrer"
      title="Cloudflare Workers bağlantı durumu"
    >
      <span />
      {state === 'checking'
        ? 'Kontrol ediliyor'
        : state === 'online'
          ? 'Sistem çevrimiçi'
          : 'Bağlantı kesildi'}
    </a>
  );
}

function UserMenu() {
  const {
    authStore: { model: user },
  } = usePocketBase();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const name = user.name || user.username || user.email || 'Kullanıcı';
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toLocaleUpperCase('tr-TR');
  return (
    <Dropdown isOpen={open} toggle={() => setOpen(!open)}>
      <DropdownToggle tag="button" className="panel-account" aria-label="Hesap menüsü">
        {user.avatar ? (
          <img src={'/api/files/users/' + user.id + '/' + encodeURIComponent(user.avatar)} alt="" />
        ) : (
          <b>{initials}</b>
        )}
        <span>
          {name}
          <small>{user.role === 'admin' ? 'Yönetici' : 'Kısıtlı kullanıcı'}</small>
        </span>
        <i className="ri-arrow-down-s-line" />
      </DropdownToggle>
      <DropdownMenu end>
        <Link to="/reform-profile" className="dropdown-item">
          <i className="ri-user-line me-2" />
          Profilim
        </Link>
        <Link to="/logout" className="dropdown-item text-danger">
          <i className="ri-logout-box-r-line me-2" />
          Çıkış yap
        </Link>
      </DropdownMenu>
    </Dropdown>
  );
}

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const admin = usePocketBase().authStore.model.role === 'admin';
  const [drawer, setDrawer] = useState(false);
  const [compact, setCompact] = useState(false);
  const dark = useSelector((s) => s.Layout.layoutModeType === 'dark');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    document.documentElement.dataset.bsTheme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') setDrawer(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.querySelector('.panel-top input')?.focus();
      }
    }
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  function toggle() {
    if (window.matchMedia('(max-width: 899px)').matches) setDrawer(!drawer);
    else setCompact(!compact);
  }
  if (!admin && pathname !== '/reform-profile') return <Navigate to="/reform-profile" replace />;
  return (
    <div className={'panel-shell' + (drawer ? ' drawer-open' : '') + (compact ? ' compact' : '')}>
      {drawer && (
        <button className="panel-backdrop" onClick={() => setDrawer(false)} aria-label="Menüyü kapat" />
      )}
      <aside className="panel-side">
        <Link className="panel-brand" to="/reform-dashboard" aria-label="Reform ana sayfası">
          <img src={logo} alt="Reform" />
        </Link>
        <nav aria-label="Ana menü">
          {admin &&
            groups.map(([group, items]) => (
              <section key={group}>
                <h2>{group}</h2>
                {items.map(([page, label, icon, suffix]) => {
                  const base = '/reform-' + page;
                  const active = pathname.toLowerCase().startsWith(base);
                  return (
                    <Link
                      key={page}
                      className={active ? 'current' : ''}
                      title={label}
                      to={base + suffix}
                      aria-current={active ? 'page' : undefined}
                      aria-label={label}
                      onClick={() => setDrawer(false)}
                    >
                      <i className={'ri-' + icon + '-line'} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </section>
            ))}
        </nav>
        <div className="panel-side-bottom">
          <button onClick={() => navigate('/reform-profile')} aria-label="Hesap ayarları">
            <i className="ri-settings-3-line" />
            <span>Hesap ayarları</span>
          </button>
          <ServerStatus />
        </div>
      </aside>
      <div className="panel-stage">
        <header className="panel-top">
          <button type="button" className="panel-icon" onClick={toggle} aria-label="Menüyü aç veya kapat">
            <i className="ri-menu-2-line" />
          </button>
          {admin && <SearchOption />}
          <div className="panel-tools">
            <FullScreenDropdown />
            <button
              type="button"
              className="panel-icon"
              onClick={() => dispatch(changeLayoutMode(dark ? 'light' : 'dark'))}
              aria-label={dark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            >
              <i className={dark ? 'ri-sun-line' : 'ri-moon-line'} />
            </button>
            <UserMenu />
          </div>
        </header>
        <main className="panel-main">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
