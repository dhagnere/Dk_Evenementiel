-- Rangement du courrier en trois niveaux, comme l'assistant de bureau d'origine (D:\Evenementiel_Assistant) :
-- 00_Entrants (dossiers bruts), 01_Evenements/<événement>, 02_Branches/<branche>, 03_Non_classes, 99_Index.
-- La même arborescence sert dans OneDrive (Mes fichiers → Assistant) et dans Outlook (DKEVENTS).

-- Dossier Outlook où se trouve chaque mail (« DKEVENTS/01_Evenements/La Féerique 2026 ») ; NULL = inconnu.
-- Un mail dont l'emplacement diffère du rangement attendu figure dans la liste des déplacements à faire.
ALTER TABLE assistant_mails ADD COLUMN rangement_outlook text;

-- Les pseudo-événements de l'ancien index deviennent des branches : leurs dossiers passent « sans événement »,
-- avec la branche correspondante quand ils n'en avaient pas.
UPDATE assistant_dossiers d
   SET evenement_code = '',
       branche = CASE WHEN d.branche <> '' THEN d.branche
                      WHEN e.nom ~* '^\s*fonctionnement du service' THEN 'Pilotage du service'
                      ELSE 'Informations générales' END,
       donnees = jsonb_set(
                   jsonb_set(d.donnees, '{evenement}', '""'::jsonb, true),
                   '{branche}',
                   to_jsonb(CASE WHEN d.branche <> '' THEN d.branche
                                 WHEN e.nom ~* '^\s*fonctionnement du service' THEN 'Pilotage du service'
                                 ELSE 'Informations générales' END),
                   true),
       updated_at = now()
  FROM assistant_evenements e
 WHERE e.code = d.evenement_code
   AND (e.nom ~* '^\s*fonctionnement du service' OR e.nom ~* '^\s*vie de la collectivit');

DELETE FROM assistant_evenements
 WHERE (nom ~* '^\s*fonctionnement du service' OR nom ~* '^\s*vie de la collectivit')
   AND projet_id IS NULL;
