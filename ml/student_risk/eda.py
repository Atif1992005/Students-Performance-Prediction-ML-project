from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

from student_risk.config import (
    ASSIGNMENT_PERCENT_COLUMN,
    FEATURE_COLUMNS,
    FIGURES_DIR,
    TARGET_COLUMN,
)

RISK_ORDER = ["Low", "Medium", "High"]
RISK_PALETTE = {"Low": "#2E7D32", "Medium": "#F9A825", "High": "#C62828"}


def _save(fig: plt.Figure, name: str) -> Path:
    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    path = FIGURES_DIR / name
    fig.tight_layout()
    fig.savefig(path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return path


def plot_risk_distribution(df: pd.DataFrame) -> Path:
    counts = df[TARGET_COLUMN].value_counts().reindex(RISK_ORDER)
    fig, ax = plt.subplots(figsize=(7, 4.5))
    bars = ax.bar(counts.index, counts.values, color=[RISK_PALETTE[r] for r in counts.index])
    ax.set_title("Academic Risk Class Distribution")
    ax.set_xlabel("Academic Risk")
    ax.set_ylabel("Number of students")
    total = counts.sum()
    for bar, value in zip(bars, counts.values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height(),
            f"{value:,}\n({value / total:.1%})",
            ha="center",
            va="bottom",
            fontsize=9,
        )
    ax.set_ylim(0, counts.max() * 1.18)
    return _save(fig, "01_risk_distribution.png")


def plot_feature_histograms(df: pd.DataFrame) -> Path:
    fig, axes = plt.subplots(2, 5, figsize=(16, 7))
    axes = axes.ravel()
    for ax, column in zip(axes, FEATURE_COLUMNS):
        sns.histplot(df[column], bins=30, ax=ax, color="#1565C0", edgecolor="white")
        ax.set_title(column.replace("_", " "), fontsize=9)
        ax.set_xlabel("")
        ax.set_ylabel("")
    fig.suptitle("Feature Distributions", fontsize=14, y=1.01)
    return _save(fig, "02_feature_histograms.png")


def plot_boxplots_by_risk(df: pd.DataFrame) -> Path:
    fig, axes = plt.subplots(2, 5, figsize=(16, 8))
    axes = axes.ravel()
    for ax, column in zip(axes, FEATURE_COLUMNS):
        sns.boxplot(
            data=df,
            x=TARGET_COLUMN,
            y=column,
            hue=TARGET_COLUMN,
            order=RISK_ORDER,
            palette=RISK_PALETTE,
            legend=False,
            ax=ax,
            fliersize=2,
        )
        ax.set_title(column.replace("_", " "), fontsize=9)
        ax.set_xlabel("")
        ax.set_ylabel("")
    fig.suptitle("Feature Spread by Academic Risk", fontsize=14, y=1.01)
    return _save(fig, "03_boxplots_by_risk.png")


def plot_correlation_heatmap(df: pd.DataFrame) -> Path:
    corr = df[FEATURE_COLUMNS].corr(numeric_only=True)
    fig, ax = plt.subplots(figsize=(10, 8))
    sns.heatmap(
        corr,
        annot=True,
        fmt=".2f",
        cmap="RdBu_r",
        center=0,
        square=True,
        ax=ax,
        annot_kws={"size": 8},
    )
    ax.set_title("Feature Correlation Heatmap")
    return _save(fig, "04_correlation_heatmap.png")


def plot_cgpa_vs_attendance(df: pd.DataFrame) -> Path:
    sample = df.sample(n=min(4000, len(df)), random_state=42)
    fig, ax = plt.subplots(figsize=(8, 6))
    sns.scatterplot(
        data=sample,
        x="CGPA",
        y="Current_Semester_Attendance",
        hue=TARGET_COLUMN,
        hue_order=RISK_ORDER,
        palette=RISK_PALETTE,
        alpha=0.45,
        s=18,
        ax=ax,
    )
    ax.set_title("CGPA vs Current Semester Attendance")
    ax.legend(title="Academic Risk")
    return _save(fig, "05_cgpa_vs_attendance.png")


def plot_backlogs_by_risk(df: pd.DataFrame) -> Path:
    fig, ax = plt.subplots(figsize=(8, 5))
    sns.countplot(
        data=df,
        x="Backlogs",
        hue=TARGET_COLUMN,
        hue_order=RISK_ORDER,
        palette=RISK_PALETTE,
        ax=ax,
    )
    ax.set_title("Backlogs by Academic Risk")
    ax.set_xlabel("Backlogs")
    ax.set_ylabel("Number of students")
    ax.legend(title="Academic Risk")
    return _save(fig, "06_backlogs_by_risk.png")


def plot_assignment_by_risk(df: pd.DataFrame) -> Path:
    fig, ax = plt.subplots(figsize=(7, 5))
    sns.violinplot(
        data=df,
        x=TARGET_COLUMN,
        y=ASSIGNMENT_PERCENT_COLUMN,
        hue=TARGET_COLUMN,
        order=RISK_ORDER,
        palette=RISK_PALETTE,
        legend=False,
        inner="quartile",
        ax=ax,
    )
    ax.set_title("Assignment Completion Percent by Academic Risk")
    ax.set_xlabel("Academic Risk")
    ax.set_ylabel("Assignment completion (%)")
    return _save(fig, "07_assignment_completion_by_risk.png")


def plot_attendance_shift(df: pd.DataFrame) -> Path:
    sample = df.sample(n=min(4000, len(df)), random_state=42)
    fig, ax = plt.subplots(figsize=(8, 6))
    sns.scatterplot(
        data=sample,
        x="Previous_Semester_Attendance",
        y="Current_Semester_Attendance",
        hue=TARGET_COLUMN,
        hue_order=RISK_ORDER,
        palette=RISK_PALETTE,
        alpha=0.4,
        s=18,
        ax=ax,
    )
    ax.plot([35, 100], [35, 100], color="gray", linestyle="--", linewidth=1)
    ax.set_title("Previous vs Current Semester Attendance")
    ax.legend(title="Academic Risk")
    return _save(fig, "08_attendance_previous_vs_current.png")


def feature_summary(df: pd.DataFrame) -> pd.DataFrame:
    summary = df[FEATURE_COLUMNS].describe().T
    grouped = df.groupby(TARGET_COLUMN, observed=True)[FEATURE_COLUMNS].mean().T
    grouped = grouped.reindex(columns=[c for c in RISK_ORDER if c in grouped.columns])
    grouped.columns = [f"mean_{col.lower()}" for col in grouped.columns]
    return summary.join(grouped)


def run_eda(df: pd.DataFrame) -> list[Path]:
    sns.set_theme(style="whitegrid")
    paths = [
        plot_risk_distribution(df),
        plot_feature_histograms(df),
        plot_boxplots_by_risk(df),
        plot_correlation_heatmap(df),
        plot_cgpa_vs_attendance(df),
        plot_backlogs_by_risk(df),
        plot_assignment_by_risk(df),
        plot_attendance_shift(df),
    ]
    return paths
