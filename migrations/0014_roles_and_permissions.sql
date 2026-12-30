CREATE TABLE roles (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 permissions TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(permissions) AND json_type(permissions)='object'),
 is_system INTEGER NOT NULL DEFAULT 0 CHECK(is_system IN(0,1)),
 is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN(0,1)),
 created TEXT NOT NULL DEFAULT '', updated TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX role_names_unique ON roles(name COLLATE NOCASE);
INSERT INTO roles(id,name,description,is_system,created,updated) VALUES
 ('admin','Yönetici','Tüm iş kayıtları ve sistem yönetimi. Değiştirilemez.',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 ('viewer','Kısıtlı kullanıcı','Yalnızca kendi profilini görüntüleyebilir ve düzenleyebilir.',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));
