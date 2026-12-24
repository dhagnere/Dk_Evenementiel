import type { ReactNode } from 'react';
import {
  AppstoreOutlined,
  BuildOutlined,
  FormOutlined,
  ProfileOutlined,
  ScheduleOutlined,
  BookOutlined,
  CheckCircleOutlined,
  InboxOutlined,
  MailOutlined,
  MobileOutlined,
  ShopOutlined,
  ShoppingCartOutlined,
  ApartmentOutlined,
  CalendarOutlined,
  CarryOutOutlined,
  CloudUploadOutlined,
  CopyOutlined,
  DashboardOutlined,
  EnvironmentOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  GiftOutlined,
  GlobalOutlined,
  ProjectOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SolutionOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import type { Niveau } from '../types';

export interface PageNavigation {
  chemin: string;
  libelle: string;
  icone: ReactNode;
  /** Niveau requis sur le module de la section (absent : lecture). */
  niveau?: Niveau;
  /** Module dont dépend l'accès à la page, s'il diffère de celui de la section. */
  module?: string;
}

export interface SectionNavigation {
  /** Code du module, ou 'admin' pour l'administration générale réservée aux super-administrateurs. */
  code: string;
  libelle: string;
  icone: ReactNode;
  racine: string;
  pages: PageNavigation[];
  /** Ouverte à tout compte connecté : ne dépend d'aucun module. */
  libre?: boolean;
}

/** Pages de chaque module livré. Un module sans pages ici apparaît « bientôt disponible ». */
export const SECTIONS: SectionNavigation[] = [
  {
    code: 'calendrier',
    libelle: 'Calendrier',
    icone: <CalendarOutlined />,
    racine: '/calendrier',
    pages: [
      { chemin: '/calendrier', libelle: 'Calendrier', icone: <CalendarOutlined /> },
      { chemin: '/calendrier/operationnel', libelle: 'Calendrier opérationnel', icone: <CarryOutOutlined />, module: 'operationnel' },
      { chemin: '/calendrier/liste', libelle: 'Liste', icone: <UnorderedListOutlined /> },
      { chemin: '/calendrier/carte', libelle: 'Carte', icone: <EnvironmentOutlined /> },
      { chemin: '/calendrier/conflits', libelle: 'Conflits', icone: <WarningOutlined /> },
      {
        chemin: '/calendrier/fiche-renseignement',
        libelle: 'Fiche de renseignement',
        icone: <SolutionOutlined />,
        niveau: 'contribution',
      },
      { chemin: '/calendrier/doublons', libelle: 'Doublons', icone: <CopyOutlined />, niveau: 'administration' },
    ],
  },
  {
    code: 'stock',
    libelle: 'Stock & Protocole',
    icone: <GiftOutlined />,
    racine: '/stock',
    pages: [
      { chemin: '/stock', libelle: 'Tableau de bord', icone: <DashboardOutlined /> },
      { chemin: '/stock/catalogue', libelle: 'Catalogue', icone: <AppstoreOutlined /> },
      { chemin: '/stock/demandes', libelle: 'Demandes', icone: <ShoppingCartOutlined />, niveau: 'contribution' },
      { chemin: '/stock/mon-depot', libelle: 'Mon stock déporté', icone: <MobileOutlined />, niveau: 'contribution' },
      { chemin: '/stock/validations', libelle: 'Validations', icone: <CheckCircleOutlined />, niveau: 'validation' },
      { chemin: '/stock/registre', libelle: 'Registre protocolaire', icone: <BookOutlined />, niveau: 'validation' },
      { chemin: '/stock/entrees', libelle: 'Entrées & ajustements', icone: <InboxOutlined />, niveau: 'administration' },
      { chemin: '/stock/deportes', libelle: 'Stocks déportés', icone: <ShopOutlined />, niveau: 'administration' },
      { chemin: '/stock/parametres', libelle: 'Paramètres', icone: <SettingOutlined />, niveau: 'administration' },
    ],
  },
  {
    code: 'projets',
    libelle: 'Projets',
    icone: <ProjectOutlined />,
    racine: '/projets',
    pages: [
      { chemin: '/projets', libelle: 'Tableau de bord', icone: <DashboardOutlined /> },
      { chemin: '/projets/liste', libelle: 'Projets', icone: <ScheduleOutlined /> },
      { chemin: '/projets/deposer', libelle: 'Demander un événement', icone: <FormOutlined /> },
      { chemin: '/projets/demandes', libelle: 'Demandes reçues', icone: <InboxOutlined />, niveau: 'validation' },
      { chemin: '/projets/materiel', libelle: 'Matériel', icone: <BuildOutlined /> },
      { chemin: '/projets/tests', libelle: 'Événements de test', icone: <ExperimentOutlined /> },
      { chemin: '/projets/formation', libelle: 'Formation des pilotes', icone: <SolutionOutlined />, niveau: 'validation' },
      { chemin: '/projets/referentiel', libelle: 'Référentiel', icone: <ProfileOutlined />, niveau: 'administration' },
    ],
  },
  {
    code: 'carte',
    libelle: 'Carte',
    icone: <GlobalOutlined />,
    racine: '/carte-ville',
    libre: true,
    pages: [{ chemin: '/carte-ville', libelle: 'Carte de la ville', icone: <GlobalOutlined /> }],
  },
  {
    code: 'admin',
    libelle: 'Administration',
    icone: <SettingOutlined />,
    racine: '/admin/comptes',
    pages: [
      { chemin: '/admin/assistant', libelle: 'Assistant', icone: <MailOutlined /> },
      { chemin: '/admin/comptes', libelle: 'Comptes et droits', icone: <TeamOutlined /> },
      { chemin: '/admin/demandes', libelle: "Demandes d'accès", icone: <UserAddOutlined /> },
      { chemin: '/admin/directions', libelle: 'Directions', icone: <ApartmentOutlined /> },
      { chemin: '/admin/sauvegardes', libelle: 'Sauvegardes', icone: <CloudUploadOutlined /> },
      { chemin: '/admin/journal', libelle: 'Journal', icone: <FileTextOutlined /> },
      { chemin: '/admin/rgpd', libelle: 'RGPD', icone: <SafetyCertificateOutlined /> },
      { chemin: '/admin/systeme', libelle: 'Système', icone: <DashboardOutlined /> },
    ],
  },
];

/** Icône de chaque module sur l'accueil, y compris ceux qui ne sont pas encore livrés. */
export const ICONES_MODULES: Record<string, ReactNode> = {
  calendrier: <CalendarOutlined />,
  operationnel: <CarryOutOutlined />,
  stock: <GiftOutlined />,
  projets: <ProjectOutlined />,
};
export const ICONE_MODULE_PAR_DEFAUT = <AppstoreOutlined />;

/** Page d'entrée d'un module : la racine de sa section, ou sa page quand il est rangé dans la section d'un autre. */
export function entreeDuModule(code: string): string | undefined {
  return SECTIONS.find((s) => s.code === code)?.racine ?? SECTIONS.flatMap((s) => s.pages).find((p) => p.module === code)?.chemin;
}

/** Section à laquelle appartient un chemin. */
export function sectionDuChemin(chemin: string): SectionNavigation | undefined {
  return SECTIONS.find((s) => chemin === s.racine || s.pages.some((p) => chemin === p.chemin || chemin.startsWith(`${p.chemin}/`)));
}

/** Anciennes adresses de Dk_Calendar, redirigées vers les nouvelles (favoris, liens dans les courriels). */
export const ANCIENNES_ADRESSES: Record<string, string> = {
  '/liste': '/calendrier/liste',
  '/carte': '/calendrier/carte',
  '/conflits': '/calendrier/conflits',
  '/fiche-renseignement': '/calendrier/fiche-renseignement',
  '/doublons': '/calendrier/doublons',
  '/comptes': '/admin/comptes',
  '/demandes': '/admin/demandes',
  '/sauvegardes': '/admin/sauvegardes',
  '/journal': '/admin/journal',
};
