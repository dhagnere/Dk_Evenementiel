-- Intérieur des bâtiments, ouvert depuis la vue 3D : cloisons tracées à la main, hauteurs, plan importé et calé à l'échelle.
-- Une fiche par bâtiment, partagée par tous les événements ; le matériel posé, lui, reste dans le plan de chaque événement.
-- « cle » : nom d'un lieu connu (kursaal, cud…) ou centre de l'emprise en Lambert 93, « x_y ».

CREATE TABLE interieurs_batiments (
  cle        text PRIMARY KEY,
  nom        text NOT NULL DEFAULT '',
  donnees    jsonb NOT NULL,
  auteur_nom text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE interieurs_fonds (
  cle        text NOT NULL,
  niveau     text NOT NULL,
  image      bytea NOT NULL,
  auteur_nom text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cle, niveau)
);
