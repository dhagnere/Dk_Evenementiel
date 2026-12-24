-- Le plan de terrain d'un projet se rattache au projet, donc au calendrier opérationnel : il n'a plus besoin d'un événement du
-- calendrier général. evenement_nom vaut alors « projet: » suivi de l'identifiant.
ALTER TABLE evenement_plans ADD COLUMN projet_id text UNIQUE REFERENCES projets (id) ON DELETE CASCADE;
