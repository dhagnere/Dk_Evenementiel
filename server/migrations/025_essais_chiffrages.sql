-- Événements de test : ils servent à essayer le plan et le chiffrage, et n'entrent jamais au calendrier.
CREATE TABLE evenements_test (
  id         text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  nom        text NOT NULL,
  debut      date,
  fin        date,
  lieu       text NOT NULL DEFAULT '',
  latitude   double precision,
  longitude  double precision,
  jauge      integer NOT NULL DEFAULT 0 CHECK (jauge >= 0),
  auteur_nom text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER evenements_test_updated_at BEFORE UPDATE ON evenements_test
  FOR EACH ROW EXECUTE FUNCTION maj_updated_at();

-- Le plan d'un événement de test se rattache à lui, pas à une série du calendrier : evenement_nom vaut alors « test: » suivi de
-- l'identifiant, qu'aucun événement réel ne porte.
ALTER TABLE evenement_plans ADD COLUMN test_id text UNIQUE REFERENCES evenements_test (id) ON DELETE CASCADE;

-- Fiche de chiffrage, une par plan. Seules les saisies sont gardées : prix et quantités types viennent du référentiel (client/src/lib/coutsReference.ts).
CREATE TABLE evenement_chiffrages (
  id          text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  plan_id     text NOT NULL UNIQUE REFERENCES evenement_plans (id) ON DELETE CASCADE,
  document    jsonb NOT NULL,
  revision    integer NOT NULL DEFAULT 1,
  statut      text NOT NULL DEFAULT 'brouillon' CHECK (statut IN ('brouillon', 'valide')),
  cout_total  numeric(14, 2) NOT NULL DEFAULT 0,
  a_payer     numeric(14, 2) NOT NULL DEFAULT 0,
  auteur_nom  text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER evenement_chiffrages_updated_at BEFORE UPDATE ON evenement_chiffrages
  FOR EACH ROW EXECUTE FUNCTION maj_updated_at();

-- Prix, stocks et taux propres au service, repris dans toutes les fiches.
INSERT INTO parametres (cle, valeur) VALUES ('couts', '{}'::jsonb) ON CONFLICT (cle) DO NOTHING;
