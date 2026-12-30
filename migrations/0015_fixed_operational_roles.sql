UPDATE roles SET name='Salt okunur',description='Yöneticinin açtığı modülleri görüntüler. Kayıt ekleyemez, değiştiremez veya silemez.',updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id='viewer';
INSERT INTO roles(id,name,description,permissions,is_system,created,updated) VALUES
 ('operator','Operasyon','Açık modüllerde kayıt ekler ve düzenler. Sistem yönetimine erişemez.',
 '{"invoices":"write","customers":"write","calendar":"write","vehicles":"write","products":"write","suppliers":"write","personnel":"write"}',
 1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));
