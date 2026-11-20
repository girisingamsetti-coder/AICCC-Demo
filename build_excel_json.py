import openpyxl
import json
from datetime import datetime, date

def serialize(val):
    if val is None or val == "":
        return ""
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, float):
        if val.is_integer():
            return str(int(val))
        return str(val)
    return str(val)

wb = openpyxl.load_workbook("/home/z/my-project/upload/ES_Forms_DayWise_Project_Tracker-v12.xlsx", data_only=True)

# ---- Read Daily Entry Log (raw entries) ----
ws2 = wb["Daily Entry Log"]
del_rows = []
for row in ws2.iter_rows(values_only=True):
    del_rows.append([serialize(c) for c in row])

del_headers = del_rows[3]
entries = []
for r in del_rows[4:]:
    if not any(c != "" for c in r):
        continue
    entry = {}
    for i, h in enumerate(del_headers):
        entry[h] = r[i] if i < len(r) else ""
    entries.append(entry)

# ---- Read Final Output Summary (project master list + default date) ----
ws1 = wb["Final Output Summary"]
fos_raw = []
for row in ws1.iter_rows(values_only=True):
    fos_raw.append([serialize(c) for c in row])

default_date_str = fos_raw[2][2]  # "2026-11-17"
fos_col_headers = fos_raw[5]
project_rows_raw = fos_raw[6:110]

projects = []
for row in project_rows_raw:
    project_name = row[0]
    if not project_name:
        continue
    projects.append({
        "projectName": project_name,
        "hod": row[1],
        "contractor": row[2],
        "pmc": row[3],
    })

# Available date range (min/max created date from entries)
dates = []
for e in entries:
    d = e.get("Created Date", "")
    if d:
        dates.append(d)
for e in entries:
    d = e.get("Action Date", "")
    if d:
        dates.append(d)
dates.sort()
min_date = dates[0] if dates else default_date_str
max_date = dates[-1] if dates else default_date_str

result = {
    "projects": projects,
    "entryLogHeaders": del_headers,
    "entries": entries,
    "defaultDate": default_date_str,
    "minDate": min_date,
    "maxDate": max_date,
    "summaryGroupHeaders": fos_raw[4],
    "summaryColumnHeaders": fos_col_headers,
    "entryLogTitle": del_rows[0][0],
    "summaryTitle": fos_raw[0][0],
}

with open("/home/z/my-project/public/excel-data.json", "w") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

print("Projects:", len(projects))
print("Entries:", len(entries))
print("Default date:", default_date_str)
print("Date range:", min_date, "to", max_date)
print("Entry log headers:", del_headers)
print("Sample project:", projects[0])
print("Sample entry:", entries[0])
