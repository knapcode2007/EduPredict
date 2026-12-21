"""
Dataset Metadata & UCI Student Performance Inspection Service.

Inspects `backend/data/` for `student-mat.csv` or `student-por.csv`.
When CSV files are present, reports exact record counts and real target distribution.
When CSV files are not yet placed locally, reports the documented UCI Student Performance
schema and `awaiting_ingestion` status without fabricating synthetic chart counts.
"""

from __future__ import annotations

import csv
import os
from pathlib import Path
from typing import Any, Dict, List


BASE_DIR = Path(__file__).resolve().parent.parent


def get_data_dir() -> Path:
    return BASE_DIR / os.getenv("DATA_DIR", "data")


UCI_FEATURES: List[Dict[str, Any]] = [
    {"name": "school", "type": "categorical", "range": "GP | MS", "role": "Input Feature", "description": "Student's school (Gabriel Pereira or Mousinho da Silveira)"},
    {"name": "sex", "type": "binary", "range": "F | M", "role": "Input Feature", "description": "Student's sex"},
    {"name": "age", "type": "numeric", "range": "15 – 22", "role": "Input Feature", "description": "Student's age in years"},
    {"name": "address", "type": "binary", "range": "U | R", "role": "Input Feature", "description": "Home address type (Urban or Rural)"},
    {"name": "famsize", "type": "binary", "range": "LE3 | GT3", "role": "Input Feature", "description": "Family size (<=3 or >3)"},
    {"name": "Pstatus", "type": "binary", "range": "T | A", "role": "Input Feature", "description": "Parent's cohabitation status (Together or Apart)"},
    {"name": "Medu", "type": "ordinal", "range": "0 – 4", "role": "Input Feature", "description": "Mother's education (0: none, 1: primary, 2: 5th-9th, 3: secondary, 4: higher)"},
    {"name": "Fedu", "type": "ordinal", "range": "0 – 4", "role": "Input Feature", "description": "Father's education (0: none, 1: primary, 2: 5th-9th, 3: secondary, 4: higher)"},
    {"name": "Mjob", "type": "categorical", "range": "teacher | health | services | at_home | other", "role": "Input Feature", "description": "Mother's job sector"},
    {"name": "Fjob", "type": "categorical", "range": "teacher | health | services | at_home | other", "role": "Input Feature", "description": "Father's job sector"},
    {"name": "reason", "type": "categorical", "range": "home | reputation | course | other", "role": "Input Feature", "description": "Reason to choose this school"},
    {"name": "guardian", "type": "categorical", "range": "mother | father | other", "role": "Input Feature", "description": "Student's primary guardian"},
    {"name": "traveltime", "type": "ordinal", "range": "1 – 4", "role": "Input Feature", "description": "Home to school travel time (1: <15m, 2: 15-30m, 3: 30m-1h, 4: >1h)"},
    {"name": "studytime", "type": "ordinal", "range": "1 – 4", "role": "Input Feature", "description": "Weekly study time (1: <2h, 2: 2-5h, 3: 5-10h, 4: >10h)"},
    {"name": "failures", "type": "numeric", "range": "0 – 4", "role": "Input Feature", "description": "Number of past class failures (n if 1<=n<3, else 4)"},
    {"name": "schoolsup", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Extra educational school support"},
    {"name": "famsup", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Family educational support"},
    {"name": "paid", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Extra paid classes within the course subject"},
    {"name": "activities", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Extra-curricular activities participation"},
    {"name": "nursery", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Attended nursery school"},
    {"name": "higher", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Wants to take higher education"},
    {"name": "internet", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "Internet access at home"},
    {"name": "romantic", "type": "binary", "range": "yes | no", "role": "Input Feature", "description": "In a romantic relationship"},
    {"name": "famrel", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Quality of family relationships (1: very bad to 5: excellent)"},
    {"name": "freetime", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Free time after school (1: very low to 5: very high)"},
    {"name": "goout", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Going out with friends (1: very low to 5: very high)"},
    {"name": "Dalc", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Workday alcohol consumption (1: very low to 5: very high)"},
    {"name": "Walc", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Weekend alcohol consumption (1: very low to 5: very high)"},
    {"name": "health", "type": "ordinal", "range": "1 – 5", "role": "Input Feature", "description": "Current health status (1: very bad to 5: very good)"},
    {"name": "absences", "type": "numeric", "range": "0 – 93", "role": "Input Feature", "description": "Number of school absences"},
    {"name": "G1", "type": "numeric", "range": "0 – 20", "role": "Intermediate Grade", "description": "First period examination grade"},
    {"name": "G2", "type": "numeric", "range": "0 – 20", "role": "Intermediate Grade", "description": "Second period examination grade"},
    {"name": "G3", "type": "numeric", "range": "0 – 20", "role": "Target Variable", "description": "Final examination grade (prediction target)"},
]


def _inspect_csv(path: Path) -> Dict[str, Any]:
    if not path.is_file():
        return {"present": False, "rows": 0, "g3_bins": []}

    bins = {
        "0-4 (At Risk)": 0,
        "5-9 (Below Pass)": 0,
        "10-13 (Satisfactory)": 0,
        "14-15 (Good)": 0,
        "16-20 (Excellent)": 0,
    }
    row_count = 0
    with path.open("r", encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh, delimiter=";")
        for row in reader:
            row_count += 1
            raw_g3 = row.get("G3")
            if raw_g3 is not None:
                try:
                    val = float(raw_g3)
                    if val < 5:
                        bins["0-4 (At Risk)"] += 1
                    elif val < 10:
                        bins["5-9 (Below Pass)"] += 1
                    elif val < 14:
                        bins["10-13 (Satisfactory)"] += 1
                    elif val < 16:
                        bins["14-15 (Good)"] += 1
                    else:
                        bins["16-20 (Excellent)"] += 1
                except ValueError:
                    pass

    return {
        "present": True,
        "rows": row_count,
        "g3_bins": [{"band": k, "count": v} for k, v in bins.items()],
    }


def get_dataset_stats_payload() -> Dict[str, Any]:
    data_dir = get_data_dir()
    mat_info = _inspect_csv(data_dir / "student-mat.csv")
    por_info = _inspect_csv(data_dir / "student-por.csv")

    ingested = mat_info["present"] or por_info["present"]
    ingested_records = mat_info["rows"] + por_info["rows"]

    combined_distribution: List[Dict[str, Any]] = []
    if ingested:
        band_totals: Dict[str, int] = {}
        for entry in mat_info["g3_bins"] + por_info["g3_bins"]:
            band_totals[entry["band"]] = band_totals.get(entry["band"], 0) + entry["count"]
        combined_distribution = [{"band": k, "count": v} for k, v in band_totals.items()]

    return {
        "dataset_name": "UCI Student Performance Dataset",
        "source_citation": "P. Cortez and A. Silva (2008), University of Minho, UCI Machine Learning Repository",
        "source_url": "https://archive.ics.uci.edu/dataset/320/student+performance",
        "status": "ingested" if ingested else "awaiting_ingestion",
        "data_directory": "backend/data",
        "files": {
            "student-mat.csv": {"present": mat_info["present"], "planned_records": 395, "actual_records": mat_info["rows"]},
            "student-por.csv": {"present": por_info["present"], "planned_records": 649, "actual_records": por_info["rows"]},
        },
        "planned_total_records": 1044,
        "ingested_records": ingested_records,
        "total_attributes": len(UCI_FEATURES),
        "input_feature_count": len([f for f in UCI_FEATURES if f["role"] != "Target Variable"]),
        "target_variable": {
            "name": "G3",
            "description": "Final academic year grade on a 0–20 numeric scale",
            "scale": "0 to 20",
            "task_type": "Supervised Regression",
        },
        "grade_distribution_available": ingested,
        "grade_distribution": combined_distribution,
        "features": UCI_FEATURES,
    }
