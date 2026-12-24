-- Relevé de voirie OpenStreetMap (licence ODbL), gardé par carreau : la vue 3D ne dépend pas d'un service extérieur
-- à chaque ouverture. Un carreau fait 0,02 degré de longitude sur 0,01 de latitude (1 400 m sur 1 100 à Dunkerque).

CREATE TABLE voirie_tuiles (
  cle       text PRIMARY KEY,                  -- « colonne_rangée »
  donnees   jsonb NOT NULL,
  releve_le timestamptz NOT NULL DEFAULT now()
);
