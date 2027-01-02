import type { CSSProperties } from "react";

export interface CctvProject {
  sno: number;
  project: string;
  department: "ADCL" | "AGICL";
  fundSource: "World Bank" | "ADB" | "HUDCO" | "State Budget";
  available: boolean;
}

export interface CctvCamera {
  id: string;
  sno: number;
  project: string;
  name: string;
  type: "Bullet" | "PTZ";
  status: "Active" | "Inactive";
  imageUrl: string;
  viewStyle?: CSSProperties;
  department: "ADCL" | "AGICL";
  fundSource: "World Bank" | "ADB" | "HUDCO" | "State Budget";
  lastUpdated: string;
  uptimePct: number;
}

interface RawCctvProjectSeed {
  sno: number;
  project: string;
  department: "ADCL" | "AGICL";
  fundSource: "World Bank" | "ADB" | "HUDCO" | "State Budget";
  available: boolean;
  imageUrl: string;
  cameras?: { name: string; status: "Active" | "Inactive"; uptimePct: number }[];
}

const RAW_CCTV_PROJECTS: RawCctvProjectSeed[] = [
  {
    sno: 1,
    project: "Hon'ble MLAs and MLCs and AIS Officers - Housing",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/housing-towers.jpg",
    cameras: [
      { name: "MLA_&_MLC_Quarters_Bullet", status: "Active", uptimePct: 98 },
      { name: "MLA_&_MLC_Quarters_PTZ", status: "Active", uptimePct: 96 },
    ],
  },
  {
    sno: 2,
    project: "Bungalows for Principal Secretaries & Secretaries",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/bungalows-row.jpg",
    cameras: [
      { name: "AIS_Principal_Secretary_Bungalows_Bullet", status: "Active", uptimePct: 94 },
      { name: "AIS_Principal_Secretary_Bungalows_PTZ", status: "Active", uptimePct: 92 },
      { name: "AIS_Principal_Secretary_Bungalows_Bullet_2", status: "Inactive", uptimePct: 45 },
      { name: "AIS_Principal_Secretary_Bungalows_PTZ_2", status: "Inactive", uptimePct: 42 },
    ],
  },
  {
    sno: 3,
    project: "Zone - 7",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_7_Bullet", status: "Active", uptimePct: 97 },
      { name: "LPS_Zone_7_PTZ", status: "Active", uptimePct: 95 },
    ],
  },
  {
    sno: 4,
    project: "Tower 3 and 4 - Structure",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/rcc-tower.jpg",
    cameras: [
      { name: "Tower_3_&_4_Bullet", status: "Active", uptimePct: 99 },
      { name: "Tower_3_&_4_PTZ", status: "Active", uptimePct: 97 },
      { name: "Tower_3_&_4_Bullet_2", status: "Active", uptimePct: 95 },
      { name: "Tower_3_&_4_PTZ_2", status: "Active", uptimePct: 96 },
    ],
  },
  {
    sno: 5,
    project: "Tower 1 and 2 - Structure",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/rcc-tower.jpg",
    cameras: [
      { name: "Tower_1_&_2_Bullet", status: "Active", uptimePct: 96 },
      { name: "Tower_1_&_2_PTZ", status: "Active", uptimePct: 94 },
      { name: "Tower_1_&_2_Bullet_2", status: "Inactive", uptimePct: 38 },
      { name: "Tower_1_&_2_PTZ_2", status: "Inactive", uptimePct: 35 },
    ],
  },
  {
    sno: 6,
    project: "GAD Tower - Structure",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/rcc-tower.jpg",
    cameras: [
      { name: "Tower_5_PTZ", status: "Active", uptimePct: 97 },
      { name: "Tower_5_Bullet", status: "Active", uptimePct: 98 },
    ],
  },
  {
    sno: 7,
    project: "GOs and Group D employees - Housing",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/housing-towers.jpg",
    cameras: [
      { name: "Gazetted_Officer_Phase_1_Bullet", status: "Inactive", uptimePct: 28 },
      { name: "Gazetted_Officer_Phase_1_PTZ", status: "Inactive", uptimePct: 30 },
    ],
  },
  {
    sno: 8,
    project: "GOs and Group D employees - External Infra",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/bungalows-compound.jpg",
    cameras: [
      { name: "Gazetted_Officer_Phase_2_PTZ", status: "Active", uptimePct: 93 },
      { name: "Gazetted_Officer_Phase_2_Bullet", status: "Active", uptimePct: 91 },
    ],
  },
  {
    sno: 9,
    project: "NGO (Housing+Ext. Infra) - 9 Towers",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/housing-towers.jpg",
    cameras: [
      { name: "Non_Gazetted_Officer_Phase_2_Bullet", status: "Active", uptimePct: 84 },
      { name: "Non_Gazetted_Officer_Phase_2_PTZ", status: "Active", uptimePct: 82 },
      { name: "Non_Gazetted_Officer_Phase_1_PTZ", status: "Active", uptimePct: 86 },
    ],
  },
  {
    sno: 10,
    project: "NGO (Housing+Ext. Infra) - 12 Towers",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/housing-towers.jpg",
    cameras: [
      { name: "Non_Gazetted_Officer_12_Towers_PTZ", status: "Active", uptimePct: 95 },
    ],
  },
  {
    sno: 11,
    project: "Zone - 12A",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_12A_Bullet", status: "Active", uptimePct: 94 },
      { name: "LPS_Zone_12A_PTZ", status: "Active", uptimePct: 92 },
    ],
  },
  {
    sno: 12,
    project: "Zone - 5D",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_5D_Bullet", status: "Active", uptimePct: 96 },
      { name: "LPS_Zone_5D_PTZ", status: "Active", uptimePct: 95 },
    ],
  },
  {
    sno: 13,
    project: "Zone - 5C",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_5C_Bullet", status: "Active", uptimePct: 93 },
      { name: "LPS_Zone_5C_PTZ", status: "Active", uptimePct: 91 },
    ],
  },
  {
    sno: 14,
    project: "Zone - 5A",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_5A_Bullet", status: "Active", uptimePct: 97 },
      { name: "LPS_Zone_5A_PTZ", status: "Active", uptimePct: 94 },
    ],
  },
  {
    sno: 15,
    project: "Zone - 5B",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_5B_Bullet", status: "Active", uptimePct: 95 },
      { name: "LPS_Zone_5B_PTZ", status: "Active", uptimePct: 93 },
    ],
  },
  {
    sno: 16,
    project: "Zone - 3B",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_3B_Bullet", status: "Active", uptimePct: 92 },
      { name: "LPS_Zone_3B_PTZ", status: "Active", uptimePct: 90 },
    ],
  },
  {
    sno: 17,
    project: "Zone - 2A",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_2A_Bullet", status: "Active", uptimePct: 96 },
      { name: "LPS_Zone_2A_PTZ", status: "Active", uptimePct: 94 },
    ],
  },
  {
    sno: 18,
    project: "Zone - 1A",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_1A_Bullet", status: "Active", uptimePct: 98 },
      { name: "LPS_Zone_1A_PTZ", status: "Active", uptimePct: 89 },
    ],
  },
  {
    sno: 19,
    project: "Assembly - Structure",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/civic-complex.jpg",
    cameras: [
      { name: "AP_Assembly_Bullet_1", status: "Active", uptimePct: 97 },
      { name: "AP_Assembly_PTZ_1", status: "Active", uptimePct: 95 },
      { name: "AP_Assembly_PTZ_2", status: "Inactive", uptimePct: 40 },
      { name: "AP_Assembly_Bullet_2", status: "Inactive", uptimePct: 36 },
      { name: "AP_Assembly_PTZ_3", status: "Inactive", uptimePct: 33 },
      { name: "AP_Assembly_Bullet_3", status: "Inactive", uptimePct: 31 },
    ],
  },
  {
    sno: 20,
    project: "High Court",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/civic-complex.jpg",
    cameras: [
      { name: "AP_High_Court_Bullet", status: "Active", uptimePct: 98 },
      { name: "AP_High_Court_PTZ", status: "Active", uptimePct: 97 },
      { name: "AP_High_Court_PTZ_2", status: "Active", uptimePct: 96 },
      { name: "AP_High_Court_Bullet_2", status: "Active", uptimePct: 95 },
    ],
  },
  {
    sno: 21,
    project: "Bungalows for Hon'ble Ministers & Hon'ble Judges",
    department: "AGICL",
    fundSource: "State Budget",
    available: true,
    imageUrl: "/cctv/bungalows-compound.jpg",
    cameras: [
      { name: "Judges_Bungalows_PTZ_1", status: "Active", uptimePct: 94 },
      { name: "Judges_Bungalows_PTZ_2", status: "Active", uptimePct: 92 },
      { name: "Ministers_Bungalow_PTZ_2", status: "Active", uptimePct: 91 },
      { name: "Ministers_Bungalow_Bullet_2", status: "Active", uptimePct: 93 },
      { name: "Ministers_Bungalow_PTZ_1", status: "Inactive", uptimePct: 44 },
      { name: "Ministers_Bungalow_Bullet_1", status: "Inactive", uptimePct: 41 },
    ],
  },
  {
    sno: 22,
    project: "Zone - 4",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_4_PTZ", status: "Inactive", uptimePct: 51 },
      { name: "LPS_Zone_4_Bullet", status: "Inactive", uptimePct: 48 },
    ],
  },
  {
    sno: 23,
    project: "Zone - 6",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_6_Bullet", status: "Inactive", uptimePct: 24 },
      { name: "LPS_Zone_6_PTZ", status: "Inactive", uptimePct: 22 },
    ],
  },
  {
    sno: 24,
    project: "Zone - 10",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_10_PTZ", status: "Inactive", uptimePct: 19 },
      { name: "LPS_Zone_10_Bullet", status: "Inactive", uptimePct: 21 },
    ],
  },
  {
    sno: 25,
    project: "Zone - 9",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_9_Bullet", status: "Active", uptimePct: 87 },
      { name: "LPS_Zone_9_PTZ", status: "Inactive", uptimePct: 32 },
    ],
  },
  {
    sno: 26,
    project: "Zone - 9A",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_9A_Bullet", status: "Active", uptimePct: 88 },
      { name: "LPS_Zone_9A_PTZ", status: "Inactive", uptimePct: 29 },
    ],
  },
  {
    sno: 27,
    project: "Zone - 1B",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_1B_Bullet", status: "Active", uptimePct: 90 },
      { name: "LPS_Zone_1B_PTZ", status: "Inactive", uptimePct: 26 },
    ],
  },
  {
    sno: 28,
    project: "Zone - 2B",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_2B_Bullet", status: "Active", uptimePct: 89 },
      { name: "LPS_Zone_2B_PTZ", status: "Inactive", uptimePct: 34 },
    ],
  },
  {
    sno: 29,
    project: "Zone - 3A",
    department: "ADCL",
    fundSource: "ADB",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_3A_PTZ", status: "Active", uptimePct: 85 },
      { name: "LPS_Zone_3A_Bullet", status: "Inactive", uptimePct: 30 },
    ],
  },
  {
    sno: 30,
    project: "Zone - 12",
    department: "ADCL",
    fundSource: "World Bank",
    available: true,
    imageUrl: "/cctv/road-zone.jpg",
    cameras: [
      { name: "LPS_Zone_12_Bullet", status: "Active", uptimePct: 91 },
      { name: "LPS_Zone_12_PTZ", status: "Inactive", uptimePct: 27 },
    ],
  },
  {
    sno: 31,
    project: "Happy Nest",
    department: "AGICL",
    fundSource: "HUDCO",
    available: true,
    imageUrl: "/cctv/housing-towers.jpg",
    cameras: [
      { name: "Happy_Nest_Bullet_1", status: "Active", uptimePct: 93 },
      { name: "Happy_Nest_PTZ_1", status: "Active", uptimePct: 91 },
      { name: "Happy_Nest_PTZ_2", status: "Active", uptimePct: 89 },
      { name: "Happy_Nest_Bullet_2", status: "Inactive", uptimePct: 25 },
      { name: "Happy_Nest_PTZ_3", status: "Inactive", uptimePct: 20 },
      { name: "Happy_Nest_Bullet_3", status: "Inactive", uptimePct: 18 },
      { name: "Happy_Nest_PTZ_4", status: "Inactive", uptimePct: 22 },
      { name: "Happy_Nest_Bullet_4", status: "Inactive", uptimePct: 17 },
    ],
  },
  // 41 Unavailable projects (no active camera installation yet)
  { sno: 32, project: "N1 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 33, project: "N2 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 34, project: "N3A and N3B Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 35, project: "N4 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 36, project: "N5 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 37, project: "N6 Utilities", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 38, project: "N7 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 39, project: "N8 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 40, project: "N9 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 41, project: "N10 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 42, project: "N11 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 43, project: "N12 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 44, project: "N13 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 45, project: "N14 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 46, project: "N15 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 47, project: "N16 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 48, project: "N17 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 49, project: "N18 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 50, project: "E2 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 51, project: "E3 Road - Phase I", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 52, project: "E3 Road - Phase II", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 53, project: "E3 Road Phase III Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 54, project: "E4 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 55, project: "E5 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 56, project: "E6 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 57, project: "E7 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 58, project: "E8 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 59, project: "E9 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 60, project: "E10 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 61, project: "E11 Road", department: "ADCL", fundSource: "ADB", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 62, project: "E12 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 63, project: "E13 Road", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 64, project: "E13 Road - Extn. upto NH-16", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 65, project: "E14 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 66, project: "E15 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 67, project: "E15 Road - Extn. upto NH-16", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 68, project: "E16 Road", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 69, project: "Flood Works - Neerukonda Reservoir", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 70, project: "Flood Works - Gravity Canal, Krishnayapalem Reservoir", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 71, project: "Flood Works - KV, PV, Sakhamuru Reservoir", department: "ADCL", fundSource: "World Bank", available: false, imageUrl: "/cctv/road-zone.jpg" },
  { sno: 72, project: "Seed Access Road - Phase I", department: "ADCL", fundSource: "State Budget", available: false, imageUrl: "/cctv/road-zone.jpg" },
];

export const CCTV_PROJECTS: CctvProject[] = RAW_CCTV_PROJECTS.map(
  ({ sno, project, department, fundSource, available }) => ({
    sno,
    project,
    department,
    fundSource,
    available,
  })
);

// Assign each of the 31 projects its best-matching site photo across all 17 distinct CCTV scenes
const PROJECT_IMAGE_MAP: Record<number, string> = {
  1: "/cctv/housing-towers.jpg",      // Hon'ble MLAs and MLCs and AIS Officers - Housing
  2: "/cctv/bungalows-row.jpg",       // Bungalows for Principal Secretaries & Secretaries
  3: "/cctv/lps-roundabout.jpg",      // Zone - 7
  4: "/cctv/rcc-tower.jpg",           // Tower 3 and 4 - Structure
  5: "/cctv/civic-complex.jpg",       // Tower 1 and 2 - Structure
  6: "/cctv/gad-tower.jpg",           // GAD Tower - Structure
  7: "/cctv/go-ext-infra.jpg",        // GOs and Group D employees - Housing
  8: "/cctv/lps-pipeline.jpg",        // GOs and Group D employees - External Infra
  9: "/cctv/happy-nest.jpg",          // NGO (Housing+Ext. Infra) - 9 Towers
  10: "/cctv/housing-towers.jpg",     // NGO (Housing+Ext. Infra) - 12 Towers (distinct angle below)
  11: "/cctv/lps-earthwork.jpg",      // Zone - 12A
  12: "/cctv/lps-canal-bridge.jpg",   // Zone - 5D
  13: "/cctv/lps-junction.jpg",       // Zone - 5C
  14: "/cctv/lps-embankment.jpg",     // Zone - 5A
  15: "/cctv/road-zone.jpg",          // Zone - 5B
  16: "/cctv/lps-pipeline.jpg",       // Zone - 3B (distinct angle below)
  17: "/cctv/lps-roundabout.jpg",     // Zone - 2A (distinct angle below)
  18: "/cctv/lps-earthwork.jpg",      // Zone - 1A (distinct angle below)
  19: "/cctv/assembly-site.jpg",      // Assembly - Structure
  20: "/cctv/highcourt-site.jpg",     // High Court
  21: "/cctv/bungalows-compound.jpg", // Bungalows for Hon'ble Ministers & Hon'ble Judges
  22: "/cctv/lps-canal-bridge.jpg",   // Zone - 4 (distinct angle below)
  23: "/cctv/lps-junction.jpg",       // Zone - 6 (distinct angle below)
  24: "/cctv/lps-embankment.jpg",     // Zone - 10 (distinct angle below)
  25: "/cctv/lps-batching-yard.jpg", // Zone - 9
  26: "/cctv/lps-roundabout.jpg",     // Zone - 9A (distinct angle below)
  27: "/cctv/lps-earthwork.jpg",      // Zone - 1B (distinct angle below)
  28: "/cctv/lps-pipeline.jpg",       // Zone - 2B (distinct angle below)
  29: "/cctv/lps-junction.jpg",       // Zone - 3A (distinct angle below)
  30: "/cctv/lps-canal-bridge.jpg",   // Zone - 12 (distinct angle below)
  31: "/cctv/happy-nest-6towers.jpg", // Happy Nest
};

// Projects whose source photo is shared with an earlier project receive a distinct site-sector framing
const REUSED_PHOTO_BASE_STYLE = new Set<number>([10, 16, 17, 18, 22, 23, 24, 26, 27, 28, 29, 30]);

// Distinct camera angle / zoom / pan / exposure presets so every camera in a project looks unique.
// Always uses center transformOrigin with clamped translates so no edge can ever reveal a black gap.
const CAMERA_VIEW_PRESETS: CSSProperties[] = [
  // Cam 1 (Bullet): Wide establishing angle
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.0)", filter: "contrast(1.02) saturate(1.0)" },
  // Cam 2 (PTZ): Zoomed upper-right sector view
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.34) translate(-9%, 6%)", filter: "brightness(1.04) contrast(1.06)" },
  // Cam 3 (Bullet_2): Rear-pole mirrored left-sector view
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scaleX(-1) scale(1.26) translate(7%, -5%)", filter: "brightness(0.97) saturate(0.92)" },
  // Cam 4 (PTZ_2): Tight close-up upper-left angle
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.4) translate(10%, 7%)", filter: "brightness(1.02) contrast(1.08) hue-rotate(-3deg)" },
  // Cam 5: Low right-pan mirrored view
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scaleX(-1) scale(1.3) translate(-7%, -6%)", filter: "contrast(1.04) saturate(1.06)" },
  // Cam 6: Elevated center-left zoomed view
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.36) translate(8%, 4%)", filter: "brightness(0.98) contrast(1.05) hue-rotate(3deg)" },
];

// Secondary angles for projects sharing a base image so no two projects appear identical
const SECONDARY_PROJECT_PRESETS: CSSProperties[] = [
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scaleX(-1) scale(1.28) translate(-7%, 3%)", filter: "brightness(1.02) contrast(1.05) hue-rotate(-4deg)" },
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.32) translate(8%, 5%)", filter: "brightness(0.97) contrast(1.06) saturate(0.9)" },
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scale(1.35) translate(-8%, -6%)", filter: "brightness(1.03) saturate(1.08)" },
  { objectPosition: "50% 50%", transformOrigin: "50% 50%", transform: "scaleX(-1) scale(1.28) translate(6%, -5%)", filter: "contrast(1.07) hue-rotate(4deg)" },
];

export const CCTV_CAMERAS: CctvCamera[] = RAW_CCTV_PROJECTS.flatMap((proj) =>
  (proj.cameras ?? []).map((cam, idx) => {
    const imageUrl = PROJECT_IMAGE_MAP[proj.sno] ?? proj.imageUrl;
    const isReused = REUSED_PHOTO_BASE_STYLE.has(proj.sno);
    const viewStyle: CSSProperties = isReused && idx === 0
      ? SECONDARY_PROJECT_PRESETS[proj.sno % SECONDARY_PROJECT_PRESETS.length]
      : CAMERA_VIEW_PRESETS[(idx + (isReused ? 2 : 0)) % CAMERA_VIEW_PRESETS.length];
    return {
      id: `${proj.sno}-${idx + 1}`,
      sno: proj.sno,
      project: proj.project,
      name: cam.name,
      type: /PTZ/i.test(cam.name) ? "PTZ" : "Bullet",
      status: cam.status,
      imageUrl,
      viewStyle,
      department: proj.department,
      fundSource: proj.fundSource,
      lastUpdated: "11 Dec 2026, 11:30 AM",
      uptimePct: cam.uptimePct,
    };
  })
);
