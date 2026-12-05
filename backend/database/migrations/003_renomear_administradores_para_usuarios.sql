
BEGIN;

--Remover a restrição que permitia apenas um administrador.
DROP INDEX public.uq_administradores_unico_registro;

--Renomear a tabela.
ALTER TABLE public.administradores
RENAME TO usuarios;

--Renomear a identificação.
ALTER TABLE public.usuarios
RENAME COLUMN id_administrador TO id_usuario;

--Atualizar os nomes das constraints.
ALTER TABLE public.usuarios
RENAME CONSTRAINT administradores_pkey TO usuarios_pkey;

ALTER TABLE public.usuarios
RENAME CONSTRAINT uq_administradores_nome_usuario TO uq_usuarios_nome_usuario;

ALTER TABLE public.usuarios
RENAME CONSTRAINT ck_administradores_nome_usuario TO ck_usuarios_nome_usuario;

ALTER TABLE public.usuarios
RENAME CONSTRAINT ck_administradores_totp_consistente TO ck_usuarios_totp_consistente;

--Adicionar a role.
ALTER TABLE public.usuarios
ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';

--Preservar a conta administrativa existente.
UPDATE public.usuarios
SET role = 'admin';

-- Aceitar somente as roles definidas.
ALTER TABLE public.usuarios
ADD CONSTRAINT ck_usuarios_role
CHECK (role IN ('admin', 'user', 'demo'));



COMMIT;
