import React from 'react';
import Select from 'react-select';

const messages = {
  guidance: ({context}) => context === 'menu'
    ? 'Seçenekler arasında ok tuşlarıyla gezinin. Seçmek için Enter tuşuna basın.'
    : 'Seçenekleri görmek için aşağı ok tuşuna basın.',
  onChange: ({label, action}) => action === 'clear' ? 'Seçim temizlendi.' :
    (action === 'select-option' ? label + ' seçildi.' : label + ' kaldırıldı.'),
  onFocus: ({label}) => label,
  onFilter: ({resultsMessage}) => resultsMessage
};

export default function TurkishSelect(props) {
  return <Select classNamePrefix="panel-select" placeholder="Seçin…" noOptionsMessage={() => 'Sonuç bulunamadı'}
    loadingMessage={() => 'Yükleniyor…'} ariaLiveMessages={messages}
    screenReaderStatus={({count}) => count + ' seçenek bulundu.'} {...props} />;
}
