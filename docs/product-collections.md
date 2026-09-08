# Product collections

1. products Collection
Name: products

Fields:

product_name (Text, Required)
product_code (Text, Required)
barcode (Text, Optional)
stock (Number, Required, Default: 0)
vat_rate (Number, Required, Default: 0.00)
currency (Text, Required, Default: 'TRY')
purchase_price_excl_vat (Number, Required, Default: 0.00)
purchase_price_incl_vat (Number, Required, Default: 0.00)
sales_price_excl_vat (Number, Required, Default: 0.00)
sales_price_incl_vat (Number, Required, Default: 0.00)
category (Relation, Required, Linked to categories collection)
brand (Relation, Optional, Linked to brands collection)
supplier (Relation, Optional, Linked to suppliers collection)
2. categories Collection
Name: categories

Fields:

category_name (Text, Required, Unique)
3. brands Collection
Name: brands

Fields:

brand_name (Text, Required, Unique)
4. suppliers Collection
Name: suppliers

Fields:

supplier_name (Text, Required, Unique)
Collection Setup Example
Categories Collection Setup:

Create a new collection named categories.
Add a field category_name of type Text and mark it as required and unique.
Brands Collection Setup:

Create a new collection named brands.
Add a field brand_name of type Text and mark it as required and unique.
Suppliers Collection Setup:

Create a new collection named suppliers.
Add a field supplier_name of type Text and mark it as required and unique.
Products Collection Setup:

Create a new collection named products.
Add fields as per the details provided under products collection.
For category, brand, and supplier fields, set them as Relation type and link them to the respective collections (categories, brands, suppliers).
Additional Notes:
When you create the products collection, the category, brand, and supplier fields should be set up as relations that link to the categories, brands, and suppliers collections respectively.
Make sure to maintain unique constraints where applicable (e.g., category_name, brand_name, supplier_name).