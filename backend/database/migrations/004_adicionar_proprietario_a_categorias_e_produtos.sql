BEGIN;

-- Adicionar o proprietario as categorias e aos produtos.
ALTER TABLE public.categorias
ADD COLUMN id_usuario INTEGER;

ALTER TABLE public.produtos
ADD COLUMN id_usuario INTEGER;

-- Identificar o administrador existente.
-- Os registros atuais pertencem a ele.

UPDATE public.categorias
SET id_usuario = (
    SELECT id_usuario
    FROM public.usuarios
    WHERE role = 'admin');

UPDATE public.produtos
SET id_usuario = (
    SELECT id_usuario
    FROM public.usuarios
    WHERE role = 'admin');

-- Tornar o proprietario obrigatorio.
ALTER TABLE public.categorias
ALTER COLUMN id_usuario SET NOT NULL;

ALTER TABLE public.produtos
ALTER COLUMN id_usuario SET NOT NULL;

-- Garantir que o usuario proprietario exista.
ALTER TABLE public.categorias
ADD CONSTRAINT categorias_id_usuario_fkey
FOREIGN KEY (id_usuario)
REFERENCES public.usuarios(id_usuario);

ALTER TABLE public.produtos
ADD CONSTRAINT produtos_id_usuario_fkey
FOREIGN KEY (id_usuario)
REFERENCES public.usuarios(id_usuario);

-- Permitir nomes de categorias iguais entre usuarios,
-- mas nao dentro do estoque do mesmo usuario.
DROP INDEX IF EXISTS public.uq_categorias_nome_lower;

CREATE UNIQUE INDEX uq_categorias_nome_por_usuario
ON public.categorias (id_usuario, LOWER(BTRIM(nome)));

-- Criar uma chave unica para a combinacao de categoria e proprietario.
ALTER TABLE public.categorias
ADD CONSTRAINT uq_categorias_id_categoria_usuario
UNIQUE (id_categoria, id_usuario);

-- Substituir a relacao antiga entre produtos e categorias
-- por uma relacao que tambem verifica o proprietario.
ALTER TABLE public.produtos
DROP CONSTRAINT produtos_id_categoria_fkey;

ALTER TABLE public.produtos
ADD CONSTRAINT produtos_categoria_usuario_fkey
FOREIGN KEY (id_categoria, id_usuario)
REFERENCES public.categorias (id_categoria, id_usuario);

-- Criar indices para auxiliar as consultas por proprietario.
CREATE INDEX ix_produtos_id_usuario
ON public.produtos (id_usuario);

CREATE INDEX ix_produtos_id_categoria_id_usuario
ON public.produtos (id_categoria, id_usuario);

COMMIT;
