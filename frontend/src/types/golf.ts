export type CameraOrientation = 'face_on' | 'down_the_line';

export type SwingPhaseKey = 
  | 'address'
  | 'takeaway'
  | 'backswing'
  | 'top'
  | 'downswing'
  | 'impact'
  | 'follow_through'
  | 'finish';

export interface PhaseInfo {
  phase: SwingPhaseKey;
  frame_index: number;
  timestamp: number;
  confidence: number;
  method: string;
  notes?: string;
}

export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
  presence?: number;
}

export interface BiomechanicsFrame {
  valid: boolean;
  orientation?: CameraOrientation;
  angles?: {
    left_elbow_flexion: number;
    right_elbow_flexion: number;
    left_knee_flexion: number;
    right_knee_flexion: number;
    spine_inclination: number;
    shoulder_tilt: number;
    hip_tilt: number;
    shoulder_rotation_proxy: number;
    hip_rotation_proxy: number;
  };
  movements?: {
    head_movement: { dx: number; dy: number; total_disp: number };
    hip_movement: { dx: number; dy: number; total_disp: number };
    lateral_sway: number;
    weight_shift_lead_pct: number;
  };
  midpoints?: {
    mid_shoulder: number[];
    mid_hip: number[];
    mid_head: number[];
  };
  disclaimers?: {
    is_3d_measurement: boolean;
    notes: string;
  };
}

export interface ClubInfo {
  has_club: boolean;
  grip_pos?: number[] | null;
  clubhead_pos?: number[] | null;
  shaft_angle_deg?: number | null;
  clubhead_speed_proxy?: number;
  method?: string;
}

export interface FrameData {
  frame_index: number;
  timestamp: number;
  detected: boolean;
  landmarks: LandmarkPoint[];
  raw_landmarks?: LandmarkPoint[];
  biomechanics?: BiomechanicsFrame;
  club?: ClubInfo;
  framing?: {
    in_frame: boolean;
    visibility_score: number;
    is_clipped?: boolean;
    warnings?: string[];
  };
}

export interface MetricsSummary {
  overall_score?: number;
  phase_metrics: Record<string, BiomechanicsFrame>;
  posture_observations: string[];
  movement_observations: string[];
  unreliable_notes: string[];
  overall_detection_confidence: number;
  in_frame_rate: number;
}

export interface DetectedIssue {
  id: string;
  name: string;
  category: string;
  phase: string;
  severity: 'minor' | 'moderate' | 'critical';
  confidence: number;
  description: string;
  measured_value: string;
  benchmark_range: string;
  possible_causes: string[];
  recommended_correction: string;
  suggested_drills: string[];
}

export interface TempoMetrics {
  backswing_duration_sec: number;
  backswing_frames: number;
  top_pause_sec: number;
  top_pause_frames: number;
  downswing_duration_sec: number;
  downswing_frames: number;
  total_duration_sec: number;
  total_frames: number;
  tempo_ratio: number;
  tempo_ratio_str: string;
  tempo_classification: string;
  rhythm_score: number;
  feedback: string;
}

export interface LaunchMonitorData {
  club_type?: string;
  strike_quality?: string;
  ball_speed_mph?: number;
  club_head_speed_mph?: number;
  smash_factor?: number;
  launch_angle_deg?: number;
  spin_rate_rpm?: number;
  carry_distance_yds?: number;
  carry_distance_yards?: number;
  total_distance_yds?: number;
  total_distance_yards?: number;
  club_path_deg?: number;
  face_angle_deg?: number;
  face_to_path_deg?: number;
  attack_angle_deg?: number;
  side_deviation_yds?: number;
  offline_yards?: number;
  shot_shape?: string;
  ready_for_hardware_stream?: boolean;
}

export interface CVIntelligence {
  swing_plane?: {
    address_planes?: {
      valid: boolean;
      ball_pos?: number[];
      mid_hands?: number[];
      mid_shoulder?: number[];
      shaft_plane_angle?: number;
      shoulder_plane_angle?: number;
      corridor_width_deg?: number;
    };
    delivery_evaluation?: {
      valid: boolean;
      classification: string;
      current_angle?: number;
      deviation_deg?: number;
      notes?: string;
    };
  };
  kinematic_sequence?: {
    efficiency_score: number;
    order_summary: string;
    peaks?: {
      pelvis: { frame: number; timestamp: number };
      thorax: { frame: number; timestamp: number };
      hands: { frame: number; timestamp: number };
      clubhead: { frame: number; timestamp: number };
    };
    timeline?: {
      frames: number[];
      pelvis_speed: number[];
      thorax_speed: number[];
      hands_speed: number[];
      club_speed: number[];
    };
  };
}

export interface Session {
  session_id: string;
  name: string;
  recording_timestamp: string;
  video_filename: string;
  camera_orientation: CameraOrientation;
  resolution_width: number;
  resolution_height: number;
  fps: number;
  duration: number;
  total_frames: number;
  analysis_status: string;
  detection_confidence: number;
  in_frame_rate: number;
  phases: Record<string, PhaseInfo>;
  metrics_summary: MetricsSummary;
  cv_intelligence?: CVIntelligence;
  launch_monitor?: LaunchMonitorData;
  detected_issues?: DetectedIssue[];
  tempo_metrics?: TempoMetrics;
  club_type?: string;
  notes?: string;
  is_favorite?: number;
  frames_data?: FrameData[];
  created_at?: string;
}

export interface AcademyModule {
  id: string;
  title: string;
  category: string;
  estimated_minutes: number;
  summary: string;
  key_checkpoints: string[];
  common_errors: string[];
  drills: string[];
}

export interface DrillItem {
  id: string;
  name: string;
  category: string;
  target_faults: string[];
  recommended_reps: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  equipment: string[];
  instructions: string[];
  key_feeling: string;
}

export interface DrillLog {
  id: number;
  drill_id: string;
  drill_name: string;
  reps_completed: number;
  notes: string;
  completed_at: string;
}

export interface ProSwingArchetype {
  id: string;
  name: string;
  category: string;
  tempo_ratio: string;
  attack_angle_deg: string;
  club_speed_mph: number;
  ball_speed_mph: number;
  smash_factor: number;
  description: string;
  key_characteristics: string[];
  phase_benchmarks: Record<string, Record<string, number>>;
}

export interface DailyReport {
  report_type: string;
  date: string;
  club_filter: string;
  has_data: boolean;
  total_swings: number;
  average_score?: number;
  highest_score?: number;
  lowest_score?: number;
  best_swing_id?: string;
  worst_swing_id?: string;
  most_frequent_fault?: string;
  fault_count?: number;
  average_tempo_ratio?: number;
  tempo_classification?: string;
  practice_duration_minutes?: number;
  swings?: Array<{ id: string; club: string; score: number; created_at: string }>;
  message?: string;
}

export interface MonthlyReport {
  report_type: string;
  year_month: string;
  club_filter: string;
  has_data: boolean;
  total_swings: number;
  active_practice_days?: number;
  practice_streak_days?: number;
  average_score?: number;
  highest_score?: number;
  lowest_score?: number;
  average_tempo_ratio?: number;
  top_recurring_faults?: Array<{ name: string; count: number }>;
  club_performance?: Array<{ club: string; swings: number; avg_score: number }>;
  message?: string;
}

export interface ShotFixDiagnosis {
  problem_type: string;
  display_name: string;
  overview: string;
  primary_ball_flight_cause: string;
  ranked_causes: Array<{
    name: string;
    confidence: number;
    evidence: string;
    biomechanical_root: string;
    recommended_fix: string;
    targeted_drill_id: string;
  }>;
  immediate_checkpoint: string;
  followup_drills: string[];
}

export const SKELETON_CONNECTIONS: [number, number][] = [
  [11, 12], // shoulders
  [11, 13], [13, 15], // left arm
  [12, 14], [14, 16], // right arm
  [11, 23], [12, 24], // torso
  [23, 24], // hips
  [23, 25], [25, 27], // left leg
  [24, 26], [26, 28], // right leg
  [27, 29], [27, 31], // left foot
  [28, 30], [28, 32], // right foot
  [0, 1], [1, 2], [2, 3], [3, 7], // face left
  [0, 4], [4, 5], [5, 6], [6, 8], // face right
];

export const PHASE_ORDER: SwingPhaseKey[] = [
  'address',
  'takeaway',
  'backswing',
  'top',
  'downswing',
  'impact',
  'follow_through',
  'finish'
];

export const PHASE_LABELS: Record<SwingPhaseKey, string> = {
  address: 'Address',
  takeaway: 'Takeaway',
  backswing: 'Backswing',
  top: 'Top of Backswing',
  downswing: 'Downswing',
  impact: 'Impact (Est.)',
  follow_through: 'Follow-Through',
  finish: 'Finish'
};
