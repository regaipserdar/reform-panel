import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Dropdown, DropdownMenu, DropdownToggle } from 'reactstrap';
import { changeLayoutMode } from '../slices/thunks';
import { usePocketBase } from '../PocketBaseContext';
import SearchOption from '../Components/Common/SearchOption';
import FullScreenDropdown from '../Components/Common/FullScreenDropdown';
import logo from '../assets/images/logo.png';
import Footer from './Footer';
import './panel.css';
import {can,homePath,routeAccess,visibleNavigation} from '../domain/access.mjs';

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
          <small>{user.roleName || (user.role==='admin'?'Yönetici':user.role==='operator'?'Operasyon':'Salt okunur')}</small>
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
  const user=usePocketBase().authStore.model;
  const groups=visibleNavigation(user),route=routeAccess(pathname);
  const allowed=route.module==='profile' || can(user,route.module,route.action);
  const readOnly=allowed && !['dashboard','profile','admin'].includes(route.module) && !can(user,route.module,'write');
  const [collapsed,setCollapsed]=useState({admin:true});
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
    const group=visibleNavigation(user).find(group=>group.items.some(item=>pathname.startsWith('/reform-'+item[0])));
    if(group)setCollapsed(old=>({...old,[group.id]:false}));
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
  return (
    <div className={'panel-shell' + (drawer ? ' drawer-open' : '') + (compact ? ' compact' : '')}>
      {drawer && (
        <button className="panel-backdrop" onClick={() => setDrawer(false)} aria-label="Menüyü kapat" />
      )}
      <aside className="panel-side">
        <Link className="panel-brand" to={homePath(user)} aria-label="Reform ana sayfası">
          <img src={logo} alt="Reform" />
        </Link>
        <nav aria-label="Ana menü">
          {groups.map(group=><section className={'panel-nav-group group-'+group.id} key={group.id}>
            {group.id!=='home' && <button className="panel-nav-heading" onClick={()=>setCollapsed(old=>({...old,[group.id]:!old[group.id]}))} aria-expanded={compact || !collapsed[group.id]} aria-controls={'nav-'+group.id}><span>{group.label}</span><i className={collapsed[group.id]?'ri-arrow-down-s-line':'ri-arrow-up-s-line'} aria-hidden="true"/></button>}
            <div id={'nav-'+group.id} hidden={!compact && collapsed[group.id]}>{group.items.map(([page,label,icon,path,module])=>{
              const active=pathname.toLowerCase().startsWith('/reform-'+page);
              return <Link key={page} className={active?'current':''} title={label} to={path} aria-current={active?'page':undefined} aria-label={label} onClick={()=>setDrawer(false)}><i className={'ri-'+icon+'-line'} aria-hidden="true"/><span>{label}</span>{module!=='admin' && module!=='dashboard' && !can(user,module,'write') && <i className="ri-eye-line panel-read-icon" title="Görüntüleme yetkisi" aria-hidden="true"/>}</Link>;
            })}</div>
          </section>)}
          {!groups.length && <p className="panel-no-access">İş modülleri için yöneticinizden yetki isteyin.</p>}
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
          {can(user,'dashboard') && <SearchOption key={user.role+':'+user.accessVersion}/>}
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
        <main className="panel-main">{!allowed?<section className="card card-body"><h1 className="h4">Bu bölüme erişiminiz yok</h1><p>Rolünüz bu işlem için yetkili değil. Erişim için yöneticinizle görüşün.</p><Link className="btn btn-light align-self-start" to={homePath(user)}>Çalışma alanına dön</Link></section>:<>{readOnly && <div className="panel-read-notice" role="status"><i className="ri-eye-line" aria-hidden="true"/>Görüntüleme yetkisi · Bu bölümde kayıt ekleme, düzenleme ve silme kapalı.</div>}<React.Fragment key={user.role+':'+user.accessVersion}>{children}</React.Fragment></>}</main>
        <Footer />
      </div>
    </div>
  );
}
