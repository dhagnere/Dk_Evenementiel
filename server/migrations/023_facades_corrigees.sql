-- Façades corrigées à la main depuis la vue 3D : couleur, matière, genre, étages, commerces. Une ligne par bâtiment, désigné par le
-- centre de son emprise en Lambert 93, arrondi au mètre. Elle l'emporte sur ce que disent l'IGN et OpenStreetMap.

CREATE TABLE facades_corrigees (
  cle        text PRIMARY KEY,                 -- « x_y »
  x          integer NOT NULL,
  y          integer NOT NULL,
  donnees    jsonb NOT NULL,
  auteur_nom text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
