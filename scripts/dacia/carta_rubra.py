"""Four ways to colour one census table (KAN-355).

The input is one row per county and settlement class. Each method turns the same
people into "ink": square kilometres of colour, or people drawn. Nothing here
places ink inside a county, because the table does not say where in a county
anyone lived.
"""
from __future__ import annotations

LANGUAGES = ("romanian", "hungarian", "german", "other")


def units(rows: list[dict[str, str]]) -> list[dict]:
    """Join the rural and urban rows of each unit, keeping both."""
    joined: dict[str, dict] = {}
    for row in rows:
        unit = joined.setdefault(row["unit_id"], {
            "unitId": row["unit_id"],
            "name": row["unit_name"],
            "frontierSplit": row["frontier_split"] == "yes",
            "areaKm2": int(row["area_km2"]),
            "rural": {},
            "urban": {},
        })
        unit[row["settlement_class"]] = {
            key: int(row[key]) for key in ("population", *LANGUAGES)
        }
    for unit in joined.values():
        unit["all"] = {
            key: unit["rural"][key] + unit["urban"][key] for key in ("population", *LANGUAGES)
        }
    return [joined[key] for key in sorted(joined)]


def ink(method: dict, unit: dict) -> dict[str, float]:
    """The coloured quantity each language gets in one unit, plus what stays white."""
    people = {key: unit[method["population"]][key] for key in LANGUAGES}
    total = sum(people.values())
    area = unit["areaKm2"]
    kind = method["id"]
    if kind == "plurality_fill":
        winner = max(LANGUAGES, key=lambda key: people[key])
        result = {key: float(area) if key == winner else 0.0 for key in LANGUAGES}
    elif kind == "proportional_fill":
        result = {key: area * people[key] / total for key in LANGUAGES}
    elif kind == "condensed_density":
        result = {key: people[key] / method["peoplePerKm2"] for key in LANGUAGES}
    elif kind == "town_circles":
        return {**{key: float(people[key]) for key in LANGUAGES}, "blank": 0.0}
    else:
        raise ValueError(f"unknown Carta Rubra method '{kind}'")
    blank = area - sum(result.values())
    if blank < -1e-6:
        raise ValueError(f"{unit['unitId']}: the key colours more land than the unit has")
    result["blank"] = max(blank, 0.0)
    return result


def _shares(amounts: dict[str, float]) -> dict[str, float]:
    coloured = sum(amounts[key] for key in LANGUAGES)
    return {key: round(100 * amounts[key] / coloured, 1) for key in LANGUAGES}


def package(config: dict, rows: list[dict[str, str]]) -> dict:
    """Every method applied to every unit, with the shares of the whole."""
    joined = units(rows)
    results = []
    for method in config["methods"]:
        per_unit = []
        totals = dict.fromkeys((*LANGUAGES, "blank"), 0.0)
        for unit in joined:
            amounts = ink(method, unit)
            for key, value in amounts.items():
                totals[key] += value
            people = unit[method["population"]]
            top = max(LANGUAGES, key=lambda key: people[key])
            per_unit.append({
                "unitId": unit["unitId"],
                "ink": {key: round(value) for key, value in amounts.items()},
                "largestGroup": top,
                "absoluteMajority": people[top] * 2 > sum(people[key] for key in LANGUAGES),
            })
        results.append({
            **method,
            "displayedBy": "Terra Chartarum",
            "smallestUnit": "county",
            "inkShares": _shares(totals),
            "blankShareOfLand": (
                round(100 * totals["blank"] / sum(unit["areaKm2"] for unit in joined), 1)
                if method["inkUnit"] == "km2" else None
            ),
            "units": per_unit,
        })
    census = {key: sum(unit["all"][key] for unit in joined) for key in LANGUAGES}
    return {
        "ticket": config["ticket"],
        "reviewStatus": config["reviewStatus"],
        "publicReady": False,
        "source": config["source"],
        "frontier": config["frontier"],
        "languages": list(LANGUAGES),
        "censusShares": _shares({key: float(value) for key, value in census.items()}),
        "units": joined,
        "methods": results,
    }
