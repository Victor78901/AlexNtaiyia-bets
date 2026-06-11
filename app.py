from flask import Flask, render_template, request, redirect, url_for
from datetime import datetime, timedelta

app = Flask(__name__)

hydration_logs = []
TARGET_LITERS = 1.5
WINDOW_START = 7
WINDOW_END = 20


def get_today_entries():
    today = datetime.now().date()
    return [entry for entry in hydration_logs if entry["time"].date() == today]


def get_weekly_summary():
    today = datetime.now().date()
    week_start = today - timedelta(days=6)
    summary = { (week_start + timedelta(days=i)): 0.0 for i in range(7) }
    for entry in hydration_logs:
        entry_date = entry["time"].date()
        if week_start <= entry_date <= today:
            summary[entry_date] += entry["liters"]
    return [ {"date": date, "liters": liters} for date, liters in summary.items() ]


def format_interval(entry_time):
    hour = entry_time.hour
    return f"{hour:02d}:00 - {hour+1:02d}:00"


@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        try:
            liters = float(request.form.get("liters", 0))
        except ValueError:
            liters = 0.0
        note = request.form.get("note", "").strip()
        entry_time = datetime.now()
        hydration_logs.append({
            "time": entry_time,
            "liters": round(max(liters, 0.0), 2),
            "note": note,
        })
        return redirect(url_for("index"))

    daily_entries = get_today_entries()
    total_liters = round(sum(entry["liters"] for entry in daily_entries), 2)
    progress = round(total_liters / TARGET_LITERS * 100, 1) if TARGET_LITERS else 0
    fill_progress = min(progress, 100)
    achieved = total_liters >= TARGET_LITERS
    over_target = round(max(total_liters - TARGET_LITERS, 0.0), 2)

    intervals = {}
    for entry in daily_entries:
        interval = format_interval(entry["time"])
        intervals[interval] = round(intervals.get(interval, 0.0) + entry["liters"], 2)

    return render_template(
        "index.html",
        hydration_logs=daily_entries,
        total_liters=total_liters,
        progress=progress,
        fill_progress=fill_progress,
        over_target=over_target,
        achieved=achieved,
        target=TARGET_LITERS,
        intervals=intervals,
    )


@app.route("/report")
def report():
    daily_entries = get_today_entries()
    total_liters = round(sum(entry["liters"] for entry in daily_entries), 2)
    progress = round(total_liters / TARGET_LITERS * 100, 1) if TARGET_LITERS else 0
    achieved = total_liters >= TARGET_LITERS
    average = round(total_liters, 2)

    intervals = {}
    for entry in daily_entries:
        interval = format_interval(entry["time"])
        intervals[interval] = round(intervals.get(interval, 0.0) + entry["liters"], 2)

    weekly_data = get_weekly_summary()

    return render_template(
        "report.html",
        total_liters=total_liters,
        average=average,
        progress=progress,
        achieved=achieved,
        target=TARGET_LITERS,
        intervals=intervals,
        weekly_data=weekly_data,
    )


@app.route("/reset", methods=["POST"])
def reset():
    hydration_logs.clear()
    return redirect(url_for("index"))


if __name__ == "__main__":
    app.run(debug=True)
