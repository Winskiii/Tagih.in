-- Tagihin — supabase/seed.sql
-- Seed data for local Supabase development:
-- Currencies, demo user (demo@tagihin.id), Winston Studio business, bank accounts,
-- tax rates (PPN 11%, PPh 23 2%), 6 clients, 14+ invoices across all statuses over 6 months,
-- including INV-2026-0042 (public_token = 'demo-inv-2026-0042').

-- 1. Reference currencies
insert into currencies (code, exponent, symbol, name) values
  ('IDR', 0, 'Rp', 'Indonesian Rupiah'),
  ('USD', 2, '$',  'US Dollar'),
  ('SGD', 2, 'S$', 'Singapore Dollar'),
  ('EUR', 2, '€',  'Euro'),
  ('AUD', 2, 'A$', 'Australian Dollar')
on conflict (code) do nothing;

-- 2. Demo auth user, profile, business, bank accounts, taxes, clients, invoices & payments
do $$
declare
  v_user_id     uuid := '11111111-1111-4111-8111-111111111111';
  v_biz_id      uuid := '22222222-2222-4222-8222-222222222222';
  v_bank_bca    uuid := '33333333-3333-4333-8333-333333333301';
  v_bank_mdr    uuid := '33333333-3333-4333-8333-333333333302';
  v_tax_ppn     uuid := '44444444-4444-4444-8444-444444444401';
  v_tax_pph     uuid := '44444444-4444-4444-8444-444444444402';

  v_c_acme      uuid := '55555555-5555-4555-8555-555555555501';
  v_c_kopi      uuid := '55555555-5555-4555-8555-555555555502';
  v_c_nala      uuid := '55555555-5555-4555-8555-555555555503';
  v_c_nusantara uuid := '55555555-5555-4555-8555-555555555504';
  v_c_lumina    uuid := '55555555-5555-4555-8555-555555555505';
  v_c_karsa     uuid := '55555555-5555-4555-8555-555555555506';

  v_inv_42      uuid := '66666666-6666-4666-8666-666666660042';
  v_inv_43      uuid := '66666666-6666-4666-8666-666666660043';
  v_inv_44      uuid := '66666666-6666-4666-8666-666666660044';
  v_inv_41      uuid := '66666666-6666-4666-8666-666666660041';
  v_inv_40      uuid := '66666666-6666-4666-8666-666666660040';
  v_inv_39      uuid := '66666666-6666-4666-8666-666666660039';
  v_inv_38      uuid := '66666666-6666-4666-8666-666666660038';
  v_inv_37      uuid := '66666666-6666-4666-8666-666666660037';
  v_inv_36      uuid := '66666666-6666-4666-8666-666666660036';
  v_inv_35      uuid := '66666666-6666-4666-8666-666666660035';
  v_inv_34      uuid := '66666666-6666-4666-8666-666666660034';
  v_inv_33      uuid := '66666666-6666-4666-8666-666666660033';
  v_inv_32      uuid := '66666666-6666-4666-8666-666666660032';
  v_inv_31      uuid := '66666666-6666-4666-8666-666666660031';

  v_today       date := (now() at time zone 'Asia/Jakarta')::date;
  v_biz_snap    jsonb;
begin
  -- Auth user
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'demo@tagihin.id',
    crypt('tagihin-demo-password', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Winston Juliand"}'::jsonb,
    now(),
    now()
  )
  on conflict (id) do nothing;

  -- Profile
  insert into profiles (id, full_name, locale)
  values (v_user_id, 'Winston Juliand', 'en')
  on conflict (id) do update set full_name = excluded.full_name, locale = excluded.locale;

  -- Business
  insert into businesses (
    id, owner_id, name, legal_name, email, phone,
    address_line1, city, province, postal_code, country, npwp,
    default_currency, payment_terms_days, invoice_prefix, next_invoice_seq,
    default_notes, default_terms, online_payments_enabled, onboarding_completed_at
  )
  values (
    v_biz_id, v_user_id, 'Winston Studio', 'PT Winston Kreatif Nusantara', 'winston@tagihin.id', '+62 812 8899 1122',
    'Jl. Kemang Raya No. 12', 'Jakarta Selatan', 'DKI Jakarta', '12730', 'ID', '01.234.567.8-901.000',
    'IDR', 14, 'INV', 45,
    'Thank you for working with Winston Studio. Please include the invoice number in your transfer reference.',
    'Payment due within 14 days via bank transfer, QRIS, or Virtual Account.',
    true, now() - interval '180 days'
  )
  on conflict (id) do nothing;

  -- Bank accounts
  insert into bank_accounts (id, business_id, bank_name, account_name, account_number, is_default)
  values
    (v_bank_bca, v_biz_id, 'BCA', 'Winston Juliand', '1234567890', true),
    (v_bank_mdr, v_biz_id, 'Bank Mandiri', 'Winston Juliand', '1400098765432', false)
  on conflict (id) do nothing;

  -- Tax rates
  insert into tax_rates (id, business_id, name, rate, is_withholding, is_default)
  values
    (v_tax_ppn, v_biz_id, 'PPN 11%', 11.000, false, true),
    (v_tax_pph, v_biz_id, 'PPh 23',   2.000, true,  false)
  on conflict (id) do nothing;

  -- Clients
  insert into clients (id, business_id, name, company, email, phone, address, npwp, currency, locale)
  values
    (v_c_acme,      v_biz_id, 'Budi Santoso',    'PT Acme Indonesia',       'budi@acme.co.id',        '+62 21 5550 1001', 'Jl. Sudirman Kav. 52, Jakarta Selatan', '02.345.678.9-012.000', 'IDR', 'id'),
    (v_c_kopi,      v_biz_id, 'Sinta Wijaya',    'Kopi Senja Group',        'finance@kopisenja.id',   '+62 811 2233 4455', 'Jl. Senopati No. 48, Jakarta Selatan',  '03.456.789.0-023.000', 'IDR', 'id'),
    (v_c_nala,      v_biz_id, 'Nadia Kusuma',    'Studio Nala',             'nadia@studionala.co',    '+62 813 9988 7766', 'Jl. Cipete Raya No. 8, Jakarta Selatan', null,                  'IDR', 'en'),
    (v_c_nusantara, v_biz_id, 'Daniel Tan',      'Nusantara Tech Pte Ltd',  'ap@nusantaratech.sg',    '+65 6123 4567',     '10 Anson Road #18-02, Singapore 079903', null,                  'SGD', 'en'),
    (v_c_lumina,    v_biz_id, 'Maya Chen',       'Lumina Labs',             'billing@luminalabs.io',  '+1 415 555 0194',   '548 Market St, San Francisco, CA',       null,                  'USD', 'en'),
    (v_c_karsa,     v_biz_id, 'Dimas Arya',      'Karsa Creative',          'dimas@karsacreative.id', '+62 812 7700 8899', 'Jl. Dago Pakar No. 19, Bandung',        '04.567.890.1-421.000', 'IDR', 'id')
  on conflict (id) do nothing;

  v_biz_snap := jsonb_build_object(
    'name', 'Winston Studio',
    'legal_name', 'PT Winston Kreatif Nusantara',
    'email', 'winston@tagihin.id',
    'phone', '+62 812 8899 1122',
    'address', 'Jl. Kemang Raya No. 12, Jakarta Selatan, DKI Jakarta 12730',
    'npwp', '01.234.567.8-901.000',
    'bank', jsonb_build_object('bank_name', 'BCA', 'account_name', 'Winston Juliand', 'account_number', '1234567890')
  );

  -- Signature Sample Invoice: INV-2026-0042 (Backend Schema §9 exact math)
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    notes, terms, bank_account_id, public_token,
    client_snapshot, business_snapshot, sent_at, created_by
  ) values (
    v_inv_42, v_biz_id, v_c_acme, 'INV-2026-0042', 'sent', false,
    v_today - 3, v_today + 11,
    'IDR', 'en', 'percent', 10000,
    15000000, 1500000, 1215000, 14715000, 0,
    'Thank you for choosing Winston Studio for your Q4 brand refresh.',
    'Payment due within 14 days via BCA transfer, QRIS, or Virtual Account.',
    v_bank_bca, 'demo-inv-2026-0042',
    jsonb_build_object('name', 'Budi Santoso', 'company', 'PT Acme Indonesia', 'email', 'budi@acme.co.id', 'address', 'Jl. Sudirman Kav. 52, Jakarta Selatan', 'npwp', '02.345.678.9-012.000'),
    v_biz_snap, now() - interval '3 days', v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_42, 0, 'Brand identity design', 1, 'package', 12000000, 12000000),
    (v_inv_42, 1, 'Social media kit',      2, 'set',      1500000,  3000000)
  on conflict do nothing;

  insert into invoice_taxes (invoice_id, tax_rate_id, name, rate, is_withholding, amount) values
    (v_inv_42, v_tax_ppn, 'PPN 11%', 11.000, false, 1485000),
    (v_inv_42, v_tax_pph, 'PPh 23',   2.000, true,   270000)
  on conflict do nothing;

  -- Draft invoice: INV-2026-0044
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    notes, terms, bank_account_id, created_by
  ) values (
    v_inv_44, v_biz_id, v_c_nala, 'INV-2026-0044', 'draft', false,
    v_today, v_today + 14,
    'IDR', 'en', 'none', 0,
    8500000, 0, 935000, 9435000, 0,
    'Draft scope for Studio Nala portfolio site.',
    'Payment due within 14 days.',
    v_bank_bca, v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_44, 0, 'Editorial website art direction', 1, 'project', 8500000, 8500000)
  on conflict do nothing;

  insert into invoice_taxes (invoice_id, tax_rate_id, name, rate, is_withholding, amount) values
    (v_inv_44, v_tax_ppn, 'PPN 11%', 11.000, false, 935000)
  on conflict do nothing;

  -- Viewed invoice (USD): INV-2026-0043
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    notes, terms, bank_account_id, client_snapshot, business_snapshot, sent_at, viewed_at, created_by
  ) values (
    v_inv_43, v_biz_id, v_c_lumina, 'INV-2026-0043', 'viewed', false,
    v_today - 4, v_today + 10,
    'USD', 'en', 'none', 0,
    320000, 0, 0, 320000, 0,
    'Product design sprint for Lumina v2 onboarding.',
    'Payable via Stripe card checkout.',
    v_bank_mdr,
    jsonb_build_object('name', 'Maya Chen', 'company', 'Lumina Labs', 'email', 'billing@luminalabs.io'),
    v_biz_snap, now() - interval '4 days', now() - interval '2 days', v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_43, 0, 'Product design sprint (2 weeks)', 1, 'sprint', 320000, 320000)
  on conflict do nothing;

  -- Partially paid invoice: INV-2026-0041
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    bank_account_id, client_snapshot, business_snapshot, sent_at, viewed_at, created_by
  ) values (
    v_inv_41, v_biz_id, v_c_kopi, 'INV-2026-0041', 'sent', false,
    v_today - 8, v_today + 6,
    'IDR', 'id', 'none', 0,
    20000000, 0, 2200000, 22200000, 0,
    v_bank_bca,
    jsonb_build_object('name', 'Sinta Wijaya', 'company', 'Kopi Senja Group', 'email', 'finance@kopisenja.id'),
    v_biz_snap, now() - interval '8 days', now() - interval '7 days', v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_41, 0, 'Packaging design — 4 seasonal blends', 4, 'sku', 5000000, 20000000)
  on conflict do nothing;

  insert into invoice_taxes (invoice_id, tax_rate_id, name, rate, is_withholding, amount) values
    (v_inv_41, v_tax_ppn, 'PPN 11%', 11.000, false, 2200000)
  on conflict do nothing;

  insert into payments (business_id, invoice_id, amount, currency, method, source, paid_at, reference, created_by)
  values (v_biz_id, v_inv_41, 11100000, 'IDR', 'bank_transfer', 'manual', now() - interval '5 days', 'BCA-DP-0041', v_user_id);

  -- Overdue invoice: INV-2026-0040
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    bank_account_id, client_snapshot, business_snapshot, sent_at, viewed_at, created_by
  ) values (
    v_inv_40, v_biz_id, v_c_karsa, 'INV-2026-0040', 'viewed', true,
    v_today - 26, v_today - 12,
    'IDR', 'id', 'none', 0,
    11000000, 0, 1210000, 12210000, 0,
    v_bank_bca,
    jsonb_build_object('name', 'Dimas Arya', 'company', 'Karsa Creative', 'email', 'dimas@karsacreative.id'),
    v_biz_snap, now() - interval '26 days', now() - interval '24 days', v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_40, 0, 'Campaign key visuals & digital guidelines', 1, 'package', 11000000, 11000000)
  on conflict do nothing;

  insert into invoice_taxes (invoice_id, tax_rate_id, name, rate, is_withholding, amount) values
    (v_inv_40, v_tax_ppn, 'PPN 11%', 11.000, false, 1210000)
  on conflict do nothing;

  -- Void invoice: INV-2026-0039
  insert into invoices (
    id, business_id, client_id, number, status, is_overdue, issue_date, due_date,
    currency, locale, discount_type, discount_value,
    subtotal, discount_total, tax_total, total, amount_paid,
    bank_account_id, client_snapshot, business_snapshot, sent_at, voided_at, void_reason, created_by
  ) values (
    v_inv_39, v_biz_id, v_c_acme, 'INV-2026-0039', 'void', false,
    v_today - 20, v_today - 6,
    'IDR', 'id', 'none', 0,
    5000000, 0, 550000, 5550000, 0,
    v_bank_bca,
    jsonb_build_object('name', 'Budi Santoso', 'company', 'PT Acme Indonesia', 'email', 'budi@acme.co.id'),
    v_biz_snap, now() - interval '20 days', now() - interval '18 days', 'Superseded by INV-2026-0042 with updated scope', v_user_id
  ) on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_39, 0, 'Initial discovery workshop', 1, 'session', 5000000, 5000000)
  on conflict do nothing;

  -- Paid invoices over the last 6 months (populate monthly revenue chart & avg days to pay)
  -- Month 0 (this month) - Paid IDR
  insert into invoices (
    id, business_id, client_id, number, status, issue_date, due_date, currency, locale,
    subtotal, discount_total, tax_total, total, bank_account_id, client_snapshot, business_snapshot, sent_at, created_by
  ) values
    (v_inv_38, v_biz_id, v_c_kopi, 'INV-2026-0038', 'sent', v_today - 15, v_today - 1, 'IDR', 'id', 28000000, 0, 3080000, 31080000, v_bank_bca, jsonb_build_object('name','Sinta Wijaya','company','Kopi Senja Group'), v_biz_snap, now() - interval '15 days', v_user_id),
    (v_inv_37, v_biz_id, v_c_nala, 'INV-2026-0037', 'sent', v_today - 12, v_today + 2, 'IDR', 'en', 15400000, 0, 1694000, 17094000, v_bank_bca, jsonb_build_object('name','Nadia Kusuma','company','Studio Nala'), v_biz_snap, now() - interval '12 days', v_user_id),
    -- Month -1
    (v_inv_36, v_biz_id, v_c_acme, 'INV-2026-0036', 'sent', (v_today - interval '1 month')::date - 10, (v_today - interval '1 month')::date + 4, 'IDR', 'id', 36000000, 0, 3960000, 39960000, v_bank_bca, jsonb_build_object('name','Budi Santoso','company','PT Acme Indonesia'), v_biz_snap, now() - interval '38 days', v_user_id),
    -- Month -2
    (v_inv_35, v_biz_id, v_c_karsa, 'INV-2026-0035', 'sent', (v_today - interval '2 months')::date - 5, (v_today - interval '2 months')::date + 9, 'IDR', 'id', 29000000, 0, 3190000, 32190000, v_bank_bca, jsonb_build_object('name','Dimas Arya','company','Karsa Creative'), v_biz_snap, now() - interval '66 days', v_user_id),
    -- Month -3
    (v_inv_34, v_biz_id, v_c_kopi, 'INV-2026-0034', 'sent', (v_today - interval '3 months')::date - 5, (v_today - interval '3 months')::date + 9, 'IDR', 'id', 31000000, 0, 3410000, 34410000, v_bank_bca, jsonb_build_object('name','Sinta Wijaya','company','Kopi Senja Group'), v_biz_snap, now() - interval '95 days', v_user_id),
    -- Month -4
    (v_inv_33, v_biz_id, v_c_acme, 'INV-2026-0033', 'sent', (v_today - interval '4 months')::date - 5, (v_today - interval '4 months')::date + 9, 'IDR', 'id', 24000000, 0, 2640000, 26640000, v_bank_bca, jsonb_build_object('name','Budi Santoso','company','PT Acme Indonesia'), v_biz_snap, now() - interval '125 days', v_user_id),
    -- Month -5
    (v_inv_32, v_biz_id, v_c_nala, 'INV-2026-0032', 'sent', (v_today - interval '5 months')::date - 5, (v_today - interval '5 months')::date + 9, 'IDR', 'en', 21000000, 0, 2310000, 23310000, v_bank_bca, jsonb_build_object('name','Nadia Kusuma','company','Studio Nala'), v_biz_snap, now() - interval '155 days', v_user_id),
    -- SGD invoice (Nusantara Tech)
    (v_inv_31, v_biz_id, v_c_nusantara, 'INV-2026-0031', 'sent', v_today - 18, v_today - 4, 'SGD', 'en', 450000, 0, 0, 450000, v_bank_mdr, jsonb_build_object('name','Daniel Tan','company','Nusantara Tech Pte Ltd'), v_biz_snap, now() - interval '18 days', v_user_id)
  on conflict (id) do nothing;

  insert into invoice_items (invoice_id, position, description, quantity, unit, unit_price, amount) values
    (v_inv_38, 0, 'Retail flagship visual system', 1, 'project', 28000000, 28000000),
    (v_inv_37, 0, 'Design system tokens & Figma library', 1, 'project', 15400000, 15400000),
    (v_inv_36, 0, 'Enterprise marketing website redesign', 1, 'project', 36000000, 36000000),
    (v_inv_35, 0, 'Brand book & motion identity', 1, 'project', 29000000, 29000000),
    (v_inv_34, 0, 'Store signage & collateral suite', 1, 'project', 31000000, 31000000),
    (v_inv_33, 0, 'Q2 digital campaign production', 1, 'retainer', 24000000, 24000000),
    (v_inv_32, 0, 'Art direction retainer', 1, 'month', 21000000, 21000000),
    (v_inv_31, 0, 'Mobile app UI architecture', 1, 'milestone', 450000, 450000)
  on conflict do nothing;

  -- Payments for paid invoices (trigger recalculates status -> paid)
  insert into payments (business_id, invoice_id, amount, currency, method, source, paid_at, reference, created_by) values
    (v_biz_id, v_inv_38, 31080000, 'IDR', 'virtual_account', 'xendit', now() - interval '8 days',   'XND-VA-0038', v_user_id),
    (v_biz_id, v_inv_37, 17094000, 'IDR', 'qris',            'xendit', now() - interval '5 days',   'XND-QR-0037', v_user_id),
    (v_biz_id, v_inv_36, 39960000, 'IDR', 'bank_transfer',   'manual', now() - interval '31 days',  'BCA-0036',    v_user_id),
    (v_biz_id, v_inv_35, 32190000, 'IDR', 'bank_transfer',   'manual', now() - interval '60 days',  'BCA-0035',    v_user_id),
    (v_biz_id, v_inv_34, 34410000, 'IDR', 'virtual_account', 'xendit', now() - interval '88 days',  'XND-VA-0034', v_user_id),
    (v_biz_id, v_inv_33, 26640000, 'IDR', 'bank_transfer',   'manual', now() - interval '118 days', 'BCA-0033',    v_user_id),
    (v_biz_id, v_inv_32, 23310000, 'IDR', 'bank_transfer',   'manual', now() - interval '149 days', 'BCA-0032',    v_user_id),
    (v_biz_id, v_inv_31,   450000, 'SGD', 'card',            'stripe', now() - interval '11 days',  'pi_seed_0031', v_user_id);

  -- Align historical paid_at timestamps on invoices for accurate avg_days_to_pay
  update invoices set paid_at = now() - interval '8 days'   where id = v_inv_38;
  update invoices set paid_at = now() - interval '5 days'   where id = v_inv_37;
  update invoices set paid_at = now() - interval '31 days'  where id = v_inv_36;
  update invoices set paid_at = now() - interval '60 days'  where id = v_inv_35;
  update invoices set paid_at = now() - interval '88 days'  where id = v_inv_34;
  update invoices set paid_at = now() - interval '118 days' where id = v_inv_33;
  update invoices set paid_at = now() - interval '149 days' where id = v_inv_32;
  update invoices set paid_at = now() - interval '11 days'  where id = v_inv_31;

  -- Sample invoice events
  insert into invoice_events (business_id, invoice_id, type, actor_id, metadata, created_at) values
    (v_biz_id, v_inv_42, 'created', v_user_id, '{}'::jsonb, now() - interval '3 days' - interval '1 hour'),
    (v_biz_id, v_inv_42, 'sent',    v_user_id, '{"to":"budi@acme.co.id"}'::jsonb, now() - interval '3 days'),
    (v_biz_id, v_inv_40, 'overdue', null,      '{}'::jsonb, now() - interval '12 days');
end $$;
