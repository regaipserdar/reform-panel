import React, { useId, useState } from 'react';
import Select from '../../Components/Common/TurkishSelect';
import './CalendarFilter.css';

const portalClasses = { menuPortal: () => 'schedule-filter-portal' };
const portalStyles = { menuPortal: base => ({ ...base, zIndex: 1051 }) };
const optionLabel = option => <span className="schedule-filter-choice">
  {option.color && <span className={'schedule-filter-swatch tone-' + option.color} aria-hidden="true" />}
  <span>{option.label}</span>
</span>;

export default function CalendarFilter({ label, value, options, onChange, wide = false }) {
  const id = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  return <Select
    inputId={id} instanceId={id} aria-label={label}
    className={'schedule-filter-select' + (wide ? ' is-wide' : '')}
    classNamePrefix="schedule-select" classNames={portalClasses} styles={portalStyles}
    unstyled isSearchable isClearable={false} tabSelectsValue={false}
    options={options} value={options.find(option => option.value === value) || null}
    onChange={option => onChange(option?.value ?? options[0].value)}
    placeholder={label} formatOptionLabel={optionLabel}
    menuPortalTarget={document.body} menuPosition="fixed" menuPlacement="auto" maxMenuHeight={260}
    onMenuOpen={() => setMenuOpen(true)} onMenuClose={() => setMenuOpen(false)}
    onKeyDown={event => { if (menuOpen && event.key === 'Escape') event.stopPropagation(); }}
  />;
}
