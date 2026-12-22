-- Plan de terrain d'un événement du calendrier : une carte à l'échelle, ses éléments et ses versions figées.
-- Le lien suit la même règle que projets et stock_demandes : l'identifiant d'une ligne, puis la clé de la série.

CREATE TABLE evenement_plans (
  id              text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  evenement_id    text,
  evenement_nom   text NOT NULL,
  evenement_debut timestamptz,
  evenement_fin   timestamptz,
  document        jsonb NOT NULL,
  revision        integer NOT NULL DEFAULT 1,       -- refuse un enregistrement parti d'une version dépassée
  auteur_nom      text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX evenement_plans_evenement_idx ON evenement_plans (evenement_nom, evenement_debut);
CREATE INDEX evenement_plans_ligne_idx ON evenement_plans (evenement_id);

CREATE TRIGGER evenement_plans_updated_at BEFORE UPDATE ON evenement_plans
  FOR EACH ROW EXECUTE FUNCTION maj_updated_at();

CREATE TABLE evenement_plan_versions (
  id         text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  plan_id    text NOT NULL REFERENCES evenement_plans (id) ON DELETE CASCADE,
  libelle    text NOT NULL,
  document   jsonb NOT NULL,
  auteur_nom text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX evenement_plan_versions_plan_idx ON evenement_plan_versions (plan_id, created_at DESC);
