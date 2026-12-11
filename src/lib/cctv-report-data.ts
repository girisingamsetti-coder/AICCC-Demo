export interface CctvReportCamera {
  sno: number;
  project: string;
  avail: "Available" | "Not Available";
  name: string;
  log: Record<string, string>;
}

export interface CctvReportDataset {
  dates: string[];
  slots: string[];
  cameras: CctvReportCamera[];
}

const BASE_CCTV_REPORT_DATA: CctvReportDataset = {
  dates: [
    "09-Dec", "10-Dec", "11-Dec", "12-Dec", "13-Dec", "14-Dec", "15-Dec", "16-Dec",
    "17-Dec", "18-Dec", "19-Dec", "20-Dec", "21-Dec", "22-Dec", "23-Dec", "24-Dec",
    "25-Dec", "26-Dec", "27-Dec", "28-Dec", "29-Dec", "30-Dec", "31-Dec",
  ],
  slots: [
    "12:00 AM", "12:30 AM", "1:00 AM", "1:30 AM", "2:00 AM", "2:30 AM", "3:00 AM", "3:30 AM",
    "4:00 AM", "4:30 AM", "5:00 AM", "5:30 AM", "6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM",
    "8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
    "12:00 PM", "12:30 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM",
    "4:00 PM", "4:30 PM", "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM",
    "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM", "10:00 PM", "10:30 PM", "11:00 PM", "11:30 PM",
  ],
  cameras: [
    { sno: 1, project: "Hon'ble MLAs and MLCs and AIS Officers - Housing", avail: "Available", name: "MLA_&_MLC_Quaters_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 1, project: "Hon'ble MLAs and MLCs and AIS Officers - Housing", avail: "Available", name: "MLA_&_MLC_Quaters_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 2, project: "Bungalows for Principal Secretaries & Secretaries", avail: "Available", name: "AIS_Secretary_Prinacial_secretary_Bungalows_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 2, project: "Bungalows for Principal Secretaries & Secretaries", avail: "Available", name: "AIS_Secretary_Prinacial_secretary_Bungalows_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 2, project: "Bungalows for Principal Secretaries & Secretaries", avail: "Available", name: "AIS_Secretary_Prinacial_secretary_Bungalows_Bullet_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 2, project: "Bungalows for Principal Secretaries & Secretaries", avail: "Available", name: "AIS_Secretary_Prinacial_secretary_Bungalows_PTZ_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 3, project: "Zone - 7", avail: "Available", name: "LPS_Zone_7_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 3, project: "Zone - 7", avail: "Available", name: "LPS_Zone_7_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 4, project: "Tower 3 and 4 - Structure", avail: "Available", name: "Tower_3_&_4_Bullet ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 4, project: "Tower 3 and 4 - Structure", avail: "Available", name: "Tower_3_&_4_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 4, project: "Tower 3 and 4 - Structure", avail: "Available", name: "Tower_3_&_4_Bullet 2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 4, project: "Tower 3 and 4 - Structure", avail: "Available", name: "Tower_3_&_4_PTZ-2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 5, project: "Tower 1 and 2- Structure", avail: "Available", name: "Tower_1_&_2_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 5, project: "Tower 1 and 2- Structure", avail: "Available", name: "Tower_1_&_2_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 5, project: "Tower 1 and 2- Structure", avail: "Available", name: "Tower_1_&_2_Bullet_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 5, project: "Tower 1 and 2- Structure", avail: "Available", name: "Tower_1_&_2_PTZ_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 6, project: "GAD Tower-Structure", avail: "Available", name: "Tower_5_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 6, project: "GAD Tower-Structure", avail: "Available", name: "Tower_5_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 7, project: "GOs and Group D employees - Housing", avail: "Available", name: "Gazetted_officer_Phase_1_", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 7, project: "GOs and Group D employees - Housing", avail: "Available", name: "Gazetted_officer_Phase_1", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 8, project: "GOs and Group D employees - External Infra", avail: "Available", name: "Gazetted_officer_phase_2_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 8, project: "GOs and Group D employees - External Infra", avail: "Available", name: "Gazetted_officer_phase_2_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 9, project: "NGO (Housing+Ext. Infra) - 9 Towers", avail: "Available", name: "Non_Gazetted_officer_phase_2_Bullet", log: { "09-Dec": "-------------------AAAAAIIIIAAAAAAAA------------" } },
    { sno: 9, project: "NGO (Housing+Ext. Infra) - 9 Towers", avail: "Available", name: "Non_Gazetted_officer_phase_2_PTZ", log: { "09-Dec": "-------------------AAAAAIIIIAAAAAAAA------------" } },
    { sno: 9, project: "NGO (Housing+Ext. Infra) - 9 Towers", avail: "Available", name: "Non_Gazetted_officer_phase_1_PTZ", log: { "09-Dec": "-------------------AAAAAIIIIAAAAAAAA------------" } },
    { sno: 10, project: "NGO (Housing+Ext. Infra) - 12 Towers", avail: "Available", name: "Non_Gazetted_officer_phase_1_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 11, project: "Zone - 12A", avail: "Available", name: "LPS_Zone_12A_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 11, project: "Zone - 12A", avail: "Available", name: "LPS_Zone_12A_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 12, project: "Zone - 5D", avail: "Available", name: "LPS_Zone_5D_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 12, project: "Zone - 5D", avail: "Available", name: "LPS_Zone_5D_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 13, project: "Zone -5C", avail: "Available", name: "LPS_Zone_5C_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 13, project: "Zone -5C", avail: "Available", name: "LPS_Zone_5C_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 14, project: "Zone -5A", avail: "Available", name: "LPS_Zone_5A_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 14, project: "Zone -5A", avail: "Available", name: "LPS_Zone_5A_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 15, project: "Zone -5B", avail: "Available", name: "LPS_Zone_5B_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 15, project: "Zone -5B", avail: "Available", name: "LPS_Zone_5B_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 16, project: "Zone -3B", avail: "Available", name: "LPS_Zone_3B_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 16, project: "Zone -3B", avail: "Available", name: "LPS_Zone_3B_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 17, project: "Zone -2A", avail: "Available", name: "LPS_Zone_2A_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 17, project: "Zone -2A", avail: "Available", name: "LPS_Zone_2A_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 18, project: "Zone -1A", avail: "Available", name: "LPS Zone_1A_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 18, project: "Zone -1A", avail: "Available", name: "LPS Zone_1A_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAIIAAAAA------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_Bullet_1", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_PTZ_1", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_PTZ_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_Bullet_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_PTZ_3", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 19, project: "Assembly - Structure", avail: "Available", name: "AP_Assembly_Bullet_3", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 20, project: "High Court", avail: "Available", name: "AP_High_Court_Bullet", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 20, project: "High Court", avail: "Available", name: "AP_High_Court_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 20, project: "High Court", avail: "Available", name: "AP_High_Court_PTZ_2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 20, project: "High Court", avail: "Available", name: "AP_High_Court_Bullet_2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 21, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Judges_Bunglas_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 21, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Judges_Bunglas_PTZ", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 22, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Minister's_Bungalow_PTZ_2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 22, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Minister's_Bungalow_Bullet_2", log: { "09-Dec": "-------------------AAAAAAAAAAAAAAAAA------------" } },
    { sno: 22, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Minister's_Bungalow_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 22, project: "Bungalows for Hon'ble Ministers & Hon'ble Judges", avail: "Available", name: "Minister's_Bungalow_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 23, project: "Zone - 4", avail: "Available", name: "LPS_Zone_4_PTZ", log: { "09-Dec": "-------------------AAAAAAAAIIIIIIIII------------" } },
    { sno: 23, project: "Zone - 4", avail: "Available", name: "LPS_Zone_4_Bullet", log: { "09-Dec": "-------------------AAAAAAAAIIIIIIIII------------" } },
    { sno: 24, project: "Zone -6", avail: "Available", name: "LPS_Zone_6_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 24, project: "Zone -6", avail: "Available", name: "LPS_Zone_6_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 25, project: "Zone - 10", avail: "Available", name: "LPS_Zone_10_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 25, project: "Zone - 10", avail: "Available", name: "LPS_Zone_10_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 26, project: "Zone -9", avail: "Available", name: "LPS_Zone_9_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 26, project: "Zone - 9", avail: "Available", name: "LPS_Zone_9_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 27, project: "Zone - 9A", avail: "Available", name: "LPS_Zone_9A_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 27, project: "Zone - 9A", avail: "Available", name: "LPS_Zone_9A_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 28, project: "Zone - 1B", avail: "Available", name: "LPS_Zone_1B_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 28, project: "Zone - 1B", avail: "Available", name: "LPS_Zone_1B_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 29, project: "Zone - 2B", avail: "Available", name: "LPS_Zone_2B_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 29, project: "Zone - 2B", avail: "Available", name: "LPS_Zone_2B_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 30, project: "Zone - 3A", avail: "Available", name: "LPS_Zone_3A_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 30, project: "Zone - 3A", avail: "Available", name: "LPS_Zone_2B_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 31, project: "Zone - 12", avail: "Available", name: "LPS_Zone_12_Bullet", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 31, project: "Zone - 12", avail: "Available", name: "LPS_Zone_12_PTZ", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_Bullet_1", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_PTZ_1", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_PTZ_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_Bullet_2", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_PTZ_3", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_Bullet_3", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_PTZ_4", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 32, project: "Happy Nest", avail: "Available", name: "Happy_Nest_Bullet_4", log: { "09-Dec": "-------------------IIIIIIIIIIIIIIIII------------" } },
    { sno: 33, project: "N1 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 34, project: "N2 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 35, project: "N3A and N3B Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 36, project: "N4 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 37, project: "N5 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 38, project: "N6 Utilities", avail: "Not Available", name: "NA", log: {} },
    { sno: 39, project: "N7 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 40, project: "N8 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 41, project: "N9 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 42, project: "N10 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 43, project: "N11 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 44, project: "N12 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 45, project: "N13 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 46, project: "N14 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 47, project: "N15 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 48, project: "N16 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 49, project: "N17 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 50, project: "N18 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 51, project: "E2 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 52, project: "E3 Road - Phase I", avail: "Not Available", name: "NA", log: {} },
    { sno: 53, project: "E3 Road - Phase II", avail: "Not Available", name: "NA", log: {} },
    { sno: 54, project: "E3 Road Phase III Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 55, project: "E4 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 56, project: "E5 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 57, project: "E6 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 58, project: "E7 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 59, project: "E8 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 60, project: "E9 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 61, project: "E10 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 62, project: "E11 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 63, project: "E12 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 64, project: "E13 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 65, project: "E13 Road - Extn. upto NH-16", avail: "Not Available", name: "NA", log: {} },
    { sno: 66, project: "E14 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 67, project: "E15 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 68, project: "E15 Road - Extn. upto NH-16", avail: "Not Available", name: "NA", log: {} },
    { sno: 69, project: "E16 Road", avail: "Not Available", name: "NA", log: {} },
    { sno: 70, project: "Flood Works - Neerukonda Reservoir", avail: "Not Available", name: "NA", log: {} },
    { sno: 71, project: "Flood Works- Gravity Canal, Krishna Reservoir", avail: "Not Available", name: "NA", log: {} },
    { sno: 72, project: "Flood Works - KV, PV, Sakhamuru Reservoir", avail: "Not Available", name: "NA", log: {} },
  ],
};

export function hasReadingsOnDate(
  dataset: CctvReportDataset,
  date: string
): boolean {
  return dataset.cameras.some(
    (c) => (c.log[date] || "").replace(/-/g, "").length > 0
  );
}

export function generateMockCctvData(
  base: CctvReportDataset,
  options?: {
    seed?: number;
    badDayRate?: number;
    flakyRate?: number;
    dropMultiplier?: number;
  }
): CctvReportDataset {
  let sd = options?.seed ?? 7;
  const badDayRate = options?.badDayRate ?? 0.18;
  const flakyRate = options?.flakyRate ?? 0.2;
  const dropMultiplier = options?.dropMultiplier ?? 1;
  const rnd = () => {
    sd = (sd * 1664525 + 1013904223) >>> 0;
    return sd / 4294967296;
  };
  const d0 = base.dates.find((d) => hasReadingsOnDate(base, d)) || base.dates[0];
  const a0 = base.dates.indexOf(d0);
  const bad = base.dates.map(() => rnd() < badDayRate);

  const cameras: CctvReportCamera[] = base.cameras.map((c) => {
    const log = { ...c.log };
    if (c.avail !== "Available") return { ...c, log };
    const s0 = c.log[d0] || "";
    const chr = s0.includes("I") && !s0.includes("A");
    const fl = rnd() < flakyRate;
    let st: "A" | "I" = chr ? "I" : "A";

    base.dates.forEach((x, di) => {
      if (di <= a0 || hasReadingsOnDate(base, x)) return;
      if (chr && rnd() < 0.08) st = "A";
      const o = Array<string>(48).fill("-");
      for (let k = 19; k <= 37; k++) {
        const pd = (fl ? 0.07 : 0.012) * dropMultiplier * (bad[di] ? 4 : 1);
        if (st === "A" && rnd() < pd) st = "I";
        else if (st === "I" && rnd() < (chr ? 0.01 : fl ? 0.25 : 0.15)) st = "A";
        o[k] = st;
      }
      log[x] = o.join("");
    });

    return { ...c, log };
  });

  return { ...base, cameras };
}

export const CCTV_REPORT_DATA: CctvReportDataset = generateMockCctvData(
  BASE_CCTV_REPORT_DATA,
  { seed: 19, badDayRate: 0.08, flakyRate: 0.12, dropMultiplier: 0.65 }
);

export const MOCK_CCTV_REPORT_DATA: CctvReportDataset = generateMockCctvData(
  BASE_CCTV_REPORT_DATA
);
