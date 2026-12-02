CREATE TABLE pos_workspace (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  records jsonb NOT NULL DEFAULT '{}'::jsonb
);

INSERT INTO pos_workspace DEFAULT VALUES;
