CREATE TABLE category (
  id TEXT PRIMARY KEY NOT NULL,
  "brand_name" TEXT NOT NULL DEFAULT '',
  "category_type" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(category_type) AND json_type(category_type)='array'),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE customers (
  id TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "customer_brand_description" TEXT NOT NULL DEFAULT '',
  "bakim_raporlari" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(bakim_raporlari) AND json_type(bakim_raporlari)='array'),
  "customer_contact" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(customer_contact) AND json_type(customer_contact)='array'),
  "fatura" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(fatura) AND json_type(fatura)='array'),
  "pictures" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(pictures) AND json_type(pictures)='array'),
  "servis_formlari" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(servis_formlari) AND json_type(servis_formlari)='array'),
  "kurumsallik" TEXT NOT NULL DEFAULT '',
  "customer_address" TEXT NOT NULL DEFAULT '',
  "tax_number" REAL NOT NULL DEFAULT 0,
  "tax_office" TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE events (
  id TEXT PRIMARY KEY NOT NULL,
  "title" TEXT NOT NULL DEFAULT '',
  "customer_id" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(customer_id) AND json_type(customer_id)='array'),
  "service_id" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(service_id) AND json_type(service_id)='array'),
  "product_id" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(product_id) AND json_type(product_id)='array'),
  "event_type" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(event_type) AND json_type(event_type)='array'),
  "description" TEXT NOT NULL DEFAULT '',
  "start_date" TEXT NOT NULL DEFAULT '',
  "end_date" TEXT NOT NULL DEFAULT '',
  "invoice_id" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(invoice_id) AND json_type(invoice_id)='array'),
  "status" TEXT NOT NULL DEFAULT '',
  "location" TEXT NOT NULL DEFAULT '',
  "vehicle_used" TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE exchange_rates (
  id TEXT PRIMARY KEY NOT NULL,
  "bulletinNo" TEXT NOT NULL DEFAULT '',
  "active" INTEGER NOT NULL DEFAULT 0 CHECK(active IN (0,1)),
  "date" TEXT NOT NULL DEFAULT '',
  "usdBuying" TEXT NOT NULL DEFAULT '',
  "usdSelling" TEXT NOT NULL DEFAULT '',
  "eurBuying" TEXT NOT NULL DEFAULT '',
  "eurSelling" TEXT NOT NULL DEFAULT '',
  "gbpBuying" TEXT NOT NULL DEFAULT '',
  "gbpSelling" TEXT NOT NULL DEFAULT '',
  "teklifler" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(teklifler) AND json_type(teklifler)='array'),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE invoices (
  id TEXT PRIMARY KEY NOT NULL,
  "title" TEXT NOT NULL DEFAULT '',
  "invoice_number" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT '',
  "payment_status" TEXT NOT NULL DEFAULT '',
  "version" REAL NOT NULL DEFAULT 0,
  "original_invoice" TEXT NOT NULL DEFAULT '',
  "version_note" TEXT NOT NULL DEFAULT '',
  "version_history" TEXT CHECK(version_history IS NULL OR json_valid(version_history)),
  "customer" TEXT NOT NULL DEFAULT '',
  "selected_contacts" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(selected_contacts) AND json_type(selected_contacts)='array'),
  "total_amount" TEXT CHECK(total_amount IS NULL OR json_valid(total_amount)),
  "amount_try" REAL NOT NULL DEFAULT 0,
  "customer_additional_notes" TEXT NOT NULL DEFAULT '',
  "show_customer_additional_notes" INTEGER NOT NULL DEFAULT 0 CHECK(show_customer_additional_notes IN (0,1)),
  "products" TEXT CHECK(products IS NULL OR json_valid(products)),
  "notes" TEXT CHECK(notes IS NULL OR json_valid(notes)),
  "currency" TEXT NOT NULL DEFAULT '',
  "exchange_rate_bulletin_no" TEXT NOT NULL DEFAULT '',
  "exchange_rate_date" TEXT NOT NULL DEFAULT '',
  "due_date" TEXT NOT NULL DEFAULT '',
  "valid_until" TEXT NOT NULL DEFAULT '',
  "report" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(report) AND json_type(report)='array'),
  invoice_date TEXT NOT NULL DEFAULT '',
  contacts_info TEXT CHECK(contacts_info IS NULL OR json_valid(contacts_info)),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE personel (
  id TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "surname" TEXT NOT NULL DEFAULT '',
  "position" TEXT NOT NULL DEFAULT '',
  "department" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "cellphone" TEXT NOT NULL DEFAULT '',
  "hire_date" TEXT NOT NULL DEFAULT '',
  "adress" TEXT NOT NULL DEFAULT '',
  "vergi_numarasi" TEXT NOT NULL DEFAULT '',
  "vergi_dairesi" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE products (
  id TEXT PRIMARY KEY NOT NULL,
  "product_name" TEXT NOT NULL DEFAULT '',
  "product_code" TEXT NOT NULL DEFAULT '',
  "stock_quantity" REAL NOT NULL DEFAULT 0,
  "stock_type" TEXT NOT NULL DEFAULT '',
  "kdv_vat_rate" REAL NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT '',
  "purchase_price_excl_vat" REAL NOT NULL DEFAULT 0,
  "purchase_price_incl_vat" REAL NOT NULL DEFAULT 0,
  "sales_price_excl_vat" REAL NOT NULL DEFAULT 0,
  "sales_price_incl_vat" REAL NOT NULL DEFAULT 0,
  "picture" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(picture) AND json_type(picture)='array'),
  "additional_information" TEXT NOT NULL DEFAULT '',
  "supplier" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "category_relation" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(category_relation) AND json_type(category_relation)='array'),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE services (
  id TEXT PRIMARY KEY NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "price" REAL NOT NULL DEFAULT 0,
  "status" INTEGER NOT NULL DEFAULT 0 CHECK(status IN (0,1)),
  "responsible_personnel" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(responsible_personnel) AND json_type(responsible_personnel)='array'),
  "products_used" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(products_used) AND json_type(products_used)='array'),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE supplier (
  id TEXT PRIMARY KEY NOT NULL,
  "supplier_name" TEXT NOT NULL DEFAULT '',
  "contact_person" TEXT NOT NULL DEFAULT '',
  "contact_phone" TEXT NOT NULL DEFAULT '',
  "contact_email" TEXT NOT NULL DEFAULT '',
  "address" TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  "password" TEXT NOT NULL,
  "email" TEXT NOT NULL DEFAULT '',
  "emailVisibility" INTEGER NOT NULL DEFAULT 0 CHECK(emailVisibility IN (0,1)),
  "verified" INTEGER NOT NULL DEFAULT 0 CHECK(verified IN (0,1)),
  "username" TEXT NOT NULL DEFAULT '',
  "name" TEXT NOT NULL DEFAULT '',
  "avatar" TEXT NOT NULL DEFAULT '',
  "role" TEXT NOT NULL DEFAULT '',
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE TABLE vehicles (
  id TEXT PRIMARY KEY NOT NULL,
  "plate_number" TEXT NOT NULL DEFAULT '',
  "brand" TEXT NOT NULL DEFAULT '',
  "model" TEXT NOT NULL DEFAULT '',
  "year" REAL NOT NULL DEFAULT 0,
  "maintenance_period" TEXT NOT NULL DEFAULT '',
  "rented_company" TEXT NOT NULL DEFAULT '',
  "responsible_personnel" TEXT NOT NULL DEFAULT '',
  "masraflar" TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(masraflar) AND json_type(masraflar)='array'),
  created TEXT NOT NULL DEFAULT '',
  updated TEXT NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX users_email ON users(email COLLATE NOCASE) WHERE email != '';
CREATE UNIQUE INDEX users_username ON users(username COLLATE NOCASE);
CREATE INDEX events_date ON events(start_date);
CREATE INDEX invoices_history ON invoices(original_invoice, version);
CREATE INDEX invoices_customer ON invoices(customer);
CREATE INDEX products_supplier ON products(supplier);

CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE TABLE login_attempts (
  ip TEXT PRIMARY KEY NOT NULL,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
