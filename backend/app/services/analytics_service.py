"""
Market analytics and vehicle catalogue.

The raw CSV is loaded once. Analysis uses a separate frame so repeated
requests cannot shrink or mutate the source data.
"""
import logging
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from config import DATASET_PATH

logger = logging.getLogger(__name__)

PRICE_CAP = 50_000_000
YEAR_MIN = 1990
YEAR_MAX = 2026


class AnalyticsService:
    """Dataset-backed statistics and catalogue queries."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._raw = None
            cls._instance._clean = None
            cls._instance._exclusions = {}
            cls._instance._load_data()
        return cls._instance

    def _load_data(self):
        try:
            self._raw = pd.read_csv(DATASET_PATH)
            logger.info("Dataset loaded: %s rows", len(self._raw))
            self._build_clean_frame()
        except Exception as exc:
            logger.error("Error loading dataset: %s", exc)
            self._raw = None
            self._clean = None

    def _build_clean_frame(self):
        """Apply the same validity rules as training, without dropping duplicates.

        Duplicates are removed for model training so repeated listings do not
        overweight a split. Market counts keep them because they are listings.
        """
        df = self._raw.copy()
        original = len(df)
        df = df[df["price"].notna() & (df["price"] > 0) & (df["price"] <= PRICE_CAP)]
        after_price = len(df)
        df = df[df["year"].notna() & (df["year"] >= YEAR_MIN) & (df["year"] <= YEAR_MAX)]
        after_year = len(df)
        df = df[df["engine"].notna() & (df["engine"] > 0) & (df["engine"] <= 5000)]
        after_engine = len(df)
        df = df[df["mileage"].notna() & (df["mileage"] > 0) & (df["mileage"] <= 500000)]
        self._clean = df.reset_index(drop=True)
        self._exclusions = {
            "raw_rows": int(original),
            "removed_price": int(original - after_price),
            "removed_year": int(after_price - after_year),
            "removed_engine": int(after_year - after_engine),
            "removed_mileage": int(after_engine - len(df)),
            "analysis_rows": int(len(df)),
            "price_cap_pkr": PRICE_CAP,
            "note": "Rows above PKR 50,000,000 are excluded as listing errors, matching the training rule.",
        }
        logger.info("Analysis frame: %s rows", len(self._clean))

    def is_ready(self) -> bool:
        return self._clean is not None and len(self._clean) > 0

    def _frame(self) -> Optional[pd.DataFrame]:
        return self._clean

    @staticmethod
    def _record(row: pd.Series) -> Dict[str, Any]:
        def _text(value):
            if pd.isna(value) or str(value).strip() == "":
                return None
            return str(value)

        def _int(value):
            if pd.isna(value):
                return None
            return int(value)

        return {
            "id": int(row["addref"]),
            "make": _text(row["make"]),
            "model": _text(row["model"]),
            "year": _int(row["year"]),
            "engine": _int(row["engine"]),
            "mileage": _int(row["mileage"]),
            "price": float(row["price"]) if pd.notna(row["price"]) else None,
            "city": _text(row["city"]),
            "transmission": _text(row["transmission"]),
            "fuel": _text(row["fuel"]),
            "body": _text(row["body"]),
            "color": _text(row["color"]),
            "registered": _text(row["registered"]),
            "assembly": _text(row["assembly"]),
        }

    def get_overview(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None or len(df) == 0:
            return {"status": "error", "message": "No data available"}

        return {
            "status": "success",
            "total_listings": int(len(df)),
            "raw_listings": int(self._exclusions.get("raw_rows", len(df))),
            "manufacturer_count": int(df["make"].nunique()),
            "model_count": int(df.groupby(["make", "model"]).ngroups),
            "city_count": int(df["city"].nunique()),
            "average_price": float(df["price"].mean()),
            "median_price": float(df["price"].median()),
            "min_price": float(df["price"].min()),
            "max_price": float(df["price"].max()),
            "average_mileage": float(df["mileage"].mean()),
            "average_year": float(df["year"].mean()),
            "price_percentiles": {
                "p25": float(df["price"].quantile(0.25)),
                "p75": float(df["price"].quantile(0.75)),
                "p90": float(df["price"].quantile(0.90)),
                "p95": float(df["price"].quantile(0.95)),
            },
            "exclusions": self._exclusions,
        }

    def get_price_distribution(self, bins: int = 12) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        # Cap the displayed range at p99 so a few high listings do not flatten the chart.
        upper = float(df["price"].quantile(0.99))
        shown = df.loc[df["price"] <= upper, "price"]
        counts, edges = np.histogram(shown, bins=max(4, min(bins, 24)))
        labels = [
            f"{edges[i] / 100000:.1f}–{edges[i + 1] / 100000:.1f}L"
            for i in range(len(counts))
        ]
        return {
            "status": "success",
            "population": "analysis rows at or below the 99th percentile",
            "upper_price": upper,
            "bins": [float(x) for x in edges[:-1]],
            "counts": [int(x) for x in counts],
            "labels": labels,
        }

    def get_brand_analysis(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        stats = df.groupby("make").agg(
            count=("price", "size"),
            avg_price=("price", "mean"),
            median_price=("price", "median"),
            min_price=("price", "min"),
            max_price=("price", "max"),
            avg_mileage=("mileage", "mean"),
        ).sort_values("count", ascending=False)

        brands = []
        for make, row in stats.head(20).iterrows():
            brands.append({
                "make": str(make),
                "count": int(row["count"]),
                "avg_price": float(row["avg_price"]),
                "median_price": float(row["median_price"]),
                "min_price": float(row["min_price"]),
                "max_price": float(row["max_price"]),
                "avg_mileage": float(row["avg_mileage"]),
            })
        return {"status": "success", "brands": brands}

    def get_city_analysis(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        stats = df.groupby("city").agg(
            count=("price", "size"),
            avg_price=("price", "mean"),
            median_price=("price", "median"),
            avg_mileage=("mileage", "mean"),
        ).sort_values("count", ascending=False)

        cities = []
        for city, row in stats.head(20).iterrows():
            cities.append({
                "city": str(city),
                "count": int(row["count"]),
                "avg_price": float(row["avg_price"]),
                "median_price": float(row["median_price"]),
                "avg_mileage": float(row["avg_mileage"]),
            })
        return {"status": "success", "cities": cities}

    def get_year_trends(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        stats = df.groupby(df["year"].astype(int)).agg(
            count=("price", "size"),
            avg_price=("price", "mean"),
            median_price=("price", "median"),
            avg_mileage=("mileage", "mean"),
        ).sort_index()

        years = []
        for year, row in stats.iterrows():
            years.append({
                "year": int(year),
                "count": int(row["count"]),
                "avg_price": float(row["avg_price"]),
                "median_price": float(row["median_price"]),
                "avg_mileage": float(row["avg_mileage"]),
            })
        return {"status": "success", "years": years}

    def get_engine_analysis(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        bins = [0, 800, 1300, 1800, 2500, 10000]
        labels = ["<800cc", "800-1300cc", "1300-1800cc", "1800-2500cc", ">2500cc"]
        category = pd.cut(df["engine"], bins=bins, labels=labels, include_lowest=True)
        stats = df.groupby(category, observed=False).agg(
            count=("price", "size"),
            avg_price=("price", "mean"),
            median_price=("price", "median"),
            avg_mileage=("mileage", "mean"),
        )
        engine_types = []
        for cat, row in stats.iterrows():
            engine_types.append({
                "category": str(cat),
                "count": int(row["count"]),
                "avg_price": float(row["avg_price"] or 0),
                "median_price": float(row["median_price"] or 0),
                "avg_mileage": float(row["avg_mileage"] or 0),
            })
        return {"status": "success", "engine_types": engine_types}

    def get_dashboard_charts(self) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        prices = self.get_price_distribution(12)
        brands = self.get_brand_analysis()["brands"][:8]
        cities = self.get_city_analysis()["cities"][:8]

        year_counts = (
            df[df["year"] >= 2005]
            .groupby(df["year"].astype(int))
            .size()
            .sort_index()
        )
        years = [{"year": int(y), "count": int(c)} for y, c in year_counts.items()]

        models = (
            df.groupby(["make", "model"])
            .size()
            .sort_values(ascending=False)
            .head(8)
        )
        popular_models = [
            {"name": f"{make} {model}", "count": int(count)}
            for (make, model), count in models.items()
        ]

        budget_bins = [0, 1_000_000, 2_500_000, 5_000_000, 10_000_000, PRICE_CAP + 1]
        budget_labels = ["Under 10L", "10–25L", "25–50L", "50L–1Cr", "Over 1Cr"]
        budget_cut = pd.cut(df["price"], bins=budget_bins, labels=budget_labels, right=False)
        budgets = [
            {"label": str(label), "count": int(count)}
            for label, count in budget_cut.value_counts().sort_index().items()
        ]

        return {
            "status": "success",
            "price_distribution": prices,
            "manufacturers": brands,
            "cities": cities,
            "years": years,
            "popular_models": popular_models,
            "budgets": budgets,
        }

    def get_scatter(self, sample: int = 400) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        sample = max(50, min(int(sample), 800))
        taken = df.sample(n=min(sample, len(df)), random_state=42)
        points = [
            {
                "mileage": int(row.mileage),
                "engine": int(row.engine),
                "year": int(row.year),
                "price": float(row.price),
            }
            for row in taken.itertuples(index=False)
        ]
        return {
            "status": "success",
            "sample_size": len(points),
            "population": "random sample of the analysis frame",
            "points": points,
        }

    def get_filters(self) -> Dict[str, Any]:
        df = self._raw if self._raw is not None else self._clean
        if df is None:
            return {"status": "error", "message": "No data available"}

        makes = sorted(df["make"].dropna().unique().tolist())
        models_by_make = {
            make: sorted(df.loc[df["make"] == make, "model"].dropna().unique().tolist())
            for make in makes
        }
        return {
            "status": "success",
            "makes": makes,
            "models_by_make": models_by_make,
            "cities": sorted(df["city"].dropna().unique().tolist()),
            "years": sorted(int(y) for y in df["year"].dropna().unique().tolist()),
            "transmissions": sorted(df["transmission"].dropna().unique().tolist()),
            "fuels": sorted(df["fuel"].dropna().unique().tolist()),
            "bodies": sorted(df["body"].dropna().unique().tolist()),
            "registrations": sorted(df["registered"].dropna().unique().tolist()),
        }

    def get_makes(self) -> List[str]:
        df = self._raw if self._raw is not None else self._clean
        if df is None:
            return []
        return sorted(df["make"].dropna().unique().tolist())

    def get_models(self, make: str = None) -> List[str]:
        df = self._raw if self._raw is not None else self._clean
        if df is None:
            return []
        if make:
            series = df.loc[df["make"] == make, "model"]
        else:
            series = df["model"]
        return sorted(series.dropna().unique().tolist())

    def get_cities(self) -> List[str]:
        df = self._raw if self._raw is not None else self._clean
        if df is None:
            return []
        return sorted(df["city"].dropna().unique().tolist())

    def search_vehicles(self, params: Dict[str, Any]) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}

        view = df
        make = params.get("make")
        model = params.get("model")
        city = params.get("city")
        fuel = params.get("fuel")
        transmission = params.get("transmission")
        query = (params.get("q") or "").strip().lower()

        if make:
            view = view[view["make"] == make]
        if model:
            view = view[view["model"] == model]
        if city:
            view = view[view["city"] == city]
        if fuel:
            view = view[view["fuel"] == fuel]
        if transmission:
            view = view[view["transmission"] == transmission]
        if query:
            blob = (view["make"].fillna("") + " " + view["model"].fillna("")).str.lower()
            view = view[blob.str.contains(query, regex=False)]

        for field, column in (
            ("year_min", "year"),
            ("price_min", "price"),
            ("mileage_min", "mileage"),
            ("engine_min", "engine"),
        ):
            if params.get(field) not in (None, ""):
                view = view[view[column] >= float(params[field])]
        for field, column in (
            ("year_max", "year"),
            ("price_max", "price"),
            ("mileage_max", "mileage"),
            ("engine_max", "engine"),
        ):
            if params.get(field) not in (None, ""):
                view = view[view[column] <= float(params[field])]

        sort = params.get("sort") or "price_asc"
        sort_map = {
            "price_asc": ("price", True),
            "price_desc": ("price", False),
            "year_desc": ("year", False),
            "year_asc": ("year", True),
            "mileage_asc": ("mileage", True),
            "mileage_desc": ("mileage", False),
        }
        column, ascending = sort_map.get(sort, ("price", True))
        view = view.sort_values(column, ascending=ascending, kind="mergesort")

        page = max(1, int(params.get("page") or 1))
        page_size = min(48, max(1, int(params.get("page_size") or 12)))
        total = int(len(view))
        pages = max(1, (total + page_size - 1) // page_size)
        page = min(page, pages)
        start = (page - 1) * page_size
        chunk = view.iloc[start:start + page_size]

        return {
            "status": "success",
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": pages,
            "results": [self._record(row) for _, row in chunk.iterrows()],
        }

    def get_vehicle(self, vehicle_id: int) -> Dict[str, Any]:
        df = self._frame()
        if df is None:
            return {"status": "error", "message": "No data available"}
        match = df[df["addref"] == int(vehicle_id)]
        if match.empty and self._raw is not None:
            match = self._raw[self._raw["addref"] == int(vehicle_id)]
        if match.empty:
            return {"status": "error", "message": "Vehicle not found"}
        record = self._record(match.iloc[0])
        return {"status": "success", "vehicle": record, "similar": self._similar_rows(match.iloc[0])}

    def _similar_rows(self, row: pd.Series, limit: int = 4) -> List[Dict[str, Any]]:
        df = self._frame()
        if df is None:
            return []
        pool = df[(df["make"] == row["make"]) & (df["model"] == row["model"]) & (df["addref"] != row["addref"])]
        if pool.empty:
            pool = df[(df["make"] == row["make"]) & (df["addref"] != row["addref"])]
        if pool.empty:
            return []
        pool = pool.assign(year_gap=(pool["year"] - row["year"]).abs())
        pool = pool.sort_values(["year_gap", "price"]).head(limit)
        return [self._record(item) for _, item in pool.iterrows()]

    def market_context(self, make: str, model: str = None) -> Optional[Dict[str, Any]]:
        df = self._frame()
        if df is None or not make:
            return None
        pool = df[df["make"] == make]
        if model:
            narrowed = pool[pool["model"] == model]
            if len(narrowed) >= 5:
                pool = narrowed
        if pool.empty:
            return None
        return {
            "count": int(len(pool)),
            "avg_price": float(pool["price"].mean()),
            "median_price": float(pool["price"].median()),
            "p25": float(pool["price"].quantile(0.25)),
            "p75": float(pool["price"].quantile(0.75)),
        }


analytics_service = AnalyticsService()


def get_analytics_service() -> AnalyticsService:
    return analytics_service
