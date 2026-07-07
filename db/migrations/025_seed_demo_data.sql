-- 025_seed_demo_data.sql

DO $$
DECLARE
    client_pid BIGINT;
    agd_pid BIGINT;
    customs_pid BIGINT;
    r_client BIGINT;
    r_agd_agent BIGINT;
    r_customs BIGINT;
    r_wms BIGINT;
    r_compliance BIGINT;
    r_admin BIGINT;
    u_client BIGINT;
    u_agd BIGINT;
    u_customs BIGINT;
    u_wms BIGINT;
    u_compliance BIGINT;
    u_admin BIGINT;
BEGIN
    -- Crear las Empresas / Personas (Partners)
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_partner WHERE email = 'cliente@demo.com') THEN
        INSERT INTO odoo_ref.res_partner (name, company_type, email, vat) VALUES ('Importadora B2B Demo C.A.', 'company', 'cliente@demo.com', 'J-12345678-9');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_partner WHERE email = 'info@agd.com') THEN
        INSERT INTO odoo_ref.res_partner (name, company_type, email, vat) VALUES ('Almacenadora General de Depósito AGD', 'company', 'info@agd.com', 'J-98765432-1');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_partner WHERE email = 'aduana@agd.com') THEN
        INSERT INTO odoo_ref.res_partner (name, company_type, email, vat) VALUES ('Agencia de Aduanas La Gaviota', 'company', 'aduana@agd.com', 'J-55555555-5');
    END IF;

    SELECT id INTO client_pid FROM odoo_ref.res_partner WHERE email = 'cliente@demo.com' LIMIT 1;
    SELECT id INTO agd_pid FROM odoo_ref.res_partner WHERE email = 'info@agd.com' LIMIT 1;
    SELECT id INTO customs_pid FROM odoo_ref.res_partner WHERE email = 'aduana@agd.com' LIMIT 1;

    -- Crear los Usuarios
    -- Password para todos es: demo123 -> $2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.

    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'cliente@demo.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (client_pid, 'cliente@demo.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'agente@agd.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (agd_pid, 'agente@agd.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'aduana@agd.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (customs_pid, 'aduana@agd.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'romana@agd.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (agd_pid, 'romana@agd.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'riesgos@agd.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (agd_pid, 'riesgos@agd.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_users WHERE login = 'admin@agd.com') THEN
        INSERT INTO odoo_ref.res_users (partner_id, login, password_hash, active) VALUES (agd_pid, 'admin@agd.com', '$2b$10$dQOOq.Tu03kckqtXIfyo7uCWgsFN0pZAX3DW4.vfOu0sU9KSZ7ht.', true);
    END IF;

    -- Asignar Roles (Groups en Odoo Ref)
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.client', 'Cliente Importador/Exportador') ON CONFLICT (name) DO NOTHING;
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.agd_agent', 'Agente Revisor AGD') ON CONFLICT (name) DO NOTHING;
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.customs_agent', 'Agente de Aduanas') ON CONFLICT (name) DO NOTHING;
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.warehouse_operator', 'Operador de Romana y Almacén') ON CONFLICT (name) DO NOTHING;
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.compliance_officer', 'Oficial de Cumplimiento y Riesgos') ON CONFLICT (name) DO NOTHING;
    INSERT INTO odoo_ref.res_groups (name, description) VALUES ('public.admin', 'Administrador Master del Sistema') ON CONFLICT (name) DO NOTHING;

    SELECT id INTO r_client FROM odoo_ref.res_groups WHERE name = 'public.client';
    SELECT id INTO r_agd_agent FROM odoo_ref.res_groups WHERE name = 'public.agd_agent';
    SELECT id INTO r_customs FROM odoo_ref.res_groups WHERE name = 'public.customs_agent';
    SELECT id INTO r_wms FROM odoo_ref.res_groups WHERE name = 'public.warehouse_operator';
    SELECT id INTO r_compliance FROM odoo_ref.res_groups WHERE name = 'public.compliance_officer';
    SELECT id INTO r_admin FROM odoo_ref.res_groups WHERE name = 'public.admin';

    SELECT id INTO u_client FROM odoo_ref.res_users WHERE login = 'cliente@demo.com';
    SELECT id INTO u_agd FROM odoo_ref.res_users WHERE login = 'agente@agd.com';
    SELECT id INTO u_customs FROM odoo_ref.res_users WHERE login = 'aduana@agd.com';
    SELECT id INTO u_wms FROM odoo_ref.res_users WHERE login = 'romana@agd.com';
    SELECT id INTO u_compliance FROM odoo_ref.res_users WHERE login = 'riesgos@agd.com';
    SELECT id INTO u_admin FROM odoo_ref.res_users WHERE login = 'admin@agd.com';

    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_client AND group_id = r_client) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_client, r_client);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_agd AND group_id = r_agd_agent) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_agd, r_agd_agent);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_customs AND group_id = r_customs) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_customs, r_customs);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_wms AND group_id = r_wms) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_wms, r_wms);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_compliance AND group_id = r_compliance) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_compliance, r_compliance);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM odoo_ref.res_groups_users_rel WHERE user_id = u_admin AND group_id = r_admin) THEN
        INSERT INTO odoo_ref.res_groups_users_rel (user_id, group_id) VALUES (u_admin, r_admin);
    END IF;

END $$;
