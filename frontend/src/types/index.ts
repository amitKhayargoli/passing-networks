// Match info from the API
export interface MatchInfo {
  date: string;
  date_display?: string;
  home_team: string;
  away_team: string;
  competition: string;
  events?: number;
  columns?: string[];
}

// Player in a network
export interface PlayerStats {
  name: string;
  nickname: string;
  passes_made: number;
  passes_received: number;
  total_involvement: number;
  degree_centrality: number;
  betweenness_centrality: number;
  eigenvector_centrality: number;
  clustering_coefficient: number;
  avg_x: number;
  avg_y: number;
  connections_out: number;
  connections_in: number;
  xt_generated?: number;
  first_minute: number;
  last_minute: number;
}

// Edge in the network
export interface NetworkEdge {
  source: string;
  source_nickname: string;
  target: string;
  target_nickname: string;
  weight: number;
  source_x: number;
  source_y: number;
  target_x: number;
  target_y: number;
}

// Network metrics
export interface NetworkMetrics {
  total_passes: number;
  num_players: number;
  num_connections: number;
  density: number;
  hub: string;
  hub_player?: string;
  hub_centrality?: number;
  hub_involvement?: number;
  num_edges?: number;
}

// Full network response
export interface NetworkData {
  team: string;
  players: PlayerStats[];
  edges: NetworkEdge[];
  metrics: NetworkMetrics;
  weakest_link?: WeakestLinkResult;
}

// Weakest link
export interface WeakestLinkResult {
  weakest_link: WeakestLinkPlayer;
  all_scores: WeakestLinkPlayer[];
  explanation: string;
  methodology: Record<string, unknown>;
}

export interface WeakestLinkPlayer {
  player: string;
  nickname: string;
  weakness_score: number;
  composite_vulnerability: number;
  pressure_vulnerability: number;
  xt_bottleneck: number;
  reasons: string[];
  position_info: {
    position: string;
    avg_x: number;
    avg_y: number;
    explanation: string;
    weights: { composite: number; pressure: number; xt_bottleneck: number };
  };
  metrics: Record<string, number>;
  detailed_stats: Record<string, unknown>;
  position: { x: number; y: number };
}

// Tactical data
export interface TacticalMap {
  zones: { row: number; col: number; count: number }[];
}

export interface ZoneConnections {
  progressive_passes: number;
  regressive_passes: number;
  lateral_passes: number;
}

export interface Insights {
  pass_directions?: {
    counts: Record<string, number>;
    percentages: Record<string, number>;
    avg_distance: number;
    total_passes: number;
  };
  vulnerabilities?: unknown[];
  strengths?: unknown[];
  xt_stats?: Record<string, unknown>;
  progressive_stats?: Record<string, unknown>;
  pressure_stats?: Record<string, unknown>;
  territorial?: Record<string, unknown>;
  pass_sequences?: Record<string, unknown>;
  ppda?: Record<string, unknown>;
  field_tilt?: Record<string, unknown>;
  team_shape?: Record<string, unknown>;
}

// Tactical response (centrality)
export interface TacticalData {
  centrality?: {
    centrality_percentage?: number;
    style?: string;
  };
}

// Compare data
export interface CompareData {
  teams: Record<
    string,
    {
      passes?: number;
      ppda?: { ppda: number };
      field_tilt?: { field_tilt: number };
      xt?: number;
    }
  >;
}

// Timeline
export interface TimelineData {
  periods: TimelinePeriod[];
  verdict?: Verdict;
  insights?: { momentum_shifts?: unknown[] };
}

export interface TimelinePeriod {
  label: string;
  teams?: Record<string, { possession: number }>;
}

export interface Verdict {
  score?: string;
  winner?: string;
  verdict_headline?: string;
  justice_score?: number;
  narrative?: string;
}

// Goals
export interface GoalsData {
  goals: GoalData[];
}

export interface GoalData {
  team: string;
  scorer: string;
  minute: number;
  xg?: number;
  buildup_xt?: number;
  buildup_events?: number;
  x?: number;
  y?: number;
  buildup_sequence?: {
    x: number;
    y: number;
    end_x: number;
    end_y: number;
    xt_added?: number;
  }[];
}

// Shots
export interface ShotPlayer {
  nickname?: string;
  player: string;
  shots: number;
  goals: number;
  xg: number;
  xg_difference: number;
}

export interface ShotsData {
  players: ShotPlayer[];
}

// API command
export type Command =
  | { command: "matches" }
  | { command: "teams"; match_date: string }
  | { command: "network"; match_date: string; team: string }
  | { command: "tactical"; match_date: string; team: string }
  | { command: "tactical_map"; match_date: string; team: string }
  | { command: "insights"; match_date: string; team: string }
  | { command: "zone_connections"; match_date: string; team: string }
  | { command: "compare"; match_date: string }
  | { command: "timeline"; match_date: string }
  | { command: "goals"; match_date: string }
  | { command: "shots"; match_date: string; team: string };
