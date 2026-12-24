-- Décision de David (16/12/2026) : les autres pseudo-événements de l'ancien index deviennent eux aussi des branches.
-- Leurs dossiers passent « sans événement » ; ceux qui n'avaient pas de branche prennent celle indiquée ci-dessous.
--   VIE du Service, Budget, Subventions         → Pilotage du service
--   Cadeaux protocolaires, Cadeaux goodies,
--   Carton d'invitation place Verrièle          → Protocole
--   Conseils municipaux et communautaires       → Informations générales
--   COPIL Animation                             → Animation

CREATE TEMP TABLE pseudo_branche (code text PRIMARY KEY, branche text NOT NULL) ON COMMIT DROP;
INSERT INTO pseudo_branche (code, branche) VALUES
  ('VIESERVICE', 'Pilotage du service'),
  ('BUDGET', 'Pilotage du service'),
  ('SUBVENTION', 'Pilotage du service'),
  ('CADEAUXPRO', 'Protocole'),
  ('CADEAUXGOO', 'Protocole'),
  ('CARTONINVI', 'Protocole'),
  ('CONSEILMUN', 'Informations générales'),
  ('COPILANIMA', 'Animation');

UPDATE assistant_dossiers d
   SET evenement_code = '',
       branche = CASE WHEN d.branche <> '' THEN d.branche ELSE p.branche END,
       donnees = jsonb_set(
                   jsonb_set(d.donnees, '{evenement}', '""'::jsonb, true),
                   '{branche}',
                   to_jsonb(CASE WHEN d.branche <> '' THEN d.branche ELSE p.branche END),
                   true),
       updated_at = now()
  FROM pseudo_branche p
 WHERE d.evenement_code = p.code;

DELETE FROM assistant_evenements e
 USING pseudo_branche p
 WHERE e.code = p.code
   AND e.projet_id IS NULL;
