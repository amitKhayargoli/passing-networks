"""Unit tests for the passing-networks analysis engine.

Covers the hand-rolled centrality implementations, the network metric
aggregation, tactical modules (pass sequences, PPDA), and helper functions.
"""

import sys

import numpy as np
import pandas as pd
import pytest

import predict_server as engine

# predict_server redirects stdout to stderr on import (stdin/stdout JSON
# protocol); restore it so pytest output capture works normally.
sys.stdout = engine._real_stdout


# ---------------------------------------------------------------------------
# HELPERS
# ---------------------------------------------------------------------------
def test_get_buildup_xt_corner_clamping():
    """xT lookup clamps coordinates into the 12x8 grid."""
    assert engine.get_buildup_xt(0, 0) == engine.BUILDUP_XT_GRID[0][0]
    assert engine.get_buildup_xt(120, 80) == engine.BUILDUP_XT_GRID[7][11]
    # Values off the pitch clamp to the nearest cell rather than crashing
    assert engine.get_buildup_xt(200, 200) == engine.BUILDUP_XT_GRID[7][11]
    assert engine.get_buildup_xt(-10, -10) == engine.BUILDUP_XT_GRID[0][0]


def test_get_buildup_xt_missing_values():
    """Missing coordinates return zero threat."""
    assert engine.get_buildup_xt(None, None) == 0.0
    assert engine.get_buildup_xt(np.nan, 40) == 0.0


def test_get_buildup_xt_increases_towards_goal():
    """Expected football logic: threat grows as the ball moves forward."""
    near_own_goal = engine.get_buildup_xt(5, 40)
    near_opp_goal = engine.get_buildup_xt(115, 40)
    assert near_opp_goal > near_own_goal


def test_get_nickname_known_and_fallback():
    """Known nicknames are returned; unknown names fall back to the last word."""
    assert engine.get_nickname("Trent Alexander-Arnold") == "Alexander-Arnold"
    assert engine.get_nickname("Cristiano Ronaldo dos Santos Aveiro") == "Cristiano Ronaldo"
    assert engine.get_nickname("Some Random Dude") == "Dude"
    assert engine.get_nickname("Two Names") == "Two Names"
    assert engine.get_nickname(np.nan) == "Unknown"


# ---------------------------------------------------------------------------
# CENTRALITY
# ---------------------------------------------------------------------------
def test_betweenness_centrality_line_graph():
    """In a chain A->B->C, B carries the only indirect shortest path."""
    pass_matrix = {"A": {"B": 1}, "B": {"C": 1}}
    result = engine.calculate_betweenness_centrality(pass_matrix, ["A", "B", "C"])
    assert result["A"] == 0.0
    assert result["C"] == 0.0
    # Normalization factor for 3 nodes is (3-1)*(3-2) = 2
    assert result["B"] == pytest.approx(0.5)


def test_betweenness_centrality_triangle():
    """Every pair is directly connected, so no node intermediates a path."""
    pass_matrix = {
        "A": {"B": 1, "C": 1},
        "B": {"A": 1, "C": 1},
        "C": {"A": 1, "B": 1},
    }
    result = engine.calculate_betweenness_centrality(pass_matrix, ["A", "B", "C"])
    assert result == {"A": 0.0, "B": 0.0, "C": 0.0}


def test_betweenness_centrality_too_small():
    """Fewer than three players yields no betweenness."""
    pass_matrix = {"A": {"B": 1}}
    result = engine.calculate_betweenness_centrality(pass_matrix, ["A", "B"])
    assert result == {"A": 0.0, "B": 0.0}


def test_clustering_coefficient_triangle():
    """A fully connected triple has clustering 1.0 for every node."""
    pass_matrix = {
        "A": {"B": 1, "C": 1},
        "B": {"A": 1, "C": 1},
        "C": {"A": 1, "B": 1},
    }
    result = engine.calculate_clustering_coefficient(pass_matrix, ["A", "B", "C"])
    assert result == {"A": 1.0, "B": 1.0, "C": 1.0}


def test_clustering_coefficient_line():
    """A chain has no triangles, so clustering is zero everywhere."""
    pass_matrix = {"A": {"B": 1}, "B": {"A": 1, "C": 1}, "C": {"B": 1}}
    result = engine.calculate_clustering_coefficient(pass_matrix, ["A", "B", "C"])
    assert result == {"A": 0.0, "B": 0.0, "C": 0.0}


def test_eigenvector_centrality_symmetric_pair():
    """Two mutually connected players share equal eigenvector centrality."""
    pass_matrix = {"A": {"B": 2}, "B": {"A": 3}}
    result = engine.calculate_eigenvector_centrality(pass_matrix, ["A", "B"])
    assert result["A"] == pytest.approx(0.7071, abs=1e-3)
    assert result["B"] == pytest.approx(0.7071, abs=1e-3)


def test_eigenvector_centrality_isolated_node():
    """A player with no connections gets zero centrality."""
    pass_matrix = {"A": {"B": 1}, "B": {"A": 1}}
    result = engine.calculate_eigenvector_centrality(pass_matrix, ["A", "B", "C"])
    assert result["C"] == 0.0
    assert result["A"] == pytest.approx(result["B"], abs=1e-6)


# ---------------------------------------------------------------------------
# NETWORK METRICS
# ---------------------------------------------------------------------------
def _pass_rows(passes):
    """Build the minimal event frame calculate_network_metrics needs."""
    rows = []
    for i, (passer, recipient) in enumerate(passes):
        rows.append(
            {
                "team_name": "Team A",
                "event_type": "Pass",
                "pass_outcome_name": np.nan,
                "player_name": passer,
                "pass_recipient_name": recipient,
                "location_0": 40.0,
                "location_1": 40.0,
                "period": 1,
                "minute": 10 + i,
                "second": 0,
            }
        )
    return pd.DataFrame(rows)


def test_network_metrics_small_squad():
    """A two-player loop produces a fully dense network with the right hub."""
    df = _pass_rows([("A1", "A2"), ("A1", "A2"), ("A1", "A2"), ("A1", "A2"), ("A1", "A3"), ("A1", "A3"), ("A2", "A1")])
    net = engine.calculate_network_metrics(df, "Team A")
    metrics = net["metrics"]
    assert metrics["total_passes"] == 7
    assert metrics["num_players"] == 3
    assert metrics["num_connections"] == 3
    assert metrics["network_density"] == pytest.approx(3 / 6)
    assert metrics["hub_player"] == "A1"
    # A1 made 6 passes and received 1; A3 only receives
    players = {p["name"]: p for p in net["players"]}
    assert players["A1"]["passes_made"] == 6
    assert players["A1"]["passes_received"] == 1
    assert players["A3"]["passes_made"] == 0
    assert players["A3"]["passes_received"] == 2


def test_network_metrics_no_team_passes():
    """No passes for the requested team yields None rather than a crash."""
    df = _pass_rows([("B1", "B2")])
    df["team_name"] = "Team B"
    assert engine.calculate_network_metrics(df, "Team A") is None


# ---------------------------------------------------------------------------
# TACTICAL MODULES
# ---------------------------------------------------------------------------
def test_pass_sequences():
    """Successful runs are counted; failed passes and shots end a sequence."""
    rows = [
        {"team_name": "Team A", "period": 1, "minute": 10, "second": 0,
         "event_type": "Pass", "pass_outcome_name": np.nan},
        {"team_name": "Team A", "period": 1, "minute": 11, "second": 0,
         "event_type": "Pass", "pass_outcome_name": np.nan},
        {"team_name": "Team A", "period": 1, "minute": 12, "second": 0,
         "event_type": "Pass", "pass_outcome_name": "Incomplete"},
        {"team_name": "Team A", "period": 1, "minute": 13, "second": 0,
         "event_type": "Pass", "pass_outcome_name": np.nan},
        {"team_name": "Team A", "period": 1, "minute": 14, "second": 0,
         "event_type": "Shot", "pass_outcome_name": np.nan},
    ]
    result = engine.calculate_pass_sequences(pd.DataFrame(rows), "Team A")
    assert result["total_sequences"] == 2
    assert result["max_length"] == 2
    assert result["avg_length"] == pytest.approx(1.5)
    assert result["distribution"] == {"1-3": 2}


def test_pass_sequences_no_events():
    """A team with no events reports empty sequences, not an error."""
    df = _pass_rows([("B1", "B2")])
    df["team_name"] = "Team B"
    result = engine.calculate_pass_sequences(df, "Team A")
    assert result == {
        "avg_length": 0,
        "max_length": 0,
        "total_sequences": 0,
        "distribution": {},
    }


def test_ppda_value_and_interpretation():
    """PPDA = opponent half passes / defensive actions in the opposition half."""
    rows = []
    for _ in range(10):
        rows.append({"team_name": "Opp", "event_type": "Pass", "location_0": 30.0})
    for _ in range(2):
        rows.append({"team_name": "Team A", "event_type": "Tackle", "location_0": 70.0})
    result = engine.calculate_ppda(pd.DataFrame(rows), "Team A")
    assert result["opponent_passes"] == 10
    assert result["defensive_actions"] == 2
    assert result["ppda"] == pytest.approx(5.0)
    assert result["interpretation"] == "Very high pressing"


def test_ppda_no_opponent():
    """A solo-team frame degrades to zeros rather than raising."""
    df = pd.DataFrame(
        [{"team_name": "Team A", "event_type": "Pass", "location_0": 30.0}]
    )
    result = engine.calculate_ppda(df, "Team A")
    assert result == {"ppda": 0, "opponent_passes": 0, "defensive_actions": 0}


# ---------------------------------------------------------------------------
# COMMAND DISPATCH
# ---------------------------------------------------------------------------
def test_handle_command_unknown():
    """Unknown commands return a JSON-serializable error."""
    result = engine.handle_command({"command": "does-not-exist"})
    assert result == {"error": "Unknown command: does-not-exist"}
